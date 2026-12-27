import {outbox270} from './outbox270.js'
import {crowd} from './peers.js'
import {readLook} from './student.js'
import {saveLocal,readSaved,types} from './campus.js'
const $=s=>document.getElementById(s)
const icons=['🏔️','🌲','🐼','🪐','🐳','🦊','🌻','🐧']
const create=(tag,txt='',cl='')=>{
 const el=document.createElement(tag);el.textContent=txt;el.className=cl;return el
}
function button(txt,fn,cl=''){
 const b=create('button',txt,cl);b.type='button';b.onclick=fn;return b
}
const badge=button('联机（未开放）',()=>alert('公网多人后端尚未部署；请继续单人漫游。'));badge.id='liveBadge'
document.body.append(badge)
const panel=create('aside');panel.id='socialPanel';panel.hidden=true
panel.setAttribute('aria-label','联机大厅')
panel.innerHTML='<div class="liveTop"><div><small>QINGLI　/　LIVE</small><h2>联机大厅</h2></div><button id="hideLive" aria-label="收起联机面板">×</button></div><div id="connection"></div><div id="liveTabs"></div><div id="liveBody"></div><div id="liveNote" role="status" hidden></div>'
document.body.append(panel)
const body=$('liveBody'),tabs=$('liveTabs'),note=$('liveNote'),status=$('connection')
let data=null,socket,tab=0,rows=[],messages=[],total=0,enabled=false,online=false,phase='未连接',retry,backoff=750,unread=0,notice,revision=0,busy=false
const muted=new Set()
let invitation=null
const meet=create('aside')
meet.id='meet';meet.hidden=true;document.body.append(meet)
let meetTimer
function dismiss(){clearTimeout(meetTimer);meet.hidden=true;invitation=null}
function inviteGuest(m){
 if(muted.has(m.id))return
 dismiss();invitation=m
 const name=window.campusNavigator?.name(m.to)||'约定地点'
 const accept=button('一起去',()=>{
  if(!window.campusNavigator?.available()){meet.firstChild.textContent='请先出楼，再接受邀请';return}
  if(send({type:'accept-trip',id:m.id,to:m.to}))dismiss()
 },'joinTrip')
 meet.replaceChildren(create('span',m.name+' 邀你一起去'+name),accept,button('忽略',dismiss))
 meet.hidden=false;meetTimer=setTimeout(dismiss,90000)
}
const query=new URLSearchParams(location.search)
const wanted=false
const validRoom=s=>/^[A-Za-z0-9_-]{1,32}$/.test(s||'')
let roomId=validRoom(query.get('room'))?query.get('room'):'campus'
let channel='nearby',friendTarget=0
let raceState=null
const raceHud=create('aside','','raceHud66');raceHud.hidden=true;document.body.append(raceHud)
const roomSwitch=()=>{const field=$('roomInput'),id=field.value.trim();if(!validRoom(id)){show('房间号仅限字母、数字、下划线或短横线（1–32位）');return}
 if(id===roomId){$('settings270').open=false;return}
 if(outbox.hasDrafts()&&!confirm('切换房间将清空本页草稿和聊天记录。继续吗？'))return
 const url=new URL(location.href);url.searchParams.set('room',id);url.searchParams.set('live','1');location.assign(url)}

