import {partner309,exchange309} from './companions309.js'
import {student,defaults} from './student.js'
import * as T from './vendor/three.module.js'
import {unit,elevation} from './terrain.js'
import {population,pose,shuttle,yieldToWalker} from './mobility.js'
import {busModel,rollBus65} from './shuttle51.js'

const shirts=[0xc45836,0x527ab5,0xffc55e,0xf4e8d4,0x2d6c68,0x203456,0xb47387,0x7695a6]
const hair=0x29212a,navy=0x1e324a,ivory=0xf8f4ec,skin=0xe5ae86
const starts=[897,1375,120,1930]

// Reuse the same geometry buffers for every visible actor and every gait pose.
export function createLife(scene,button,trips=[],terrain){
 const crowd=population(),walkingBuses=Array(starts.length).fill(null),busOffsets=starts.slice(),busSpeeds=starts.map(()=>0)
 let template65
 // Reuse existing actor pools. Sample validated paths in both directions.
 for(const [i,trip] of trips.entries()){
  const length=2*trip.meters
  const loop={length,sample(m){
   const d=((m%length)+length)%length
   return trip.at(Math.min(d,length-d))
  }}
  crowd.push({loop,mode:0,offset:trip.meters*(.15+(i*7%10)*.07),speed:trip.speed,scale:.95+(i%5)*.023,phases:trip.phases})
 }
 // Give selected pedestrians a partner during the corresponding campus period.
 // Partners share the existing draw budget, including on small screens.
 const friends=new Map(),responses=new Map()
 for(const [i,a] of crowd.entries()){
  if(!a.mode&&(i%3===0||i===1||i===52||a.phases&&i%2===0)){
   a.side309=i%2?1:-1
   friends.set(i,{...a,scale:.95+.019*(i%5)})
  }
 }
 let nearby=[],cooldown=0
 const group=new T.Group()
 group.name='校园生活 · 模拟'
 scene.add(group)
 const paint=new T.MeshStandardMaterial({roughness:.8})
 const shade=new T.MeshBasicMaterial({transparent:true,opacity:.24,depthWrite:false,color:0x071931})
 function batch(g,capacity,mat=paint){
  const mesh=new T.InstancedMesh(g,mat,capacity)
  mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
  mesh.count=0;mesh.frustumCulled=false
  mesh.receiveShadow=mat===paint
  group.add(mesh)
  return mesh
 }
 const block=batch(new T.BoxGeometry(),crowd.length*7+starts.length*48)
 const round=batch(new T.SphereGeometry(.5,9,7),crowd.length*6)
 const limb=batch(new T.CylinderGeometry(.50,.43,1,7),crowd.length*10)
 const wheel=batch(new T.CylinderGeometry(.5,.5,1,12),8*starts.length)
 const shadow=batch(new T.CircleGeometry(.5,16),crowd.length+starts.length,shade)
 const root=new T.Object3D(),part=new T.Object3D(),color=new T.Color()
 function base(p,scale){
  root.position.set((p.x-825)*unit,elevation(p.x,p.y)*unit+.028,(p.y-760.5)*unit)
  root.rotation.y=p.heading;root.scale.setScalar(scale);root.updateMatrix()
 }
 function put(mesh,c,x,y,z,w,h,d,angle=0,roll=0){
  part.position.set(x,y,z)
  part.rotation.set(angle,0,roll)
  part.scale.set(w,h,d);part.updateMatrix()
  part.matrix.premultiply(root.matrix)
  mesh.setMatrixAt(mesh.count,part.matrix)
  if(mesh!==shadow)mesh.setColorAt(mesh.count,color.setHex(c))
  mesh.count++
 }
 function person(i,phase){
  const swing=Math.cos(phase),lift=.048*Math.cos(phase)**2
  const shirt=shirts[i%shirts.length],trousers=i%3===0?0x4c5c7a:0x253047
  const waist=.857+lift
  put(shadow,0,0,.027,0,.75,1.02,1,-Math.PI/2)
  put(limb,shirt,0,waist+.24,0,.445,.55,.318)
  put(round,shirt,0,waist+.485,0,.448,.176,.29)
  put(round,skin,0,waist+.665,.035,.248,.31,.245)
  put(round,hair,0,waist+.736,.007,.267,.226,.267)
  if(i%3===1)put(round,hair,0,waist+.665,-.123,.121,.166,.161)
  if(i%3!==2){
   put(block,navy,0,waist+.248,-.184,.32,.414,.157)
   put(block,0x607187,0,waist+.165,-.272,.263,.144,.048)
  }
  for(const s of [-1,1]){
   // The support foot stays on the paving. Solve the knee from the two
   // leg lengths and lift only the returning foot during the swing phase.
   const k=s*swing,x=.103*s
   const u=((phase/(2*Math.PI)+(s<0?.5:0))%1)
   const az=u<.5?.346-1.384*u:-.346*Math.cos(2*Math.PI*(u-.5))
   const ay=.104+(u<.5?0:.141*Math.sin((u-.5)*2*Math.PI))
   const height=waist-ay,len=Math.hypot(height,az)
   const bend=Math.acos(Math.min(1,len/.84))
   const hip=Math.atan2(az,height)+bend
   const ky=waist-.42*Math.cos(hip),kz=.42*Math.sin(hip)
   const knee=Math.atan2(az-kz,ky-ay)
   put(limb,trousers,x,(waist+ky)/2,kz/2,.194,.464,.192,-hip)
   put(limb,trousers,x,(ky+ay)/2,(kz+az)/2,.15,.452,.142,-knee)
   put(block,ivory,x,ay-.048,az+.061,.154,.112,.252)
   const ax=.247*s,arm=-.38*k,elbow=arm+.32
   const ey=waist+.444-.287*Math.cos(arm),ez=.287*Math.sin(arm)
   put(limb,shirt,ax,(waist+.444+ey)*.5,ez*.5,.142,.34,.148,-arm)
   put(limb,shirt,ax,ey-.123*Math.cos(elbow),ez+.123*Math.sin(elbow),.114,.271,.112,-elbow)
   put(round,skin,ax,ey-.281*Math.cos(elbow),ez+.281*Math.sin(elbow),.116,.148,.112)
  }
 }
 const visitors=new Map(),pieces=new Map(),previousCrowd=new Set()
 const fixed=new T.MeshStandardMaterial({vertexColors:true,roughness:.8})
 function detailed(i,p,a,meters,turn,nod,wave,carry){
  let entry=visitors.get(i)
  if(!entry){
   const actor=student()
   actor.dress({...defaults,role:i%2,hair:i%2?1+(i%3===1):0,coat:(i*5+3)%6,top:i%3,pants:(i+1)%4,bag:(i*3)%4,hat:a.mode?4:i%5===0?1:0})
   entry={actor,meters};visitors.set(i,entry)
   actor.pose(.1,0,Math.PI-p.heading)
  }
  const actor=entry.actor,delta=meters-entry.meters
  const previous74=actor.root.position,travel74=Math.hypot(root.position.x-previous74.x,root.position.z-previous74.z)
  const contiguous74=delta>0&&delta<a.speed*.24&&travel74<1.4
  entry.meters=meters
  actor.root.position.copy(root.position);actor.root.scale.setScalar(a.scale)
  actor.pose(contiguous74?Math.max(.001,delta/a.speed):.04,contiguous74?travel74:0,Math.PI-p.heading,false,meters/a.speed,a.mode)
  actor.social309(turn,nod,wave,elapsed)
  actor.carry312(carry,elapsed+i,1+i)
  actor.root.updateMatrixWorld(true)
  actor.root.traverseVisible(o=>{
   if(!o.isMesh||o.material.transparent)return
   // The toon face carries the eyes, skin and expression in its texture.
   // Batch identical portraits (including blink state), preserving the map.
   if(o.userData.portrait306||o.userData.fabric309){
    const key=o.material.map
    let face=pieces.get(key)
    if(!face){
     face=batch(o.geometry,crowd.length,o.material.clone())
     face.name=o.userData.fabric309?'行人 · 夹克':'行人 · 面部表情';pieces.set(key,face)
    }
    face.setMatrixAt(face.count++,o.matrixWorld)
    return
   }
   let m=pieces.get(o.geometry)
   if(!m){m=batch(o.geometry,crowd.length,o.geometry.attributes.color?fixed:paint);pieces.set(o.geometry,m)}
   m.setMatrixAt(m.count,o.matrixWorld);m.setColorAt(m.count++,o.material.color)
  })
  put(shadow,0,0,.018,0,.82,.61,1,-Math.PI/2)
 }
 function bus(i){
  const blue=i%2?0x098886:0x1678ab,glass=0x183446
  put(shadow,0,0,.015,0,2.66,6,1,-Math.PI/2)
  put(block,ivory,0,.88,0,2.08,1.06,5.5)
  put(block,blue,0,.56,0,2.1,.32,5.53)
  put(block,glass,0,1.83,0,2.04,1.16,5.41)
  put(block,ivory,0,2.475,0,2.13,.16,5.56)
  put(block,0xb5ced1,0,2.62,-.58,1.56,.21,2.36)
  put(block,0x263445,0,.72,2.78,.95,.26,.04)
  put(block,0xffcb58,0,2.22,2.72,1.12,.15,.02)
  put(block,0x426075,0,1.48,2.713,1.94,.037,.036)
  for(let k=0;k<4;k++)put(block,0x73828a,0,.618+k*.066,2.805,.82,.026,.019)
  for(const s of [-1,1]){
   for(let n=0;n<6;n++)put(block,ivory,s*1.03,1.84,n*1.06-2.65,.08,1.17,.093)
   put(block,glass,s*1.046,1.15,1.07,.042,1.34,.85)
   put(block,ivory,s*1.071,1.39,1.07,.03,1.79,.035)
   put(block,0xd6a348,s*1.062,.52,1.07,.035,.057,.9)
   put(block,blue,s*1.055,1.02,0,.04,.127,5.5)
   put(block,0xfff1bd,s*.765,.91,2.764,.38,.206,.047)
   put(block,0xe63c2a,s*.81,.94,-2.77,.26,.36,.058)
   put(block,navy,s*1.144,1.79,2.38,.19,.29,.14)
   for(const z of [-1.78,1.78]){
    put(wheel,0x212833,s*1.02,.37,z,.74,.17,.74,0,Math.PI/2)
    put(wheel,0x9baebb,s*1.119,.37,z,.37,.04,.37,0,Math.PI/2)
   }
  }
 }
 const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches
 let enabled=!reduced,elapsed=0,last=-1,visible=0
 try{enabled=(localStorage.getItem('campus-life')??String(enabled))==='true'}catch{}
 function update(){
  group.visible=enabled
  if(!enabled){nearby=[];responses.clear();button.dataset.umbrellas312=button.dataset.visiblePeople=button.dataset.pairs309=button.dataset.replies309='0'}
  if(!enabled)for(const v of walkingBuses)if(v)v.visible=false
  button.setAttribute('aria-pressed',String(enabled))
  button.title=enabled?'暂停模拟行人与接驳车':'显示模拟行人与接驳车'
  button.setAttribute('aria-label',button.title)
  last=-1
 }
 update()
 button.onclick=()=>{
  enabled=!enabled;update()
  try{localStorage.setItem('campus-life',String(enabled))}catch{}
 }
 function greet(){
  if(!enabled||performance.now()<cooldown||!nearby.length)return
  cooldown=performance.now()+2850
  for(const [j,i] of nearby.slice(0,2).entries())responses.set(i,elapsed+.24+j*.32)
 }
 function frame(now,x,y,lean,moving,yaw,streetCamera=false){
  if(document.hidden)return false
  const first=last<0
  if(!enabled){last=now;return first}
  if(!first&&now-last<(moving?0:lean?80:41))return false
  const sky=document.documentElement.dataset.weather,dt=first?0:Math.min(.12,(now-last)/1000)
  if(!first)elapsed+=dt*(sky==='rain'?1.16:sky==='snow'?.8:1)
  last=now
  const previous=visible
  for(const m of group.children)m.count=0
  visible=0
  const east=Math.sin(yaw),south=-Math.cos(yaw)
  const behind=(p,pad)=>(p.x-x)*east+(p.y-y)*south < -pad
  // During a race keep near passing lanes and checkpoint gates clear of simulated traffic.
  const sprint=document.body.classList.contains('sprint28')
  const night=document.documentElement.dataset.light==='night'
  const phase=Number(document.documentElement.dataset.campusPhase??1),quality=Number(document.documentElement.dataset.quality??1)
  const candidates=[]
  for(let i=0;i<crowd.length;i++){
   if(night&&i%3===1||lean&&i%2===1)continue
   const a=crowd[i],meters=elapsed*a.speed
   if(a.phases&&!a.phases.includes(phase))continue
   const p=pose(a.loop,a.offset+meters),d=(x-p.x)**2+(y-p.y)**2
   if(d>(lean?65:104)**2||sprint&&d<12||d>35**2&&behind(p,3))continue
   candidates.push({i,p,a,d,meters})
  }
  candidates.sort((a,b)=>(a.d*(previousCrowd.has(a.i)?.81:1))-(b.d*(previousCrowd.has(b.i)?.81:1))||a.i-b.i)
  const budget=(innerWidth<660?[6,10,14]:[9,17,25])[quality]??10
  const chosen=[]
  let pairs=0,replies=0,umbrellas=0
  for(const item of candidates){
   if(chosen.length>=budget)break
   const {i,a,d,meters}=item
   chosen.push(item)
   const companion=friends.get(i)
   if(!companion||chosen.length>=budget||sprint||!terrain||d>42**2)continue
   if(phase===7||night&&phase!==6||phase===3&&i%2===1)continue
   const id=i+crowd.length
   const q=partner309(a,meters,terrain,x,y,previousCrowd.has(id)?dt:0,sky==='rain')
   const dist=(x-q.x)**2+(y-q.y)**2
   item.conversation=a.side309*a.lane309
   chosen.push({i:id,p:q,d:dist,a:companion,meters,conversation:-item.conversation,friendOf:i})
   pairs++
  }
  for(const {i,p,a,d} of chosen){
   if(d<13**2||a.avoid||a.side)yieldToWalker(a,p,x,y,previousCrowd.has(i)?dt:0,terrain,sky==='rain')
  }
  for(const [i,since] of responses)if(elapsed-since>2.42)responses.delete(i)
  nearby=chosen.filter(({a,p,d})=>!a.mode&&d<(9/unit)**2&&!behind(p,1))
   .sort((a,b)=>a.d-b.d).map(v=>v.i)
  previousCrowd.clear()
  for(const {i,p,a,d,meters,conversation,friendOf} of chosen){
   base(p,a.scale)
   previousCrowd.add(i)
   // Keep the longer south-gate chase camera clear. Retain the simulation
   // and avoidance state when a passer-by is between the lens and avatar.
   if(streetCamera&&d<11**2){
    const back=((x-p.x)*east+(y-p.y)*south)*unit
    const across=Math.abs((x-p.x)*south-(y-p.y)*east)*unit
    if(back>0&&back<6.8&&across<(sky==='rain'?.95:.61)+.26*(1-back/6.8))continue
   }
   let turn=0,nod=0,wave=0
   if(conversation){
    const [listen,beat]=exchange309(elapsed,friendOf??i,friendOf!=null)
    turn=conversation*.41*listen;nod=beat
   }
   if(responses.has(i)){
    const t=elapsed-responses.get(i)
    wave=T.MathUtils.smoothstep(t,0,.32)*(1-T.MathUtils.smoothstep(t,1.63,2.4))
    const toward=Math.atan2(x-p.x,y-p.y)-p.heading
    turn+=wave*T.MathUtils.clamp(Math.atan2(Math.sin(toward),Math.cos(toward)),-.59,.59)
    if(wave>.12)replies++
   }
   const carry=sky==='rain'&&!a.mode
   if(carry)umbrellas++
   detailed(i,p,a,meters,turn,nod,wave,carry)
   visible++
  }
  button.dataset.umbrellas312=String(umbrellas)
  button.dataset.pairs309=String(pairs)
  button.dataset.replies309=String(replies)
  for(let i=0;i<starts.length;i++){
   const old=pose(shuttle,busOffsets[i]),ahead=pose(shuttle,busOffsets[i]+5),vx=(ahead.x-old.x)*unit,vy=(ahead.y-old.y)*unit
   const px=(x-old.x)*unit,py=(y-old.y)*unit,length=Math.hypot(vx,vy)||1
   const forward=(px*vx+py*vy)/length,side=Math.abs(px*vy-py*vx)/length
   const target=forward>0&&forward<9&&side<2.8?Math.max(0,(forward-4)*.9):4.5
   busSpeeds[i]=T.MathUtils.damp(busSpeeds[i],target,5,dt);busOffsets[i]+=busSpeeds[i]*dt
   const p=pose(shuttle,busOffsets[i]),d=(x-p.x)**2+(y-p.y)**2
   const show=d<185**2&&!(d>48**2&&behind(p,8))
   if(!walkingBuses[i]&&show){template65??=busModel();walkingBuses[i]=template65.clone();scene.add(walkingBuses[i])}
   const v=walkingBuses[i];if(!v)continue
   v.visible=show;if(!show)continue
   v.position.set((p.x-825)*unit,elevation(p.x,p.y)*unit+.044,(p.y-760.5)*unit)
   v.rotation.y=p.heading-Math.PI;rollBus65(v,busSpeeds[i],dt);visible++
  }
  for(const m of group.children){
   m.visible=m.count>0
   if(m.visible){
    m.instanceMatrix.needsUpdate=true
    if(m.instanceColor)m.instanceColor.needsUpdate=true
   }
  }
  button.dataset.visiblePeople=String(previousCrowd.size)
  return first||visible>0||previous>0
 }
 return Object.assign(frame,{greet})
}

