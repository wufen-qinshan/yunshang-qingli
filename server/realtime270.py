"""Single event-loop presence hub. No location or chat history is written to SQLite."""
import asyncio
import secrets
from collections import OrderedDict
import math
import json
import time
import re
from dataclasses import dataclass,field
from aiohttp import web,WSMsgType
from catalog import Invalid
from members import Problem,clean
from racing66 import Racing

LIMIT=30
WORLD_LIMIT=120
RADIUS=45
def nearby(a,b):
    if not a or not b or a[0]!=b[0]:return False
    return math.hypot(a[1]-b[1],a[3]-b[3])<=RADIUS

def position(msg):
    if not isinstance(msg,list) or len(msg) not in (6,8,9,10):raise Invalid('位置格式错误')
    zone,x,y,z,a,seat,*movement=msg
    if movement:
        ride,lift,*vehicle=movement
        if zone!='yard' or seat or type(ride) is not int or ride not in (0,1,2,3) or type(lift) not in (int,float) or not 0<=lift<=.8 or (ride and lift):
            raise Invalid('骑行或跳跃状态错误')
        movement=[ride,round(lift,2)]
        if ride==3:
            if len(vehicle) not in (1,2) or type(vehicle[0]) is not int or not 0<=vehicle[0]<5 or (len(vehicle)==2 and (type(vehicle[1]) is not int or not 0<=vehicle[1]<6)):
                raise Invalid('Vehicle appearance is invalid')
            movement.extend([vehicle[0],vehicle[1] if len(vehicle)==2 else 0])
        elif vehicle:raise Invalid('Unexpected vehicle appearance')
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
    room:str='campus'
    blocked:set=field(default_factory=set)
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

def visible(p,q):
    return p.info['id'] not in q.blocked and q.info['id'] not in p.blocked

