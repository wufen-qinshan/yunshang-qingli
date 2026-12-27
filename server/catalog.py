"""Small versioned campus directory. The original place list remains immutable."""
import json
import sqlite3
import time
from contextlib import closing, contextmanager
from pathlib import Path

class Invalid(ValueError):
    pass

class Conflict(ValueError):
    pass

class Catalog:
    def __init__(self, base: Path, database: Path):
        self.db = database
        places = json.loads(base.read_text(encoding="utf-8-sig"))
        self.original = {p["id"]: p for p in places}
        with closing(sqlite3.connect(self.db)) as conn, conn:
            conn.execute("""CREATE TABLE IF NOT EXISTS versions (
                place TEXT NOT NULL, revision INTEGER NOT NULL, moment INTEGER NOT NULL,
                content TEXT NOT NULL, PRIMARY KEY (place,revision))""")

    def read(self, conn):
        items = {k: dict(p, revision=0, aliases=[], updated=0) for k,p in self.original.items()}
        rows = conn.execute("""SELECT place,revision,moment,content FROM versions
                       JOIN (SELECT place,MAX(revision) AS revision FROM versions GROUP BY place)
                       USING(place,revision)""")
        for key,revision,moment,content in rows:
            if key in items:
                items[key].update(json.loads(content),revision=revision,updated=moment)
        return items

    def places(self):
        with closing(sqlite3.connect(self.db)) as conn:
            return list(self.read(conn).values())

    def history(self, key):
        base = self.original[key]
        with closing(sqlite3.connect(self.db)) as conn:
            past = [dict(json.loads(c),revision=v,updated=t) for v,t,c in conn.execute(
                "SELECT revision,moment,content FROM versions WHERE place=? ORDER BY revision DESC LIMIT 20",(key,))]
        return past + [dict(base,revision=0,aliases=[],updated=0)]

    @contextmanager
    def writer(self, transaction):
        if transaction is not None:
            yield transaction
            return
        with closing(sqlite3.connect(self.db)) as db, db:
            db.execute("BEGIN IMMEDIATE")
            yield db

    def save(self,key,request,*,transaction=None):
        if key not in self.original:
            raise Invalid("未知地点")
        if not isinstance(request,dict) or set(request)!={"name","cat","desc","aliases","revision"}:
            raise Invalid("请完整填写地点信息")
        def clean(s,n):
            if not isinstance(s,str) or not 1 <= len(s.strip()) <= n or any(ord(i)<32 or i in "<>" for i in s):
                raise Invalid(f"请输入 1 到 {n} 个字符，请勿使用换行、尖括号或控制字符")
            return s.strip()
        name = clean(request["name"],12)
        cat = clean(request["cat"],8)
        if cat not in ("教学","生活","服务","运动","校门"):
            raise Invalid("未知地点类别")
        if not isinstance(request["aliases"],list) or len(request["aliases"])>6:
            raise Invalid("最多填写六个别名")
        aliases = list(dict.fromkeys(clean(a,16) for a in request["aliases"]))
        item = dict(name=name,cat=cat,desc=clean(request["desc"],120),aliases=aliases)
        with self.writer(transaction) as conn:
            all_places = self.read(conn)
            current = all_places[key]
            if type(request["revision"]) is not int or request["revision"]!=current["revision"]:
                raise Conflict("此地点已在另一个窗口更新，请刷新后重试")
            for p in all_places.values():
                if p["id"]!=key and {name,*aliases}.intersection({p["name"],*p["aliases"]}):
                    raise Conflict("地点名或别名与其他地点重复")
            if all(current[k]==v for k,v in item.items()):
                return current
            rev = current["revision"]+1
            now = int(time.time())
            conn.execute("INSERT INTO versions VALUES(?,?,?,?)",(key,rev,now,json.dumps(item,ensure_ascii=False)))
            return dict(current,**item,revision=rev,updated=now)
