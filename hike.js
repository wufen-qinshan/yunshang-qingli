// No signaling, STUN or external requests until the visitor chooses to connect.
const bar=document.querySelector('.travelTools')
const op=document.createElement('button')
op.id='companions';op.textContent='同行';op.setAttribute('aria-haspopup','dialog')
bar.append(op)
const panel=document.createElement('dialog')
panel.id='hike';panel.setAttribute('aria-labelledby','hikeTitle')
panel.innerHTML=`<header><h2 id="hikeTitle">浏览器直连实验</h2><button id="hikeClose" aria-label="关闭同行面板">×</button></header>
<p id="hikeState" role="status">浏览器直连实验 · 2–8 人校园竞速，也可以只聊天、逛校园。</p>
<section id="hikeIntro">
<p>房主保持页面打开。同行会共享角色的虚拟位置、驾驶状态、车漆、穿搭、动作、消息、动态和比赛成绩。新成员也能查看房间动态。房主可移出成员。房间只在本次连接期间保留。WebRTC 直连可能向对方显示网络 IP，使用 PeerJS 信令与 Cloudflare STUN。不需要相机、麦克风或真实定位。</p>
<button id="hikeCreate">创建直连房间</button>
<form id="hikeForm"><input id="hikeCode" aria-label="同行码" placeholder="输入 12 位同行码" autocomplete="off" maxlength="256" autocapitalize="characters" required><button>加入</button></form>
<small>仅和信任的人交换邀请码。部分网络无法直连，可换网络或继续单人漫游。</small></section>
<section id="hikeActive" hidden><div class="token"><strong id="hikeToken"></strong><button id="hikeCopy">复制邀请链接</button></div>
<input id="hikeLink" readonly aria-label="邀请链接" hidden>
<div id="hikePeople"></div>
<div id="hikeSay"></div><small>同一区域才能看见彼此和短语。出楼后可点队友旁的「去附近」前往同一地标。</small></section>
<button id="hikeExit" hidden>取消连接</button>`
document.body.append(panel)
const $=id=>document.getElementById(id)
const invite=new URLSearchParams(location.hash.slice(1)).get('hike')
function show(){
 window.dispatchEvent(new Event('portalopen'))
 panel.showModal()
}
op.onclick=show
if(new URLSearchParams(location.search).get('drive')==='1'){
 $('hikeState').textContent='直连实验 · 2–8 人同行 · 可看见队友驾驶、步行和进楼。车辆互不碰撞，任务与追捕各自进行。'
 $('hikeActive').querySelector('small').textContent='同一区域内能看到队友。返回游戏后按 T 或从暂停菜单打开聊天。'
}
if(new URLSearchParams(location.search).has('crew')){
 $('hikeTitle').textContent='双人点灯'
 state('建房后邀请同学，打开队友页的双人点灯，一起点亮三对校园灯。')
}
if(new URLSearchParams(location.search).has('race')){
 window.wantRace28=true
 $('hikeTitle').textContent='组队竞速'
 state('建房后选路线，邀请队友准备。也可以输入同行码。')
}
$('hikeClose').onclick=()=>panel.close()
function state(msg){$('hikeState').textContent=msg}
function parse(code){
 const raw=code.trim().split('#hike=').at(-1).replace(/[\s-]/g,'').toUpperCase()
 return /^[A-HJ-NP-Z2-9]{12}$/.test(raw)?raw:''
}
if(invite&&parse(invite)){
 $('hikeCode').value=parse(invite)
 state('收到同行邀请，确认后点「加入」。')
 const url=new URL(location.href)
 url.hash='';history.replaceState(null,'',url)
 if(!document.querySelector('dialog[open]'))show()
}
let end,revision=0
function stop(message){
 revision++;end?.();end=null
 $('hikeIntro').hidden=false;$('hikeActive').hidden=$('hikeExit').hidden=$('hikeLink').hidden=true
 op.textContent='同行';op.classList.remove('online')
 $('hikePeople').replaceChildren();state(message)
}
$('hikeExit').onclick=()=>stop('已回到单人漫游。')
window.addEventListener('pagehide',()=>stop('同行已结束。'))
async function begin(code){
 const turn=++revision
 if(!navigator.onLine){state('当前离线，联网后可邀请同学。');return}
 if(!window.RTCPeerConnection){state('当前浏览器不支持直连，请换系统浏览器。');return}
 $('hikeIntro').hidden=true;$('hikeExit').hidden=false;$('hikeExit').textContent='取消连接'
 state('正在准备同行…')
 try{
  const {connect}=await import('./party.js')
  if(turn!==revision)return
  end=connect(code,{state,stop:msg=>{if(turn===revision)stop(msg)},ready(value,exit){
   $('hikeExit').textContent=exit;$('hikeActive').hidden=false
   $('hikeToken').textContent=value.match(/.{4}/g).join(' ')
   op.classList.add('online')
   state('已连接 · 请勿公开邀请码或发送个人隐私。')
  }})
 }catch{if(turn===revision)stop('同行模块无法加载，请检查网络后重试。')}
}
$('hikeCreate').onclick=()=>begin('')
$('hikeForm').onsubmit=e=>{
 e.preventDefault()
 const code=parse($('hikeCode').value)
 if(code)begin(code)
 else state('请检查同行码，或直接粘贴完整的邀请链接。')
}
$('hikeCopy').onclick=async()=>{
 const url=new URL('explore.html',location.href)
 const zone=window.campusLive?.zone||'yard'
 if(zone==='yard')url.searchParams.set('place',window.campusLocation?.()||'p29')
 else{
  const [place,floor,room]=zone.split(':')
  url.search=new URLSearchParams({place,floor,room,inside:'1'})
 }
 if(window.makeGuestCar59)url.search=new URLSearchParams({drive:'1',hd:'1'})
 if(document.documentElement.dataset.season)url.searchParams.set('season',document.documentElement.dataset.season)
 if($('raceRoom')&&!$('raceRoom').hidden)url.searchParams.set('race','1')
 if($('crew35')?.open&&!url.searchParams.has('race'))url.searchParams.set('crew','1')
 url.hash='hike='+parse($('hikeToken').textContent)
 try{await navigator.clipboard.writeText(url.href);state('邀请链接已复制，请只发给熟人。')}
 catch{
  const input=$('hikeLink');input.hidden=false;input.value=url.href;input.select()
  state('请长按复制邀请链接。')
 }
}
