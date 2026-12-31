"""Local accounts, saved trips and moderated place edits."""
from contextlib import closing
from collections import deque
from hashlib import sha256, scrypt
from http.cookies import SimpleCookie, CookieError
import re
import secrets
import sqlite3
import threading
import time
from catalog import Conflict, Invalid
from verification import Verification, mailer_from_env

LIFETIME = 7 * 86400
COOKIE = "qhit_member"
EMAIL = re.compile(r"[a-z0-9_+.%'-]+@(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,63}")
SCHEMA = """
CREATE TABLE IF NOT EXISTS members(
 id INTEGER PRIMARY KEY, email TEXT UNIQUE NOT NULL, salt BLOB NOT NULL,
 verifier BLOB NOT NULL, created INTEGER NOT NULL);
CREATE TABLE IF NOT EXISTS retired_member_id(
 singleton INTEGER PRIMARY KEY CHECK(singleton=1), last_id INTEGER NOT NULL);
CREATE TABLE IF NOT EXISTS logins(
 digest BLOB PRIMARY KEY, owner INTEGER NOT NULL REFERENCES members, expires INTEGER NOT NULL);
CREATE INDEX IF NOT EXISTS by_expiry ON logins(expires);
CREATE TABLE IF NOT EXISTS saved(
 owner INTEGER NOT NULL REFERENCES members, origin TEXT NOT NULL, destination TEXT NOT NULL,
 created INTEGER NOT NULL, PRIMARY KEY(owner,origin,destination));
CREATE TABLE IF NOT EXISTS proposals(
 id INTEGER PRIMARY KEY, owner INTEGER NOT NULL REFERENCES members, place TEXT NOT NULL,
 field TEXT NOT NULL CHECK(field IN ('name','desc')), before TEXT NOT NULL, proposed TEXT NOT NULL,
 base INTEGER NOT NULL, created INTEGER NOT NULL, decided INTEGER,
 state TEXT NOT NULL DEFAULT 'pending' CHECK(state IN ('pending','accepted','declined')),
 note TEXT NOT NULL DEFAULT '', published INTEGER);
CREATE INDEX IF NOT EXISTS by_owner ON proposals(owner,id DESC);
CREATE UNIQUE INDEX IF NOT EXISTS one_open ON proposals(owner,place,field) WHERE state='pending';
"""
PUBLIC_FIELDS = "id,place,field,before,proposed,base,created,decided,state,note,published"


class Problem(Exception):
    def __init__(self, status, msg):
        self.status = status
        super().__init__(msg)


def session_digest(header):
    jar = SimpleCookie()
    try:
        jar.load(header)
    except CookieError:
        return None
    token = jar.get(COOKIE)
    if token and re.fullmatch(r"[\w-]{43}", token.value, re.ASCII):
        return sha256(token.value.encode()).digest()


def cookie(token):
    return f"{COOKIE}={token}; Path=/api; Max-Age={LIFETIME if token else 0}; HttpOnly; SameSite=Strict"


def clean(value, limit):
    if not isinstance(value, str) or not 1 <= len(value.strip()) <= limit or any(
            ord(c) < 32 or c in '<>' for c in value):
        raise Invalid(f"请填写 1 至 {limit} 个字符，不能包含换行或尖括号")
    return value.strip()


