"""Per-account V13 state. Public identity never includes an email or login token."""
import json
import time
from contextlib import closing
from members import Problem, clean, session_digest
from catalog import Invalid

SCHEMA = """
CREATE TABLE IF NOT EXISTS profiles(
 id INTEGER PRIMARY KEY REFERENCES members, name TEXT NOT NULL, icon INTEGER NOT NULL,
 bio TEXT NOT NULL DEFAULT '', outfit TEXT, archive TEXT, saved_at INTEGER);
CREATE TABLE IF NOT EXISTS pairs(
 lo INTEGER REFERENCES members, hi INTEGER REFERENCES members,
 sender INTEGER NOT NULL, accepted INTEGER NOT NULL DEFAULT 0,
 PRIMARY KEY(lo,hi), CHECK(lo<hi), CHECK(sender IN (lo,hi)));
CREATE TABLE IF NOT EXISTS moments(
 id INTEGER PRIMARY KEY AUTOINCREMENT, author INTEGER NOT NULL REFERENCES members,
 body TEXT NOT NULL, created INTEGER NOT NULL);
CREATE INDEX IF NOT EXISTS moments_by_author ON moments(author,id DESC);
CREATE TABLE IF NOT EXISTS hearts(
 moment INTEGER REFERENCES moments ON DELETE CASCADE,
 owner INTEGER REFERENCES members, PRIMARY KEY(moment,owner));
"""
LOOK=dict(role=2,face=4,mood=3,tone=5,hair=4,top=8,coat=14,pants=4,bag=7,hat=5,specs=3)
ACTIONS={'profile','outfit','archive','request','accept','remove-friend','publish-post','erase-post','like'}
def number(n,limit=2**53):
    if type(n) is not int or not 0<=n<limit:
        raise Invalid('编号无效')
    return n

def outfit(data):
    if not isinstance(data,dict):raise Invalid('穿搭数据不完整')
    return {k:number(data.get(k,0) if k in ("specs","face","mood","tone") else data.get(k),v) for k,v in LOOK.items()}

def archive(data):
    if not isinstance(data,dict):raise Invalid('存档无效')
    visited=data.get('visited',[])
    books=data.get('books',[])
    if not isinstance(visited,list) or len(visited)>34 or not all(x in [f'p{i:02}' for i in range(34)] for x in visited):
        raise Invalid('地点记录无效')
    if not isinstance(books,list) or len(books)>3:raise Invalid('书架无效')
    result=dict(visited=list(dict.fromkeys(visited)),books=[clean(b,60) for b in books])
    for i in range(6):
        key=f'decor.p{i:02}'
        item=data.get(key)
        if not isinstance(item,dict):continue
        result[key]={'dim':item.get('dim') is True}
        if 'color' in item:result[key]['color']=number(item['color'],6)
    return result

