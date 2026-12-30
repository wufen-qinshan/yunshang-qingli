import {verge} from './clearance63.js'
import * as T from './vendor/three.module.js'
import {student,defaults} from './student.js'
import {sample,spans} from './circuit49.js'
import {unit} from './terrain.js'

// One world-space line buffer. Wrap the drops relative to the camera so the
// street does not appear to move when the player turns their head.
function drizzle(cam){
 const pos=new Float32Array(1800*6),ends=new Float32Array(3600)
 for(let i=0;i<1800;i++){
  const p=[Math.random(),Math.random(),Math.random()]
  pos.set(p,6*i);pos.set(p,6*i+3);ends[2*i+1]=1
 }
 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.BufferAttribute(pos,3));g.setAttribute('end57',new T.BufferAttribute(ends,1))
 const m=new T.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{eye:{value:cam.position},t:{value:0}},
 vertexShader:`uniform float t;uniform vec3 eye;attribute float end57;varying float fade;
 void main(){
  vec3 box=vec3(29.,16.,29.);
  vec3 v=vec3(1.7,-13.7-5.*position.x,.9);
  vec3 p=mod(position*box+t*v-eye+.5*box,box)-box*.5;
  p+=end57*v*.016;
  vec3 w=p+eye;
  fade=(.06+.33*end57)*(1.-smoothstep(7.,15.,length(p)))*smoothstep(.65,3.,length(p))*step(.02,w.y);
  gl_Position=projectionMatrix*viewMatrix*vec4(w,1.);
 }`,fragmentShader:`varying float fade;void main(){gl_FragColor=vec4(.71,.86,1.,fade);}`})
 const mesh=new T.LineSegments(g,m);mesh.frustumCulled=false
 return mesh
}
export function atmosphere(scene,cam,dome,sun){
 const $=s=>document.getElementById(s)
 const row=document.createElement('div')
 row.className='yardOnly';row.id='weather57'
 row.innerHTML='<span>天气</span><div><button data-sky="clear">晴</button><button data-sky="rain">雨</button><button data-sky="after">雨后</button><button data-sky="snow">雪</button></div>'
 const skyRow=$('day27').parentElement
 skyRow.parentElement.prepend(skyRow,row)
 const snow=$('snow'),root=document.documentElement
 let drops,rain=false,after=false
 const reduced=matchMedia('(prefers-reduced-motion: reduce)')
 const mist=dome.material.uniforms.mist57
 function update(){
  const kind=rain?'rain':snow.getAttribute('aria-pressed')==='true'?'snow':after?'after':'clear'
  root.dataset.weather=kind
  const wet=dome.userData.wet312
  if(wet)wet.value.set(rain?1:after?.76:0,0,0)
  for(const b of row.querySelectorAll('button'))b.setAttribute('aria-pressed',String(b.dataset.sky===kind))
  
  mist.value=rain?1:kind==='snow'?.36:0
  if(sun.userData.dryPower!==undefined)sun.intensity=sun.userData.dryPower*(rain?.48:1)
  if(scene.fog.userData57!==undefined)scene.fog.density=scene.fog.userData57*(rain?1.83:kind==='snow'?1.22:1)
  if(drops)drops.visible=rain
  dispatchEvent(new Event('ql-draw'))
 }
 function choose(kind){
  rain=kind==='rain';after=kind==='after'
  if((kind==='snow')!==(snow.getAttribute('aria-pressed')==='true'))snow.click()
  if(rain&&!drops){drops=drizzle(cam);scene.add(drops)}
  update()
 }
 row.onclick=e=>{if(e.target.dataset.sky)choose(e.target.dataset.sky)}
 snow.addEventListener('click',()=>{if(snow.getAttribute('aria-pressed')==='true')rain=after=false;update()})
 for(const b of document.querySelectorAll('#lightModes button'))b.addEventListener('click',update)
 addEventListener('solar75-change',update)
 const q=new URLSearchParams(location.search).get('weather')
 if(['clear','rain','after','snow'].includes(q))choose(q)
 else update()
 return (now,low)=>{
  if(!rain)return false
  drops.visible=!root.classList.contains('quiet27')&&!reduced.matches
  if(dome.userData.wet312)dome.userData.wet312.value.set(1,now*.001,drops.visible&&!low?1:0)
  drops.geometry.setDrawRange(0,low?1000:3600)
  drops.material.uniforms.t.value=(now*.001)%1000
  return drops.visible
 }
}