class Members:
    def __init__(self, catalog):
        self.catalog = catalog
        self.verification = Verification(mailer_from_env())
        self.lock = threading.Lock()
        self.attempts = deque()
        self.mail_attempts = deque()
        self.slots = threading.BoundedSemaphore(2)
        with closing(self.connect()) as db:
            db.executescript(SCHEMA)
            if 'via' not in [r['name'] for r in db.execute('PRAGMA table_info(saved)')]:
                db.execute("ALTER TABLE saved ADD COLUMN via TEXT NOT NULL DEFAULT ''")

    def connect(self):
        db = sqlite3.connect(self.catalog.db)
        db.row_factory = sqlite3.Row
        db.execute("PRAGMA foreign_keys=ON")
        return db

    def throttle(self, email, ip, now):
        # A rolling global bound also limits the size of the two finer counters.
        with self.lock:
            while self.attempts and now-self.attempts[0][0] >= 300:
                self.attempts.popleft()
            if (len(self.attempts) >= 60 or
                    sum(item[1] == ip for item in self.attempts) >= 12 or
                    sum(item[2] == email for item in self.attempts) >= 6):
                raise Problem(429, "尝试过于频繁，请稍后再试")
            self.attempts.append((now, ip, email))

    def throttle_mail(self, ip, now):
        # Code delivery has a separate IP quota so an email challenge does
        # not spend a password attempt. Verification also limits each inbox.
        with self.lock:
            while self.mail_attempts and now-self.mail_attempts[0][0] >= 300:
                self.mail_attempts.popleft()
            if len(self.mail_attempts) >= 60 or sum(addr==ip for _,addr in self.mail_attempts) >= 6:
                raise Problem(429, "验证码请求过于频繁，请稍后再试")
            self.mail_attempts.append((now, ip))

    def verified(self, email):
        # Success clears the email penalty only. Rotating accounts must not
        # bypass the IP budget.
        with self.lock:
            self.attempts = deque((t, addr, None if addr_email == email else addr_email)
                                  for t, addr, addr_email in self.attempts)

    def derive(self, pwd, salt):
        if not isinstance(pwd, str) or not 10 <= len(pwd) <= 128 or not pwd.strip():
            raise Invalid("密码需要 10 至 128 个字符")
        if not self.slots.acquire(blocking=False):
            raise Problem(429, "登录请求较多，请稍后再试")
        try:
            return scrypt(pwd.encode(), salt=salt, n=2**15, r=8, p=3, maxmem=64*1024**2, dklen=32)
        finally:
            self.slots.release()

    @staticmethod
    def revoke(db, uid):
        for table in ("mobile68_pairs", "mobile68_sessions", "logins"):
            if db.execute("SELECT 1 FROM sqlite_master WHERE type='table' AND name=?", (table,)).fetchone():
                db.execute(f"DELETE FROM {table} WHERE owner=?", (uid,))

    def erase(self, db, uid):
        self.revoke(db, uid)
        tables = {r[0] for r in db.execute("SELECT name FROM sqlite_master WHERE type='table'")}
        # The social and mobile extensions are optional. Clean both sides of
        # relationships and remove moderation snapshots before deleting posts.
        if "reports" in tables:
            db.execute("DELETE FROM reports WHERE reporter=? OR moment IN (SELECT id FROM moments WHERE author=?)", (uid,uid))
        for table, columns in (
                ("blocks", ("owner","other")), ("pairs", ("lo","hi")),
                ("bookmarks", ("owner",)), ("comments", ("owner",)), ("hearts", ("owner",)),
                ("moments", ("author",)), ("profiles", ("id",)), ("mission67", ("owner",)),
                ("signups", ("owner",)), ("saved", ("owner",)), ("proposals", ("owner",))):
            if table in tables:
                where = " OR ".join(c+"=?" for c in columns)
                db.execute(f"DELETE FROM {table} WHERE {where}", (uid,)*len(columns))
        db.execute("""INSERT INTO retired_member_id VALUES(1,?)
                      ON CONFLICT(singleton) DO UPDATE SET last_id=max(last_id,excluded.last_id)""", (uid,))
        db.execute("DELETE FROM members WHERE id=?", (uid,))

    def authenticate(self, db, action, data, digest, now, ip):
        email = clean(data.get("email"), 254).lower()
        name = email.partition("@")[0]
        if not EMAIL.fullmatch(email) or len(name) > 64 or name.startswith(".") or name.endswith(".") or ".." in name:
            raise Invalid("请填写有效的邮箱地址")
        if action in ("send-code","send-reset-code"):
            self.throttle_mail(ip, now)
        else:
            self.throttle(email, ip, now)
        row = db.execute("SELECT * FROM members WHERE email=?", (email,)).fetchone()
        reset = action in ("send-reset-code","reset-password")
        binding = (row["id"],row["salt"]) if row and reset else None
        if action in ("send-code","send-reset-code"):
            if not self.verification.send:
                raise Problem(409,"当前服务未启用邮件验证")
            try:
                issued = self.verification.issue(email, "reset" if reset else "register", binding)
            except Exception:
                raise Problem(503,"邮件发送失败，请检查邮件服务配置") from None
            if not issued:
                raise Problem(429,"验证码请求过于频繁，请稍后再试")
            return {"ok":True}, None
        if reset and not self.verification.send:
            raise Problem(409,"当前服务未启用密码重置")
        salt = row["salt"] if row and action == "login" else secrets.token_bytes(16)
        check = self.derive(data.get("password"), salt)
        if reset:
            if not self.verification.consume(email,data.get("code"),"reset",binding) or not row:
                raise Invalid("验证码有误或已过期")
            updated = db.execute("UPDATE members SET salt=?,verifier=? WHERE id=? AND salt=?",
                                 (salt,check,row["id"],row["salt"]))
            if not updated.rowcount:
                raise Invalid("验证码已失效")
            self.revoke(db,row["id"])
            self.verified(email)
            return {"ok":True,"_revoked":row["id"]}, None
        if action == "register":
            if self.verification.send and not self.verification.consume(email,data.get("code")):
                raise Invalid("验证码有误或已过期，请核对或重新获取")
            try:
                uid = db.execute("""INSERT INTO members(id,email,salt,verifier,created)
                    VALUES(1+max(coalesce((SELECT max(id) FROM members),0),
                        coalesce((SELECT last_id FROM retired_member_id),0)),?,?,?,?)""",
                    (email,salt,check,now)).lastrowid
            except sqlite3.IntegrityError:
                raise Conflict("该邮箱已注册，请登录")
        elif row and secrets.compare_digest(check, row["verifier"]):
            uid = row["id"]
            db.execute("BEGIN IMMEDIATE")
            if not db.execute("SELECT 1 FROM members WHERE id=? AND verifier=?", (uid,check)).fetchone():
                raise Problem(401, "登录信息已失效")
        else:
            raise Problem(401, "邮箱或密码不正确")
        self.verified(email)
        token = secrets.token_urlsafe(32)
        db.execute("DELETE FROM logins WHERE expires<=? OR digest=?", (now,digest))
        db.execute("INSERT INTO logins VALUES(?,?,?)", (sha256(token.encode()).digest(),uid,now+LIFETIME))
        return {"email":email}, cookie(token)

    def handle(self, path, header, data, admin, ip="local"):
        digest = session_digest(header)
        now = int(time.time())
        with closing(self.connect()) as db, db:
            if path in ("queue","review"):
                if not admin:
                    raise Problem(403, "仅限本机管理员")
                if path == "queue":
                    rows = db.execute(f"SELECT {PUBLIC_FIELDS} FROM proposals WHERE state='pending' ORDER BY id LIMIT 100")
                    return [dict(row) for row in rows], None
                return self.review(db, data, now), None
            if path in ("login","register","send-code","send-reset-code","reset-password"):
                return self.authenticate(db,path,data,digest,now,ip)
            if path == "logout":
                db.execute("DELETE FROM logins WHERE digest=?", (digest,))
                return {"ok":True}, cookie("")
            db.execute("BEGIN" if path == "me" else "BEGIN IMMEDIATE")
            user = db.execute("""SELECT id,email FROM members JOIN logins ON members.id=logins.owner
                              WHERE digest=? AND expires>?""",(digest,now)).fetchone()
            if not user:
                if path == "me":
                    return {"email":None,"verification":bool(self.verification.send)}, None
                raise Problem(401,"请先登录")
            uid = user["id"]
            if path == "me":
                saved = db.execute("SELECT origin,destination,via FROM saved WHERE owner=? ORDER BY created DESC,rowid DESC", (uid,))
                edits = db.execute(f"SELECT {PUBLIC_FIELDS} FROM proposals WHERE owner=? ORDER BY id DESC LIMIT 100",(uid,))
                return {"email":user["email"],"saved":[{k:v for k,v in dict(r).items() if k!='via' or v} for r in saved],"edits":[dict(r) for r in edits]}, None
            if path == "delete-account":
                self.throttle(user["email"], ip, now)
                row = db.execute("SELECT salt,verifier FROM members WHERE id=?", (uid,)).fetchone()
                check = self.derive(data.get("password"), row["salt"])
                if data.get("confirm") is not True or not secrets.compare_digest(check,row["verifier"]):
                    raise Invalid("请确认注销并输入正确的当前密码")
                self.erase(db,uid)
                self.verified(user["email"])
                return {"ok":True,"_revoked":uid}, cookie("")
            if path in ("save","remove"):
                a = clean(data.get("origin"),8)
                b = data.get("destination","")
                if (a not in self.catalog.original or not isinstance(b,str) or
                        (b and b not in self.catalog.original) or a == b):
                    raise Invalid("请检查地点和路线")
                if path == "save":
                    via = data.get("via","") if b else ""
                    if not isinstance(via,str) or not re.fullmatch("[a-z0-9]{0,7}",via):
                        raise Invalid("路线标识无效")
                    db.execute("""INSERT INTO saved(owner,origin,destination,created,via) VALUES(?,?,?,?,?)
                               ON CONFLICT(owner,origin,destination) DO UPDATE SET via=excluded.via
                               WHERE excluded.via<>''""",(uid,a,b,now,via))
                else:
                    db.execute("DELETE FROM saved WHERE owner=? AND origin=? AND destination=?",(uid,a,b))
                return {"ok":True}, None
            if path != "propose":
                raise Problem(404,"未知操作")
            place = clean(data.get("place"),8)
            field = data.get("field")
            if place not in self.catalog.original or field not in ("name","desc"):
                raise Invalid("请检查地点或修改项")
            value = clean(data.get("value"),12 if field=="name" else 120)
            item = self.catalog.read(db)[place]
            if type(data.get("revision")) is not int or item["revision"] != data["revision"]:
                raise Conflict("地点已更新，请刷新后重新核对")
            if item[field] == value:
                raise Invalid("修改内容与当前版本一致")
            try:
                pid = db.execute("""INSERT INTO proposals(owner,place,field,before,proposed,base,created)
                           VALUES(?,?,?,?,?,?,?)""",(uid,place,field,item[field],value,item["revision"],now)).lastrowid
            except sqlite3.IntegrityError:
                raise Conflict("这项修改已在审核中，请等待处理")
            return {"id":pid}, None

    def review(self, db, data, now):
        pid, decision = data.get("id"), data.get("decision")
        if type(pid) is not int or not 0 < pid < 2**63 or decision not in ("accepted","declined"):
            raise Invalid("无效的审核操作")
        note = clean(data["note"],120) if data.get("note") else ""
        if decision == "declined" and not note:
            raise Invalid("请填写退回原因")
        # Publish and close the proposal in one write transaction, even with two editors.
        db.execute("BEGIN IMMEDIATE")
        row = db.execute("SELECT * FROM proposals WHERE id=? AND state='pending'",(pid,)).fetchone()
        if not row:
            raise Conflict("该建议已处理或不存在，请刷新列表")
        revision = None
        if decision == "accepted":
            place = row["place"]
            item = self.catalog.read(db)[place]
            if item["revision"] != row["base"]:
                raise Conflict("地点版本已变化，请核对后退回，避免覆盖新内容")
            payload = {k:item[k] for k in ("revision","cat","name","desc","aliases")}
            payload[row["field"]] = row["proposed"]
            revision = self.catalog.save(place,payload,transaction=db)["revision"]
        db.execute("UPDATE proposals SET state=?,decided=?,note=?,published=? WHERE id=?",
                   (decision,now,note,revision,pid))
        return {"id":pid,"published":revision}