class Social:
    def __init__(self,members):
        self.members=members
        with closing(members.connect()) as db:
            db.executescript(SCHEMA)

    def uid(self,db,header):
        row=db.execute("SELECT owner FROM logins WHERE digest=? AND expires>?",(session_digest(header),time.time())).fetchone()
        if not row:raise Problem(401,'请登录后再加入联机')
        return row[0]

    def friends(self,a,b):
        with closing(self.members.connect()) as db:
            return bool(db.execute("SELECT 1 FROM pairs WHERE lo=? AND hi=? AND accepted=1",tuple(sorted((a,b)))).fetchone())

    def identity(self,header):
        with closing(self.members.connect()) as db,db:
            uid=self.uid(db,header)
            row=db.execute("SELECT id,name,icon,outfit FROM profiles WHERE id=?",(uid,)).fetchone()
            if not row:raise Problem(401,'请重新进入联机面板')
            return dict(id=uid,name=row['name'],icon=row['icon'],look=json.loads(row['outfit'] or 'null'))

    def handle(self,action,header,data):
        with closing(self.members.connect()) as db,db:
            db.execute("BEGIN IMMEDIATE")
            uid=self.uid(db,header)
            db.execute("INSERT OR IGNORE INTO profiles(id,name,icon) VALUES (?,?,?)",(uid,f'青理同学 {uid}',uid%8))
            now=int(time.time())
            if action=='profile':
                name=clean(data.get('name'),14)
                bio=clean(data['bio'],60) if data.get('bio') else ''
                db.execute("UPDATE profiles SET name=?,icon=?,bio=? WHERE id=?",(name,number(data.get('icon'),8),bio,uid))
            elif action=='outfit':
                db.execute("UPDATE profiles SET outfit=? WHERE id=?",(json.dumps(outfit(data)),uid))
            elif action=='archive':
                db.execute("UPDATE profiles SET archive=?,saved_at=? WHERE id=?",(json.dumps(archive(data)),now,uid))
            elif action in ('request','accept','remove-friend'):
                other=number(data.get('id'))
                if other==uid or not db.execute('SELECT 1 FROM profiles WHERE id=?',(other,)).fetchone():
                    raise Invalid('没有找到这位同学，请检查编号')
                pair=tuple(sorted((uid,other)))
                if action=='request':
                    if db.execute('SELECT count(*) FROM pairs WHERE sender=? AND accepted=0',(uid,)).fetchone()[0]>=30:
                        raise Problem(429,'请先处理现有申请')
                    if not db.execute("INSERT OR IGNORE INTO pairs(lo,hi,sender) VALUES(?,?,?)",(*pair,uid)).rowcount:
                        raise Problem(409,'已有好友关系或申请，请刷新查看')
                elif action=='accept':
                    if not db.execute("UPDATE pairs SET accepted=1 WHERE lo=? AND hi=? AND sender=? AND accepted=0",(*pair,other)).rowcount:
                        raise Problem(409,'没有可接受的申请')
                else:db.execute('DELETE FROM pairs WHERE lo=? AND hi=?',pair)
            elif action=='publish-post':
                text=clean(data.get('body'),180)
                if db.execute("SELECT 1 FROM moments WHERE author=? AND created>?",(uid,now-5)).fetchone():
                    raise Problem(429,'请间隔 5 秒再发动态')
                db.execute("INSERT INTO moments(author,body,created) VALUES(?,?,?)",(uid,text,now))
            elif action=='erase-post':
                if not db.execute("DELETE FROM moments WHERE author=? AND id=?",(uid,number(data.get('id')))).rowcount:
                    raise Problem(403,'仅可删除自己的动态')
            elif action=='like':
                mid=number(data.get('id'))
                if not db.execute("""SELECT 1 FROM moments WHERE id=? AND (author=? OR EXISTS(
                    SELECT 1 FROM pairs WHERE accepted=1 AND lo=min(?,author) AND hi=max(?,author)))""",(mid,uid,uid,uid)).fetchone():
                    raise Problem(403,'动态不可见')
                if not db.execute('DELETE FROM hearts WHERE moment=? AND owner=?',(mid,uid)).rowcount:
                    db.execute('INSERT INTO hearts VALUES(?,?)',(mid,uid))
            elif action!='social':raise Problem(404,'未知操作')
            me=dict(db.execute('SELECT * FROM profiles WHERE id=?',(uid,)).fetchone())
            for k in ('outfit','archive'):me[k]=json.loads(me[k] or 'null')
            people=[dict(row) for row in db.execute("""SELECT id,name,CASE WHEN accepted THEN bio ELSE '' END AS bio,icon,
                CASE WHEN accepted THEN 'friend' WHEN sender=? THEN 'sent' ELSE 'inbox' END AS state
                FROM pairs JOIN profiles ON profiles.id=lo+hi-? WHERE ? IN (lo,hi) ORDER BY accepted,id DESC""",(uid,uid,uid))]
            posts=[dict(row) for row in db.execute("""SELECT m.id,author,name,icon,body,created,
                (SELECT count(*) FROM hearts WHERE moment=m.id) AS likes,
                EXISTS(SELECT 1 FROM hearts WHERE moment=m.id AND owner=?) AS liked
                FROM moments m JOIN profiles p ON p.id=m.author WHERE author=? OR EXISTS(
                SELECT 1 FROM pairs WHERE accepted=1 AND lo=min(?,author) AND hi=max(?,author))
                ORDER BY m.id DESC LIMIT 50""",(uid,uid,uid,uid))]
            return dict(me=me,people=people,posts=posts)

