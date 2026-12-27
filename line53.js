import * as T from './vendor/three.module.js'
import {mergeGeometries} from './vendor/utils/BufferGeometryUtils.js'
import {box52,player52,overlap52} from './traffic52.js'
import {unit} from './terrain.js'
import {sample} from './circuit49.js'
import {busModel,rollBus65} from './shuttle51.js'
import {student,defaults} from './student.js'

export const stops53=[
 {name:'西教学区',d:107,board:2,leave:0},
 {name:'正南门',d:254,board:1,leave:1},
 {name:'东体育场',d:484,board:0,leave:2}
]
const marker=d=>sample(0,d).at(5.18)
const grid=v=>({x:v.x/unit+825,y:v.z/unit+760.5})
const pos=p=>new T.Vector3((p.x-825)*unit,0,(p.y-760.5)*unit)
const clamp=T.MathUtils.clamp
const amber=0xffc054,slate=0x14303c,ivory=0xf5f2d9
function label(text,w,h,color='#ffe6a4',background='#102c38'){
 const c=document.createElement('canvas');c.width=768;c.height=144
 const g=c.getContext('2d')
 g.fillStyle=background;g.fillRect(0,0,768,144)
 g.fillStyle=color;g.textAlign='center';g.font='900 96px Microsoft YaHei';g.fillText(text,384,107,730)
 const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace;map.anisotropy=4
 return new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({map}))
}
function kit(root){
 const parts=[]
 return {
  box(x,y,z,w,h,d,c){
   const geo=new T.BoxGeometry(w,h,d).toNonIndexed(),cols=new Float32Array(geo.attributes.position.count*3)
   const tone=new T.Color(c)
   for(let j=0;j<cols.length;j+=3)tone.toArray(cols,j)
   geo.translate(x,y,z);geo.setAttribute('color',new T.BufferAttribute(cols,3))
   parts.push(geo)
  },
  finish(){
   const mesh=new T.Mesh(mergeGeometries(parts),new T.MeshStandardMaterial({vertexColors:true,roughness:.55}))
   mesh.receiveShadow=true;root.add(mesh);return mesh
  }
 }
}
function shelter(scene,stop,i){
 const t=sample(0,stop.d),group=new T.Group()
 group.position.copy(t.at(0));group.rotation.y=t.rot;scene.add(group)
 const {box,finish}=kit(group)
 box(9.7,.1,0,4.2,.18,12.5,0xbfb8a4)
 for(const z of [-4.6,-1.7,1.7,4.6]){
  box(11.04,1.75,z,.15,3.2,.15,slate)
  box(10.03,3.24,z,2.1,.12,.12,slate)
 }
 box(10,3.43,0,3.7,.23,10.48,slate)
 box(10,3.57,0,3.77,.07,10.61,amber)
 box(10.94,1.68,0,.1,2.81,9.3,0x337481)
 for(let j=0;j<25;j++)box(10.83,1.47,-4.43+j*.37,.07,2.2,.055,0x89b4aa)
 for(const z of [-3.04,3.04]){
  box(10.33,.68,z,.58,.12,2.5,0xcc863b)
  for(const a of [-.89,.89])box(10.33,.42,z+a,.34,.52,.09,slate)
 }
 box(8.35,2.25,-5.47,.12,4.4,.12,slate)
 box(8.35,4.43,-5.47,2.36,.74,.16,amber)
 for(const s of [-1,1]){
  box(5.05,.066,s*6.66,4.16,.024,.17,amber)
  for(let j=0;j<8;j++)box(5.05+s*2.08,.063,5.95-1.7*j,.14,.02,1.31,amber)
 }
 finish().castShadow=true
 const front=label(stop.name,2.21,.57,'#123240','#ffca55')
 front.position.set(8.35,4.43,-5.38);group.add(front)
 const head=label('S0'+(i+1)+'   '+stop.name,5,.65,'#ffffff','#125567')
 head.position.set(8.13,3.1,0);head.rotation.y=-Math.PI/2;group.add(head)
 const timetable=label('01   校园接驳',2.92,.56)
 timetable.rotation.y=-Math.PI/2;timetable.position.set(10.76,2.22,0);group.add(timetable)
 return group
}

