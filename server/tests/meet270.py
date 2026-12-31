from pathlib import Path
from contextlib import closing
import asyncio,hashlib,secrets,socket,sqlite3,tempfile,time,io
from PIL import Image
from aiohttp import ClientSession,web
from playwright.async_api import async_playwright
import sys,os
sys.path.insert(0,str(Path(__file__).resolve().parents[1]))
from live150_core import create_app
from realtime270 import Hub,Peer
from social66 import Social,ACTIONS
BASE=Path(__file__).resolve().parents[1]
async def main():
 with tempfile.TemporaryDirectory(prefix='qingli270-') as tmp:
  with socket.socket() as s:s.bind(('127.0.0.1',0));port=s.getsockname()[1]
  base=f'http://127.0.0.1:{port}'
  folder=Path(tmp)
  app=create_app(folder,base,bundle=BASE/'tools/v300.zip',hub_class=Hub,social_class=Social,actions=ACTIONS,request_limit=3000000)
  runner=web.AppRunner(app,access_log=None);await runner.setup();await web.TCPSite(runner,'127.0.0.1',port).start()
  tokens=[secrets.token_urlsafe(32) for _ in range(2)]
  with closing(sqlite3.connect(folder/'campus.sqlite3')) as db,db:
   for i,t in enumerate(tokens,1):
    db.execute('INSERT INTO members VALUES(?,?,?,?,?)',(i,f'browser{i}@example.test',b'0',b'1',int(time.time())))
    db.execute('INSERT INTO logins VALUES(?,?,?)',(hashlib.sha256(t.encode()).digest(),i,int(time.time())+3600))
    db.execute('INSERT INTO profiles(id,name,icon) VALUES(?,?,?)',(i,f'Browser {i}',i))
   db.execute('INSERT INTO pairs(lo,hi,sender,accepted) VALUES(1,2,1,1)')
  try:
   async with async_playwright() as pw,ClientSession() as client:
    browser=await pw.chromium.launch(channel=os.getenv('CAMPUS_BROWSER') or None,args=['--enable-unsafe-swiftshader','--no-proxy-server'])
    errors=[];d=BASE/'work/v300';d.mkdir(exist_ok=True,parents=True)
    async def member(i,w):
     software=os.getenv('CAMPUS_SOFTWARE_RENDERING')=='1'
     ctx=await browser.new_context(device_scale_factor=0.5 if software else 1,viewport={'width':w,'height':810},has_touch=i==1)
     await ctx.add_cookies([dict(name='qhit_live',value=tokens[i],domain='127.0.0.1',path='/api',httpOnly=True,sameSite='Strict')])
     p=await ctx.new_page();p.set_default_timeout(90000 if software else 35000)
     p.on('pageerror',lambda err:(print('PAGE ERROR',str(err)),errors.append(str(err))))
     p.on('console',lambda m:print('console',i,m.text[:125]) if m.type=='error' else None)
     await p.goto(base+'/explore.html?place=p29&live=1&room=peaks&save=1',timeout=90000)
     await p.wait_for_selector('#liveBadge.on',state='attached',timeout=45000)
     await p.wait_for_selector('#sayForm button:enabled',state='attached',timeout=60000)
     print('member',i,'ready')
     return p
    async def speak(p,text):
     await p.fill('#sayInput',text)
     await p.click('#sayForm button')
     await p.locator('#chatLog .mine').filter(has_text=text).first.wait_for()
     assert await p.input_value('#sayInput')==''
    a,b=await asyncio.gather(member(0,1100),member(1,390))
    try:
     await b.locator('#nearbyList .nearChip').first.wait_for(timeout=18000)
     await a.fill('#sayInput','附近草稿')
     await a.select_option('#chatChannel','room')
     assert await a.input_value('#sayInput')==''
     await a.fill('#sayInput','全房间草稿')
     for p,uid in ((a,2),(b,1)):
      await p.select_option('#chatChannel','friend')
      assert await p.is_disabled('#sayInput')
      await p.select_option('#friendTarget',str(uid))
      assert await p.input_value('#sayInput')==''
     await a.select_option('#meet270','p22')
     await speak(a,'图书馆门口见')
     await b.locator('#chatLog .smallLive').wait_for()
     await b.screenshot(path=str(d/'meet390.png'))
     await a.screenshot(path=str(d/'meet.png'))
     print('meet link ok')
     await a.select_option('#chatChannel','nearby')
     assert await a.input_value('#sayInput')=='附近草稿'
     await a.select_option('#chatChannel','room')
     assert await a.input_value('#sayInput')=='全房间草稿'
     await b.select_option('#chatChannel','room')
     assert '图书馆门口见' not in await b.inner_text('#chatLog')
     original=Peer.emit
     dropped=asyncio.Event()
     def omit_one(user,m):
      if user.info['id']==1 and m['type']=='receipt' and not dropped.is_set():
       dropped.set();return
      return original(user,m)
     Peer.emit=omit_one
     try:
      await asyncio.sleep(1.1)
      await a.fill('#sayInput','恢复后手动发送')
      await a.click('#sayForm button')
      await asyncio.wait_for(dropped.wait(),6)
      await b.get_by_text('恢复后手动发送',exact=True).wait_for()
     finally:Peer.emit=original
     await a.context.set_offline(True)
     await a.locator('#sayForm button:disabled').wait_for()
     await a.context.set_offline(False)
     await a.locator('#sayForm button:enabled').wait_for()
     assert await a.input_value('#sayInput')=='恢复后手动发送'
     assert '重试' in await a.inner_text('#sayForm')
     await speak(a,'恢复后手动发送')
     await b.get_by_text('恢复后手动发送',exact=True).wait_for()
     assert await b.get_by_text('恢复后手动发送',exact=True).count()==1
     print('reconnect after lost ack ok')
     await b.set_viewport_size({'width':320,'height':760})
     await b.screenshot(path=str(d/'room320.png'))
     assert await b.locator('#socialPanel').evaluate('(e)=>e.scrollWidth<=e.clientWidth+1')
     await b.select_option('#chatChannel','friend')
     await b.locator('#chatLog .smallLive').click()
     await b.locator('#socialPanel').wait_for(state='hidden')
     assert await b.evaluate("()=>window.campusNavigator.destination()")== 'p22'
     print('on foot routing ok')
     await a.click('#liveTabs [data-tab="3"]')
     await a.get_by_text('离开联机',exact=True).click()
     await a.locator('#joinLive').wait_for()
     await a.click('#joinLive')
     await a.wait_for_selector('#sayForm button:enabled')
     assert await a.input_value('#sayInput')==''
     assert not errors,errors
     print('PASS: two isolated contexts')
    finally:
     if errors:print(errors)
     for i,p in enumerate((a,b)):await p.screenshot(path=str(d/f'end{i}.jpg'))
     await browser.close()
  finally:await runner.cleanup()
if __name__=='__main__':asyncio.run(main())