class Hub:
    def __init__(self,social):
        self.social=social
        self.users={}
        self.racing=Racing()
        self.race_clock=0
        # Only opaque ids survive socket disconnects. A restart invalidates unconfirmed sends.
        self.epoch=secrets.token_hex(8)
        self.receipts=OrderedDict()

    def prune_receipts(self,now):
        while self.receipts and (len(self.receipts)>30000 or next(iter(self.receipts.values()))<now-180):
            self.receipts.popitem(last=False)

    async def connect(self,request,header):

        info=await asyncio.to_thread(self.social.identity,header)
        uid=info['id']
        blocked=await asyncio.to_thread(self.social.blocked,uid)
        room=request.query.get('room','campus')
        if not re.fullmatch(r'[A-Za-z0-9_-]{1,32}',room):raise web.HTTPBadRequest(text='Invalid room')
        ws=web.WebSocketResponse(max_msg_size=1500,heartbeat=15,compress=False)
        await ws.prepare(request)
        if uid in self.users or len(self.users)>=WORLD_LIMIT or sum(q.room==room for q in self.users.values())>=LIMIT:
            await ws.close(code=4009 if uid in self.users else 4013)
            return ws
        p=self.users[uid]=Peer(ws,info,header,room,blocked)
        sender=asyncio.create_task(p.write())
        p.emit(dict(type='hello',id=uid,room=room,epoch=self.epoch))
        try:
            async for packet in ws:
                if packet.type!=WSMsgType.TEXT:break
                try:
                    tag=None
                    m=json.loads(packet.data)
                    if not isinstance(m,dict):raise Invalid('消息错误')
                    now=time.monotonic()
                    if m.get('type')=='move':
                        if now-p.last<.052:continue
                        p.pos=position(m.get('at'));p.last=now
                        self.racing.move(p,now)
                    elif m.get('type') in ('race-open','race-join','race-start','race-leave','race-state'):
                        self.racing.command(p,m,self.users,now)
                    elif m.get('type') in ('invite-trip','accept-trip') and p.pos:
                        other=m.get('id')
                        if type(other) is not int or other==uid or not 0<other<2**53:raise Invalid('邀请对象无效')
                        friend=self.users.get(other)
                        if not friend or friend.room!=p.room or not visible(p,friend) or not await asyncio.to_thread(self.social.friends,uid,other):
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
                        if now-p.last_gesture<.8 or p.pos[5] or (len(p.pos)>=8 and (p.pos[6] or p.pos[7])):continue
                        p.last_gesture=now
                        for q in self.users.values():
                            if p is not q and p.room==q.room and visible(p,q) and nearby(p.pos,q.pos):
                                q.emit(dict(type='gesture',zone=p.pos[0],id=uid,name=name))
                    elif m.get('type')=='say':
                        if 'nonce' in m:
                            if not isinstance(m['nonce'],str) or not re.fullmatch('[0-9a-f]{32}',m['nonce']):
                                raise Invalid('消息编号格式不正确')
                            tag=m['nonce']
                            if m.get('epoch')!=self.epoch:raise Invalid('服务已重启，请确认消息后再发')
                            self.prune_receipts(now)
                            key=(uid,room,tag)
                            if key in self.receipts:
                                p.emit(dict(type='receipt',nonce=tag,duplicate=True))
                                continue
                        if not p.pos:raise Invalid('请等角色进入场景后重试')
                        if now-p.last_chat<1:
                            p.emit(dict(type='error',nonce=tag,text='发送太快，请稍后再试'));continue
                        place=m.get('meet')
                        if place is not None and (not isinstance(place,str) or not re.fullmatch(r'p(?:[0-2][0-9]|3[0-3])',place)):
                            raise Invalid('集合点不在校园地图内')
                        text=clean(m.get('text'),80)
                        text.encode('utf8')
                        scope=m.get('scope','nearby')
                        if scope not in ('nearby','room','friend'):raise Invalid('Invalid channel')
                        targets=[]
                        if scope=='friend':
                            other=m.get('to')
                            if type(other) is not int or other==uid:raise Invalid('Invalid recipient')
                            q=self.users.get(other)
                            if not q or q.room!=room or not visible(p,q) or not await asyncio.to_thread(self.social.friends,uid,other) or self.users.get(other) is not q:
                                raise Invalid('好友不在本房间或暂时无法接收')
                            targets=[p,q]
                        else:
                            targets=[q for q in self.users.values() if q.room==room and visible(p,q) and (scope=='room' or nearby(p.pos,q.pos))]
                        if tag is not None:
                            self.receipts[key]=time.monotonic()
                            self.prune_receipts(self.receipts[key])
                            p.emit(dict(type='receipt',nonce=tag,duplicate=False))
                        p.last_chat=now
                        for q in targets:
                            if tag is not None and q is p:continue
                            q.emit(dict(type='say',meet=place,scope=scope,room=room,zone=p.pos[0],id=uid,name=p.info['name'],icon=p.info['icon'],text=text,**({'to':other} if scope=='friend' else {})))
                    else:raise Invalid('请等角色进入场景')
                except (ValueError,RecursionError) as exc:
                    p.emit(dict(type='error',nonce=tag,text=str(exc) if isinstance(exc,Invalid) else '消息格式无效'))
        finally:
            if self.users.get(uid) is p:
                self.racing.drop(p,time.monotonic())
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
        else:
            p.info=info;p.blocked=await asyncio.to_thread(self.social.blocked,info['id'])

    async def pump(self):
        check=time.monotonic()
        while True:
            await asyncio.sleep(.125)
            now=time.monotonic()
            if now-self.race_clock>=1:
                self.race_clock=now;self.racing.tick(self.users,now)
            if now-check>=12:
                check=now
                self.prune_receipts(now)
                await asyncio.gather(*(self.refresh(p) for p in list(self.users.values())))
            for p in self.users.values():
                if now-p.last>12:p.pos=None
            for uid,p in self.users.items():
                if not p.pos:continue
                others=[dict(**q.info,at=q.pos) for n,q in self.users.items() if uid!=n and q.room==p.room and visible(p,q) and nearby(q.pos,p.pos)]
                state=dict(type='peers',zone=p.pos[0],room=p.room,total=sum(q.room==p.room for q in self.users.values()),people=others)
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


