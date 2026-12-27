import asyncio,hashlib,secrets,socket,sqlite3,tempfile,time,unittest
from pathlib import Path
from contextlib import closing
from aiohttp import ClientSession,CookieJar,web,WSMsgType
from unittest.mock import patch
import sys
sys.path.insert(0,str(Path(__file__).resolve().parents[1]))
from live150_core import create_app
from realtime270 import Hub,position
from social66 import Social,ACTIONS
from insights66 import Insights66
from catalog import Invalid
BASE=Path(__file__).resolve().parents[1]
async def expect(ws,kind,predicate=lambda data:True,timeout=4):
 async def receive():
  while True:
   pkt=await ws.receive()
   assert pkt.type==WSMsgType.TEXT,(kind,pkt.type,pkt.data)
   obj=pkt.json()
   if obj.get('type')==kind and predicate(obj):return obj
 return await asyncio.wait_for(receive(),timeout)
async def no_message(ws,kind,text,secs=.35):
 try:await expect(ws,kind,lambda m:m.get('text')==text,secs)
 except asyncio.TimeoutError:return
 raise AssertionError(('unexpected',kind,text))
async def main():
 for ride in (0,1,2):assert position(['yard',1,0,2,0,False,ride,0])[6:]==[ride,0]
 for model in range(6):
  assert position(['yard',1,0,2,0,False,3,0,4,model])[8:]==[4,model]
 assert position(['yard',1,0,2,0,False,3,0,4])[8:]==[4,0]
 for row in [['yard',1,0,2,0,False,3,0,5,0],['yard',1,0,2,0,False,3,0,4,6],['yard',float('nan'),0,2,0,False],['yard',1,0,2,0,False,1,0,0]]:
  try:position(row)
  except Invalid:continue
  raise AssertionError(row)
 with tempfile.TemporaryDirectory(prefix='qingli66-test-') as tmp:
  folder=Path(tmp)
  with socket.socket() as s:s.bind(('127.0.0.1',0));port=s.getsockname()[1]
  origin=f'http://127.0.0.1:{port}'
  key=secrets.token_urlsafe(32)
  with patch('members.mailer_from_env',return_value=None):
   app=create_app(folder,origin,console_key=key,bundle=BASE/'tools'/'v300.zip',hub_class=Hub,social_class=Social,actions=ACTIONS,insights_class=Insights66)
  runner=web.AppRunner(app,access_log=None);await runner.setup();await web.TCPSite(runner,'127.0.0.1',port).start()
  tokens=[secrets.token_urlsafe(32) for _ in range(34)]
  with closing(sqlite3.connect(folder/'campus.sqlite3')) as db,db:
   for i,token in enumerate(tokens,1):
    db.execute('INSERT INTO members VALUES(?,?,?,?,?)',(i,f'demo{i}@example.test',b'0',b'1',int(time.time())))
    db.execute('INSERT INTO logins VALUES(?,?,?)',(hashlib.sha256(token.encode()).digest(),i,int(time.time())+3600))
    db.execute('INSERT INTO profiles(id,name,icon) VALUES(?,?,?)',(i,f'Test {i}',i%8))
   db.execute('INSERT INTO pairs(lo,hi,sender,accepted) VALUES(1,2,1,1)')
  headers=lambda n:{'Cookie':'qhit_live='+tokens[n-1],'Origin':origin}
  sockets=[]
  try:
   async with ClientSession() as client:
    async def ws(n,room='alpha'):
     w=await client.ws_connect(origin+'/api/live?room='+room,headers=headers(n));sockets.append(w);return w
    async def enter(n,room='alpha'):
     w=await ws(n,room);hello=await expect(w,'hello');assert hello['id']==n and hello['room']==room;return w
    async with client.get(origin+'/') as res:assert res.status==200 and 'V300' in await res.text()
    async with client.get(origin+'/campus-sw.js') as res:assert res.status==404
    async with client.post(origin+'/api/outfit',headers=headers(1),json=dict(role=0,face=3,mood=1,tone=0,hair=0,top=0,coat=13,pants=0,bag=0,hat=0,specs=0)) as res:assert res.status==200,await res.text()
    a,b,c,d=await asyncio.gather(enter(1),enter(2),enter(3,'beta'),enter(4))
    await a.send_json({'type':'move','at':['yard',0,0,0,0,False,3,0,4,5]})
    await b.send_json({'type':'move','at':['yard',1,0,1,0,False]})
    await c.send_json({'type':'move','at':['yard',1,0,1,0,False]})
    await d.send_json({'type':'move','at':['yard',100,0,100,0,False]})
    result=await expect(b,'peers',lambda m:any(p['id']==1 for p in m['people']))
    assert [p['at'][8:] for p in result['people'] if p['id']==1]==[[4,5]]
    state=await expect(c,'peers');assert state['total']==1 and not state['people']
    await a.close()
    a=await ws(1);hello=await expect(a,'hello')
    await a.send_json({'type':'move','at':['yard',0,0,0,0,False]})
    msg=dict(type='say',nonce='a'*32,epoch=hello['epoch'],scope='friend',to=2,meet='p22',text='在图书馆见')
    await a.send_json(msg)
    assert not (await expect(a,'receipt'))['duplicate']
    assert (await expect(b,'say'))['meet']=='p22'
    await a.send_json({**msg,'nonce':'d'*32})
    error=await expect(a,'error')
    assert error['nonce']=='d'*32 and '太快' in error['text']
    await a.close()
    a=await enter(1)
    await a.send_json({'type':'move','at':['yard',0,0,0,0,False]})
    await a.send_json(msg)
    assert (await expect(a,'receipt'))['duplicate']
    await asyncio.gather(*(no_message(peer,'say',msg['text']) for peer in [b,c,d]))
    await a.send_json({**msg,'nonce':'b'*32,'meet':'p34'})
    assert (await expect(a,'error'))['nonce']=='b'*32
    await a.send_json({**msg,'nonce':'c'*32,'epoch':'old'})
    assert (await expect(a,'error'))['nonce']=='c'*32
    print('PASS: repeated message suppressed after reconnect, invalid campus destination and old epoch rejected')
    await a.send_json({'type':'say','text':'NEAR','scope':'nearby'})
    await expect(b,'say',lambda m:m['text']=='NEAR')
    await asyncio.gather(no_message(c,'say','NEAR'),no_message(d,'say','NEAR'))
    await asyncio.sleep(.7)
    await a.send_json({'type':'say','text':'ROOM','scope':'room'})
    await expect(b,'say',lambda m:m['text']=='ROOM');await expect(d,'say',lambda m:m['text']=='ROOM')
    await no_message(c,'say','ROOM');await asyncio.sleep(.7)
    await a.send_json({'type':'say','text':'PRIVATE','scope':'friend','to':2})
    await expect(b,'say',lambda m:m['text']=='PRIVATE')
    await asyncio.gather(no_message(c,'say','PRIVATE'),no_message(d,'say','PRIVATE'))
    await asyncio.sleep(.7)
    await a.send_json({'type':'say','text':'DENIED','scope':'friend','to':4})
    await expect(a,'error',lambda m:'好友' in m['text'])
    await no_message(d,'say','DENIED')
    extras=await asyncio.gather(*(enter(i) for i in range(5,32)))
    assert len(extras)==27 and app['online_count']()==31
    overflow=await ws(32);close=await asyncio.wait_for(overflow.receive(),3);assert close.type==WSMsgType.CLOSE and close.data==4013,close.data
    e=await enter(33,'beta')
    duplicate=await ws(1,'beta');close=await asyncio.wait_for(duplicate.receive(),3);assert close.type==WSMsgType.CLOSE and close.data==4009
    for x in extras:
     await x.send_json({'type':'move','at':['yard',2,0,2,0,False]})
    state=await expect(b,'peers',lambda m:m['total']==30 and len(m['people'])==28)
    assert all(p['id'] not in (3,4,33) for p in state['people'])
    assert 'email' not in str(state) and 'token' not in str(state)
    async def post(n,action,payload):
     async with client.post(origin+'/api/'+action,headers=headers(n),json=payload) as res:
      return res.status,await res.json()
    status,feed=await post(1,'publish-post',{'body':'A campus update'});assert status==200
    mid=feed['posts'][0]['id']
    assert (await post(2,'comment',{'id':mid,'body':'Nice!'}))[0]==200
    assert (await post(2,'bookmark',{'id':mid}))[1]['posts'][0]['saved']
    assert (await post(4,'comment',{'id':mid,'body':'Forbidden'}))[0]==403
    assert (await post(2,'report-post',{'id':mid,'reason':'Test review'}))[0]==200
    async with client.get(origin+'/api/insights') as res:assert res.status==403
    admin={'Origin':origin,'X-Console-Key':key}
    async with client.get(origin+'/api/insights',headers=admin) as res:
     result=await res.json();assert len(result['reports'])==1;rid=result['reports'][0]['id']
    async with client.post(origin+'/api/insights',headers=admin,json={'action':'remove-post','id':rid}) as res:
     result=await res.json();assert res.status==200 and result['reports'][0]['state']=='removed'
    async with client.get(origin+'/api/social',headers=headers(2)) as res:assert not (await res.json())['posts']
    status,blocked=await post(1,'block',{'id':2});assert status==200 and blocked['blocked'][0]['id']==2
    assert (await post(2,'request',{'id':1}))[0]==403
    await expect(b,'peers',lambda m:not any(p['id']==1 for p in m['people']))
    await a.send_json({'type':'say','text':'BLOCKED','scope':'room'})
    await no_message(b,'say','BLOCKED')
    assert (await post(1,'unblock',{'id':2}))[0]==200
    assert (await post(2,'request',{'id':1}))[0]==200
    async with ClientSession(cookie_jar=CookieJar(unsafe=True)) as auth:
     creds={'email':'registered@example.test','password':'not-a-real-secret-66'}
     async with auth.post(origin+'/api/register',headers={'Origin':origin},json=creds) as res:
      assert res.status==200 and res.cookies['qhit_live']['httponly'] and res.cookies['qhit_live']['samesite']=='Strict'
     async with auth.get(origin+'/api/me') as res:assert (await res.json())['email']==creds['email']
     async with auth.post(origin+'/api/archive',headers={'Origin':origin},json={'visited':['p29'],'books':[]}) as res:assert res.status==200
     async with auth.post(origin+'/api/logout',headers={'Origin':origin},json={}) as res:assert res.status==200
     async with auth.post(origin+'/api/login',headers={'Origin':origin},json={**creds,'password':'wrong-secret-66'}) as res:assert res.status==401
     async with auth.post(origin+'/api/login',headers={'Origin':origin},json=creds) as res:assert res.status==200
     async with auth.get(origin+'/api/social') as res:assert (await res.json())['me']['archive']['visited']==['p29']
     async with auth.post(origin+'/api/logout',headers={'Origin':'http://untrusted.invalid'},json={}) as res:assert res.status==403
    print('PASS: real local account registration/login/logout, invalid password, persistent archive, CSRF origin guard')
    print('PASS: social comments, bookmarks, report access control, moderation removal, blocking and unblocking')
    print('PASS: vehicle payload validation, wardrobe face and coat, isolated rooms, nearby/world/friend channels, unauthorized friend chat, 30-player capacity and duplicate session handling; 32 simultaneous authenticated sockets')
    for w in sockets:await w.close()
  finally:await runner.cleanup()
if __name__=='__main__':asyncio.run(main())


