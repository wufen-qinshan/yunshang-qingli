import * as T from './vendor/three.module.js'
import {unit,canWalk,makeTrack} from './terrain.js'

// A camera rehearsal path in the same local grid as the collision map.
// Walk on the east side of the long lawn, then west of the reflecting pool.
const marks=[
 ['gate','正南门',1460],['lawn','中轴草坪',1379],['flag','旗台',1297],
 ['circle','圆形广场',1194],['court','水庭',996],['hall','学术中心',945]
]
export function promenadePath(){
 const keys=[[945,1460],[945,1411],[945,1403],[948,1398],[965,1391],
  [970,1386],[971,1378],[971,1311],[969,1300],[961,1293],[959,1288],[959,1278],[959,1269],
  [958,1265],[958,1217],[958,1143],[959,1067],[959,1040],[957,1032],
  [945,1026],[941,1018],[941,989],[941,951],[943,940],[950,934],
  [961,932],[967,929],[968,925],[968,916.35]]
 const curve=new T.CatmullRomCurve3(keys.map(([x,z])=>new T.Vector3(x,0,z)))
 const points=curve.getPoints(650).map(v=>[v.x,v.z])
 let meters=0
 const lengths=[0]
 for(let i=1;i<points.length;i++){
  const [x,y]=points[i],p=points[i-1]
  meters+=Math.hypot(x-p[0],y-p[1])*unit
  lengths.push(meters)
 }
 const path=makeTrack({points})
 const stops=marks.map(([id,name,y])=>{
  const i=points.findIndex(p=>p[1]<=y)
  const f=i?(points[i-1][1]-y)/(points[i-1][1]-points[i][1]):0
  return {id,name,at:i?T.MathUtils.lerp(lengths[i-1],lengths[i],f):0}
 })
 // Look around bends before the walker turns. Keep the avatar aligned with
 // its own tangent, including when jumping directly to a viewing point.
 function sample(d){
  const [x,y]=path(d),[u,v]=path(Math.min(meters,d+6.5))
  const [ax,ay]=path(Math.max(0,d-.35)),[bx,by]=path(Math.min(meters,d+.35))
  const heading=Math.atan2(bx-ax,ay-by)
  const ramp=(a,b)=>T.MathUtils.smoothstep(y,a,b)
  const flag=ramp(1267,1294)*(1-ramp(1298,1325))
  const water=ramp(970,994)*(1-ramp(998,1017))
  const yaw=d>=meters-.25?heading:Math.atan2(u-x,y-v)
  const glance=ramp(1288,1296)*(1-ramp(1299,1311))
  const flagView=T.MathUtils.lerp(yaw,Math.atan2(951-x,y-1257),glance*.87)
  const pitch=.13+.24*ramp(1396,1426)+.05*ramp(1270,1314)+.205*flag+.16*(1-ramp(942,973))-.043*water-.115*(1-ramp(918,925))
  return {x,y,yaw:flagView+.57*water+.25*ramp(935,945)*(1-ramp(946,961)),pitch,heading}
 }
 return {path,meters,stops,sample,points}
}

