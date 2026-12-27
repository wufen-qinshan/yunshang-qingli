"""Opt-in loopback console. Aggregate request observations never include query strings or chat."""
from collections import Counter,deque
from contextlib import closing
import asyncio,hmac,time,math
from aiohttp import web
from members import Problem

PAGES={'/':'首页','/index.html':'首页','/explore.html':'角色漫游','/map.html':'三维地图','/member.html':'个人中心','/lite.html':'行程规划','/events.html':'校园活动'}
ACTIONS={'login':'登录','register':'注册','logout':'退出登录','accept':'建立好友关系','publish-post':'发布动态','join':'报名活动','understand':'本机意图识别','outfit':'同步穿搭'}
class Insights:
    def __init__(self,members,hub,key):
        self.members,self.hub,self.key=members,hub,key
        self.views=Counter()
        self.hours=Counter()
        self.latencies=deque(maxlen=200)
        self.recent=deque(maxlen=40)
        self.errors=0
        self.start=int(time.time())
    def log(self,label):
        self.recent.appendleft([int(time.time()),label])
    def record(self,path,status,duration):
        now=int(time.time())//3600
        if status>=400:
            self.errors+=1
            if status>=500:self.log('服务异常 '+str(status))
        if path in PAGES and status==200:
            self.views[PAGES[path]]+=1
            self.hours[now]+=1
            for k in list(self.hours):
                if k<now-23:del self.hours[k]
        if path.startswith('/api/') and path!='/api/live':
            self.latencies.append(duration)
            label=ACTIONS.get(path[5:])
            if label and status==200:self.log(label)
    def accounts(self):
        with closing(self.members.connect()) as db:
            total=db.execute('SELECT COUNT(*) FROM members').fetchone()[0]
            rows=db.execute("""SELECT m.id,p.name,m.created,EXISTS(SELECT 1 FROM logins l WHERE l.owner=m.id AND l.expires>?) AS signed
              FROM members m LEFT JOIN profiles p ON p.id=m.id ORDER BY signed DESC,m.id DESC LIMIT 100""",(time.time(),))
            return total,[dict(r) for r in rows]
    def revoke(self,uid):
        with closing(self.members.connect()) as db,db:
            return db.execute('DELETE FROM logins WHERE owner=?',(uid,)).rowcount
    async def handle(self,request,data):
        supplied=request.headers.get('X-Console-Key','')
        if not supplied.isascii() or not hmac.compare_digest(supplied,self.key):
            raise Problem(403,'请从本机管理脚本重新打开看板')
        if data is not None:
            uid=data.get('id')
            if data.get('action')!='revoke' or type(uid) is not int or not 0<uid<2**53:raise Problem(400,'操作无效')
            removed=await asyncio.to_thread(self.revoke,uid)
            peer=self.hub.users.get(uid)
            if peer:await peer.ws.close(code=4001)
            if removed:self.log('已注销账号 #'+str(uid)+' 的登录会话')
        total,accounts=await asyncio.to_thread(self.accounts)
        now=int(time.time())//3600
        for r in accounts:r['online']=r['id'] in self.hub.users
        times=sorted(self.latencies)
        return web.json_response(dict(start=self.start,total=total,accounts=accounts,online=len(self.hub.users),
            views=dict(self.views),hours=[[i*3600,self.hours[i]] for i in range(now-11,now+1)],
            p95=round(times[math.ceil(.95*len(times))-1],1) if times else None,
            samples=len(times),errors=self.errors,recent=list(self.recent)))

