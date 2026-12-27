"""Single event-loop presence hub. No location or chat history is written to SQLite."""
import asyncio
import math
import json
import time
from dataclasses import dataclass,field
from aiohttp import web,WSMsgType
from catalog import Invalid
from members import Problem,clean

LIMIT=30
RADIUS=45
def nearby(a,b):
    if not a or not b or a[0]!=b[0]:return False
    return math.hypot(a[1]-b[1],a[3]-b[3])<=RADIUS

def position(msg):
    if not isinstance(msg,list) or len(msg) not in (6,8):raise Invalid('位置格式错误')
    zone,x,y,z,a,seat,*movement=msg
    if movement:
        ride,lift=movement
        if zone!='yard' or seat or type(ride) is not int or ride not in (0,1,2) or type(lift) not in (int,float) or not 0<=lift<=.8 or (ride and lift):
            raise Invalid('骑行或跳跃状态错误')
        movement=[ride,round(lift,2)]
    if not isinstance(zone,str) or len(zone)>45 or not zone.isascii() or not all(c.isalnum() or c in ':-' for c in zone):
        raise Invalid('区域错误')
    if not zone or type(seat) is not bool:raise Invalid('动作错误')
    bound=750 if zone=='yard' else 10
    for v,limit in zip((x,y,z,a),(bound,30,bound,7)):
        if type(v) not in (int,float) or not -limit<=v<=limit:raise Invalid('位置越界')
    return [zone,round(x,2),round(y,2),round(z,2),round(a,2),seat,*movement]

@dataclass
class Peer:
    ws:object
    info:dict
    header:str
    queue:asyncio.Queue=field(default_factory=lambda:asyncio.Queue(24))
    pos:list|None=None
    last:float=0
    last_chat:float=0
    last_gesture:float=-10
    last_invite:float=-20
    invitations:dict=field(default_factory=dict)
    snapshot:object=None
    def emit(self,obj):
        if self.ws.closed:return
        try:self.queue.put_nowait(obj)
        except asyncio.QueueFull:asyncio.create_task(self.ws.close(code=1013))
    async def write(self):
        while True:
            data=await self.queue.get()
            await self.ws.send_str(json.dumps(data,separators=(',',':'),ensure_ascii=False))

class Hub:
    def __init__(self,social):
        self.social=social
        self.users={}

    async def connect(self,request,header):

        info=await asyncio.to_thread(self.social.identity,header)
        uid=info['id']
        ws=web.WebSocketResponse(max_msg_size=1500,heartbeat=15,compress=False)
        await ws.prepare(request)
        if uid in self.users or len(self.users)>=LIMIT:
            await ws.close(code=4009 if uid in self.users else 4013)
            return ws
        p=self.users[uid]=Peer(ws,info,header)
        sender=asyncio.create_task(p.write())
        p.emit(dict(type='hello',id=uid))
        try:
            async for packet in ws:
                if packet.type!=WSMsgType.TEXT:break
                try:
                    m=json.loads(packet.data)
                    if not isinstance(m,dict):raise Invalid('消息错误')
                    now=time.monotonic()
                    if m.get('type')=='move':
                        if now-p.last<.052:continue
                        p.pos=position(m.get('at'));p.last=now
                    elif m.get('type') in ('invite-trip','accept-trip') and p.pos:
                        other=m.get('id')
                        if type(other) is not int or other==uid or not 0<other<2**53:raise Invalid('邀请对象无效')
                        friend=self.users.get(other)
                        if not friend or not await asyncio.to_thread(self.social.friends,uid,other):
                            raise Invalid('请确认对方在线且仍是好友')
                        if self.users.get(other) is not friend:raise Invalid('对方已离线')
                        if m['type']=='invite-trip':
                            if now-p.last_invite<5:raise Invalid('请稍后再邀请')
                            to=m.get('to')
                            if not isinstance(to,str) or to not in {f'p{i:02}' for i in range(34)}:raise Invalid('目的地无效')
                            p.last_invite=now
                            friend.invitations[uid]=(to,now+90)
                            friend.emit(dict(type='invite-trip',id=uid,name=p.info['name'],to=to))
                            p.emit(dict(type='trip-sent'))
                        else:
                            item=p.invitations.pop(other,None)
                            if not item or item[1]<now or item[0]!=m.get('to'):raise Invalid('邀请已失效')
                            if p.pos[0]!='yard':raise Invalid('请先出楼')
                            p.emit(dict(type='start-trip',to=item[0]))
                            friend.emit(dict(type='trip-joined',name=p.info['name']))
                    elif m.get('type')=='gesture' and p.pos:
                        name=m.get('name')
                        if name not in ('wave','cheer','open','bow'):raise Invalid('动作无效')
                        if now-p.last_gesture<.8 or p.pos[-1]:continue
                        p.last_gesture=now
                        for q in self.users.values():
                            if p is not q and nearby(p.pos,q.pos):
                                q.emit(dict(type='gesture',zone=p.pos[0],id=uid,name=name))
                    elif m.get('type')=='say' and p.pos:
                        if now-p.last_chat<1:
                            p.emit(dict(type='error',text='发送太快，请稍后再试'));continue
                        text=clean(m.get('text'),80)
                        text.encode('utf8')
                        p.last_chat=now
                        for q in self.users.values():
                            if nearby(p.pos,q.pos):
                                q.emit(dict(type='say',zone=p.pos[0],id=uid,name=p.info['name'],icon=p.info['icon'],text=text))
                    else:raise Invalid('请等角色进入场景')
                except (ValueError,RecursionError) as exc:
                    p.emit(dict(type='error',text=str(exc) if isinstance(exc,Invalid) else '消息格式无效'))
        finally:
            if self.users.get(uid) is p:
                del self.users[uid]
                for peer in self.users.values():peer.invitations.pop(uid,None)
            sender.cancel()
            await asyncio.gather(sender,return_exceptions=True)
        return ws

    async def refresh(self,p):
        try:info=await asyncio.to_thread(self.social.identity,p.header)
        except Problem:info=None
        if not info or info['id']!=p.info['id']:
            await p.ws.close(code=4001)
        else:p.info=info

    async def pump(self):
        check=time.monotonic()
        while True:
            await asyncio.sleep(.125)
            now=time.monotonic()
            if now-check>=12:
                check=now
                await asyncio.gather(*(self.refresh(p) for p in list(self.users.values())))
            for p in self.users.values():
                if now-p.last>12:p.pos=None
            for uid,p in self.users.items():
                if not p.pos:continue
                others=[dict(**q.info,at=q.pos) for n,q in self.users.items() if uid!=n and nearby(q.pos,p.pos)]
                state=dict(type='peers',zone=p.pos[0],total=len(self.users),people=others)
                if state!=p.snapshot:
                    p.emit(state);p.snapshot=state
    async def run(self,app):
        task=asyncio.create_task(self.pump())
        try:yield
        finally:
            task.cancel()
            await asyncio.gather(task,return_exceptions=True)
    async def shutdown(self,app):
        await asyncio.gather(*(p.ws.close(code=1001) for p in list(self.users.values())))