export function stroll314(args,terrain,move){
 const {path,meters,stops,sample,points}=promenadePath()
 const trace=new Path2D()
 for(const [u,v] of points)trace.lineTo(u,v)
 const initial=stops.findIndex(stop=>stop.id===args.get('stop'))
 let at=stops[initial<0?0:initial].at,playing=false,detached=false,last=''
 const wrap=document.createElement('div')
 wrap.id='stroll314'
 wrap.setAttribute('role','group')
 wrap.setAttribute('aria-label','中轴漫步')
 wrap.innerHTML='<button aria-label="上一站">‹</button><button id="walk314"><i></i><span></span></button><button aria-label="下一站">›</button><em></em>'
 const [prev,toggle,next]=wrap.querySelectorAll('button')
 const label=toggle.querySelector('span'),progress=wrap.querySelector('em')
 const stations=document.createElement('ol')
 stations.className='walk-stations'
 stations.setAttribute('aria-label','中轴漫步六站')
 const buttons=stops.map(({name,at},i)=>{
  const item=document.createElement('li'),button=document.createElement('button')
  button.type='button'
  button.textContent=name
  button.setAttribute('aria-label','第'+(i+1)+'站 '+name)
  button.onclick=()=>jump(at,playing)
  item.append(button);stations.append(item)
  return button
 })
 wrap.insertBefore(stations,next)
 document.body.append(wrap)
 const chapter=()=>{
  let i=stops.length-1
  while(i&&stops[i].at>at+.002)i--
  return i
 }
 function update(){
  const index=chapter(),end=at>=meters
  const key=index*16+8*playing+4*detached+2*end+Number(at===0)
  progress.style.transform='scaleX('+at/meters+')'
  if(key===last)return
  last=key
  wrap.dataset.playing=String(playing)
  wrap.dataset.stop=end?'door':stops[index].id
  buttons.forEach((button,i)=>{
   if(i===index&&!detached)button.setAttribute('aria-current','step')
   else button.removeAttribute('aria-current')
  })
  prev.disabled=index===0&&at===0
  next.disabled=end
  label.textContent=playing?stops[index].name:end?'再走一次':detached?'回到路线':at===0?'中轴漫步':'继续漫步'
  toggle.setAttribute('aria-label',playing?'暂停漫步 · '+stops[index].name:label.textContent)
  prev.title=end?stops[index].name:index>0?stops[index-1].name:'起点'
  next.title=stops[index+1]?.name||'学术中心入口'
 }
 function jump(d,go){
  const pose=sample(d)
  if(!canWalk(terrain,pose.x,pose.y))return
  at=d;detached=false;playing=go&&at<meters
  move(pose,true)
  update()
 }
 function pause(){
  if(playing){playing=false;update()}
 }
 prev.onclick=()=>jump(stops[at>=meters?chapter():Math.max(0,chapter()-1)].at,playing)
 next.onclick=()=>jump(stops[chapter()+1]?.at??meters,playing)
 toggle.onclick=()=>{
  if(playing)pause()
  else if(detached||at>=meters)jump(at>=meters?0:at,true)
  else{playing=true;update()}
 }
 if(initial>=0)jump(at,false)
 if(args.get('stroll')==='1'&&!document.hidden&&!matchMedia('(prefers-reduced-motion: reduce)').matches)playing=true
 update()
 addEventListener('portalopen',pause)
 addEventListener('blur',pause)
 document.addEventListener('visibilitychange',pause)
 return {
  pause,
  reset(){playing=false;at=0;detached=false;update()},
  get active(){return playing},
  radar(ctx){
   if(wrap.hidden||detached||at>=meters)return
   ctx.save()
   ctx.lineJoin='round';ctx.lineWidth=10;ctx.strokeStyle='#123448';ctx.stroke(trace)
   ctx.lineWidth=5;ctx.strokeStyle='#ffda88';ctx.stroke(trace)
   ctx.restore()
  },
  step(dt,x,y,manual,hide,speed){
   if(wrap.hidden!==hide)wrap.hidden=hide
   if(manual||hide||document.hidden||document.querySelector('dialog[open]'))pause()
   if(!playing){
    const p=path(at)
    const away=Math.hypot(x-p[0],y-p[1])>.6
    if(away!==detached){detached=away;update()}
    return
   }
   if(dt<=0)return
   const d=Math.min(meters,at+dt*(meters-at<7?Math.min(speed,1.48):speed))
   for(let s=at;s<d;s+=.18){
    if(!canWalk(terrain,...path(Math.min(s+.18,d)))){pause();return}
   }
   at=d
   move(sample(at),false,dt)
   if(at>=meters)playing=false
   update()
  }
 }
}
