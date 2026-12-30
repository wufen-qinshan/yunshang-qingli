import {footSpeed} from './pace300.js'
import * as T from './vendor/three.module.js'
import {canWalk,unit,elevation} from './terrain.js'
import {steering62,trails62} from './drive62.js'
import {hullClear65,sweepClear74,blendPose74} from './collision65.js'
import {pedestrians} from './atmosphere57.js'
import {daily58} from './daily58.js'
import {barriers} from './barriers56.js'
import {profile} from './campus.js'
import {line53} from './line53.js'
import {models65,selected65,spray65} from './vehicle65.js'
import {coupe} from './fastback.js'
import {highway} from './road45.js'
import {shuttle51} from './shuttle51.js'
import {patrol} from './patrol.js'
import {follow} from './student.js'
const clamp=T.MathUtils.clamp
const km=v=>Math.round(Math.abs(v)*3.6)
const near=(p,q)=>Math.hypot(p.x-q.x,p.y-q.y)*unit
const origin=()=>({x:757,y:1273.35,a:Math.PI/2+.033,v:0,steer:0,slip:0,wheel:0,drift:0})
const $=s=>document.getElementById(s)
const ping=detail=>dispatchEvent(new CustomEvent('ql-chime',{detail}))
// Coordinates use the campus grid. Distances, speeds and wheelbase use metres.
function offset(p,r,f){
 const c=Math.cos(p.a),s=Math.sin(p.a)
 return {x:p.x+(r*c+f*s)/unit,y:p.y+(r*s-f*c)/unit,a:p.a}
}
function valid(t,p){return hullClear65(t,p)}
// Steering and suspension use metres/radians. Subdivide dt, not keyboard events.
// The reference point is the chassis centre: beta models front/rear axle geometry.
export function integrate(p,t,dt,gas,turn,stop,limit,blocked,request=false,weather="clear",assist=true){
 if(!(dt>0))return 0
 const profile=models65[p.model65]||models65[0],wb=p.bus?3.79:2.542
 const total=Math.min(dt,.25),count=Math.ceil(total*120-1e-9),h=total/Math.max(1,count)
 for(let i=0;i<count;i++){
  const v=p.v
  // Limit full-lock acceleration for a parking-radius turn; no speed increase.
  const bend=assist&&!p.bus&&!request?Math.pow(Math.abs(clamp(turn,-1,1)),1.6):0
  const top=limit?7.95:profile.speed,turnCap=top+(Math.min(top,5.4)-top)*bend
  const target=stop?0:gas<-.08?(v>.1?0:gas*(p.bus?3.5:5.2)):gas>.08?gas*(p.bus?13.8:turnCap):0
  const acc=p.bus?(stop||v*gas<0?10:!gas?2:4.5):request&&v>7.5?6.8:stop?19:v*gas<0?15:!gas?2.4+.004*v*v:Math.abs(target)<Math.abs(v)?10:profile.thrust-.151*Math.abs(v)
  p.v+=clamp(target-v,-acc*h,acc*h)
  const speed=Math.abs(p.v),cmd=clamp(turn*(.45+.55*(window.turn27||1)),-1,1)
  // Rate-limited rack travel: progressively wind on and unwind, including lock-to-lock reversals.
  const agile=1-T.MathUtils.smoothstep(speed,3,11)
  const rate=p.bus?2.7:3.35+2.15*agile,tau=cmd===0?.16:.13-.052*agile
  p.steer+=clamp((cmd-p.steer)*(-Math.expm1(-h/tau)),-rate*h,rate*h)
  const lockMax=p.bus?.57:clamp(.67*profile.handling,.55,.70)
  const lock=Math.atan(1/(1/Math.tan(lockMax)+Math.max(0,speed*speed-12)/(wb*(p.bus?6.3:9.8))))
  steering62(p,speed,lock,stop,request,weather,h)
  const beta=Math.atan(.5*Math.tan(p.wheel)),dist=(v+p.v)*.5*h,da=dist*Math.cos(beta)*Math.tan(p.wheel)/wb
  const dir=p.a+da*.5+beta-p.slip
  const to={...p,x:p.x+dist*Math.sin(dir)/unit,y:p.y-dist*Math.cos(dir)/unit,a:p.a+da}
  if(Math.abs(dist)<1e-10)continue
  if(!sweepClear74(t,p,to)){
   // Stop at the last clear pose rather than jumping back one physics frame.
   let lo=0,hi=1
   for(let n=0;n<7;n++){const j=(lo+hi)*.5;if(sweepClear74(t,p,blendPose74(p,to,j)))lo=j;else hi=j}
   const q=blendPose74(p,to,Math.max(0,lo-.002/Math.max(.002,Math.abs(dist))))
   p.x=q.x;p.y=q.y;p.a=q.a
  }else if(!blocked(to)){p.x=to.x;p.y=to.y;p.a=to.a;continue}
  const hit=Math.max(.1,Math.abs(v),Math.abs(p.v));p.v=0;p.slip=p.drift=0;return hit
 }
 return 0
}
export function motor({scene,cam,terrain,actor,beam,controls,release,venues,goInside}){
 document.body.classList.add('motor43')
 const service=new URLSearchParams(location.search).get('line')==='1'
 const test=highway(scene,service),shuttles=shuttle51(scene)
 const car=origin(),line=service?line53(scene,car,ping):null,foot=offset(car,-1.69,.2)
 car.model65=service?0:selected65()
 let auto=line?.auto??coupe(scene,false,0,car.model65)
 const dust=service?null:spray65(scene)
 const props=service?null:barriers(scene),people=pedestrians(scene)
 const marks=service?null:trails62(scene)
 let slideDistance=0,slideBest=0,shock=0,leanCam=0
 try{slideBest=Math.max(0,Number(localStorage.getItem('qingli.slide62'))||0)}catch{}
 const arrow=(id,name,deg)=>`<button id="${id}" aria-label="${name}" title="${name}"><svg aria-hidden="true" viewBox="0 0 32 32" style="transform:rotate(${deg}deg)"><path d="M16 27V5M5 16 16 5l11 11"/></svg></button>`
 const hud=document.createElement('section')
 hud.id='road43'
 hud.innerHTML=`
 <div id="driveTop"><button id="pause43" aria-label="试驾菜单">Ⅱ</button><div><b id="call43">高原环线</b><span id="order43"></span></div></div>
 <div id="meter43"><strong>00</strong><small>km/h</small><span id="gear43">P</span><i></i></div>
 <div id="steer48">${arrow('left48','左转',-90)}${arrow('right48','右转',90)}</div>
 <div id="keys43">${arrow('gas48','前进',0)}${arrow('brake43','后退或刹车',180)}</div>
 <button id="door56" hidden>进入建筑</button><button id="mount43">下车</button>
 <dialog id="pauseRoad"><small>云上青理　/　单人试驾</small><h2>高原环线</h2><p></p><button id="resume43">继续驾驶</button><button id="restart43">重新出发</button>
 <div id="assist48"><button id="cockpit46" aria-pressed="false">切换车内</button><button id="slow43" aria-pressed="false">限速 29</button><button id="free48" aria-pressed="false">关闭追捕</button><button id="setup48">画面与音效</button></div><div id="paints45">车漆 <button aria-label="湖蓝" style="--paint:#03afae"></button><button aria-label="橙黄" style="--paint:#f17832"></button><button aria-label="莓红" style="--paint:#c84862"></button><button aria-label="雾紫" style="--paint:#8992ed"></button><button hidden id="gold58" aria-label="祁连金" style="--paint:#e5b74c"></button></div><button id="party59">邀请同行</button><button id="daily58">今日校园</button><button id="visit56">校园建筑</button><button id="return56" hidden>返回小车</button><button id="closet54" data-portal="closet">角色衣橱</button><button id="exam45">环线考核</button><button id="gate51">南门出发</button><a href="game.html">游戏大厅 ↗</a><a href="explore.html?place=p29">自由漫游 ↗</a></dialog><output hidden id="stamp58" aria-live="polite"></output><dialog id="log58"><form method="dialog"><button aria-label="关闭日常">×</button></form><h2>今日校园</h2><p></p><section></section></dialog><dialog id="atlas56"><form method="dialog"><button aria-label="关闭">×</button></form><h2>校园建筑</h2><p>选择地点后自动停车，步行进入模拟室内。可从暂停菜单返回小车。</p><input type="search" placeholder="查找书院、教学楼或场馆" aria-label="搜索建筑"><div id="buildings56"></div></dialog>`
 hud.classList.toggle('line53',service)
 document.body.append(hud)
 const menu=$('pauseRoad'),held=new Set()
 const friends=()=>{clear();if(menu.open)menu.close();$('companions')?.click()}
 $('party59').onclick=friends
 if(!service)window.makeGuestCar59=(group,color,model)=>coupe(group,false,color,model)
 const m=$('meter43'),digits=m.querySelector('strong'),order=$('order43'),title=$('call43')
 const police=patrol(scene,terrain,{offset,valid,ping,car,hud,finish})
 const routeName=service?'校园接驳':'高原环线'
 const change=document.createElement('a')
 change.href='explore.html?drive=1'+(service?'':'&line=1')
 change.textContent=service?'切换环校试驾 ↗':'校园接驳 ↗'
 menu.insertBefore(change,menu.querySelector('a'))
 if(service){
  menu.querySelector('small').textContent='云上青理　/　模拟线路 01'
  menu.querySelector('h2').textContent=routeName
  $('restart43').textContent='重新发车'
  $('pause43').setAttribute('aria-label','接驳菜单')
 }
 const how=service?'沿南环大道向东，按 ↑ 发车，← → 调整方向，松开左右键可辅助保持车道。看到刹车提示后松开 ↑ 并按住 ↓，停稳自动开门。错过站台可倒车。三站送达 3 人，停靠越准分数越高，每次碰撞扣 8 分。':navigator.maxTouchPoints?'同时按住 ↑ 前进和 ←／→ 转向；左拇指可滑动切换方向。松油门或按 ↓ 刹车；持续按 ↓ 倒车。':'W 加速，A / D 转向，S 倒车，空格刹车。F 上下车，Q 换视角，按住 C 回望，L 限速。'
 let peaceful=service,gateStart=false
 $('free48').onclick=()=>{
  peaceful=!peaceful
  $('free48').setAttribute('aria-pressed',String(peaceful))
  $('free48').textContent=peaceful?'恢复追捕':'关闭追捕'
  police.reset()
 }
 $('setup48').onclick=()=>$('settings27').click()
 let cabin=false
 const lens=$('cockpit46')
 lens.onclick=()=>{
  cabin=!cabin;pan=0;lens.setAttribute('aria-pressed',String(cabin))
  lens.textContent=cabin?'切换车外':'切换车内'
  lens.blur()
 }
 const audio=driveSound(hud)
 const soundBtn=document.createElement('button');soundBtn.id='driveSound65';soundBtn.textContent='车声';soundBtn.setAttribute('aria-label','车辆声音');soundBtn.title='点击开启车辆声音或静音';$('driveTop').append(soundBtn)
 let muteOnClick=false
 soundBtn.onpointerdown=()=>{muteOnClick=soundBtn.getAttribute('aria-pressed')==='true'}
 soundBtn.onkeydown=e=>{if(['Enter',' '].includes(e.key))muteOnClick=soundBtn.getAttribute('aria-pressed')==='true'}
 soundBtn.onclick=()=>{const volume=$('volume27');if(muteOnClick&&Number(volume.value)>0){$('mute27').click();audio.silence()}else{if(Number(volume.value)===0)$('mute27').click();audio.unlock()}muteOnClick=false}
 const vol=document.querySelector('label[for=volume27]')
 if(vol)vol.textContent='游戏音效'
 let transfer=null,pace54=0,cameraReach=Infinity,reverseWait=0,driving=true,limit=false,clock=0,reverse=false,tip='',until=0,meters=0,pan=service?0:cam.aspect<1?-.056:.14,drag=null,dockCam=0
 const refreshLog=service?null:daily58({visit,venues,ping})
 let paintIndex=0,lastSafe={...car}
 const swatches=[...$('paints45').querySelectorAll('button')]
 function spray(i){
  if(!swatches[i]||swatches[i].hidden)i=0
  auto.respray(i);paintIndex=i
  for(const [k,b] of swatches.entries())b.setAttribute('aria-pressed',String(i===k))
  try{localStorage.setItem('campus-paint',i)}catch{}
 }
 swatches.forEach((b,i)=>b.onclick=()=>spray(i))
 if(!service)try{spray(Number(localStorage.getItem('campus-paint')))}catch{spray(0)}
 if(!service){
  const fleet=document.createElement('div')
  fleet.id='fleet65';fleet.setAttribute('aria-label','选择车型')
  menu.insertBefore(fleet,$('paints45'))
  const status=document.createElement('small')
  fleet.after(status);status.setAttribute('role','status')
  const refresh=()=>{
   const q=models65[car.model65]
   status.textContent=q.type+' · 最高约 '+Math.round(q.speed*3.6)+' km/h'
   for(const [i,b] of Array.from(fleet.children).entries())b.setAttribute('aria-pressed',String(i===car.model65))
   hud.dataset.car=String(car.model65)
  }
  for(const [i,q] of models65.entries()){
   const btn=document.createElement('button');btn.textContent=q.name;btn.title=q.type
   btn.onclick=()=>{
    if(i===car.model65){refresh();return}
    if(!driving||Math.abs(car.v)>.15||transfer||test.active||police.phase!=='clear'){
     status.textContent='自由驾驶时先停车，留在车内再换车';return
    }
    auto.dispose();car.model65=i;auto=coupe(scene,false,paintIndex,i)
    auto.pose(car,0,clock);auto.cockpit(cabin)
    dust.reset();marks.reset();refresh()
    try{localStorage.setItem('ql.car65',String(i))}catch{}
   }
   fleet.append(btn)
  }
  refresh();menu.addEventListener('close',refresh)
  const recover=document.createElement('button');recover.id='recover65';recover.textContent='返回安全位置'
  recover.onclick=()=>{
   if(!driving||test.active||police.phase!=='clear'||transfer){status.textContent='仅自由驾驶且在车内时可恢复位置';return}
   const fallback=[lastSafe,origin()].find(q=>valid(terrain,q)&&!shuttles.blocks(q)&&!props?.hit(q))
   if(!fallback){status.textContent='安全位置暂时被占用，请稍后再试';return}
   clear();Object.assign(car,fallback,{v:0,steer:0,slip:0,wheel:0,drift:0});car.model65=Number(hud.dataset.car)||0
   dust.reset();marks.reset();auto.resetChassis?.();cameraReach=Infinity;menu.close();message('车辆已返回安全位置',2.5)
  }
  status.after(recover)
  m.setAttribute('role','button');m.tabIndex=0;m.title='轻触鸣笛 · H'
  m.setAttribute('aria-label','鸣笛');m.style.pointerEvents='auto'
  m.onclick=()=>{if(driving&&!document.querySelector('dialog[open]'))audio.horn()}
  m.onkeydown=e=>{if(e.key==='Enter')m.click()}
 }
 const point=()=>driving?car:foot
 function message(text,seconds=2){tip=text;until=clock+seconds}
 function clear(){reverseWait=0;held.clear();for(const [pointer,owner] of owners){try{if(owner.b.hasPointerCapture?.(pointer))owner.b.releasePointerCapture(pointer)}catch{}}owners.clear();for(const id of pads.keys())$(id).classList.remove('pressed');pads.clear();reverse=false;release();drag=null;audio.silence()}
 function finish(reason){
  clear();menu.querySelector('h2').textContent='已被保安拦下'
  menu.querySelector('p').textContent=reason+'。本次驾驶了 '+Math.round(meters)+' 米。留意路边橙白护栏，正常行驶不会触发追捕。'
  $('resume43').hidden=true
  menu.oncancel=e=>e.preventDefault()
  menu.showModal()
 }
 function panel(){
  transfer=null
  if(police.phase==='result'){finish('试驾结束');return}
  $('return56').hidden=driving||police.phase!=='clear'||test.active||!!transfer
  $('party59').textContent=window.campusLive?'同行与聊天':'邀请同行'
  refreshLog?.()
  $('daily58').disabled=$('visit56').disabled=test.active||!!transfer||police.phase!=='clear'
  $('resume43').textContent=driving?'继续驾驶':'继续步行'
  clear();menu.querySelector('p').textContent=service?how:how+' 超过 35 km/h 后松开油门，按 ↓ 和转向键漂移。撞倒护栏才会触发追捕。下车靠近入口按 E 进楼。'+(slideBest?' 最长漂移 '+slideBest.toFixed(1)+' 米。':'');menu.showModal()
 }
 function reset(){
  slideDistance=shock=leanCam=0;marks?.reset();dust?.reset();auto.resetChassis?.()
  gateStart=false;props?.reset();test.reset();police.reset();menu.oncancel=null;$('resume43').hidden=false;menu.querySelector('h2').textContent=routeName
  limit=false;$('slow43').setAttribute('aria-pressed','false')
  clear();transfer=null;pace54=0;cameraReach=Infinity;Object.assign(car,origin());line?.reset();dockCam=0;driving=true;meters=0;pan=service?0:cam.aspect<1?-.056:.14;until=0
  lastSafe={...car};menu.close()
 }
 function southGate(){
  reset()
  Object.assign(car,{x:945,y:1458,a:0});lastSafe={...car};pan=0;cabin=false;gateStart=true
  lens.setAttribute('aria-pressed','false');lens.textContent='切换车内'
  if(!peaceful)$('free48').click()
 }
 $('gate51').onclick=southGate
 $('pause43').onclick=panel
 $('restart43').onclick=reset
 function exam(){
  if(peaceful)$('free48').click()
  reset();test.reset(true);pan=0
  if(!limit)toggle()
 }
 $('exam45').onclick=exam
 
 $('resume43').onclick=()=>menu.close()
 menu.onclose=()=>{menu.querySelector('h2').textContent=routeName}
 function mount(){
  if(service||police.frozen||transfer)return
  if(driving){
   if(Math.abs(car.v)>.35){message('请先刹车停稳');return}
   const edge=[-1.74,1.74].map(r=>offset(car,r,.14)).find(q=>canWalk(terrain,q.x,q.y)&&!shuttles.blocks(q,true))
   if(!edge){message('两侧空间不足，换个位置停车');return}
   Object.assign(foot,edge);car.v=0;driving=false
  }else{
   if(near(car,foot)>3.4){message('靠近小车后再上车');return}
   driving=true
  }
  clear();pan=0;until=0;pace54=0;ping('tick')
  if(!document.documentElement.classList.contains('quiet27')){
   const side=Math.sign((foot.x-car.x)*Math.cos(car.a)+(foot.y-car.y)*Math.sin(car.a))||-1
   transfer={age:0,side,from:{...foot}}
  }
 }
 $('mount43').onclick=mount
 function toggle(){
  limit=!limit;$('slow43').setAttribute('aria-pressed',String(limit))
  message(limit?'已限速至 29 km/h':'已解除限速')
 }
 $('slow43').onclick=toggle
 const pads=new Map(),owners=new Map()
 function releasePad(pointer){
  for(const [id,pad] of pads)if(pad.pointer===pointer){pads.delete(id);$(id).classList.remove('pressed')}
 }
 function assignPad(id,pointer){
  releasePad(pointer)
  if(!id||pads.has(id))return
  pads.set(id,{pointer});$(id).classList.add('pressed')
 }
 function trackSteer(x,pointer){
  const r=$('steer48').getBoundingClientRect(),mid=r.left+r.width*.5
  assignPad(Math.abs(x-mid)<4?null:x<mid?'left48':'right48',pointer)
 }
 for(const id of ['left48','right48','gas48','brake43']){
  const b=$(id),steer=id==='left48'||id==='right48'
  b.oncontextmenu=e=>e.preventDefault()
  b.onpointerdown=e=>{
   if(e.pointerType==='mouse'&&e.button!==0)return
   e.preventDefault()
   if(owners.has(e.pointerId)||pads.has(id))return
   owners.set(e.pointerId,{b,steer})
   assignPad(id,e.pointerId)
   try{b.setPointerCapture(e.pointerId)}catch{}
  }
  b.onpointermove=e=>{
   if(e.pointerType==='mouse'||!owners.get(e.pointerId)?.steer)return
   trackSteer(e.clientX,e.pointerId)
  }
  b.onlostpointercapture=b.onpointerup=b.onpointercancel=e=>{
   if(owners.get(e.pointerId)?.b!==b)return
   owners.delete(e.pointerId);releasePad(e.pointerId)
  }
  if(!window.PointerEvent){
   b.addEventListener('touchstart',e=>{
    e.preventDefault()
    for(const t of e.changedTouches){if(pads.has(id))continue;owners.set(t.identifier,{b,steer});assignPad(id,t.identifier)}
   },{passive:false})
   b.addEventListener('touchmove',e=>{
    e.preventDefault()
    for(const t of e.changedTouches)if(owners.get(t.identifier)?.steer)trackSteer(t.clientX,t.identifier)
   },{passive:false})
   for(const type of ['touchend','touchcancel'])b.addEventListener(type,e=>{
    for(const t of e.changedTouches){owners.delete(t.identifier);releasePad(t.identifier)}
   },{passive:true})
  }
 }
 if(!service&&new URLSearchParams(location.search).get('exam')==='1')exam()
 else if(!service&&new URLSearchParams(location.search).get('gate')==='1')southGate()
 const view=$('view'),atlas=$('atlas56'),list=$('buildings56'),search=atlas.querySelector('input')
 const original=[view.onpointerdown,view.onpointermove,view.onlostpointercapture]
 const indoors=()=>document.body.classList.contains('indoors')
 const accessible=()=>!service&&!transfer&&!test.active&&police.phase==='clear'
 let doorway=null
 function closest(p,range=16){
  let best=null
  for(const v of venues){
   const d=Math.hypot(v.door[0]-p.x,v.door[1]-p.y)*unit
   if(d<range){range=d;best=v}
  }
  return best
 }
 function relocate(q){
  clear();driving=false;car.v=0;pan=0;pace54=0;until=0;cameraReach=Infinity
  Object.assign(foot,q);police.reset();test.reset();gateStart=false
  if(atlas.open)atlas.close()
  menu.close()
 }
 function visit(v,quick){
  if(!v||!accessible()||indoors())return
  if(quick){
   const [x,y]=v.door
   let dest
   for(let r=0;r<=10&&!dest;r++)for(let j=0;j<(r?16:1);j++){
    const u=x+r*Math.cos(j*Math.PI/8),w=y+r*Math.sin(j*Math.PI/8)
    const q={x:u,y:w,a:Math.atan2(v.x-u,w-v.y)}
    if(canWalk(terrain,u,w)&&near(q,car)>2.6&&!shuttles.blocks(q,true)){dest=q;break}
   }
   if(!dest){atlas.querySelector('p').textContent='入口暂时受阻，请稍后再试';return}
   relocate(dest)
  }else if(driving)return
  clear();goInside(v)
 }
 $('door56').onclick=()=>visit(doorway,false)
 $('return56').onclick=()=>{
  if(!accessible())return
  const side=[-1.74,1.74,-2.36,2.36].map(s=>offset(car,s,.14)).find(q=>canWalk(terrain,q.x,q.y)&&!shuttles.blocks(q,true))
  if(side)relocate(side)
  else{clear();driving=true;menu.close();pan=0;pace54=0;police.reset()}
 }
 $('visit56').onclick=()=>{
  if(!accessible())return
  search.value=''
  const p=point()
  const distance=v=>Math.round(Math.hypot(v.door[0]-p.x,v.door[1]-p.y)*unit)
  const sorted=[...venues].sort((a,b)=>distance(a)-distance(b))
  search.oninput=()=>{
   list.replaceChildren()
   for(const v of sorted){
    if(!(v.name+v.cat+profile(v.id).group+profile(v.id).words).includes(search.value.trim()))continue
    const b=document.createElement('button'),small=document.createElement('small')
    b.dataset.place=v.id;b.textContent=v.name
    small.textContent=profile(v.id).group+' · '+distance(v)+' m';b.append(small)
    b.onclick=()=>visit(v,true);list.append(b)
   }
   if(!list.children.length)list.textContent='没有匹配地点，换个关键词试试'
   list.scrollTop=0
  }
  search.oninput();atlas.showModal()
 }
 function indoor(){
  if(document.querySelector('dialog[open]'))return [0,0,0]
  return [down('gas48','ArrowUp','KeyW')-down('brake43','ArrowDown','KeyS'),0,down('right48','KeyD','ArrowRight')-down('left48','KeyA','ArrowLeft')]
 }
 view.onpointerdown=e=>{if(indoors())return original[0](e);if(!drag){drag={id:e.pointerId,x:e.clientX};view.setPointerCapture(e.pointerId)}}
 view.onpointermove=e=>{
  if(indoors())return original[1](e)
  if(drag?.id!==e.pointerId)return
  const d=(e.clientX-drag.x)*.007;drag.x=e.clientX
  if(driving)pan+=d;else foot.a+=d
 }
 view.onlostpointercapture=e=>{drag=null;original[2]?.(e)}
 function key(e){
  if(e.ctrlKey||e.altKey||e.metaKey||document.querySelector('dialog[open]'))return
  const k=e.code
  if(k==='Tab'||k==='Enter')return
  if(k==='KeyT'&&!service&&e.type==='keydown'&&!e.repeat){e.stopImmediatePropagation();friends();return}
  if(indoors()&&!['KeyW','KeyS','KeyA','KeyD','ArrowLeft','ArrowUp','ArrowDown','ArrowRight'].includes(k))return
  e.stopImmediatePropagation()
  if(k==='Space'||k.startsWith('Arrow'))e.preventDefault()
  if(e.type==='keyup'){held.delete(k);return}
  if(e.repeat)return
  held.add(k)
  if(!service&&k==='KeyQ'&&driving)lens.click()
  if(k==='KeyH'&&driving&&!service)audio.horn()
  if(k==='KeyF')mount()
  if(k==='KeyE'&&!driving)visit(doorway,false)
  if(!service&&k==='KeyL'&&driving)toggle()
  if(k==='Escape'||k==='KeyM')panel()
 }
 addEventListener('keydown',key,true);addEventListener('keyup',key,true)
 document.addEventListener('visibilitychange',clear)
 addEventListener('blur',clear)
 addEventListener('portalopen',clear)
 const down=(id,...keys)=>{
  const active=pads.has(id)||keys.some(k=>held.has(k))
  $(id).classList.toggle('pressed',active)
  return Number(active)
 }
 function step(dt,footDt=dt){
  if(document.hidden||document.querySelector('dialog[open]'))footDt=0
  if(document.hidden||document.querySelector('dialog[open]'))dt=0
  clock+=dt
  const [a,b]=controls()
  const up=down('gas48','KeyW','ArrowUp'),back=down('brake43','KeyS','ArrowDown')
  const turn=clamp(b+down('right48','KeyD','ArrowRight')-down('left48','KeyA','ArrowLeft'),-1,1)
  if(!back||up)reverseWait=0
  else if(car.v>.05)reverseWait=.38
  else reverseWait=Math.max(0,reverseWait-dt)
  const stop=held.has('Space')||up&&back||driving&&back&&reverseWait>0
  const gas=clamp(a+up-back,-1,1)
  hud.dataset.inputTurn=turn.toFixed(3);hud.dataset.inputGas=gas.toFixed(3)
  const weather=document.documentElement.dataset.weather
  const slideInput=!service&&!limit&&!test.active&&driving&&!transfer&&!police.frozen&&Math.abs(turn)>.1&&
    !held.has('Space')&&((back&&!up)||(!back&&(held.has('ShiftLeft')||held.has('ShiftRight'))))&&car.v>(car.drift>.06?7.5:35/3.6)
  reverse=held.has('KeyC')
  const p=point(),before={...p}
  let impact=0,busContact=false
  let damage=null
  props?.update(dt)
  const blocked=q=>{
   if((busContact=shuttles.blocks(q))||line?.blocks(q))return true
   const obstacle=props?.hit(q)
   if(!obstacle)return false
   if(Math.abs(car.v)<4.2||obstacle.age>=0)return true
   damage=props.topple(obstacle,car.a,car.v)
   ping('tick')
   return true
  }
  if(transfer){
   transfer.age+=dt
   if(transfer.age>=.72||police.frozen)transfer=null
  }else if(driving&&!police.frozen&&!line?.locked){
   // Bound steering response and wheel motion even when a phone drops frames.
   for(let left=dt;left>1e-6;left-=1/60){
    const hit=integrate(car,terrain,Math.min(left,1/60),gas,turn||line?.assist()||0,stop||slideInput,limit,blocked,slideInput,weather,!service&&!test.active)
    if(hit){
     impact=Math.max(impact,hit)
     // Keep winding the wheel while stopped; do not replay throttle into the obstacle.
     for(let r=left-Math.min(left,1/60);r>1e-6;r-=1/60)integrate(car,terrain,Math.min(r,1/60),0,turn||line?.assist()||0,true,limit,blocked,false,weather,false)
     break
    }
   }
   if(dt>0&&!impact&&valid(terrain,car)&&!shuttles.blocks(car)&&!props?.hit(car)&&Math.abs(car.v)>1.0)lastSafe={...car}
   if(busContact&&clock>=until)message('接驳车在旁 · 请退让',1.8)
   if(impact>1.5){message(busContact?'与接驳车接触 · 请退让':'有障碍，请调整方向');ping('tick')}
   if(!drag&&(Math.abs(car.v)>.08||cabin))pan=T.MathUtils.damp(pan,0,5,dt)
  }else if(!driving&&!['caught','result'].includes(police.phase)){
   foot.a+=turn*footDt*2.35
   pace54=T.MathUtils.damp(pace54,gas*footSpeed(held.has('ShiftLeft')||held.has('ShiftRight')||pads.has('gas48')),gas?9:18,footDt)
   if(Math.abs(pace54)<.04)pace54=0
   const parts=Math.max(1,Math.ceil(Math.abs(pace54)*footDt/.13))
   for(let part=0;part<parts;part++){
   const dest=offset(foot,0,pace54*footDt/parts)
   const u=dest.x-car.x,v=dest.y-car.y,c=Math.cos(car.a),s=Math.sin(car.a)
   if(!shuttles.blocks(dest,true)&&canWalk(terrain,dest.x,dest.y)&&(Math.abs(u*c+v*s)*unit>1.28||Math.abs(u*s-v*c)*unit>2.34))Object.assign(foot,dest)
   }
  }
  const chasing=['search','chase'].includes(police.phase)
  if(!peaceful)police.update(dt,clock,p,driving,damage)
  if(chasing&&police.phase==='clear')message('已脱离追捕 · 继续探索',3)
  shuttles.step(p,dt,car);people(p,dt)
  const moved=near(p,before)
  meters+=driving?moved:0
  const sliding=driving&&!test.active&&car.v>7.5&&car.drift>.19&&Math.abs(car.slip)>.085
  if(dt>0){
   if(sliding)slideDistance+=moved
   else if(slideDistance){
    if(slideDistance>=3&&!impact&&police.phase==='clear'){
     if(slideDistance>slideBest){
      slideBest=slideDistance
      try{localStorage.setItem('qingli.slide62',String(slideBest))}catch{}
      message('漂移新纪录 · '+slideBest.toFixed(1)+' 米',2.4)
     }else message('漂移 '+slideDistance.toFixed(1)+' 米',1.8)
    }
    slideDistance=0
   }
   marks?.step(car,clock,sliding)
   shock=Math.max(shock*Math.exp(-dt*9),Math.min(1,impact/17))
   leanCam=T.MathUtils.damp(leanCam,driving?car.slip:0,6,dt)
  }
  hud.dataset.sliding=String(sliding)
  hud.dataset.skid=slideDistance.toFixed(1)
  dust?.step(car,dt,sliding,stop||gas*car.v<0,weather)
  auto.pose(car,dt,clock,!!stop||!!slideInput||gas*car.v<0,impact)
  audio.update(driving&&dt>0,car.v,police.phase,clock,stop,sliding)
  const speed=km(car.v)
  const night=document.documentElement.dataset.light!=='day'
  beam.intensity=driving&&(night||document.documentElement.dataset.weather==='rain')?91:0
  beam.position.copy(auto.root.position);beam.position.y+=.74
  beam.position.x+=2.16*Math.sin(car.a);beam.position.z-=2.16*Math.cos(car.a)
  beam.target.position.copy(auto.root.position);beam.target.position.x+=9*Math.sin(car.a);beam.target.position.z-=9*Math.cos(car.a)
  digits.textContent=String(speed).padStart(2,'0')
  m.style.setProperty('--v',Math.min(100,speed/(service?50:models65[car.model65].speed*3.6)*100)+'%')
  $('gear43').textContent=car.v<-.05?'R':car.v>.05?'D':'P'
  $('mount43').hidden=police.frozen||driving&&Math.abs(car.v)>.15
  hud.classList.toggle('braking',!!stop)
  $('mount43').textContent=driving?'下车':'上车'
  $('mount43').disabled=police.frozen||!driving&&near(car,foot)>3.4
  hud.classList.toggle('onFoot',!driving)
  title.textContent=driving?'高原环线　·　'+Math.round(meters)+' m':'步行　·　距小车 '+Math.round(near(foot,car))+' m'
  order.textContent=clock<until?tip:driving?(navigator.maxTouchPoints?'按 ↑ 同时按 ←／→ 转向 · ↓ 刹车':'W 加速 · S 倒车 · A D 转向 · F 下车'):'靠近车辆按 F 或点上车'
  $('free48').disabled=test.active
  const roadReport=test.run(car,dt,police.phase,driving)
  const report=line?line.run(dt,impact,!up&&!back):roadReport
  if(line){
   hud.dataset.station=String(line.index)
   hud.dataset.boarding=String(line.boarding)
   hud.dataset.passengers=String(line.aboard)
   hud.classList.toggle('brakeCue',report.sub.startsWith('现在')||report.sub.startsWith('请刹停'))
   if(line.boarding)reverseWait=.65
   if(line.index<3)report.title+=' · '+line.aboard+' 人'
  }
  if(report){
   if(report.message){message(report.message,5);order.textContent=tip}
   if(report.title)title.textContent=report.title
   if(report.sub&&(clock>=until||test.active||report.done||report.bend))order.textContent=report.sub
   if(report.done){
    clear();menu.querySelector('h2').textContent=service?'三站接驳完成':'环线考核结束'
    if(service){$('resume43').hidden=true;menu.oncancel=e=>e.preventDefault()}
    menu.querySelector('p').textContent=report.done;menu.showModal()
   }
  }else if(driving&&clock>=until&&meters>3){
   order.textContent=peaceful?'自由练车 · 无追捕':limit?'已限速 29 km/h':'模拟限速 30 km/h'
  }
  hud.dataset.driveX=car.x.toFixed(3);hud.dataset.driveY=car.y.toFixed(3)
  hud.dataset.driveHeading=car.a.toFixed(5);hud.dataset.driveSteer=car.wheel.toFixed(5);hud.dataset.driveSpeed=car.v.toFixed(3)
  hud.dataset.damage=String(props?.count||0)
  if(sliding&&police.phase==='clear')order.textContent='漂移 · '+slideDistance.toFixed(1)+' m'
  if(police.phase==='notice')order.textContent='护栏损坏 · 巡逻车即将出发'
  if(police.phase==='search')order.textContent='已拉开距离 · 保持间距'
  if(police.phase==='chase'&&!report?.bend)order.textContent='拉开 46 米保持 2.4 秒'
  if(gateStart&&car.y<1296)gateStart=false
  if(gateStart&&driving){
   title.textContent='正南门 · 自由练车'
   if(clock>=until)order.textContent='穿过校门，沿中轴向北'
  }
  if(police.frozen)order.textContent='配合检查'
  doorway=accessible()&&!driving?closest(foot):null
  $('door56').hidden=!doorway
  if(doorway)$('door56').textContent='进入'+doorway.name+(navigator.maxTouchPoints?'':' · E')
  if(!driving&&police.phase==='clear'&&!transfer){
   $('mount43').hidden=near(foot,car)>3.4
   order.textContent=doorway?'已到达入口':near(foot,car)>3.4?'暂停可选建筑或返回小车':'按 F 上车 · 暂停可选建筑'
  }
  hud.dataset.mode=transfer?'transfer':driving?'drive':'foot'
  if(transfer){$('mount43').hidden=true;order.textContent=driving?'正在上车':'正在下车'}
  return p
 }
 function render(dt,moved){
  const reduced=document.documentElement.classList.contains('quiet27')
  if(driving||transfer)actor.carry312(false,0)
  const pos=actor.root.position
  if(document.hidden||document.querySelector('dialog[open]'))dt=0
  const driverView=!transfer&&cabin&&driving&&!reverse&&!police.frozen&&car.v>=-.2
  auto.cockpit(driverView)
  lens.hidden=!driving||police.frozen
  if(transfer){
   // Interpolate the curb, sill and seat poses; controls remain parked during the move.
   const k=T.MathUtils.smoothstep(transfer.age,0,.72),mix=driving?k:1-k
   const seat=offset(car,-.397,.094),sill=offset(car,transfer.side*1.14,.11)
   const arc=(v,a,b)=>v*(1-mix)**2+2*a*mix*(1-mix)+b*mix**2
   pos.set((arc(transfer.from.x,sill.x,seat.x)-825)*unit,.04-.147*mix+.056*Math.sin(mix*Math.PI),(arc(transfer.from.y,sill.y,seat.y)-760.5)*unit)
   actor.root.visible=true
   actor.pose(dt,0,car.a+transfer.side*Math.sin(mix*Math.PI)*.79,true,clock,0,0,mix)
   actor.shade(1,document.documentElement.dataset.light)
   const target=auto.root.position,q=offset(car,transfer.side*(3.25-1.6*mix),-4.8-mix)
   cam.position.set((q.x-825)*unit,target.y+2.35,(q.y-760.5)*unit)
   cam.lookAt(pos.x,target.y+1,pos.z)
   return
  }
  if(driving){
   pos.copy(auto.root.position)
   pos.x-=.397*Math.cos(car.a);pos.z-=.397*Math.sin(car.a);pos.y-=.147
   actor.pose(dt,0,car.a,true,clock)
   actor.root.visible=!service;actor.shade(0,'night')
   dockCam=T.MathUtils.damp(dockCam,line?.boarding&&!reduced?1:0,5,dt)
   const speed=Math.abs(car.v),a=car.a-dockCam*.49+(police.frozen?-police.side*1.19:pan-(reduced?0:leanCam*.8)+(reverse||car.v<-.2&&!held.has('KeyW')&&!held.has('ArrowUp')&&!pads.has('gas48')?Math.PI:0))
   const opening=gateStart?T.MathUtils.smoothstep(car.y,1425,1454):0
   const fov=(cam.aspect<1?66+5*opening:53+18*opening)+(document.documentElement.classList.contains('quiet27')?0:.40*speed)
   if(Math.abs(cam.fov-fov)>.02){cam.fov=fov;cam.updateProjectionMatrix()}
   const target=auto.root.position,s=Math.sin(a),c=Math.cos(a)
   let reach=(cam.aspect<1?7.3:6.35)+opening*1.35+speed*.032
   if(service)reach=(cam.aspect<1?12:10.4)+speed*.04-dockCam*1.6
   if(police.frozen)reach=cam.aspect<1?6.6:5.35
   for(let i=.9;i<reach;i+=.3)if(!canWalk(terrain,car.x-s*i/unit,car.y+c*i/unit)||shuttles.probe(target.x-s*i,target.z+c*i)){reach=Math.max(1.6,i-.42);break}
   // Contract immediately at obstructions, ease back out after passing them.
   cameraReach=cameraReach>reach||!Number.isFinite(cameraReach)?reach:T.MathUtils.damp(cameraReach,reach,6,dt)
   reach=cameraReach
   cam.position.set(target.x-s*reach,target.y+(service?4.8-.52*dockCam:3.03)+Math.max(0,5-reach)*.65,target.z+c*reach)
   const focus=service?4-2.3*dockCam:police.frozen?-.88:2.9
   cam.lookAt(target.x+focus*s+1.9*c*dockCam,target.y+(service?1.64:1.06)+(gateStart?.7+.75*opening:0),target.z-focus*c+1.9*s*dockCam)
   if(!reduced&&!driverView&&!service){
    cam.rotateZ(.047*leanCam)
    cam.position.y+=shock*.092*Math.sin(clock*58)
   }
   if(driverView){
    actor.root.visible=false
    const a=car.a+clamp(pan,-.88,.88),seat=offset(car,-.397,-.094)
    cam.position.set((seat.x-825)*unit,target.y+1.258,(seat.y-760.5)*unit)
    cam.rotation.set(-.19,-a,0,'YXZ')
    cam.fov=cam.aspect<1?79:68;cam.updateProjectionMatrix()
   }
  }else{
   actor.pose(dt,moved,foot.a+(moved&&pace54<0?Math.PI:0),false,clock)
   actor.carry312(document.documentElement.dataset.weather==='rain',reduced?0:clock)
   cam.fov=cam.aspect<1?76:60;cam.updateProjectionMatrix()
   follow(cam,actor.root,foot.a+(reverse?Math.PI:0),.09,true,false,(x,z)=>canWalk(terrain,825+x/unit,760.5+z/unit))
   if(police.frozen&&near(foot,police.guard)<3.8){
    const g=police.guard
    const a=car.a-police.side*1.42
    const tx=(foot.x+g.x-1650)*unit*.5,tz=(foot.y+g.y-1521)*unit*.5
    cam.position.set(tx-Math.sin(a)*4.28,pos.y+2.06,tz+Math.cos(a)*4.28)
    cam.lookAt(tx,pos.y+1.12,tz)
    actor.root.visible=true
    if(police.phase!=='foot')actor.root.rotation.y=-Math.atan2(g.x-foot.x,foot.y-g.y)
   }
   actor.shade(2,document.documentElement.dataset.light)
  }
 }
 function radar(g){
  props?.radar(g);line?line.radar(g):test.radar(g);shuttles.radar(g);police.radar(g)
  if(!driving){g.fillStyle='#ffcb53';g.fillRect(car.x-6,car.y-6,12,12)}
 }
 const start=new URLSearchParams(location.search).get('open')
 if(!service&&(start==='closet'||start==='daily')){
  panel()
  $(start==='closet'?'closet54':'daily58').click()
 }
 return {step,render,radar,clear,indoor,
  get ride59(){return (transfer?!driving:driving)&&!service?3:0},get paint59(){return paintIndex},get model59(){return car.model65},
  get moving(){return Math.abs(car.v)>.12||held.size>0||pads.size>0}}
}

