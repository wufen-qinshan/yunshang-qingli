import {entrances,plan} from './walk.js'
import {unit,canWalk,elevation} from './terrain.js'
import {sample,spans} from './circuit49.js'
const clamp=(v,a,b)=>Math.min(b,Math.max(a,v)),dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y)*unit
export const specs106=[
 {id:'courtyard',title:'书院寻迹',kind:'walk',ids:['p02','p03','p05'],limit:380,description:'穿过书院连廊，认出三处生活区入口。'},
 {id:'lunch',title:'北区校园线',kind:'walk',ids:['p08','p09','p10','p07'],limit:540,description:'沿生活区和北区步道寻找四个校园地点。'},
 {id:'gate',title:'中轴寻踪',kind:'walk',ids:['p29','p33','p22'],limit:540,description:'从南门到圆形广场，再至智慧学术中心。'},
 {id:'parking',title:'平稳停车课',kind:'drive',marks:[[0,144,1.8],[0,200,1.8],[0,266,1.8]],limit:210,description:'沿南环大道依次停稳三处练习区；超速会追加计分时间。'}
]
export function courses106(places,terrain){
 const byId=new Map(places.map(p=>[p.id,p]))
 return specs106.map(spec=>{
  const checkpoints=spec.kind==='walk'?spec.ids.map(id=>{
   const p=byId.get(id),[x,y]=entrances[+id.slice(1)].split(',').map(Number)
   return {id,x,y,name:p?.name||id,radius:8,speed:1.8,hold:1.2}
  }):spec.marks.map(([edge,at,lane],i)=>{
   const p=sample(edge,at).at(lane)
   return {id:'parking-'+(i+1),x:p.x/unit+825,y:p.z/unit+760.5,name:'定点停车 '+(i+1),radius:5.2,speed:.4,hold:1.3,edge,at,lane}
  })
  const hints=checkpoints.slice(1).map((q,i)=>spec.kind==='walk'?plan(checkpoints[i].id,q.id,new Map())?.points:null)
  const available=checkpoints.every(q=>canWalk(terrain,q.x,q.y))&&(spec.kind==='drive'?spec.marks.every(([i,d])=>d>=0&&d<=spans[i]):hints.every(Boolean))
  const length=spec.kind==='walk'?hints.reduce((sum,points)=>sum+(points?points.slice(1).reduce((s,p,i)=>s+Math.hypot(p[0]-points[i][0],p[1]-points[i][1])*unit,0):0),0):spec.marks.at(-1)[1]-spec.marks[0][1]
  return {...spec,checkpoints,hints,available,length}
 })
}
export function recordKey106(c){return 'qingli.quest106.'+c.id}
export const formatTime106=t=>{const sec=Math.max(0,Math.floor(t));return Math.floor(sec/60)+':'+String(sec%60).padStart(2,'0')}
export function readRecord106(storage,c,assisted){
 try{const raw=JSON.parse(storage?.getItem(recordKey106(c))||'{}'),r=raw?.[assisted?'guided':'solo'];return r&&Number.isFinite(r.score)&&r.score>=0&&Number.isFinite(r.elapsed)&&r.elapsed>=0?r:null}catch{return null}
}
export function saveRecord106(storage,c,result){
 const slot=result.assisted?'guided':'solo',old=readRecord106(storage,c,result.assisted)
 if(old&&old.score<=result.score)return {best:old,isRecord:false,persisted:true}
 const r={score:result.score,elapsed:result.elapsed,distance:result.distance,penalty:result.penalty}
 let persisted=false
 try{let data={};try{data=JSON.parse(storage?.getItem(recordKey106(c))||'{}')||{}}catch{};if(!data||typeof data!=='object'||Array.isArray(data))data={};if(storage){storage.setItem(recordKey106(c),JSON.stringify({...data,[slot]:r}));persisted=true}}catch{}
 return {best:r,isRecord:true,persisted}
}
// State machine is independent of DOM. Only real positions and monotonic frame time count.
// Dwell uses capped simulated dt (never a background gap); stopwatch uses real elapsed time.
export function createQuest106(course,storage=null){
 const s={phase:'approach',index:0,hold:0,start:null,elapsed:0,distance:0,penalty:0,assisted:false,hint:false,last:null,lastNow:null,result:null,reason:''}
 function fail(reason){if(['active','approach'].includes(s.phase)){s.phase='invalid';s.reason=reason;s.hold=0};return s}
 function deadline(now){if(s.start!==null){s.elapsed=Math.max(s.elapsed,(now-s.start)/1000);if(s.elapsed>course.limit){s.phase='timeout';s.reason='本次挑战已超过限制时间';s.hold=0}}}
 return {state:s,course,
  target:()=>course.checkpoints[s.index]||null,
  invalidate:fail,
  showHint(){if(s.index<1||course.kind!=='walk'||!course.hints[s.index-1]||!['approach','active'].includes(s.phase))return false;s.hint=!s.hint;if(s.hint)s.assisted=true;return s.hint},
  update(frame){
   if(!['approach','active'].includes(s.phase))return s
   const {x,y,now,dt,speed,eligible=true,paused=false}=frame
   if(!Number.isFinite(now))return s
   deadline(now);if(s.phase==='timeout')return s
   if(!eligible)return fail('请保持当前挑战的户外移动方式，不使用传送、自动带路或其他游戏模式。')
   if(![x,y,speed,dt].every(Number.isFinite))return s
   const pos={x,y},elapsed=s.lastNow===null?0:Math.max(0,(now-s.lastNow)/1000),h=paused?0:clamp(dt,0,.1)
   if(s.last&&dist(pos,s.last)>Math.max(course.kind==='drive'?4:1.5,(course.kind==='drive'?36:4.5)*Math.min(.15,elapsed)+.6))return fail('检测到非连续位移，挑战结束。可重新开始。')
   if(s.phase==='active'&&s.last&&!paused){s.distance+=dist(pos,s.last);if(course.kind==='drive'&&Math.abs(speed)>7.95)s.penalty+=2*h}
   s.last=pos;s.lastNow=now
   const q=course.checkpoints[s.index]
   if(!q)return s
   if(paused||dist(pos,q)>q.radius||Math.abs(speed)>q.speed)s.hold=0
   else s.hold+=h
   if(s.hold+1e-9<q.hold)return s
   s.hold=0;s.index++;s.hint=false
   if(s.index===1){s.phase='active';s.start=now;s.elapsed=0;s.distance=0;s.penalty=0}
   if(s.index===course.checkpoints.length){
    s.phase='done';s.elapsed=Math.max(0,(now-s.start)/1000)
    const result={elapsed:s.elapsed,score:s.elapsed+s.penalty,distance:s.distance,penalty:s.penalty,assisted:s.assisted}
    s.result={...result,...saveRecord106(storage,course,result)}
   }
   return s
  }
 }
}
export function installQuest106({T,scene,places,terrain,onDraw,canStart,auto=null}){
 const catalog=courses106(places,terrain),$=id=>document.getElementById(id)
 const style=document.createElement('link');style.rel='stylesheet';style.href=new URL('./quest106.css',import.meta.url);document.head.append(style)
 const storage=(()=>{try{return localStorage}catch{return null}})()
 const panel=document.createElement('section');panel.id='quest106Hud';panel.hidden=true;panel.setAttribute('aria-label','校园挑战实时面板')
 panel.innerHTML='<div class="q106-top"><span id="quest106Title">校园寻迹</span><b id="quest106Clock">0:00</b><button id="quest106Collapse" type="button" aria-label="折叠或展开挑战">−</button></div><div id="quest106Body"><div class="q106-goal"><span id="quest106Arrow">↑</span><div><b id="quest106Goal">—</b><small id="quest106Meta">—</small></div><strong id="quest106Speed">—</strong></div><div id="quest106Checkpoints" aria-label="检查点进度"></div><p id="quest106Message">到达检查点后慢下来。</p><progress id="quest106Hold" aria-label="停留进度" value="0" max="1"></progress><div class="q106-actions"><button id="quest106Hint" type="button">参考步道</button><button id="quest106Guide" type="button">任务</button><button id="quest106Quit" type="button">退出</button></div></div>'
 document.body.append(panel)
 const dialog=document.createElement('dialog');dialog.id='quest106Dialog';dialog.setAttribute('aria-labelledby','quest106DialogTitle')
 dialog.innerHTML='<div class="q106-dialog-top"><div><small>LOCAL CAMPUS CHALLENGE / 106</small><h2 id="quest106DialogTitle">校园寻迹</h2></div><button id="quest106Close" type="button" aria-label="关闭">×</button></div><p>独立定向与停车训练。完成顺序检查点、到达区域并慢行或停车停留。记录只保存在当前浏览器；不计入联网排行榜，不使用 GPS。</p><p id="quest106Notice" role="status"></p><div id="quest106Courses"></div><p class="q106-dialog-note">首站完成后计时，暂停/后台仍计时。传送、进楼、自动带路或切换移动方式会结束本次挑战。</p>'
 document.body.append(dialog)
 const menu=$('menu27')?.querySelector('.qGrid'),menuBtn=document.createElement('button')
 menuBtn.type='button';menuBtn.id='quest106Menu';menuBtn.innerHTML='<span aria-hidden="true">◎</span><span>校园寻迹</span>';menu?.append(menuBtn)
 const driveMenu=$('pauseRoad'),driveBtn=document.createElement('button');driveBtn.type='button';driveBtn.id='quest106DriveMenu';driveBtn.textContent='定点停车训练';if(driveMenu)driveMenu.insertBefore(driveBtn,driveMenu.querySelector('a'));driveBtn.onclick=()=>{driveMenu?.close();open()}
 const settings=$('prefs27')?.querySelector('.prefList'),row=document.createElement('div');row.className='yardOnly';row.innerHTML='<span>校园挑战 / 定点停车</span><button id="quest106Settings" type="button">查看 ↗</button>';settings?.insertBefore(row,settings.querySelector(':scope > p'))
 const ring=new T.Mesh(new T.RingGeometry(.82,1,64).rotateX(-Math.PI/2),new T.MeshBasicMaterial({color:0xffca63,side:T.DoubleSide,transparent:true,opacity:.85,depthWrite:false}))
 const pole=new T.Mesh(new T.CylinderGeometry(.07,.07,4.2,8),new T.MeshBasicMaterial({color:0xffcf68,transparent:true,opacity:.42,depthWrite:false}));pole.position.y=2.1
 const top=new T.Mesh(new T.OctahedronGeometry(.42),new T.MeshBasicMaterial({color:0xffdf9d}));top.position.y=4.45
 const marker=new T.Group();marker.add(ring,pole,top);marker.visible=false;scene.add(marker)
 let machine=null,lastFrame=null,lastPaint=-Infinity,lastTarget=null,lastPhase='',collapsed=false
 const set=(id,v)=>{const el=$(id);if(el.textContent!==String(v))el.textContent=String(v)}
 function open(){
  const rows=$('quest106Courses');rows.replaceChildren()
  for(const c of catalog){
   const item=document.createElement('article'),name=document.createElement('h3'),detail=document.createElement('p'),best=document.createElement('small')
   name.textContent=c.title;detail.textContent=c.description
   const r=readRecord106(storage,c,false),guided=readRecord106(storage,c,true);best.textContent=(c.kind==='walk'?'步行 / '+Math.round(c.length)+' m':'驾驶 / '+Math.round(c.length)+' m')+' · '+c.checkpoints.length+' 站 / '+formatTime106(c.limit)+' 限时'+(r?' · 独立最佳 '+formatTime106(r.score):'')+(guided?' · 辅助最佳 '+formatTime106(guided.score):'')
   const actions=document.createElement('div'),btn=document.createElement('button');btn.type='button';btn.dataset.quest=c.id;btn.textContent='就地开始';btn.disabled=!c.available
   btn.onclick=()=>start(c)
   const launch=document.createElement('a');launch.textContent='前往起点 ↗';launch.href=c.kind==='drive'?'explore.html?drive=1&quest106='+c.id:'explore.html?place='+c.ids[0]+'&quest106='+c.id;actions.append(btn,launch);item.append(name,detail,best,actions);rows.append(item)
  }
  set('quest106Notice',machine&&['active','approach'].includes(machine.state.phase)?'当前已有挑战，选择新的路线将结束旧挑战。':'')
  dispatchEvent(new Event('portalopen'));if(!dialog.open)dialog.showModal()
 }
 function start(c){
  if(!c?.available){set('quest106Notice','当前校园模型中的路线不可用。');return false}
  const reason=canStart(c.kind)
  if(reason){set('quest106Notice',reason+'，或使用「前往起点」。');return false}
  machine=createQuest106(c,storage);lastTarget=null;lastPhase='';lastPaint=-Infinity
  panel.hidden=false;collapsed=false;$('quest106Body').hidden=false;set('quest106Collapse','−')
  if(dialog.open)dialog.close()
  set('quest106Title',c.title);marker.visible=true;paint(true);onDraw()
  return true
 }
 function paint(force=false){
  if(!machine)return
  const {course:c,state:s}=machine,q=machine.target(),f=lastFrame
  const stateChanged=lastPhase!==s.phase||lastTarget!==q
  const now=f?.now??performance.now()
  if(stateChanged||force){
   lastPhase=s.phase;lastTarget=q
   $('quest106Checkpoints').replaceChildren(...c.checkpoints.map((p,i)=>{const dot=document.createElement('span');dot.textContent=String(i+1);dot.title=p.name;dot.dataset.status=i<s.index?'done':i===s.index&&q?'current':'todo';return dot}))
   marker.visible=!!q&&['active','approach'].includes(s.phase)
   if(marker.visible){marker.position.set((q.x-825)*unit,elevation(q.x,q.y)*unit+.09,(q.y-760.5)*unit);ring.scale.set(q.radius,1,q.radius)}
   panel.dataset.phase=s.phase;panel.dataset.index=String(s.index);onDraw()
  }
  if(!force&&!stateChanged&&now-lastPaint<130)return
  lastPaint=now
  set('quest106Clock',s.phase==='approach'?'待起步':formatTime106(s.elapsed))
  $('quest106Hint').hidden=c.kind!=='walk'||s.index===0||!q||!['active','approach'].includes(s.phase)
  $('quest106Hint').textContent=s.hint?'关闭步道':'参考步道';$('quest106Hint').setAttribute('aria-pressed',String(s.hint))
  if(q&&f&&!f.inside){
   set('quest106Goal',q.name);set('quest106Meta',Math.round(dist(f,q))+' m · '+(s.index+1)+'/'+c.checkpoints.length)
   const angle=Math.atan2(q.x-f.x,f.y-q.y)-f.heading;$('quest106Arrow').style.transform='rotate('+angle+'rad)'
   set('quest106Speed',c.kind==='drive'?(Math.abs(f.speed)*3.6).toFixed(0)+' km/h':Math.abs(f.speed).toFixed(1)+' m/s')
   $('quest106Hold').value=clamp(s.hold/q.hold,0,1)
   panel.dataset.distance=String(Math.round(dist(f,q)));panel.dataset.hold=s.hold.toFixed(3)
  }
  if(['timeout','invalid'].includes(s.phase)){set('quest106Goal',s.phase==='timeout'?'时间用尽':'挑战中断');set('quest106Message',s.reason);set('quest106Meta','选择任务后可再次开始');$('quest106Hold').value=0}
  else if(s.phase==='done'){
   set('quest106Goal',s.result.isRecord?'完成 · 新纪录':'完成挑战')
   set('quest106Meta',formatTime106(s.result.score)+' · 行进 '+Math.round(s.result.distance)+' m')
   set('quest106Message',(s.result.assisted?'辅助组纪录':'独立组纪录')+(c.kind==='drive'?' · 超速附加 '+s.result.penalty.toFixed(1)+' s':'')+(s.result.persisted?' · 本机保存':' · 本次记录未保存'))
   $('quest106Hold').value=1
  }else if(q){
   set('quest106Message',c.kind==='drive'?(s.hold>0?'停车保持，正在记录':'进入光环、停车至 ≤ 1.4 km/h')+(s.penalty>0?' · 追加 '+s.penalty.toFixed(1)+' s':''):(s.hold>0?'已进入检查点，请慢行保持':'徒步到达光环，保持慢行 1.2 秒')+(s.hint?' · 参考步道已启用（非实时）':''))
  }
 }
 function exit(){machine=null;panel.hidden=true;marker.visible=false;lastTarget=null;onDraw()}
 menuBtn.onclick=()=>{$('menu27')?.close();open()}
 $('quest106Settings')?.addEventListener('click',()=>{$('prefs27').close();open()})
 $('quest106Close').onclick=()=>dialog.close()
 $('quest106Guide').onclick=open;$('quest106Quit').onclick=exit
 $('quest106Hint').onclick=()=>{machine?.showHint();paint(true);onDraw()}
 $('quest106Collapse').onclick=()=>{collapsed=!collapsed;$('quest106Body').hidden=collapsed;set('quest106Collapse',collapsed?'+':'−')}
 return {open,start,boot(){if(auto==='choose'){open();return}if(auto){const course=catalog.find(c=>c.id===auto);if(course&&!start(course))open()}},
  invalidate(reason){if(machine&&['active','approach'].includes(machine.state.phase)){machine.invalidate(reason);paint(true)}},
  update(frame){lastFrame=frame;if(!machine)return false;machine.update({...frame,eligible:frame.eligible&&frame.kind===machine.course.kind});paint();return marker.visible},
  radar(ctx){
   if(!machine)return
   const q=machine.target(),s=machine.state
   if(!q||!['active','approach'].includes(s.phase))return
   ctx.save()
   if(s.hint&&machine.course.hints[s.index-1]){ctx.beginPath();for(const [x,y] of machine.course.hints[s.index-1])ctx.lineTo(x,y);ctx.lineWidth=4;ctx.strokeStyle='#ffca63';ctx.setLineDash([7,5]);ctx.stroke();ctx.setLineDash([])}
   ctx.beginPath();ctx.arc(q.x,q.y,q.radius/unit,0,Math.PI*2);ctx.fillStyle='#f9b33148';ctx.fill();ctx.lineWidth=3;ctx.strokeStyle='#ffcc53';ctx.stroke()
   ctx.restore()
  }
 }
}