// One atlas for the rear window, number plate and mountain livery.
function livery(root){
 const canvas=document.createElement('canvas')
 canvas.width=1024;canvas.height=512
 const g=canvas.getContext('2d')
 const glass=g.createLinearGradient(0,0,0,240)
 glass.addColorStop(0,'#274c60');glass.addColorStop(.63,'#65919b');glass.addColorStop(1,'#213d4a')
 g.fillStyle=glass;g.fillRect(0,0,1024,240)
 function range(y,amplitude,color,offset){
  g.fillStyle=color;g.beginPath();g.moveTo(0,240)
  for(let x=0;x<=1024;x+=4){
   const t=x+offset
   g.lineTo(x,y+amplitude*(.59*Math.sin(t*.013)+.28*Math.cos(t*.032)+.13*Math.sin(t*.074)+.035*Math.sin(t)))
  }
  g.lineTo(1024,240);g.fill()
 }
 range(105,72,'#3b6170',70)
 range(137,59,'#294554',10)
 range(172,46,'#162f3d',210)
 g.fillStyle='#ffdaa323'
 for(let i=20;i<236;i+=22)g.fillRect(0,i,1024,1.3)
 g.fillStyle='#071923'
 for(const x of [126,892]){
  g.fillRect(x,0,9,240)
  g.fillRect(x-14,168,37,44)
 }
 g.fillStyle='#fff5d5';g.fillRect(0,240,1024,124)
 g.fillStyle='#07757a'
 for(let i=0;i<2;i++){
  const x=56+i*81
  g.beginPath();g.moveTo(x,341);g.lineTo(x+65,267);g.lineTo(x+130,341)
  g.lineTo(x+92,341);g.lineTo(x+65,307);g.lineTo(x+37,341);g.fill()
 }
 g.font='900 74px Microsoft YaHei';g.fillText('云 上 青 理',355,326,460)
 g.fillStyle='#d8922d';g.fillRect(885,253,120,98)
 g.fillStyle='#152e3e';g.font='900 82px Arial';g.fillText('01',898,331)
 g.fillStyle='#ffc035';g.fillRect(0,364,1024,148)
 g.font='900 126px Arial';g.fillStyle='#112531';g.textAlign='center';g.fillText('QL · 053',512,485)
 const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace;map.anisotropy=4
 const panels=[]
 for(const [w,h,y,z,a,b] of [[2.165,.705,1.755,3.019,1,239],[2.18,.269,1.265,3.025,241,363],[.57,.172,.67,3.054,365,511]]){
  const geo=new T.PlaneGeometry(w,h),uv=geo.attributes.uv
  for(let i=0;i<uv.count;i++)uv.setY(i,1-(uv.getY(i)?a:b)/512)
  panels.push(geo.translate(0,y,z))
 }
 root.add(new T.Mesh(mergeGeometries(panels),new T.MeshBasicMaterial({map})))
}
function schoolBus(scene){
 const root=busModel('01  校园接驳')
 livery(root)
 scene.add(root)
 const {box,finish}=kit(root)
 // Rear equipment and the LED destination board face the follow camera.
 box(0,.39,3.035,2.28,.17,.13,slate)
 box(0,.67,3.032,.57,.19,.037,amber)
 for(let j=0;j<3;j++)box(0,.94+j*.074,3.035,1.3,.04,.034,slate)
 for(const s of [-1,1]){
  box(s*.87,1.87,3.01,.035,.78,.08,slate)
  box(s*.84,2.66,-2.16,.23,.09,.16,amber)
  for(let j=0;j<9;j++)box(s*.4,2.79,-.56+j*.26,.58,.03,.105,0x67818b)
  box(s*1.135,1.19,0,.02,.095,5.81,amber)
 }
 box(1.146,1.31,-1.17,.032,2.02,1.29,0x142229)
 box(1.21,.35,-1.17,.27,.12,1.34,slate)
 finish()
 const route=label('01   校园接驳',2.09,.4)
 route.position.set(0,2.32,3.054);root.add(route)
 const doors=[-1,1].map(s=>{
  const door=new T.Group(),panels=kit(door)
  panels.box(0,0,0,.04,1.99,.64,ivory)
  panels.box(.025,.17,0,.02,1.41,.57,slate)
  panels.box(.04,.04,s*-.17,.04,.38,.037,amber)
  panels.finish();door.position.set(1.19,1.33,-1.17)
  root.add(door);return door
 })
 const lamps=new T.MeshBasicMaterial({color:0xb21d19})
 for(const s of [-1,1]){
  const m=new T.Mesh(new T.BoxGeometry(.145,.4,.042),lamps)
  m.position.set(s*.952,.904,3.07);root.add(m)
 }
 return {root,pose(p,dt,clock,braking){
  root.position.copy(pos(p));root.position.y=.045;root.rotation.y=-p.a;rollBus65(root,p.v,dt,p.wheel||0)
  lamps.color.setHex(braking||p.v===0?0xff492b:0x99231c)
 },door(t){doors.forEach((v,i)=>v.position.z=-1.17+(i?1:-1)*(.327+.58*t))},cockpit(){},respray(){}}
}
export function line53(scene,car,ping){
 const auto=schoolBus(scene)
 const barriers=stops53.map((stop,i)=>{
  const platform=shelter(scene,stop,i),p=sample(0,stop.d).at(9.8)
  return box52(p.x,p.z,-platform.rotation.y,1.94,6.25)
 })
 function blocks(p){
  const b=player52(p)
  return barriers.some(o=>overlap52(b,o))
 }
 // Gentle heading correction only when already following the right lane.
 function assist(){
  if(car.v<1||done)return 0
  const p=pos(car),d=p.x-sample(0,0).at().x
  const t=sample(0,d),e=t.at(5.18).sub(p)
  if(Math.abs(e.z)>3||Math.cos(car.a+t.rot)<.94)return 0
  const aim=t.at(5.18,0,10).sub(p)
  return clamp(Math.sin(Math.atan2(aim.x,-aim.z)-car.a)*3,-.48,.48)
 }
 const passengers=[0,1].map(i=>{
  const a=student(true)
  a.dress({...defaults,role:i,hair:i*2,coat:i?0:4,top:1,pants:1,bag:i?1:0})
  scene.add(a.root);return a
 })
 const bay=new T.Mesh(new T.PlaneGeometry(4.01,13.2).rotateX(-Math.PI/2),new T.MeshBasicMaterial({color:0x40faba,transparent:true,opacity:.27,depthWrite:false}))
 scene.add(bay)
 let index,dwell,aboard,hits,elapsed,served,done,accuracy,previousHit,ready,braking
 const hold=3.45
 function reset(){
  Object.assign(car,grid(marker(60)),{a:-sample(0,60).rot,v:0,bus:true,wheel:0,slip:0,steer:0})
  index=aboard=hits=elapsed=served=accuracy=0;dwell=-1;done=false;previousHit=-10;ready=true;braking=false
  bay.visible=true;auto.door(0)
 }
 reset()
 function run(dt,impact,neutral){
  if(done)return {title:"三站接驳完成",sub:"全员已送达"}
  if(!neutral)ready=false
  if(!ready||elapsed)elapsed+=dt
  if(impact>1.5&&elapsed-previousHit>1){previousHit=elapsed;hits++}
  const stop=stops53[index],t=sample(0,stop.d),target=marker(stop.d)
  const delta=target.clone().sub(pos(car))
  const forward=t.at(0,0,1).sub(t.at(0)),right=t.at(1).sub(t.at(0))
  const d=delta.dot(forward),side=delta.dot(right),dist=delta.length()
  const aligned=Math.cos(car.a+t.rot)>.91
  const within=Math.abs(d)<=4.1&&Math.abs(side)<1.86&&aligned
  bay.position.copy(target);bay.position.y=.073;bay.rotation.y=t.rot
  bay.material.opacity=within?.47:.24
  if(dt>0&&within&&dwell<0&&Math.abs(car.v)<.18){
   dwell=0;car.v=0;accuracy+=Math.max(0,1-Math.abs(d)/6-Math.abs(side)/5);ping('tick')
  }
  if(dwell>=0){
   dwell+=dt;car.v=0
   auto.door(clamp(Math.min(dwell,hold-dwell)*2.8,0,1))
  }
  const hatch=pos(car).add(new T.Vector3(1.44,0,-1.17).applyAxisAngle(new T.Vector3(0,1,0),-car.a))
  for(let i=0;i<passengers.length;i++){
   const a=passengers[i],leaving=i<stop.leave
   const walk=clamp((dwell-.38-.65*i)/2.13,0,1)
   a.root.visible=dist<100&&(leaving?walk>0:walk<1)
   if(!a.root.visible)continue
   const bench=t.at(8.62+i*.32,0,1.53-2.95*i)
   const r=leaving?1-walk:walk
   const step=bench.distanceTo(hatch)/2.13
   a.root.position.lerpVectors(bench,hatch,r)
   a.root.position.y=.055+.16*(1-r)+.26*Math.max(0,(r-.85)/.15)
   const v=leaving?bench.clone().sub(hatch):hatch.clone().sub(bench)
   a.pose(dt,walk>0&&walk<1?step*dt:0,walk>0?Math.atan2(v.x,-v.z):-t.rot-Math.PI/2,false,elapsed)
  }
  const speed=Math.abs(car.v),brakeDist=speed*speed/20+speed*.165
  braking=dwell<0&&d>4.1&&car.v>.5&&(d<brakeDist+.25||braking&&d<brakeDist+3.45)
  const cue=dwell>=0?(['上车 2 人','下车 1 人，上车 1 人','下车 2 人'][index]+' · ')+Math.max(0,hold-dwell).toFixed(1)+' 秒':!aligned?'调整车头，沿南侧主路向东':d< -4.1?'已过站 · 按 ↓ 倒回':Math.abs(side)>1.86&&d<25?(side>0?'靠右驶入站台':'向左修正'):within?'请刹停 · 自动开门':braking?'现在按 ↓ 刹车':'前方 '+Math.round(dist)+' m · '+(ready?'按 ↑ 发车':'靠右进站')
  const report={title:'0'+(index+1)+' / 03　'+stop.name,sub:cue}
  if(dwell>=hold){
   aboard+=stop.board-stop.leave;served+=stop.leave
   index++;dwell=-1;auto.door(0)
   if(index===stops53.length){
    done=true;bay.visible=false
    passengers.forEach(a=>a.root.visible=false)
    const score=Math.max(0,Math.round(70+accuracy*10-hits*8))
    let best=score
    try{best=Math.max(score,Number(localStorage.getItem('campus-line53'))||0);localStorage.setItem('campus-line53',best)}catch{}
    report.done='已送达 '+served+' 人 · 用时 '+elapsed.toFixed(1)+' 秒 · 碰撞 '+hits+' 次。本次 '+score+' 分，本机最佳 '+best+' 分。'
    ping('win')
   }else ping('dash')
  }
  return report
 }
 function radar(g){
  const next=stops53[index]
  if(!next)return
  const q=grid(marker(next.d))
  g.fillStyle='#ffdc5e';g.strokeStyle='#14333b';g.lineWidth=3
  g.beginPath();g.arc(q.x,q.y,10,0,Math.PI*2);g.fill();g.stroke()
 }
 return {auto,blocks,assist,run,reset,radar,get boarding(){return dwell>=0},get locked(){return done||dwell>=0},get index(){return index},get aboard(){return aboard},get done(){return done}}
}

