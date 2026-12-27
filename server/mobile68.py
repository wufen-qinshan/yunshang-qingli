"""Single-use, account-owned device pairing. Native API never consumes browser cookies."""
import re,secrets,time,hashlib,threading
from contextlib import closing
from members import Problem,session_digest,LIFETIME
from catalog import Invalid
TOKEN=re.compile(r"[A-Za-z0-9_-]{43}\Z")
def digest(value):return hashlib.sha256(value.encode("ascii")).digest()
def valid(value):return isinstance(value,str) and bool(TOKEN.fullmatch(value))
class Mobile68:
    def __init__(self,members,coach):
        self.members,self.coach=members,coach
        self.lock=threading.Lock();self.attempts=[]
        with closing(members.connect()) as db,db:
            db.executescript("""
            CREATE TABLE IF NOT EXISTS mobile68_pairs(code BLOB PRIMARY KEY,owner INTEGER NOT NULL,parent BLOB NOT NULL,expires INTEGER NOT NULL);
            CREATE TABLE IF NOT EXISTS mobile68_sessions(digest BLOB PRIMARY KEY,owner INTEGER NOT NULL,created INTEGER NOT NULL);
            """)
    def account(self,db,key,now):
        row=db.execute("SELECT owner,email FROM logins JOIN members ON members.id=logins.owner WHERE digest=? AND expires>?",(key,now)).fetchone()
        if not row:raise Problem(401,"Account session expired")
        return row
    def is_native(self,header):
        with closing(self.members.connect()) as db:
            return bool(db.execute("SELECT 1 FROM mobile68_sessions WHERE digest=?",(session_digest(header),)).fetchone())
    def browser(self,action,header):
        now=int(time.time());key=session_digest(header)
        with closing(self.members.connect()) as db,db:
            db.execute("BEGIN IMMEDIATE")
            uid=self.account(db,key,now)["owner"]
            db.execute("DELETE FROM mobile68_pairs WHERE expires<=?",(now,))
            if action=="mobile68-pair":
                code=secrets.token_urlsafe(32)
                db.execute("DELETE FROM mobile68_pairs WHERE owner=?",(uid,))
                db.execute("INSERT INTO mobile68_pairs VALUES(?,?,?,?)",(digest(code),uid,key,now+300))
                return {"code":code,"expiresIn":300}
            if action=="mobile68-revoke":
                db.execute("DELETE FROM logins WHERE digest IN (SELECT digest FROM mobile68_sessions WHERE owner=?)",(uid,))
                db.execute("DELETE FROM mobile68_sessions WHERE owner=?",(uid,))
                db.execute("DELETE FROM mobile68_pairs WHERE owner=?",(uid,))
                return {"ok":True}
            raise Problem(404,"Unknown operation")
    def native(self,action,token,data):
        now=int(time.time())
        if action=="pair":
            code=data.get("code")
            with self.lock:
                self.attempts=[t for t in self.attempts if now-t<60]
                if len(self.attempts)>=120:raise Problem(429,"Try again later")
                self.attempts.append(now)
            if not valid(code):raise Problem(400,"Invalid pairing code")
            with closing(self.members.connect()) as db,db:
                db.execute("BEGIN IMMEDIATE")
                row=db.execute("SELECT owner,parent FROM mobile68_pairs WHERE code=? AND expires>?",(digest(code),now)).fetchone()
                if not row:raise Problem(401,"Pairing code expired or already used")
                uid=row["owner"]
                if self.account(db,row["parent"],now)["owner"]!=uid:raise Problem(401,"Original login expired")
                db.execute("DELETE FROM mobile68_pairs WHERE code=?",(digest(code),))
                new_token=secrets.token_urlsafe(32);key=digest(new_token)
                db.execute("DELETE FROM mobile68_sessions WHERE digest NOT IN (SELECT digest FROM logins WHERE expires>?)",(now,))
                db.execute("INSERT INTO logins VALUES(?,?,?)",(key,uid,now+LIFETIME))
                db.execute("INSERT INTO mobile68_sessions VALUES(?,?,?)",(key,uid,now))
                return {"token":new_token,"expiresIn":LIFETIME}
        if not valid(token):raise Problem(401,"Pair this device first")
        key=digest(token)
        with closing(self.members.connect()) as db,db:
            row=self.account(db,key,now)
            if not db.execute("SELECT 1 FROM mobile68_sessions WHERE digest=? AND owner=?",(key,row["owner"])).fetchone():raise Problem(401,"Invalid mobile session")
            if action=="logout":
                db.execute("DELETE FROM logins WHERE digest=?",(key,))
                db.execute("DELETE FROM mobile68_sessions WHERE digest=?",(key,))
                return {"ok":True}
        header="qhit_member="+token
        if action=="assistant":
            return self.coach.handle("coach67",header,{"question":data.get("question"),"current":data.get("current"),"useModel":False})
        if action=="missions":return self.coach.handle("mission67",header,None)
        if action=="account":
            result,_=self.members.handle("me",header,None,False)
            return {"email":result["email"],"saved":result["saved"]}
        if action in ("save","remove"):
            result,_=self.members.handle(action,header,{"origin":data.get("origin"),"destination":data.get("destination"),"via":""},False)
            return result
        raise Problem(404,"Unknown operation")