// Split the sidewalks into short independent legs. A pair always receives
// two slots together. Pausing the game freezes the schedule as well as motion.
export function walks64(){
 const routes=[]
 for(let i=0;i<4;i++)for(const side of [-1,1]){
  let from=0
  for(let d=14;d<spans[i]-10;d++){
   const south=i===0&&side===1
   const blocked=south&&(d>=143&&d<=192||[107,254,484].some(k=>Math.abs(k-d)<11))
   const valid=!blocked&&d<spans[i]-15&&verge(sample(i,d).at(side*9.23),2.1,i)
   if(valid&&!from)from=d
   if(!from||valid&&d-from<56)continue
   const length=d-from-3
   if(length>=15){
    const j=routes.length
    const pair=!south&&length>19&&((i===0&&from<170&&d>132)||j%4===0)
    const run=!pair&&length>28&&j%3===1
    routes.push({i,side,from:from+1,length,pair,run,speed:run?3.72:pair?1.18:1.32+(j%3)*.14})
   }
   from=0
  }
 }
 return routes
}
export function activity64(r,seconds){
 const travel=r.length/r.speed,leg=travel+(r.pair?6.6:r.run?1.8:3.3)
 const phase=seconds%(2*leg),back=phase>=leg,t=phase%leg
 const ramp=Math.min(.9,travel*.23),m=Math.min(travel,t),span=travel-ramp
 const progress=m<ramp?m*m/(2*ramp*span):m>travel-ramp?1-(travel-m)**2/(2*ramp*span):(m-ramp/2)/span
 const speed=t>=travel?0:r.length/span*Math.min(1,m/ramp,(travel-m)/ramp)
 const offset=r.length*Math.max(0,Math.min(1,progress))
 return {d:r.from+(back?r.length-offset:offset),rest:t>=travel,back,speed}
}
export function pedestrians(scene){
 const tracks=walks64(),pool=[]
 const enabled=document.getElementById('life')
 enabled.setAttribute('aria-label','路边行人')
 document.getElementById('crowd27').previousElementSibling.textContent='路边行人'
 let chosen=new Set()
 let clock=0
 return (p,dt)=>{
  const sky=document.documentElement.dataset.weather
  const factor=sky==='rain'?1.24:sky==='snow'?.84:1
  clock+=dt*factor
  const x=(p.x-825)*unit,z=(p.y-760.5)*unit
  const near=[]
  if(enabled.getAttribute('aria-pressed')==='true'){
   for(const [j,r] of tracks.entries()){
    if(document.documentElement.dataset.light==='night'&&j%3===2)continue
    const state=activity64(r,clock+j*13.47),a=sample(r.i,state.d)
    const v=a.at(r.side*9.27,.05),dist=(x-v.x)**2+(z-v.z)**2
    if(dist>(chosen.has(j)?92:78)**2)continue
    near.push({j,r,a,...state,dist})
   }
  }
  near.sort((a,b)=>(a.dist*(chosen.has(a.j)?.83:1))-(b.dist*(chosen.has(b.j)?.83:1))||a.j-b.j)
  const wanted=new Map(),quality=Number(document.documentElement.dataset.quality??1),max=(innerWidth<660?[5,7,9]:[7,10,12])[quality]??7
  for(const q of near){
   const count=q.r.pair?2:1
   if(wanted.size+count>max)continue
   for(let n=0;n<count;n++)wanted.set(q.j*2+n,q)
   if(wanted.size===max)break
  }
  chosen=new Set([...wanted.values()].map(q=>q.j));enabled.dataset.visiblePeople=String(wanted.size)
  for(const slot of pool)if(!wanted.has(slot.id)){slot.id=-1;slot.actor.root.visible=false}
  for(const [id,q] of wanted){
   const {r,a,back,rest,dist,speed}=q,n=id%2
   let slot=pool.find(s=>s.id===id)
   if(!slot){
    slot=pool.find(s=>s.id===-1)
    if(!slot){
     const actor=student(true)
     scene.add(actor.root);slot={actor};pool.push(slot)
    }
    const look=(q.j+n)%6
    slot.actor.dress({...defaults,role:look%2,hair:look%3,top:[7,1,6,0,3,4][look],coat:[9,2,10,5,4,0][look],bag:r.run?0:[3,2,6,0,4,1][look]})
    slot.id=id;slot.greet=false
   }
   const actor=slot.actor
   const span=sky==='rain'?.72:.45
   const lane=r.pair?9.27+(n?span:-span):9.21
   const v=a.at(r.side*lane,.05,r.pair&&n?.18:0)
   actor.root.visible=true;actor.root.position.copy(v)
   const peer=a.at(r.side*(9.27+(n?-span:span)),.05,n?0:.18)
   const yaw=rest?(r.pair?Math.atan2(peer.x-v.x,v.z-peer.z):Math.atan2(x-v.x,v.z-z)):-a.rot+(back?Math.PI:0)
   actor.pose(dt,rest?0:dt*speed*factor,yaw,false,clock+n*.34)
   actor.carry312(sky==='rain',document.documentElement.classList.contains('quiet27')?0:clock+n,id)
   if(rest&&!slot.greet&&!r.run&&(r.pair||dist<180)){
    if(!n)actor.gesture('wave')
    slot.greet=true
   }
   if(!rest)slot.greet=false
  }
 }
}