// Small live feedback, separate from scoring: read the actual motion state and vehicle rack angle.
export function installMotion106(){
 const $=id=>document.getElementById(id)
 const walk=document.createElement('output');walk.id='walk106';walk.setAttribute('aria-label','当前实际模型运动状态');$('free')?.append(walk)
 let drive=null,lastNow=-Infinity,lastSpeed=0,lastKind='',smooth=0,travel=0,last=null
 const direction=a=>{const d=((Math.round((a||0)*180/Math.PI)%360)+360)%360;return ['北','东北','东','东南','南','西南','西','西北'][Math.round(d/45)%8]+' '+d+'°'}
 function update(f){
  if(!f||f.inside){last=null;lastKind='';return}
  if(f.kind!==lastKind){lastKind=f.kind;last=null;travel=0;lastSpeed=f.speed;smooth=f.speed;lastNow=-Infinity}
  if(last){const moved=dist(f,last);if(moved<=Math.max(2,f.dt*38))travel+=moved;else travel=0}last={x:f.x,y:f.y}
  smooth+=clamp(f.dt*8,0,1)*(f.speed-smooth)
  if(f.now-lastNow<125)return
  const age=Math.max(.125,(f.now-lastNow)/1000),delta=(f.speed-lastSpeed)/age
  lastNow=f.now;lastSpeed=f.speed
  if(f.kind==='drive'){
   if(!drive){drive=document.createElement('output');drive.id='drive106';drive.setAttribute('aria-label','车辆制动、倒车和转向实时反馈');$('meter43')?.append(drive)}
   const hud=$('road43'),wheel=Number(hud?.dataset.driveSteer),turn=Math.round(Math.abs(wheel*180/Math.PI)),speed=f.speed
   let state=hud?.classList.contains('braking')?'制动':speed<-.08?'倒车':Math.abs(speed)<.08?'停车':speed>8.34?'高于建议30km/h':delta>.7?'加速':delta<-.7?'减速':'行驶'
   drive.dataset.state=state;drive.textContent=state+' · '+(turn>=2?(wheel<0?'左':'右')+' '+turn+'°':'回正')+' · '+direction(f.heading)
  }else{
   const label=Math.abs(smooth)<.08?'停留':f.kind==='bike'?'骑行':Math.abs(smooth)>2?'奔跑':'步行'
   walk.dataset.state=label;walk.textContent=label+' '+Math.abs(smooth).toFixed(1)+' m/s · '+direction(f.heading)+' · '+Math.round(travel)+' m'
  }
 }
 return {update}
}