const pauseMovement=()=>{window.dispatchEvent(new Event('portalopen'))}
function show(text){
 clearTimeout(notice);note.textContent=text;note.hidden=!text
 notice=setTimeout(()=>note.hidden=true,4500)
}
function hide(){
 note.hidden=true
 panel.hidden=true
 if(panel.contains(document.activeElement))document.activeElement.blur()
}
function toggle(){
 if(!panel.hidden){hide();return}
 pauseMovement();panel.hidden=false;unread=0
 if(!enabled){welcome();return}
 if(!online)retry270()
 render();refresh()
}
$('hideLive').onclick=hide
document.addEventListener('keydown',e=>{
 if(e.key==='Escape'&&!panel.hidden&&!document.querySelector('dialog[open]')){e.preventDefault();e.stopImmediatePropagation();hide()}
},true)
document.addEventListener('click',e=>{
 if(!panel.hidden&&!e.composedPath().includes(panel)&&!e.composedPath().includes(badge)&&!e.target.closest?.('#pals27'))hide()
})
panel.onfocusin=()=>pauseMovement()
function send(payload){
 if(!online||socket?.readyState!==1)return false
 try{socket.send(JSON.stringify(payload));return true}catch{return false}
}
let paused270=false,connecting270=false,rev270=0
const outbox=outbox270({send,show,me:()=>data.me,zone:()=>world.zone,room:roomId,online:()=>online,changed:paintComposer,append:appendMessage})
function zoneChanged(zone){
 if(zone){outbox.reset(key=>key.startsWith('nearby:'));outbox.disconnect()}

 rows=[];messages=messages.filter(m=>m.scope==='room'||m.scope==='friend');unread=0;indicate()
 if(enabled&&data&&tab===0&&!panel.hidden)render()
}
const world=window.campusLive=crowd(send,zoneChanged)
function indicate(){
 badge.classList.toggle('on',online)
 badge.textContent=online?(unread?'消息 '+unread:'联机 '+total):'联机（未开放）'
 let room=world.zone==='yard'?'校园户外':types[world.zone.split(':')[2]]||'场景加载中'
 status.textContent=online?room+'　·　附近 '+rows.length+' 人　/　在线 '+total+' 人':phase
 status.classList.toggle('on',online)
}
async function api(path='social',payload,signal){
 throw Error('公网后端暂未部署');const r=await fetch('./api/'+path,payload?{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(payload)}:{signal})
 const result=await r.json()
 if(!r.ok){const e=new Error(result.error||'网络请求失败');e.status=r.status;throw e}
 return result
}
function quit(text='已离开联机'){
 rev270++;connecting270=false;channel='nearby';friendTarget=0;outbox.reset();outbox.disconnect()

 dismiss();clearTimeout(retry);enabled=false;online=false;sessionStorage.removeItem('ql.live')
 const old=socket;socket=null;old?.close();raceState=null;raceHud.hidden=true
 phase=text;data=null;rows=[];messages=[];muted.clear();unread=0;revision++
 world.clear();indicate();welcome()
}
function welcome(){
 tabs.replaceChildren()
 body.innerHTML='<div class="liveWelcome"><div class="liveScene"></div><h3>在青理，和同学碰个面</h3><p>加入后，同一区域的同学能看见你的角色、昵称和附近消息。只同步虚拟位置，不访问手机定位。</p><button class="mainLive" id="joinLive">加入联机</button><button id="soloLive">继续单人漫游</button></div>'
 $('joinLive').onclick=join;$('soloLive').onclick=hide
}
function needLogin(){
 quit('登录后可与同学一起漫游')
 const a=$('joinLive')
 a.textContent='登录或注册'
 a.onclick=()=>location.href='member.html?'+new URLSearchParams({live:location.search.slice(1)})
}
function applyLook(look){
 saveLocal('look',look)
 window.dispatchEvent(new CustomEvent('wear',{detail:look}))
}
async function join(){
 if(enabled)return
 const id=++revision
 phase='正在连接…';indicate()
 try{
  if(!(await api("me")).email){if(id===revision)needLogin();return}
  const info=await api()
  if(id!==revision)return
  data=info
  if(!data.me.outfit)data=await api('outfit',readLook())
  if(id!==revision)return
  applyLook(data.me.outfit)
  enabled=true;sessionStorage.setItem('ql.live','1');tab=0;render();connect()
 }catch(e){
  if(id!==revision)return
  if(e.status===401)needLogin()
  else{quit('暂时无法加入');show(e.message)}
 }
}
function connect(){
 if(!enabled||paused270||socket&&socket.readyState<2)return
 clearTimeout(retry)
 if(!navigator.onLine){phase='网络已断开 · 等待恢复';indicate();return}

 throw Error('公网多人后端暂未部署');const ws=socket=new WebSocket((location.protocol==='https:'?'wss://':'ws://')+location.host+'/api/live?room='+encodeURIComponent(roomId))
 ws.onmessage=e=>{
  if(socket!==ws)return
  const m=JSON.parse(e.data)
  if(m.type==='hello'){
   if(m.id!==data.me.id){quit('账号已切换，请重新加入');return}
   online=true;outbox.hello(m.epoch);total=1;backoff=750;indicate();send({type:'race-state'})
  }
  if((m.type==='receipt'||m.type==='error')&&outbox.receive(m))return
  if(m.type==='error')show(m.text)
  if(m.type==='race-state'){if(m.phase==='countdown'&&raceState?.phase!=='countdown'&&m.racers.some(r=>r.id===data?.me?.id))hide();raceState=m.phase==='idle'?null:m;renderRace();return}
  if(m.type==='invite-trip')inviteGuest(m)
  if(m.type==='trip-sent')show('邀请已发出，有效期 90 秒')
  if(m.type==='trip-joined'){show(m.name+' 已接受同行邀请');if(panel.hidden)window.campusNavigator?.notify(m.name+' 已接受同行邀请')}
  if(m.type==='start-trip'){hide();window.campusNavigator?.start(m.to)}
  if(m.zone!==world.zone&&!(m.type==='say'&&m.scope!=='nearby'&&m.room===roomId))return
  if(m.type==='peers'){
   outbox.readyForScene()
   const changed=JSON.stringify(rows.map(r=>[r.id,r.icon,r.name]))!==JSON.stringify(m.people.map(r=>[r.id,r.icon,r.name]))
   rows=m.people;total=m.total;world.sync(rows);indicate()
   if(changed&&!panel.hidden){if(tab===0)nearby();if(tab===1)friends()}
  }
  if(m.type==='gesture'&&!muted.has(m.id))world.gesture(m.id,m.name)
  if(m.type==='say')appendMessage(m)
 }
 ws.onclose=e=>{
  if(socket!==ws)return
  socket=null
  if(e.code===4001){needLogin();return}
  if(e.code===4009||e.code===4013){quit(e.code===4009?'此账号已在其他窗口联机':'当前已满 30 人，请稍后再试');return}
  lost270()
 }
}
function lost270(){
 dismiss();online=false;phase=navigator.onLine?'正在重连…':'网络已断开 · 等待恢复'
 outbox.disconnect();world.clear();rows=[];indicate();nearby()
 clearTimeout(retry)
 if(enabled&&!paused270&&navigator.onLine){
  retry=setTimeout(retry270,backoff)
  backoff=Math.min(backoff*2,12000)
 }
}
async function retry270(){
 if(!enabled||paused270||connecting270||socket&&socket.readyState<2||!navigator.onLine)return
 const revision=++rev270;connecting270=true
 const controller=new AbortController(),limit=setTimeout(()=>controller.abort(),8000)
 try{
  const info=await api('social',undefined,controller.signal)
  if(revision!==rev270)return
  if(info.me?.id!==data?.me.id){quit('账号已切换，请重新加入');return}
  forgetBlocked270(info);data=info;connect()
  if(!panel.hidden&&tab===0)render()
 }catch(e){
  if(revision!==rev270)return
  if(e.status===401||e.status===403)needLogin();else lost270()
 }finally{clearTimeout(limit);if(revision===rev270)connecting270=false}
}
function pause270(){
 if(!enabled)return
 rev270++;connecting270=false
 const old=socket;socket=null;old?.close();lost270()
}
addEventListener('offline',pause270)
addEventListener('online',retry270)
addEventListener('pagehide',()=>{paused270=true;pause270()})
addEventListener('pageshow',()=>{paused270=false;retry270()})
document.addEventListener('visibilitychange',()=>{if(!document.hidden)retry270()})
async function refresh(){
 if(!enabled||busy)return
 const id=++revision
 try{
  const next=await api()
  if(id!==revision||!enabled)return
  if(data.me.id!==next.me.id){quit('账号已切换');return}
  forgetBlocked270(next)
  const changed=JSON.stringify(next)!==JSON.stringify(data)
  data=next
  if(changed&&!panel.hidden){
   if(tab===0){
    const friends=next.people.filter(p=>p.state==='friend')
    if(friends.length+1!==$('friendTarget')?.options.length||friends.some(p=>![...$('friendTarget').options].some(o=>o.value===String(p.id)&&o.textContent===p.name)))renderChat()
   }
   tabLabels()
   if(tab===1)friends()
   if(tab===2)feed()
  }
 }catch(e){if(e.status===401)needLogin();else show('未能更新，请检查网络')}
}
setInterval(()=>{if(!document.hidden&&enabled&&!panel.hidden)refresh()},6000)
async function save(path,payload,msg){
 if(busy){show('正在保存，请稍后重试');return}
 busy=true
 const id=++revision
 try{
  const next=await api(path,payload)
  if(id!==revision)return false
  forgetBlocked270(next);data=next
  if(msg&&!panel.hidden)show(msg)
  if(path!=='outfit')render()
  return true
 }catch(e){if(e.status===401)needLogin();else show(e.message);return false}
 finally{busy=false}
}
addEventListener('wear',e=>{
 if(enabled&&data&&JSON.stringify(data.me.outfit)!==JSON.stringify(e.detail))save('outfit',e.detail,'穿搭已同步到账号')
})
function tabLabels(){
 const count=data.people.filter(p=>p.state==='inbox').length
 tabs.replaceChildren(...['聊天',count?'好友 '+count:'好友','动态','我的'].map((name,i)=>{
  const b=button(name,()=>{note.hidden=true;tab=i;render();refresh()})
  b.dataset.tab=i;b.setAttribute('aria-pressed',String(i===tab));return b
 }))
}
function render(){
 if(!data)return
 tabLabels();body.replaceChildren();body.scrollTop=0
 if(tab===0){
  unread=0;indicate()
  renderChat()
 }else if(tab===1){
  body.innerHTML='<form id="friendForm"><input id="friendId" type="number" min="1" step="1" placeholder="输入同学编号" aria-label="同学编号" required><button class="mainLive">添加</button></form><div id="friendList"></div>'
  $('friendForm').onsubmit=e=>{e.preventDefault();addFriend(Number($('friendId').value))}
  friends()
 }else if(tab===2){
  body.innerHTML='<form id="postForm" class="postComposer66"><label for="postInput">校园动态</label><textarea id="postInput" maxlength="180" placeholder="分享校园日常（最多180字）"></textarea><label for="postPhoto">添加照片（可选，2MB以内）</label><input id="postPhoto" type="file" accept="image/jpeg,image/png,image/webp"><img id="postPreview" hidden alt="将要发布的图片预览"><div id="photoStatus" role="status"></div><button class="mainLive">发布</button></form><div id="postList"></div>'
  let image=null,readId=0
  $('postPhoto').onchange=()=>{
   image=null;$('postPreview').hidden=true;$('photoStatus').textContent=''
   const file=$('postPhoto').files[0],id=++readId
   if(!file)return
   if(file.size>2000000||!['image/jpeg','image/png','image/webp'].includes(file.type)){$('photoStatus').textContent='请选择2MB以内的 JPG / PNG / WebP 图片';$('postPhoto').value='';return}
   const reader=new FileReader()
   reader.onload=()=>{if(id!==readId||!$('postPreview'))return;image=String(reader.result).split(',')[1];$('postPreview').src=String(reader.result);$('postPreview').hidden=false}
   reader.onerror=()=>{if(id===readId&&$('photoStatus'))$('photoStatus').textContent='图片读取失败，请重新选择'}
   reader.readAsDataURL(file)
  }
  $('postForm').onsubmit=e=>{
   e.preventDefault();const text=$('postInput').value.trim()
   if($('postPhoto').files.length&&!image){show('图片正在读取或无法读取');return}
   if(!text&&!image){show('请输入文字或添加照片');return}
   save('publish-post',{body:text,...(image?{photo:image}:{})},'动态已发布')
  }
  feed()
 }else profile()
}
function forgetBlocked270(next){
 const ids=new Set((next.blocked||[]).map(x=>x.id))
 messages=messages.filter(m=>!ids.has(m.id)&&!ids.has(m.to))
 const friends=new Set(next.people.filter(p=>p.state==='friend').map(p=>p.id))
 outbox.reset(key=>key.startsWith('friend:')&&!friends.has(Number(key.slice(7))))
 if(!friends.has(friendTarget))friendTarget=0
}
function draftKey(){return channel==='friend'?'friend:'+friendTarget:channel==='nearby'?'nearby:'+world.zone:'room'}
function placeName(id){return window.campusNavigator?.name(id)||''}
function paintComposer(){
 const field=$('sayInput'),area=$('delivery270'),pick=$('meet270')
 if(!field||!area||!pick||!data||tab!==0)return
 const d=outbox.select(draftKey()),waiting=!!d.waiting
 const friend=data.people.find(p=>p.id===friendTarget&&p.state==='friend')
 const missing=channel==='friend'&&!friend
 const audience=channel==='room'?'房间 '+roomId+' 的在线成员':channel==='friend'?(friend?'仅好友 '+friend.name:'请选择好友'):world.zone==='yard'?'同房间内，附近 45 米的同学':'同房间、同一室内区域附近的同学'
 const fieldTitle=missing?'先选择好友':channel==='room'?'发给全房间':channel==='friend'?'私聊 '+friend.name:'发给附近同学'
 $('audience270').textContent=audience
 if(field.value!==d.text)field.value=d.text
 field.placeholder=fieldTitle;field.setAttribute('aria-label',fieldTitle)
 field.disabled=waiting||missing
 if(pick.options.length===1&&window.campusNavigator?.places){
  for(const p of window.campusNavigator.places){
   const o=create('option',p.name);o.value=p.id;pick.append(o)
  }
 }
 pick.disabled=waiting||missing;pick.value=d.meet
 field.required=!d.meet
 const submit=$('sayForm').querySelector('button')
 submit.disabled=waiting||missing||!online||!outbox.ready
 submit.textContent=waiting?'确认中':d.error?'重试':'发送'
 area.textContent=d.error||(!online?'离线 · 草稿保留在本页':!outbox.ready?'正在进入场景…':d.meet?'附带集合点 · '+placeName(d.meet):'')
 area.hidden=!area.textContent
}
function appendMessage(m){
 if(muted.has(m.id)||data?.blocked?.some(p=>p.id===m.id))return
 messages.push(m);if(messages.length>60)messages.shift()
 if(!m.scope||m.scope==='nearby')world.bubble(m.id,m.text)
 if(!panel.hidden&&tab===0)chatLog()
 if(m.id!==data.me.id&&(panel.hidden||tab!==0||m.scope!==channel||channel==='friend'&&m.id!==friendTarget)){
  unread++;indicate()
  if(!panel.hidden)show(m.scope==='friend'?'收到好友私聊':m.scope==='room'?'收到房间消息':'收到附近消息')
 }
}
function renderChat(){
 body.innerHTML='<div class="roomControls66"><details id="settings270"><summary>房间设置</summary><form id="roomForm"><label for="roomInput">房间号</label><input id="roomInput" maxlength="32" required><button type="submit">切换</button></form><section class="racePanel66" id="racePanel66"></section></details><div class="choose270"><select id="chatChannel" aria-label="聊天频道"><option value="nearby">附近</option><option value="room">全房间</option><option value="friend">好友私聊</option></select><select id="friendTarget" aria-label="选择好友" hidden></select><select id="meet270" aria-label="附带集合点"><option value="">＋ 约地点</option></select></div></div><p id="audience270"></p><div id="nearbyList"></div><div id="chatLog" role="log" aria-live="polite"></div><p id="delivery270" role="status" hidden></p><form id="sayForm"><input id="sayInput" maxlength="80" autocomplete="off"><button class="mainLive">发送</button></form>'
 $('roomInput').value=roomId
 $('roomForm').onsubmit=e=>{e.preventDefault();roomSwitch()}
 $('settings270').querySelector('summary').textContent='房间 '+roomId+' · 设置'
 $('settings270').open=query.get('drive')==='1'
 renderRace()
 const select=$('chatChannel'),target=$('friendTarget'),field=$('sayInput'),pick=$('meet270')
 select.value=channel
 const update=()=>{
  channel=select.value;target.hidden=channel!=='friend'
  friendTarget=Number(target.value)||0
  $('nearbyList').hidden=channel!=='nearby'
  paintComposer();chatLog()
 }
 const nil=create('option','选好友');nil.value='';target.append(nil)
 for(const p of data.people.filter(p=>p.state==='friend')){
  const opt=create('option',p.name);opt.value=p.id;target.append(opt)
 }
 if(friendTarget)target.value=friendTarget
 select.onchange=update;target.onchange=update
 field.oninput=pick.onchange=()=>outbox.edit(field.value,pick.value)
 update();nearby()
 $('sayForm').onsubmit=e=>{e.preventDefault();outbox.edit(field.value,pick.value);outbox.submit(channel,friendTarget)}
}

