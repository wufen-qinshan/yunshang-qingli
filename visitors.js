import * as T from './vendor/three.module.js'
import {unit} from './terrain.js'
import {defaults,student} from './student.js'

// Batch the remote skeletons by primitive. Materials and meshes on the local player stay independent.
export function crowd(send,zoneChange){
 const group=new T.Group(),players=new Map(),point=new T.Vector3(),eye=new T.Vector3()
 const pane=document.createElement('div')
 pane.id='nameplates';document.body.append(pane)
 // A batch per wardrobe section keeps the draw count independent of the player count.
 const batch=[],byGeometry=new Map()
 const plain=new T.MeshStandardMaterial({roughness:.82}),colored=new T.MeshStandardMaterial({roughness:.82,vertexColors:true})
 function section(part){
  const geo=part.geometry
  let m=byGeometry.get(geo)
  if(!m){
   m=new T.InstancedMesh(geo,part.material.transparent?part.material:geo.attributes.color?colored:plain,30)
   m.frustumCulled=false;m.count=0;m.instanceMatrix.setUsage(T.DynamicDrawUsage)
   group.add(m);batch.push(m);byGeometry.set(geo,m)
  }
  return m
 }
 let active='',last=0,prior='',changed=false,cam,local
 function disposeGuest(v){
  v.actor.dispose();v.node.remove()
  if(!v.car)return
  const assets=new Set()
  v.car.root.traverse(m=>{if(m.isMesh){assets.add(m.geometry);assets.add(m.material);if(m.material.map)assets.add(m.material.map)}})
  for(const a of assets)a.dispose()
  v.car.root.removeFromParent()
 }
 function clear(){
  for(const v of players.values()){disposeGuest(v)}
  players.clear();group.removeFromParent()
  for(const m of batch)m.count=0
  changed=true;prior='';last=0
 }
 function sync(rows){
  const ids=new Set(rows.map(r=>r.id))
  for(const [id,v] of players)if(!ids.has(id)){disposeGuest(v);players.delete(id)}
  for(const row of rows){
   const [,x,y,z,a,seat]=row.at
   let v=players.get(row.id)
   if(!v){
    const node=document.createElement('div'),name=document.createElement('b'),bubble=document.createElement('span')
    node.append(bubble,name);node.dataset.uid=row.id;node.hidden=true;pane.append(node)
    const actor=student()
    actor.root.position.set(x,y,z)
    v={actor,node,name,bubble,target:new T.Vector3(),timer:0}
    players.set(row.id,v)
   }
   v.name.textContent=row.name+' · '+row.id
   v.target.set(x,y,z);v.angle=a;v.seat=seat;v.mode=row.at[6]||0;v.lift=row.at[7]||0
   if(v.mode===3&&window.makeGuestCar59){
    const paint=row.at[8]||0
    if(!v.car){v.car=window.makeGuestCar59(group,paint);v.yaw=a}
    if(v.paint!==paint){v.car.respray(paint);v.paint=paint}
    v.node.dataset.vehicle='car'
   }else{
    if(v.mode===3)v.mode=0
    v.node.dataset.vehicle='foot'
   }
   if(v.car)v.car.root.visible=v.mode===3
   const key=JSON.stringify(row.look)
   if(v.look!==key){v.actor.dress(row.look||defaults);for(const k of ["face","mood","tone"])v.node.dataset[k]=v.actor.root.userData[k];v.look=key}
  }
  changed=true
 }
 function bubble(id,text){
  const v=players.get(id);if(!v)return
  v.bubble.textContent=text;v.timer=performance.now()+5200;changed=true
 }
 function gesture(id,name){
  const v=players.get(id)
  // The final movement sample can arrive after this event. Let the interpolation finish
  // before blending into the gesture, and discard stale actions if walking continues.
  if(v){v.pending={name,at:performance.now()};changed=true}
 }
 const frustum=new T.Frustum(),clip=new T.Matrix4(),lastClip=new T.Matrix4(),sphere=new T.Sphere(new T.Vector3(),1.34)
 let rebuild=true
 function frame(scene,camera,dt,zone,x,y,z,heading,seat=false,mode=0,lift=0,paint=0){
  cam=camera
  const now=performance.now()
  if(active!==zone){
   clear();active=zone;zoneChange(zone)
  }
  if(now-last>=95){
   const at=[zone,+x.toFixed(2),+y.toFixed(2),+z.toFixed(2),+Math.atan2(Math.sin(heading),Math.cos(heading)).toFixed(2),seat]
   if(mode||lift)at.push(mode,+lift.toFixed(2))
   if(mode===3)at.push(paint)
   const sig=JSON.stringify(at)
   if((sig!==prior||now-last>3000)&&send({type:'move',at})){prior=sig;last=now}
  }
  const must=changed;changed=false
  if(!players.size)return must
  if(group.parent!==scene)scene.add(group)
  const key=[x,y,z].join()
  let hot=must||key!==local;local=key
  for(const v of players.values()){
   if(v.timer&&v.timer<now){v.bubble.textContent='';v.timer=0;hot=true}
   if(v.pending||v.smooth||v.actor.root.position.distanceToSquared(v.target)>.00001)hot=true
  }
  if(!hot)return false
  rebuild=true
  let overlap=0
  for(const [id,v] of players){
   const pos=v.actor.root.position,d=pos.distanceTo(v.target)
   if(d>5||d<.003)pos.copy(v.target)
   else pos.lerp(v.target,1-Math.exp(-dt*14))
   const moved=d-pos.distanceTo(v.target)
   if(v.pending){
    const age=now-v.pending.at
    if(age>850||v.seat)v.pending=null
    else if(age>=155&&d<.01&&moved<=.004){
     v.actor.gesture(v.pending.name);v.pending=null
    }
   }
   if(v.mode===3){
    const delta=Math.atan2(Math.sin(v.angle-v.yaw),Math.cos(v.angle-v.yaw))
    v.yaw+=delta*(1-Math.exp(-dt*13))
    v.smooth=Math.abs(delta)>.005||moved>.004
   }else v.smooth=v.actor.pose(dt,moved>.004?moved:0,v.angle,v.seat,0,v.mode,v.lift)||moved>.004
   // Spawn points are shared. Fan out overlapping visitors for readability.
   const offset=pos.distanceToSquared(point.set(x,y,z))<.39
   const ox=pos.x,oz=pos.z
   // The race uses a shared centreline. Separate nearby bikes only at draw time.
   const spacing=v.mode&&mode&&document.body.classList.contains('sprint28')
   if(spacing){
    const slot=overlap++,side=slot%2?1:-1
    const dist=Math.hypot(pos.x-x,pos.z-z)
    const lane=side*((innerWidth<600?.75:1)+Math.floor(slot/2)*.89)*(1-T.MathUtils.smoothstep(dist,1.3,4))
    v.lane=T.MathUtils.damp(v.lane??lane,lane,12,dt)
    pos.x+=v.lane*Math.cos(heading);pos.z+=v.lane*Math.sin(heading)
   }else if(offset){
    const slot=overlap++,radius=.94+Math.sqrt(slot)*.51,theta=.83+2.4*slot
    pos.x+=Math.sin(theta)*radius;pos.z-=Math.cos(theta)*radius
   }
   if(v.mode===3){
    // Separate shared spawn points visually. Remote vehicles are non-solid.
    if(mode===3&&Math.hypot(ox-x,oz-z)<3.2){
     const dist=2.55*(id%2?1:-1)
     pos.x=ox+dist*Math.cos(heading);pos.z=oz+dist*Math.sin(heading)
    }
    const speed=dt>0?Math.min(33,moved/dt):0
    v.car.pose({x:825+pos.x/unit,y:760.5+pos.z/unit,a:v.yaw,v:speed},dt,now/1000,speed<.25)
   }
   v.anchor??=new T.Vector3()
   v.anchor.copy(pos);v.anchor.y+=v.seat?1.61:2.03+v.lift
   v.offsetX=pos.x-ox;v.offsetZ=pos.z-oz
   pos.x=ox;pos.z=oz
  }
  return true
 }
 // Camera matrices are final only after follow(). Cull once per avatar before batching its parts.
 function batchVisible(){
  clip.multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse)
  if(!rebuild&&clip.equals(lastClip))return
  rebuild=false;lastClip.copy(clip);frustum.setFromProjectionMatrix(clip)
  for(const m of batch)m.count=0
  for(const v of players.values()){
   if(!v.anchor||v.mode===3)continue
   sphere.center.copy(v.anchor);sphere.center.y-=.98
   if(!frustum.intersectsSphere(sphere))continue
   const pos=v.actor.root.position,ox=pos.x,oz=pos.z
   pos.x+=v.offsetX;pos.z+=v.offsetZ
   v.actor.root.updateMatrixWorld(true)
   v.actor.root.traverseVisible(part=>{
    if(!part.isMesh)return
    if(part.name==='eyes_base'&&eye.distanceToSquared(v.anchor)>324)return
    const m=section(part)
    m.setMatrixAt(m.count,part.matrixWorld);m.setColorAt(m.count++,part.material.color)
   })
   pos.x=ox;pos.z=oz
  }
  for(const m of batch){
   m.visible=m.count>0
   if(m.count){m.instanceMatrix.needsUpdate=true;if(m.instanceColor)m.instanceColor.needsUpdate=true}
  }
 }
 function labels(){
  if(!cam||!players.size)return
  cam.updateMatrixWorld()
  eye.copy(cam.position);batchVisible()
  const occupied=[]
  const visible=[...players.values()].filter(v=>v.anchor)
  visible.sort((a,b)=>Number(!!b.timer)-Number(!!a.timer)||eye.distanceToSquared(a.anchor)-eye.distanceToSquared(b.anchor))
  for(const v of visible){
   point.copy(v.anchor).project(cam)
   v.node.hidden=point.z>1||point.z< -1||Math.abs(point.x)>1||Math.abs(point.y)>1||eye.distanceTo(v.anchor)>32
   if(v.node.hidden)continue
   const px=Math.round((1+point.x)*innerWidth/2),py=Math.round((1-point.y)*innerHeight/2)
   const width=v.timer?210:Math.min(210,28+v.name.textContent.length*11)
   const height=v.timer?76:29
   if(occupied.some(([x,y,w,h])=>Math.abs(x-px)<(w+width)/2&&py>y-h&&py-height<y)){
    v.node.hidden=true;continue
   }
   occupied.push([px,py,width,height])
   v.node.style.transform='translate('+px+'px,'+py+'px) translate(-50%,-100%)'
  }
 }
 return {frame,labels,clear,sync,bubble,gesture,act:name=>send({type:"gesture",name}),get zone(){return active}}
}
