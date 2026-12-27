"""Per-account V13 state. Public identity never includes an email or login token."""
import json
import base64,binascii,io,warnings,threading
from PIL import Image,ImageOps,UnidentifiedImageError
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
SCHEMA += """
CREATE TABLE IF NOT EXISTS moment_images(moment INTEGER PRIMARY KEY REFERENCES moments ON DELETE CASCADE, bytes BLOB NOT NULL, width INTEGER NOT NULL, height INTEGER NOT NULL);
CREATE TABLE IF NOT EXISTS blocks(owner INTEGER REFERENCES members, other INTEGER REFERENCES members, PRIMARY KEY(owner,other), CHECK(owner<>other));
CREATE TABLE IF NOT EXISTS comments(id INTEGER PRIMARY KEY AUTOINCREMENT, moment INTEGER REFERENCES moments ON DELETE CASCADE, owner INTEGER REFERENCES members, body TEXT NOT NULL, created INTEGER NOT NULL);
CREATE INDEX IF NOT EXISTS comments_moment ON comments(moment,id);
CREATE TABLE IF NOT EXISTS bookmarks(moment INTEGER REFERENCES moments ON DELETE CASCADE, owner INTEGER REFERENCES members, PRIMARY KEY(moment,owner));
CREATE TABLE IF NOT EXISTS reports(id INTEGER PRIMARY KEY AUTOINCREMENT, reporter INTEGER REFERENCES members, moment INTEGER, reason TEXT NOT NULL, snapshot TEXT NOT NULL, created INTEGER NOT NULL, state TEXT NOT NULL DEFAULT 'pending', UNIQUE(reporter,moment));
"""
LOOK=dict(role=2,face=4,mood=3,tone=5,hair=4,top=8,coat=14,pants=4,bag=7,hat=5,specs=3)
ACTIONS={'profile','outfit','archive','request','accept','remove-friend','publish-post','erase-post','like','block','unblock','comment','bookmark','report-post'}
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

def photo(raw):
    if not isinstance(raw,str) or not 1<=len(raw)<=2800000:raise Invalid('图片大小超出限制')
    try:
        payload=base64.b64decode(raw,validate=True)
        with warnings.catch_warnings():
            warnings.simplefilter('error',Image.DecompressionBombWarning)
            with Image.open(io.BytesIO(payload)) as source:
                if source.format not in ('JPEG','PNG','WEBP') or getattr(source,'n_frames',1)!=1 or source.width*source.height>20000000:raise Invalid('仅支持普通 JPG、PNG、WebP 图片')
                image=ImageOps.exif_transpose(source)
                if image.mode in ('RGBA','LA'):
                    rgba=image.convert('RGBA');rgb=Image.new('RGB',rgba.size,'white');rgb.paste(rgba,mask=rgba.getchannel('A'));image=rgb
                else:image=image.convert('RGB')
                image.thumbnail((1600,1600),Image.Resampling.LANCZOS)
                out=io.BytesIO();image.save(out,'JPEG',quality=82,optimize=True)
                if out.tell()>900000:raise Invalid('请缩小图片后上传')
                return out.getvalue(),image.width,image.height
    except (OSError,ValueError,binascii.Error,Image.DecompressionBombError,Image.DecompressionBombWarning) as exc:
        if isinstance(exc,Invalid):raise
        raise Invalid('无法读取图片') from None