function renderRace(){
 const panel=$('racePanel66'),state=raceState,me=state?.racers.find(r=>r.id===data?.me?.id)
 const drive=new URLSearchParams(location.search).get('drive')==='1'
 raceHud.hidden=!(me&&state&&['running','countdown','finished'].includes(state.phase))
 if(!raceHud.hidden){
   const label=state.phase==='countdown'?'准备出发 '+Math.ceil(state.countdown):state.phase==='finished'?'比赛结束':('检查点 '+me.gate+'/'+state.gates)
   raceHud.replaceChildren(create('b',me.dnf?'已退赛':me.time!=null?'完成 '+me.time+' 秒':label),create('small','环线竞速 · '+state.racers.length+' 人'))
 }
 if(!panel)return
 panel.replaceChildren(create('h3','房间竞速'))
 if(!drive){const link=create('a','进入驾驶模式 ↗','raceEnter66');link.href='explore.html?drive=1&live=1&room='+encodeURIComponent(roomId);panel.append(link);return}
 const controls=create('div','','raceActions66')
 const action=(label,type)=>button(label,()=>{if(!send({type}))show('请先连接联机房间')},'smallLive')
 if(!state||state.phase==='finished')controls.append(action('创建竞速','race-open'))
 if(state?.phase==='waiting'&&!me)controls.append(action('加入竞速','race-join'))
 if(state?.phase==='waiting'&&me){
   controls.append(action('退出','race-leave'))
   if(state.host===data.me.id)controls.append(action('开始倒计时','race-start'))
 }
 if(state?.phase==='running'&&me&&!me.dnf&&me.time==null)controls.append(action('退出比赛','race-leave'))
 panel.append(controls,create('p',state?.phase==='waiting'?'至少两人加入，开车到环线第一道起点门13米内，再由房主开始。':state?.phase==='countdown'?'倒计时：'+Math.ceil(state.countdown)+' 秒':state?.phase==='running'?'按既有环线提示依次穿过检查点，服务端统一计时。':'同房间玩家可创建校园环线竞速。','quiet'))
 if(state){
   const rows=create('div','','raceRanks66')
   state.racers.forEach((r,i)=>rows.append(create('p',(i+1)+'. '+r.name+' · '+(r.dnf?'退赛':r.time!=null?r.time+'秒':r.gate+'/'+state.gates))))
   panel.append(rows)
 }
}
const face=p=>create('span',icons[p.icon],'liveFace')
function nearby(){
 const list=$('nearbyList');if(!list)return
 list.replaceChildren()
 if(!rows.length)list.append(create('p','附近暂时没有其他同学。约好在同一地点或房间见面吧。','quiet'))
 for(const p of rows){
  const b=button(p.name,()=>{tab=1;render()},'nearChip')
  b.prepend(face(p));list.append(b)
 }
}
function chatLog(){
 const log=$('chatLog');if(!log)return
 log.replaceChildren()
 for(const m of messages){
  if(muted.has(m.id)||(m.scope||'nearby')!==channel||(channel==='friend'&&m.id!==friendTarget&&m.to!==friendTarget))continue
  const row=create('div','',m.id===data.me.id?'speech mine':'speech')
  const copy=create('div')
  copy.append(create('small',m.name+' · '+m.id),create('p',m.text))
  if(m.confirmed)copy.append(create('small','服务已接收'))
  if(m.meet&&placeName(m.meet)){
   const route=button('集合 · '+placeName(m.meet)+' →',()=>{
    const nav=window.campusNavigator
    if(!nav?.available())return show('请先离开室内再开始带路')
    if(nav.start(m.meet))hide();else show('已在附近，或暂时无法接入路线')
   },'smallLive')
   copy.append(route)
  }
  row.append(face(m),copy);log.append(row)
 }
 if(!log.childElementCount)log.append(create('p','暂时没有消息。可选集合点，发送后由同学自行开启带路。','quiet'))
 log.scrollTop=log.scrollHeight
}
function addFriend(id){save('request',{id},'申请已发送')}
function friends(){
 const list=$('friendList');if(!list)return
 list.replaceChildren(create('p','我的编号　'+data.me.id+'　·　申请需对方同意','quiet'))
 if(window.campusNavigator?.available()){
  const id=window.campusNavigator.destination()
  list.append(create('p',id?'可邀请好友同行至'+window.campusNavigator.name(id)+'，各自从脚下出发。':'先在路线总览中选择目的地，再邀请好友同行。','quiet'))
 }
 const ids=new Set(data.people.map(p=>p.id))
 const nearby=rows.filter(p=>!ids.has(p.id))
 for(const [title,items] of [['新的申请',data.people.filter(p=>p.state==='inbox')],['附近同学',nearby],['我的好友',data.people.filter(p=>p.state==='friend')],['已发送',data.people.filter(p=>p.state==='sent')]]){
  if(!items.length)continue
  list.append(create('h3',title+'　'+items.length))
  for(const p of items){
   const row=create('div','','friendRow'),copy=create('div'),isNear=rows.some(r=>r.id===p.id)
   copy.append(create('b',p.name+' · '+p.id),create('small',(isNear?'在附近　':'')+(p.bio||'')))
   row.append(face(p),copy)
   if(!p.state)row.append(button('加好友',()=>addFriend(p.id),'smallLive'))
   if(p.state==='inbox')row.append(button('同意',()=>save('accept',{id:p.id},'已成为好友'),'smallLive'))
   if(p.state==='friend'&&window.campusNavigator?.available()){
    const destination=window.campusNavigator.destination()
    if(destination)row.append(button('邀同行',()=>{
     if(confirm('邀请 '+p.name+' 同行至'+window.campusNavigator.name(destination)+'？只发送目的地。')){
      if(!send({type:'invite-trip',id:p.id,to:destination}))show('还未连接联机服务')
     }
    },'smallLive inviteTrip'))
   }
   if(p.state)row.append(button(({friend:'解除',sent:'撤回',inbox:'拒绝'})[p.state],()=>{
    if(p.state!=='friend'||confirm('解除与 '+p.name+' 的好友关系？'))save('remove-friend',{id:p.id})
   },'subLive'))
   if(isNear)row.append(button(muted.has(p.id)?'取消静音':'静音',()=>{
    if(muted.has(p.id))muted.delete(p.id);else{muted.add(p.id);world.bubble(p.id,'')}
    friends()
   },'subLive'))
   if(!data.blocked?.some(v=>v.id===p.id))row.append(button('屏蔽',()=>{if(confirm('屏蔽后将解除好友关系，双方不再显示在线位置或消息。'))save('block',{id:p.id},'已屏蔽')},'subLive'))
   list.append(row)
  }
 }
 if(data.blocked?.length){list.append(create('h3','已屏蔽'));for(const p of data.blocked){const row=create('div','','friendRow');row.append(face(p),create('b',p.name),button('解除屏蔽',()=>save('unblock',{id:p.id}),'subLive'));list.append(row)}}
 if(!data.people.length&&!nearby.length)list.append(create('p','可以通过编号发送好友申请，也可以在遇到其他同学时添加。','quiet'))
}
function feed(){
 const list=$('postList');if(!list)return
 list.replaceChildren(create('p','只有自己和好友可以看到这里的动态。','quiet'))
 for(const p of data.posts){
  const card=create('article'),line=create('div','','friendRow')
  line.append(face(p),create('b',p.name),create('small',new Date(p.created*1000).toLocaleString('zh-CN',{month:'numeric',day:'numeric',hour:'2-digit',minute:'2-digit'})))
  const foot=create('div','','postFoot')
  foot.append(button((p.liked?'♥ ':'♡ ')+p.likes,()=>save('like',{id:p.id}),'smallLive'))
  if(p.author===data.me.id)foot.append(button('删除',()=>{if(confirm('删除这条动态？'))save('erase-post',{id:p.id})},'subLive'))
  foot.append(button(p.saved?'已收藏':'收藏',()=>save('bookmark',{id:p.id}),'smallLive'))
  if(p.author!==data.me.id)foot.append(button(p.reported?'已举报':'举报',()=>{const reason=prompt('请说明举报原因（最多100字）');if(reason?.trim())save('report-post',{id:p.id,reason:reason.trim()},'举报已提交审核')},'subLive'))
  card.append(line,create('p',p.body))
  if(p.image){const img=create('img');img.className='postPhoto66';img.src='/api/post-image?id='+p.id;img.alt='校园动态照片';img.loading='lazy';img.width=p.image.width;img.height=p.image.height;card.append(img)}
  card.append(foot)
  for(const c of p.comments||[]){const comment=create('p',c.name+'：'+c.body,'quiet');card.append(comment)}
  const form=create('form'),input=create('input');input.maxLength=100;input.placeholder='写评论';input.required=true;form.append(input,button('评论',()=>{if(input.value.trim())save('comment',{id:p.id,body:input.value.trim()},'评论已发布')},'smallLive'));form.onsubmit=e=>{e.preventDefault();if(input.value.trim())save('comment',{id:p.id,body:input.value.trim()},'评论已发布')};card.append(form);list.append(card)
 }
 if(!data.posts.length)list.append(create('p','还没有动态，发条消息和好友打个招呼吧。','quiet'))
}
const keys=['visited','books',...Array.from({length:6},(_,i)=>'decor.p0'+i)]
function profile(){
 const p=data.me
 let icon=p.icon
 body.innerHTML='<form id="profileForm"><h3>我的资料　·　编号 '+p.id+'</h3><div id="icons"></div><input id="nickname" aria-label="昵称" placeholder="昵称" maxlength="14" required><input id="bio" aria-label="个性签名" placeholder="个性签名（仅好友可见）" maxlength="60"><button class="mainLive">保存资料</button></form>'
 const draw=()=>$('icons').replaceChildren(...icons.map((symbol,i)=>{
  const b=button(symbol,()=>{icon=i;draw()})
  b.setAttribute('aria-pressed',String(icon===i));b.setAttribute('aria-label','头像 '+(i+1));return b
 }))
 draw();$('nickname').value=p.name;$('bio').value=p.bio
 $('profileForm').onsubmit=e=>{e.preventDefault();save('profile',{name:$('nickname').value,bio:$('bio').value,icon},'资料已更新')}
 const line=create('div','','postFoot')
 line.append(button('备份进度',()=>{
  if(p.saved_at&&!confirm('用本机进度覆盖账号存档？'))return
  save('archive',Object.fromEntries(keys.map(k=>[k,readSaved(k,null)]).filter(([,v])=>v!=null)),'已保存到联机服务器')
 },'smallLive'))
 if(p.archive)line.append(button('恢复存档',()=>{
  if(!confirm('用账号存档替换本机的足迹、书架和寝室布置？'))return
  for(const key of keys){if(key in p.archive)saveLocal(key,p.archive[key]);else localStorage.removeItem('qingli.'+key)}
  location.reload()
 },'smallLive'))
 body.append(create('h3','账号存档'),create('p','穿搭自动同步。足迹、书架和寝室布置可手动备份。'+(p.saved_at?' 最近一次 '+new Date(p.saved_at*1000).toLocaleString():' 暂无备份。'),'quiet'),line)
 const more=create('div','','postFoot')
 more.append(button('离开联机',()=>quit(),'subLive'),button('退出账号',async()=>{
  try{await api('logout',{});quit('已退出账号')}catch(e){show(e.message)}
 },'subLive'))
 body.append(more)
}
indicate();welcome()
if(false){
 if(wanted){panel.hidden=false;pauseMovement();const url=new URL(location.href);url.searchParams.delete('live');history.replaceState(null,'',url)}
 join()
}

