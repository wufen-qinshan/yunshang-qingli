"""Local campus operations. All timestamps are UTC Unix seconds."""
import json
import time
from contextlib import closing
from pathlib import Path
from catalog import Conflict, Invalid
from members import Problem, clean, session_digest

SCHEMA = """
CREATE TABLE IF NOT EXISTS road_blocks (
 id INTEGER PRIMARY KEY, segment TEXT NOT NULL, reason TEXT NOT NULL,
 created INTEGER NOT NULL, expires INTEGER NOT NULL, reopened INTEGER);
CREATE INDEX IF NOT EXISTS active_blocks ON road_blocks(segment,expires) WHERE reopened IS NULL;
CREATE TABLE IF NOT EXISTS activities (
 id INTEGER PRIMARY KEY, title TEXT NOT NULL, place TEXT NOT NULL, detail TEXT NOT NULL,
 starts INTEGER NOT NULL, capacity INTEGER NOT NULL CHECK(capacity>0),
 created INTEGER NOT NULL, cancelled INTEGER, demo INTEGER NOT NULL DEFAULT 0);
CREATE TABLE IF NOT EXISTS signups (
 seq INTEGER PRIMARY KEY AUTOINCREMENT, event INTEGER NOT NULL REFERENCES activities,
 owner INTEGER NOT NULL REFERENCES members, created INTEGER NOT NULL,
 UNIQUE(event,owner));
CREATE INDEX IF NOT EXISTS wait_order ON signups(event,seq);
"""

def number(value, low=1, high=2**63-1):
    if type(value) is not int or not low <= value <= high:
        raise Invalid("数值或时间超出范围")
    return value


