"""Room race state. Server clock, ordered checkpoints, basic telemetry sanity checks."""
from dataclasses import dataclass,field
import math,time
from catalog import Invalid
GATES = [(-21.59, 387.22), (324.543, 400.274), (379.524, 325.969), (410.816, -118.052), (338.399, -167.032), (-106.982, -181.79), (-158.956, -103.637), (-185.391, 339.454), (-118.531, 383.84), (-21.59, 387.22)]
def coordinates(pos):
    if not pos or pos[0]!='yard' or len(pos)<9 or pos[6]!=3:return None
    return (pos[1],pos[3])
@dataclass
class Runner:
    uid:int
    name:str
    gate:int=1
    finished:float|None=None
    dnf:bool=False
    last:tuple|None=None
    seen:float=0
@dataclass
class Race:
    host:int
    racers:dict=field(default_factory=dict)
    start:float=0
    phase:str='waiting'
    updated:float=0
    def status(self,now):
        remaining=max(0,self.start-now) if self.start else 0
        rows=sorted(self.racers.values(),key=lambda r:(r.dnf,r.finished is None,r.finished if r.finished is not None else -r.gate,r.uid))
        return dict(type='race-state',phase=('countdown' if self.phase=='running' and remaining else self.phase),countdown=round(remaining,1),host=self.host,gates=len(GATES)-1,gateStart=GATES[0],racers=[dict(id=r.uid,name=r.name,gate=r.gate-1,time=r.finished,dnf=r.dnf,next=GATES[min(r.gate,len(GATES)-1)]) for r in rows])
class Racing:
    def __init__(self):self.rooms={}
    def command(self,p,m,users,now):
        uid=p.info['id'];room=p.room;kind=m['type'];race=self.rooms.get(room)
        if kind=='race-open':
            if race and race.phase!='finished':raise Invalid('Room already has an open race')
            race=self.rooms[room]=Race(uid,updated=now);race.racers[uid]=Runner(uid,p.info['name'])
        elif kind=='race-state':
            if race:p.emit(self.for_peer(race,p,now))
            return
        elif race is None:raise Invalid('No active race in this room')
        elif kind=='race-join':
            if race.phase!='waiting' or len(race.racers)>=12:raise Invalid('Race is closed or full')
            if any(r in p.blocked for r in race.racers):raise Invalid('A blocked account is in this race')
            race.racers.setdefault(uid,Runner(uid,p.info['name']))
        elif kind=='race-leave':
            self.drop(p,now);return
        elif kind=='race-start':
            if race.host!=uid or race.phase!='waiting' or len(race.racers)<2:raise Invalid('Host needs at least two racers')
            for rider in race.racers.values():
                peer=users.get(rider.uid);xy=coordinates(peer.pos) if peer and peer.room==room else None
                if not xy or math.dist(xy,GATES[0])>13:raise Invalid('All racers must drive within 13m of the starting gate')
                rider.last=xy;rider.seen=now
            race.start=now+4;race.phase='running'
        else:raise Invalid('Unknown race command')
        race.updated=now;self.broadcast(room,race,users,now)
    def for_peer(self,race,peer,now):
        state=race.status(now);state['racers']=[r for r in state['racers'] if r['id'] not in peer.blocked];return state
    def broadcast(self,room,race,users,now):
        for peer in users.values():
            if peer.room==room:peer.emit(self.for_peer(race,peer,now))
    def drop(self,p,now):
        room=p.room;race=self.rooms.get(room)
        if not race:return
        uid=p.info['id'];rider=race.racers.get(uid)
        if not rider:return
        if race.phase=='waiting':
            del race.racers[uid]
            if not race.racers:self.rooms.pop(room,None);return
            if race.host==uid:race.host=next(iter(race.racers))
        elif not rider.finished:rider.dnf=True
        race.updated=now
    def move(self,p,now):
        race=self.rooms.get(p.room)
        if not race or race.phase!='running':return
        r=race.racers.get(p.info['id'])
        if not r or r.finished is not None or r.dnf:return
        xy=coordinates(p.pos)
        if not xy:
            r.dnf=True;return
        if now<race.start:
            if math.dist(xy,GATES[0])>15:r.dnf=True
            r.last=xy;r.seen=now;return
        if r.last:
            dt=max(.05,now-max(r.seen,race.start))
            if dt>6 or math.dist(xy,r.last)>min(45*dt+4,170):
                r.dnf=True;return
        r.last=xy;r.seen=now
        if math.dist(xy,GATES[r.gate])<10:
            r.gate+=1
            if r.gate==len(GATES):r.finished=round(now-race.start,2)
    def tick(self,users,now):
        for room,race in list(self.rooms.items()):
            if race.phase=='running' and now>=race.start:
                for r in race.racers.values():
                    if r.finished is None and (now-r.seen>8 or now-race.start>1200):r.dnf=True
                if all(r.finished is not None or r.dnf for r in race.racers.values()):race.phase='finished';race.updated=now
            if race.phase=='finished' and now-race.updated>180 or race.phase=='waiting' and now-race.updated>900:
                self.rooms.pop(room,None)
                for peer in users.values():
                    if peer.room==room:peer.emit({'type':'race-state','phase':'idle','racers':[]})
                continue
            if race.phase!='finished' or now-race.updated<2:self.broadcast(room,race,users,now)
