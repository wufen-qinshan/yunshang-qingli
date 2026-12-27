import * as T from './vendor/three.module.js'
import {sample} from './circuit49.js'
import {student,defaults} from './student.js'
import {coupe} from './fastback.js'
import {unit,elevation,canWalk} from './terrain.js'
const near=(p,q)=>Math.hypot(p.x-q.x,p.y-q.y)*unit
// The patrol follows recorded, traversable positions. It never needs a straight line through a building.
export function patrol(scene,terrain,{offset,valid,ping,car,hud,finish}){
 const van=coupe(scene,true),officer=student(true)
 officer.dress({...defaults,hat:1,top:3,coat:8,pants:1,bag:3})
 const badge=document.createElement('canvas');badge.width=256;badge.height=80
 const ctx=badge.getContext('2d')
 ctx.fillStyle='#ffcb53';ctx.fillRect(0,0,256,80)
 ctx.font='900 48px system-ui';ctx.textAlign='center';ctx.fillStyle='#142c40';ctx.fillText('校园保安',128,57)
 const map=new T.CanvasTexture(badge);map.colorSpace=T.SRGBColorSpace
 const mark=new T.Sprite(new T.SpriteMaterial({map,depthWrite:false}))
 mark.scale.set(1.24,.39,1);mark.position.y=2.09
 officer.root.add(mark);scene.add(officer.root)
 const vest=officer.root.getObjectByName('body')
 for(const h of [.19,.33]){
  const strip=new T.Mesh(new T.CylinderGeometry(.225,.216,.047,16,1,true),new T.MeshStandardMaterial({color:0xe8ed68,emissive:0x606913}))
  strip.scale.z=.66;strip.position.y=h;vest.add(strip)
 }
 const path=[],unitCar={},guard={}
 // The on-duty officer walks a beat parallel to the southern approach.
 // Dispatch follows the recorded vehicle track, never a shortcut through a wall.
 let response=0,beatTime=0
 function beat(p,dt,clock){
  beatTime=(beatTime+dt)%74
  const forward=beatTime<37,leg=forward?beatTime:beatTime-37
  const progress=Math.min(1,leg/32)
  const lane=sample(0,148+39*(forward?progress:1-progress))
  const v=lane.at(9.2,.058)
  Object.assign(guard,{x:825+v.x/unit,y:760.5+v.z/unit,a:-lane.rot+(forward?0:Math.PI)})
  const distance=near(guard,p)
  officer.root.visible=distance<78&&distance>1.3
  mark.visible=distance<16
  if(!officer.root.visible)return
  officer.root.position.copy(v)
  const looking=leg>32||phase==='notice'
  const yaw=looking?Math.atan2(p.x-guard.x,guard.y-p.y):guard.a
  officer.pose(dt,looking?0:dt*39/32,yaw,false,clock)
 }
 let phase,reason,elapsed,pulse,hold,side,total,releaseTime
 const bar=document.createElement('div')
 bar.id='status44';bar.innerHTML='<i></i><i></i><i></i><span></span>';hud.append(bar)
 const label=bar.querySelector('span')
 function reset(){
  phase='clear';response=0;elapsed=pulse=hold=total=releaseTime=0;reason='';side=-1
  van.root.visible=officer.root.visible=false
  path.length=0;hud.dataset.alert=phase;bar.hidden=true
 }
 reset()
 function send(p){
  let start=0
  for(let i=path.length-1;i>=0;i--)if(near(p,path[i])>=29){start=i;break}
  path.splice(0,start)
  const first=path[0]||p
  if(near(first,p)<7){
   const q=offset(first,0,-13)
   if(valid(terrain,q)&&[2,4,6,8,10,12].every(d=>valid(terrain,offset(first,0,-d))))path.unshift(q)
  }
  Object.assign(unitCar,path[0]||p,{v:0,steer:0})
  phase='chase';van.root.visible=true;ping('dash')
 }
 function advance(p,goal,budget,gap){
  const d=near(p,goal)
  if(d<=gap+.001)return 0
  const n=Math.min(d-gap,budget),r=n/d
  p.a=Math.atan2(goal.x-p.x,p.y-goal.y)
  p.x+=(goal.x-p.x)*r;p.y+=(goal.y-p.y)*r
  return n
 }
 function run(p,target,speed,dt,gap){
  let budget=speed*dt
  while(path.length&&budget>.00001){
   const next=path[0]
   const max=near(p,target)-gap
   if(max<=.005)break
   const use=advance(p,next,Math.min(max,budget),0)
   budget-=use
   if(near(p,next)<.002)path.shift()
   else break
  }
  if(!path.length&&budget>0)budget-=advance(p,target,budget,gap)
  return dt?(speed*dt-budget)/dt:0
 }
 function windowSide(){
  const q=offset(car,side*1.67,.24)
  return canWalk(terrain,q.x,q.y)?q:offset(car,-side*1.67,.24)
 }
 function dismount(p,driving){
  phase='foot';hold=0;mark.visible=true
  const a=offset(unitCar,-1.69,1.08)
  side=canWalk(terrain,a.x,a.y)?-1:1
  Object.assign(guard,offset(unitCar,side*1.69,1.08))
  officer.root.visible=true
  if(driving)path.length=0
  else{
   const first=path.findIndex(q=>q.walk)
   path.splice(0,first<0?path.length:first)
  }
 }
 function update(dt,clock,p,driving,damage){
  if(dt<=0)return
  if(phase==='clear'||phase==='notice'){
   beat(p,dt,clock)
   if(!path.length||near(path.at(-1),p)>.48)path.push({...p,walk:!driving})
   if(path.length>120)path.shift()
   if(damage&&phase==='clear'){
    reason=damage;phase='notice';response=1.15;ping('tick')
    if(officer.root.visible)officer.gesture('wave')
   }
   if(phase==='notice'&&(response-=dt)<=0)send(p)
  }
  if(phase==='chase'||phase==='search'||phase==='foot'){
   elapsed+=dt;pulse-=dt
   if(pulse<=0){ping('tick');pulse=3}
   if(!path.length||near(path.at(-1),p)>.45)path.push({...p,walk:!driving})
   if(phase==='chase'||phase==='search'){
    officer.root.visible=true;mark.visible=false
    unitCar.v=run(unitCar,p,phase==='search'?13:Math.min(22,14+elapsed*1.6),dt,driving?5.85:7.3)
    const seat=offset(unitCar,-.397,0)
    officer.root.position.set((seat.x-825)*unit,elevation(unitCar.x,unitCar.y)*unit-.12,(seat.y-760.5)*unit)
    officer.pose(dt,0,unitCar.a,true,clock)
    const close=near(unitCar,p)<(driving?6.6:8)
    if(close&&(!driving||Math.abs(car.v)<4))hold+=dt
    else hold=Math.max(0,hold-dt*2)
    if(close&&hold>(driving?1.45:.65)){
     car.v=0
     dismount(p,driving)
    }
   }
   if(phase==='foot'){
    const goal=driving?windowSide():p
    if(driving)path.length=0
    const speed=run(guard,goal,6.9,dt,driving?.12:1.04)
    guard.a=Math.atan2(p.x-guard.x,guard.y-p.y)
    officer.root.position.set((guard.x-825)*unit,.026+elevation(guard.x,guard.y)*unit,(guard.y-760.5)*unit)
    officer.pose(dt,speed*dt,guard.a,false,clock)
    if(near(guard,goal)<(driving?.38:1.28)){
     officer.gesture('wave')
     phase='caught';total=0;car.v=0;ping('dash')
    }
   }
   const dist=near(phase==='foot'?guard:unitCar,p)
   if(phase==='chase'&&dist>46&&!damage)phase='search'
   if(phase==='search'&&(dist<42||damage))phase='chase'
   releaseTime=phase==='search'?releaseTime+dt:0
   if(releaseTime>=2.4||path.length>430){reset();ping('win')}
  }else if(phase==='caught'){
   total+=dt;officer.pose(dt,0,guard.a,false,clock)
   if(total>1.55){phase='result';finish(reason)}
  }
  if(van.root.visible)van.pose({...unitCar,v:['chase','search'].includes(phase)?unitCar.v:0},dt,clock,!['chase','search'].includes(phase))
  hud.dataset.alert=phase
  const hot=phase!=='clear'
  bar.hidden=!hot
  if(!hot)return
  const level=phase==='notice'||phase==='search'?1:phase==='chase'&&elapsed<5?2:3
  bar.style.setProperty('--level',level)
  label.textContent=phase==='notice'?'护栏倒地 · 保安已接报':phase==='search'?'搜索中 · '+(2.4-releaseTime).toFixed(1)+' 秒后脱离':phase==='chase'?reason+' · 巡逻车 '+Math.round(near(p,unitCar))+' m':phase==='foot'?'保安正在靠近':'已被保安拦下'
 }
 function radar(g){
  for(const [q,visible] of [[unitCar,van.root.visible],[guard,officer.root.visible&&phase!=='chase'&&phase!=='search']]){
   if(!visible)continue
   g.beginPath();g.arc(q.x,q.y,6,0,7);g.fillStyle=phase==='clear'?'#1460ac':'#ed4224';g.fill();g.strokeStyle='#fff';g.lineWidth=2;g.stroke()
  }
 }
 return {get phase(){return phase},get frozen(){return ['foot','caught','result'].includes(phase)},get side(){return side},get guard(){return guard},reset,update,radar}
}