class Operations:
    def __init__(self, members, clock=time.time):
        self.members = members
        self.clock = clock
        lines = json.loads((Path(__file__).parent/'site/roads.json').read_text(encoding='utf8'))
        self.roads = {}
        for road, chain in lines:
            nodes = chain.split()
            for a,b in zip(nodes, nodes[1:]):
                self.roads[' '.join(sorted((a,b)))] = road
        with closing(members.connect()) as db, db:
            db.executescript(SCHEMA)
            db.execute("BEGIN IMMEDIATE")
            if not db.execute("SELECT 1 FROM activities LIMIT 1").fetchone():
                now = int(clock())
                # Sample activities are labelled in every public and admin view.
                day = (now + 28800)//86400*86400 - 28800
                samples = [
                    ('从卫星影像到三维校园','p22','沿校园中轴看影像如何变成三维场景，体验交互地图和路线规划。',1,16,30),
                    ('羽毛球双打体验课','p23','新手友好。请穿运动鞋，自备球拍，在体育馆西入口集合。',3,15,12),
                    ('前端开发结对工作坊','p19','用 JavaScript 完成一个可交互的校园地点搜索框。请自带电脑。',5,10,18)]
                for title,place,detail,days,hour,cap in samples:
                    db.execute("""INSERT INTO activities(title,place,detail,starts,capacity,created,demo)
                                  VALUES(?,?,?,?,?,?,1)""",(title,place,detail,day+days*86400+hour*3600,cap,now))

    def traffic(self, db, now):
        rows = db.execute("""SELECT id,segment,reason,expires FROM road_blocks
                       WHERE reopened IS NULL AND expires>? ORDER BY id""",(now,))
        return [dict(row,road=self.roads[row['segment']]) for row in rows if row['segment'] in self.roads]

    def board(self, db, uid, now, admin):
        # Queue order is the source of truth. A withdrawal immediately advances
        # the next member, without a second counter or a promotion race.
        rows = db.execute("""SELECT a.*,COUNT(s.seq) AS total,
                         MAX(CASE WHEN s.owner=? THEN s.seq END) AS mine
                         FROM activities a LEFT JOIN signups s ON s.event=a.id
                         GROUP BY a.id ORDER BY a.starts,a.id""",(uid,))
        items = []
        for row in rows:
            item = dict(row)
            seq = item.pop('mine')
            if not admin and not seq and (item['cancelled'] or item['starts']<=now):
                continue
            rank = 0
            if seq:
                rank = db.execute("SELECT count(*) FROM signups WHERE event=? AND seq<=?",
                                  (item['id'],seq)).fetchone()[0]
            item.update(rank=rank,confirmed=min(item['capacity'],item['total']),
                        waiting=max(0,item['total']-item['capacity']))
            items.append(item)
        result = dict(items=items, signedIn=bool(uid), now=now)
        if admin:
            result['stats'] = dict(db.execute("""SELECT
                    (SELECT COUNT(*) FROM members) AS users,
                    (SELECT COUNT(*) FROM saved) AS favorites,
                    (SELECT COUNT(*) FROM proposals WHERE state='pending') AS pending,
                    (SELECT COUNT(*) FROM proposals WHERE state='accepted') AS published""").fetchone())
            result['blocks'] = self.traffic(db,now)
        return result

    def handle(self, action, header, data, admin):
        if action not in ('traffic','events','join','withdraw') and not admin:
            raise Problem(403,'需要本机管理员权限')
        with closing(self.members.connect()) as db, db:
            db.execute("BEGIN IMMEDIATE" if data is not None else "BEGIN")
            now = int(self.clock())
            if action == 'traffic':
                return self.traffic(db,now)
            row = db.execute("SELECT owner FROM logins WHERE digest=? AND expires>?",
                             (session_digest(header),now)).fetchone()
            uid = row[0] if row else None
            if action in ('events','operations'):
                return self.board(db,uid,now,action=='operations')
            if action == 'block':
                key = clean(data.get('segment'),40)
                if key not in self.roads:
                    raise Invalid('请选择现有路段')
                reason = clean(data.get('reason'),50)
                expires = now + 60*number(data.get('minutes'),1,10080)
                active = db.execute("""SELECT 1 FROM road_blocks WHERE segment=? AND reopened IS NULL
                                    AND expires>?""",(key,now)).fetchone()
                if active:
                    raise Conflict('该路段已封闭，请刷新列表')
                bid = db.execute("INSERT INTO road_blocks(segment,reason,created,expires) VALUES(?,?,?,?)",
                                 (key,reason,now,expires)).lastrowid
                return dict(id=bid,expires=expires)
            if action == 'reopen':
                changed = db.execute("""UPDATE road_blocks SET reopened=? WHERE id=? AND reopened IS NULL
                                     AND expires>?""",(now,number(data.get('id')),now))
                if not changed.rowcount:
                    raise Conflict('该封闭记录已失效，请刷新列表')
                return dict(ok=True)
            if action == 'publish':
                place = clean(data.get('place'),8)
                if place not in self.members.catalog.original:
                    raise Invalid('未知场地')
                title = clean(data.get('title'),32)
                detail = clean(data.get('detail'),160)
                starts = number(data.get('starts'),now+1,now+366*86400)
                capacity = number(data.get('capacity'),1,5000)
                if db.execute("""SELECT 1 FROM activities WHERE title=? AND place=? AND starts=?
                              AND cancelled IS NULL""",(title,place,starts)).fetchone():
                    raise Conflict('同场地同时间已有这项活动')
                eid = db.execute("""INSERT INTO activities(title,place,detail,starts,capacity,created)
                                 VALUES(?,?,?,?,?,?)""",(title,place,detail,starts,capacity,now)).lastrowid
                return dict(id=eid)
            if not uid and action in ('join','withdraw'):
                raise Problem(401,'请先登录')
            eid = number(data.get('id'))
            event = db.execute("SELECT * FROM activities WHERE id=?",(eid,)).fetchone()
            if not event:
                raise Problem(404,'活动不存在')
            if event['cancelled'] or event['starts']<=now:
                raise Conflict('活动已取消或已开始')
            if action == 'cancel-event':
                db.execute("UPDATE activities SET cancelled=? WHERE id=?",(now,eid))
            elif action == 'join':
                db.execute("INSERT OR IGNORE INTO signups(event,owner,created) VALUES(?,?,?)",(eid,uid,now))
            elif action == 'withdraw':
                db.execute("DELETE FROM signups WHERE event=? AND owner=?",(eid,uid))
            else:
                raise Problem(404,'未知操作')
            return dict(ok=True)

