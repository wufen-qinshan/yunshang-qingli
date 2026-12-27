import {axle74} from './axle74.js'
import * as T from './vendor/three.module.js'
import {mergeGeometries} from './vendor/utils/BufferGeometryUtils.js'
import {Path,followLoop} from './vendor/yuka-loop.js'
import {traffic52,box52,player52} from './traffic52.js'
import {unit} from './terrain.js'
import {sample,spans} from './circuit49.js'

// The shuttle uses the oncoming outer lane. Round the four corners before
// sampling waypoints, so the bus never teleports or pivots at a junction.
export function route51(){
 const stations=new Set(),points=[]
 for(const i of [0,3,2,1]){
  const L=spans[i],next=(i+3)%4
  const n=Math.ceil((L-25)/5)
  for(let j=0;j<=n;j++){
   const d=L-12.5-(L-25)*j/n
   const pt=sample(i,d).at(-4.9)
   if(j===Math.round(n*.39))stations.add(pt)
   points.push(pt)
  }
  const bend=new T.QuadraticBezierCurve3(points.at(-1),sample(i,0).at(-4.9,0,4.9),sample(next,spans[next]-12.5).at(-4.9))
  for(let j=1;j<6;j++)points.push(bend.getPointAt(j/6))
 }
 return {points,stations}
}
export function pilot51(route,start){
 const path=new Path(),n=route.points.length
 path.loop=true
 for(let j=1;j<=n;j++)path.add(route.points[(start+j)%n])
 const vehicle={position:route.points[start].clone(),velocity:new T.Vector3(),maxSpeed:7.6}
 const velocity=vehicle.velocity,position=vehicle.position,force=new T.Vector3(),delta=new T.Vector3()
 let stop=0,served=null
 return {position,velocity,get stopped(){return stop>0},step(dt,player){
  if(dt<=0)return
  const goal=path.current()
  delta.subVectors(goal,position).normalize()
  const x=player.x-position.x,z=player.z-position.z,dist=x*delta.x+z*delta.z
  const yieldToPlayer=dist>0&&dist<14&&Math.abs(z*delta.x-x*delta.z)<2.45
  if(route.stations.has(goal)&&served!==goal&&position.distanceTo(goal)<3.35){
   served=goal;stop=3.5
  }
  stop=Math.max(0,stop-dt)
  const speed=stop>0?0:yieldToPlayer?Math.max(0,dist-6)*.8:7.6
  vehicle.maxSpeed=speed
  followLoop(path,vehicle,force,2.4)
  velocity.addScaledVector(force,1-Math.exp(-dt*5))
  position.addScaledVector(velocity,dt)
 }}
}
export function busModel(destination='01  校园环线'){
 const group=new T.Group(),parts=[],glazing=[]
 function shape(geo,hex,pack=parts){
  const g=geo.index?geo.toNonIndexed():geo;g.deleteAttribute('uv')
  const raw=new Float32Array(g.attributes.position.count*3),color=new T.Color(hex)
  for(let j=0;j<raw.length;j+=3)color.toArray(raw,j)
  g.setAttribute('color',new T.BufferAttribute(raw,3));pack.push(g)
 }
 function box(x,y,z,w,h,d,c,pack=parts){shape(new T.BoxGeometry(w,h,d).translate(x,y,z),c,pack)}
 function chamfer(rows,color,pack=parts){
  const v=[];let last
  for(const [y,w,l,r] of rows){
   const pts=[[-w+r,y,-l],[w-r,y,-l],[w,y,-l+r],[w,y,l-r],[w-r,y,l],[-w+r,y,l],[-w,y,l-r],[-w,y,-l+r]]
   if(last)for(let i=0;i<8;i++){const j=(i+1)%8;v.push(...last[i],...last[j],...pts[i],...pts[i],...last[j],...pts[j])}
   last=pts
  }
  for(let i=1;i<7;i++)v.push(...last[0],...last[i+1],...last[i])
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(v,3));g.computeVertexNormals();shape(g,color,pack)
 }
 const white=0xe9f1ef,glass=0x233b4d,teal=0x087d82,navy=0x152c3b,gold=0xe7bd60,metal=0x8799a3
 // Rounded coach body with painted panels, inset window strips and roof air conditioner.
 chamfer([[.30,.98,2.85,.18],[.42,1.10,2.97,.17],[1.38,1.12,2.98,.14]],white)
 chamfer([[1.35,1.075,2.91,.16],[2.42,1.065,2.87,.14]],glass,glazing)
 chamfer([[2.40,1.12,2.91,.15],[2.57,1.12,2.91,.16],[2.65,.99,2.78,.19]],white)
 box(0,.91,0,2.25,.45,5.69,teal);box(0,.36,0,2.18,.12,5.76,navy)
 box(0,2.71,.39,1.44,.16,2.12,0xb6c4c6)
 for(let j=0;j<8;j++)box(0,2.805,-.45+j*.22,1.13,.026,.072,metal)
 for(const s of [-1,1]){
  box(s*1.124,1.17,0,.026,.061,5.72,gold)
  box(s*1.126,.53,0,.026,.061,5.66,navy)
  for(let j=0;j<6;j++){
   const z=-2.28+j*.91
   box(s*1.08,1.98,z,.035,.94,.79,0x35586a,glazing)
   box(s*1.106,1.49,z,.05,.06,.85,white)
   box(s*1.107,2.48,z,.045,.045,.86,white)
   box(s*1.109,1.98,z-.45,.067,1.08,.073,white)
  }
  for(let j=0;j<4;j++)box(s*1.129,.73,1.35+j*.19,.024,.038,.085,navy)
  box(s*1.126,.68,.32,.025,.18,1.03,teal)
  box(s*.79,.80,-2.997,.43,.15,.038,0xe6fff2)
  box(s*.88,.92,2.995,.18,.45,.037,0xfd4533)
  box(s*.88,1.19,2.996,.18,.065,.04,gold)
  box(s*1.18,2.08,-2.63,.20,.11,.37,navy)
  box(s*1.28,1.89,-2.83,.16,.36,.18,0x283e48)
  // Running gear is a separate rotating group; geometry remains shared by clones.
  for(const z of [-1.94,1.85]){
   const wheel=new T.Group();wheel.name='busWheel65:'+s+':'+z;wheel.position.set(s*1.055,.40,z);group.add(wheel);const wheelParts=[]
   for(const [shift,radius,width,c] of [[0,.398,.29,0x151d24],[0,.365,.30,0x252f37],[s*.16,.245,.035,metal],[s*.184,.116,.035,navy]]){
    shape(new T.CylinderGeometry(radius,radius,width,24).rotateZ(Math.PI/2).translate(shift,0,0),c,wheelParts)
   }
   for(let k=0;k<6;k++){const a=k*Math.PI/3;shape(new T.CylinderGeometry(.022,.022,.018,7).rotateZ(Math.PI/2).translate(s*.205,.16*Math.cos(a),.16*Math.sin(a)),0xdadfdc,wheelParts)}
   wheel.add(new T.Mesh(mergeGeometries(wheelParts),new T.MeshStandardMaterial({vertexColors:true,roughness:.65})))
  }
 }
 box(0,.44,-2.996,1.85,.13,.06,navy);box(0,.53,2.997,1.85,.135,.06,navy)
 box(0,.91,-2.997,1.05,.36,.035,navy)
 for(let n=0;n<5;n++)box(0,.78+n*.052,-3.022,.98,.019,.022,metal)
 // A slightly inset panoramic windscreen and a pair of physical wiper arms.
 box(0,1.94,-2.914,1.94,.98,.045,0x3c6575,glazing)
 for(const side of [-1,1]){
  shape(new T.BoxGeometry(.46,.025,.025).rotateZ(side*.35).translate(side*.42,1.52,-2.95),navy)
  box(side*.72,1.42,-2.945,.056,.16,.04,gold)
 }
 box(1.128,1.43,-1.16,.034,1.83,1.3,navy)
 box(1.151,1.59,-1.16,.025,1.41,1.14,glass,glazing);box(1.176,1.48,-1.16,.025,1.65,.05,metal)
 const body=new T.Mesh(mergeGeometries(parts),new T.MeshStandardMaterial({vertexColors:true,roughness:.4,metalness:.12,side:T.DoubleSide}))
 body.receiveShadow=true;group.add(body)
 const windows=new T.Mesh(mergeGeometries(glazing),new T.MeshStandardMaterial({vertexColors:true,roughness:.2,metalness:.32,side:T.DoubleSide}));group.add(windows)
 const shade=document.createElement('canvas');shade.width=shade.height=64
 const ctx=shade.getContext('2d'),r=ctx.createRadialGradient(32,32,1,32,32,32)
 r.addColorStop(0,'#000c');r.addColorStop(.63,'#0008');r.addColorStop(1,'#0000')
 ctx.fillStyle=r;ctx.fillRect(0,0,64,64)
 const ellipse=new T.Mesh(new T.PlaneGeometry(3.9,8.6).rotateX(-Math.PI/2),new T.MeshBasicMaterial({map:new T.CanvasTexture(shade),transparent:true,depthWrite:false}))
 ellipse.position.y=.018;group.add(ellipse)
 const c=document.createElement('canvas');c.width=512;c.height=100
 const g=c.getContext('2d');g.fillStyle='#10242b';g.fillRect(0,0,512,100);g.font='800 67px Microsoft YaHei';g.fillStyle='#ffdf86';g.textAlign='center';g.fillText(destination,256,75)
 const tex=new T.CanvasTexture(c);tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=4
 const panel=new T.MeshBasicMaterial({map:tex})
 for(const s of [-1,1]){
  const sign=new T.Mesh(new T.PlaneGeometry(1.95,.36),panel)
  sign.position.set(0,2.32,3.02*s);sign.rotation.y=s<0?Math.PI:0;group.add(sign)
  const side=new T.Mesh(new T.PlaneGeometry(1.55,.29),panel)
  side.position.set(s*1.135,1.21,1.43);side.rotation.y=s*Math.PI/2;group.add(side)
 }
 return group
}
export function rollBus65(group,speed,dt,steer=0){
 for(const wheel of group.children)if(wheel.name.startsWith('busWheel65:')){
  if(wheel.position.z<0)wheel.rotation.y=-axle74(steer,wheel.position.x,3.79)
  wheel.children[0].rotation.x-=speed*dt/.398
 }
}
export function shuttle51(scene){
 const route=route51(),model=busModel(),player=new T.Vector3()
 const fleet=[0,1,2,3].map((k)=>{
  const bus=model.clone()
  scene.add(bus)
  const index=(Math.round(route.points.length*k/4)+66)%route.points.length
  const pilot=pilot51(route,index)
  const from=pilot.position,to=route.points[(index+1)%route.points.length]
  const angle=Math.atan2(to.x-from.x,from.z-to.z)
  return {pilot,bus,angle,body:box52(from.x,from.z,angle,1.24,3.06)}
 })
 const traffic=traffic52(fleet)
 return {...traffic,step(p,dt,parked=p){
  player.set((p.x-825)*unit,0,(p.y-760.5)*unit)
  const car=player52(parked),foot=p===parked?null:player52(p,true)
  for(const o of fleet){
   const {pilot,bus}=o
   traffic.move(o,dt,player,car,foot)
   bus.visible=player.distanceToSquared(pilot.position)<320**2
   if(!bus.visible)continue
   bus.position.copy(pilot.position);bus.position.y=.044
   bus.rotation.y=-o.angle
   rollBus65(bus,pilot.velocity.length(),dt)
  }
 },radar(g){
  for(const {pilot:{position:p}} of fleet){
   g.beginPath();g.arc(825+p.x/unit,760.5+p.z/unit,5.1,0,Math.PI*2);g.fillStyle='#15d5e0';g.fill();g.lineWidth=2;g.strokeStyle='#0a3e45';g.stroke()
  }
 }}
}