// Local sounds only. Resume from a real gesture and silence immediately on blur.
function driveSound(hud){
 let ctx,bus,engine,wind,signal,engaged=false
 const volume=()=>Math.max(0,Math.min(1,Number(document.getElementById('volume27')?.value??35)/100))
 function voice(type){
  const o=ctx.createOscillator(),gain=ctx.createGain()
  gain.gain.value=0;o.type=type;o.connect(gain);gain.connect(bus);o.start()
  return (f,v)=>{o.frequency.setTargetAtTime(f,ctx.currentTime,.054);gain.gain.setTargetAtTime(v,ctx.currentTime,.047)}
 }
 function unlock(){
  engaged=true
  if(!volume()||!window.AudioContext)return
  try{
   if(!ctx){
    ctx=new AudioContext();bus=ctx.createGain();bus.gain.value=0;bus.connect(ctx.destination)
    engine=voice('triangle');wind=voice('sine');signal=voice('sine')
   }
   if(ctx.state!=='running')ctx.resume().catch(()=>{})
  }catch{ctx=null}
 }
 function silence(){if(ctx)bus.gain.setTargetAtTime(0,ctx.currentTime,.012)}
 addEventListener('keydown',unlock,true);addEventListener('pointerdown',unlock,true)
 addEventListener('visibilitychange',silence);addEventListener('pagehide',silence);addEventListener('blur',()=>{engaged=false;silence()});addEventListener('focus',()=>{engaged=true})
 let lastHorn=-1
 function horn(){
  unlock()
  if(!ctx||!volume()||ctx.currentTime-lastHorn<.32)return
  lastHorn=ctx.currentTime
  for(const f of [370,466]){
   const o=ctx.createOscillator(),g=ctx.createGain()
   o.type='triangle';o.frequency.value=f;g.gain.value=.0001
   g.gain.linearRampToValueAtTime(.097,lastHorn+.025)
   g.gain.exponentialRampToValueAtTime(.0001,lastHorn+.31)
   o.connect(g);g.connect(bus);o.start();o.stop(lastHorn+.325)
  }
 }
 return {silence,horn,unlock,get active(){return ctx?.state==='running'},update(on,v,phase,t,stop,sliding){
  const active=ctx?.state==='running'&&volume()>0
  hud.dataset.driveAudio=active?(on?'playing':'ready'):volume()?'locked':'muted'
  const button=document.getElementById('driveSound65');if(button){button.setAttribute('aria-pressed',String(!!active));const name=active?'车声开':volume()?'开启车声':'车声关';if(button.textContent!==name)button.textContent=name}
  if(!ctx||ctx.state!=='running')return
  if(!on||!engaged||document.hidden){silence();return}
  const a=Math.abs(v)
  bus.gain.setTargetAtTime(Math.min(1,volume()*2.6),ctx.currentTime,.035)
  engine(59+a*5.7,.015+Math.min(.038,a*.003))
  wind(142+a*10.4,a*.00096)
  if(phase==='chase')signal(582+132*Math.sin(t*5.4),.038)
  else if(sliding)signal(345+8*a+26*Math.sin(56*t),.021)
  else if(v<-.28)signal(734,t%1<.18?.043:0)
  else signal(256,stop&&a>3?.018:0)
 }}
}