class Social:
    def __init__(self,members):
        self.members=members
        self.photo_slots=threading.BoundedSemaphore(2)
        with closing(members.connect()) as db:
            db.executescript(SCHEMA)

    def uid(self,db,header):
        row=db.execute("SELECT owner FROM logins WHERE digest=? AND expires>?",(session_digest(header),time.time())).fetchone()
        if not row:raise Problem(401,'请登录后再加入联机')
        return row[0]

    def friends(self,a,b):
        with closing(self.members.connect()) as db:
            return bool(db.execute("SELECT 1 FROM pairs WHERE lo=? AND hi=? AND accepted=1",tuple(sorted((a,b)))).fetchone())

    def blocked(self,uid):
        with closing(self.members.connect()) as db:
            return {r[0] for r in db.execute('SELECT other FROM blocks WHERE owner=? UNION SELECT owner FROM blocks WHERE other=?',(uid,uid))}

    def identity(self,header):
        with closing(self.members.connect()) as db,db:
            uid=self.uid(db,header)
            row=db.execute("SELECT id,name,icon,outfit FROM profiles WHERE id=?",(uid,)).fetchone()
            if not row:raise Problem(401,'请重新进入联机面板')
            return dict(id=uid,name=row['name'],icon=row['icon'],look=json.loads(row['outfit'] or 'null'))

    def image(self,header,mid):
        with closing(self.members.connect()) as db:
            uid=self.uid(db,header)
            row=db.execute("""SELECT bytes FROM moment_images i JOIN moments m ON m.id=i.moment WHERE m.id=? AND (m.author=? OR EXISTS
                (SELECT 1 FROM pairs WHERE accepted=1 AND lo=min(?,m.author) AND hi=max(?,m.author)))""",(mid,uid,uid,uid)).fetchone()
            if not row:raise Problem(404,'图片不存在或不可见')
            return row[0]

    def handle(self,action,header,data):
        image=None
        if action=='publish-post' and data.get('photo') is not None:
            with closing(self.members.connect()) as db:self.uid(db,header)
            if not self.photo_slots.acquire(blocking=False):raise Problem(429,'图片处理繁忙，请稍后重试')
            try:image=photo(data['photo'])
            finally:self.photo_slots.release()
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
                if db.execute('SELECT 1 FROM blocks WHERE (owner=? AND other=?) OR (owner=? AND other=?)',(uid,other,other,uid)).fetchone():
                    raise Problem(403,'This account cannot be contacted')
                if action=='request':
                    if db.execute('SELECT count(*) FROM pairs WHERE sender=? AND accepted=0',(uid,)).fetchone()[0]>=30:
                        raise Problem(429,'请先处理现有申请')
                    if not db.execute("INSERT OR IGNORE INTO pairs(lo,hi,sender) VALUES(?,?,?)",(*pair,uid)).rowcount:
                        raise Problem(409,'已有好友关系或申请，请刷新查看')
                elif action=='accept':
                    if not db.execute("UPDATE pairs SET accepted=1 WHERE lo=? AND hi=? AND sender=? AND accepted=0",(*pair,other)).rowcount:
                        raise Problem(409,'没有可接受的申请')
                else:db.execute('DELETE FROM pairs WHERE lo=? AND hi=?',pair)
            elif action in ('block','unblock'):
                other=number(data.get('id'))
                if other==uid or not db.execute('SELECT 1 FROM profiles WHERE id=?',(other,)).fetchone():raise Invalid('Invalid account')
                if action=='block':
                    db.execute('INSERT OR IGNORE INTO blocks VALUES(?,?)',(uid,other))
                    db.execute('DELETE FROM pairs WHERE lo=? AND hi=?',tuple(sorted((uid,other))))
                else:db.execute('DELETE FROM blocks WHERE owner=? AND other=?',(uid,other))
            elif action=='publish-post':
                text=clean(data.get('body'),180) if data.get('body') else (' ' if image else clean(data.get('body'),180))
                if db.execute("SELECT 1 FROM moments WHERE author=? AND created>?",(uid,now-5)).fetchone():
                    raise Problem(429,'请间隔 5 秒再发动态')
                mid=db.execute("INSERT INTO moments(author,body,created) VALUES(?,?,?)",(uid,text,now)).lastrowid
                if image:
                    total=db.execute('SELECT coalesce(sum(length(bytes)),0) FROM moment_images JOIN moments ON moment=moments.id WHERE author=?',(uid,)).fetchone()[0]
                    if total+len(image[0])>40000000:raise Problem(413,'图片存储空间已满')
                    db.execute('INSERT INTO moment_images VALUES(?,?,?,?)',(mid,*image))
            elif action=='erase-post':
                if not db.execute("DELETE FROM moments WHERE author=? AND id=?",(uid,number(data.get('id')))).rowcount:
                    raise Problem(403,'仅可删除自己的动态')
            elif action in ('comment','bookmark','report-post'):
                mid=number(data.get('id'))
                moment=db.execute("""SELECT author,body FROM moments WHERE id=? AND (author=? OR EXISTS(
                    SELECT 1 FROM pairs WHERE accepted=1 AND lo=min(?,author) AND hi=max(?,author)))""",(mid,uid,uid,uid)).fetchone()
                if not moment:raise Problem(403,'Post is not visible')
                if action=='comment':
                    text=clean(data.get('body'),100)
                    if db.execute('SELECT 1 FROM comments WHERE owner=? AND created>?',(uid,now-2)).fetchone():raise Problem(429,'Please wait before commenting again')
                    db.execute('INSERT INTO comments(moment,owner,body,created) VALUES(?,?,?,?)',(mid,uid,text,now))
                elif action=='bookmark':
                    if not db.execute('DELETE FROM bookmarks WHERE moment=? AND owner=?',(mid,uid)).rowcount:
                        db.execute('INSERT INTO bookmarks VALUES(?,?)',(mid,uid))
                else:
                    if moment['author']==uid:raise Problem(400,'Cannot report your own post')
                    reason=clean(data.get('reason'),100)
                    db.execute('INSERT OR IGNORE INTO reports(reporter,moment,reason,snapshot,created) VALUES(?,?,?,?,?)',(uid,mid,reason,moment['body'],now))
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
            blocked=[dict(row) for row in db.execute('SELECT id,name,icon FROM profiles JOIN blocks ON profiles.id=blocks.other WHERE blocks.owner=?',(uid,))]
            invisible={r[0] for r in db.execute('SELECT other FROM blocks WHERE owner=? UNION SELECT owner FROM blocks WHERE other=?',(uid,uid))}
            for post in posts:
                mid=post['id']
                img=db.execute('SELECT width,height FROM moment_images WHERE moment=?',(mid,)).fetchone()
                if img:post['image']={'width':img[0],'height':img[1]}
                post['saved']=bool(db.execute('SELECT 1 FROM bookmarks WHERE moment=? AND owner=?',(mid,uid)).fetchone())
                post['reported']=bool(db.execute('SELECT 1 FROM reports WHERE reporter=? AND moment=?',(uid,mid)).fetchone())
                post['comments']=[dict(row) for row in db.execute('SELECT c.id,c.owner,p.name,c.body,c.created FROM comments c JOIN profiles p ON p.id=c.owner WHERE c.moment=? AND (c.owner=? OR EXISTS (SELECT 1 FROM pairs WHERE accepted=1 AND lo=min(?,c.owner) AND hi=max(?,c.owner))) ORDER BY c.id DESC LIMIT 15',(mid,uid,uid,uid)) if row['owner'] not in invisible][::-1]
            return dict(me=me,people=people,posts=posts,blocked=blocked)

