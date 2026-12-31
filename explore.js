import {stroll314} from './promenade314.js'
import {axis314,trimAxis314,saplings314} from './axis314.js'
import {forecourt313,reviseGate313,rise313} from './arrival313.js'
import {footSpeed,walkTime} from './pace300.js'
import './stations210.js'
import {park as createArtPark} from './park152.js'
import {stamp} from './pass151.js'
import {landscape210} from './landscape210.js'
import {architecture150} from './architecture150.js'
import {installQuest106,installMotion106} from './quest106.js'
import {installGeo77} from './geo77.js'
import {installEvidence105} from './evidence105.js'
import {loadCampus,enrich} from './model.js'
import {streamArchitecture} from './model.js'
import {courier} from './relay.js'
import {highland} from './highland.js'
import {transit,bikeStyle} from './ride.js'
import {fromPosition} from './position.js'
import {atmosphere} from './atmosphere57.js'
import {weather} from './weather.js'
import {installPerf70} from './perf70.js';
import {createQuality} from './quality.js'
import {snapshotButton} from './portrait.js'
import {student,follow} from './student.js'
import {interior,indoors} from './rooms.js?v=300d'
import {gardens51} from './gardens51.js'
import {grove} from './grove.js'
import {meadow} from './meadow.js'
import {createLife} from './life.js'
import {exterior65,flights65,trips65} from './plateau65.js'
import {clock65} from './day65.js'
import {createLighting} from './lighting.js'
import * as T from './vendor/three.module.js'
import {GLTFLoader} from './vendor/loaders/GLTFLoader.js'
import {entrances,choose,plan,closures,tripParams} from './walk.js'
import {onTraffic,stale} from './traffic.js'
import {unit,canWalk,elevation,makeTrack} from './terrain.js'
import {instructions} from './navigation.js'
import {createOverview} from './overview.js'
import {sky} from './sky.js'
const el=id=>document.getElementById(id),canvas=el('view')
const args=new URLSearchParams(location.search)
const read=async file=>(await window.campusLoading?.take?.(file))??fetch(file).then(r=>r.json())
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v))
async function start(){
 const phoneDrive=args.get('drive')==='1'&&(innerWidth<650||navigator.maxTouchPoints>0&&Math.min(innerWidth,innerHeight)<650)
 const renderer=new T.WebGLRenderer({canvas,antialias:!phoneDrive||args.get('hd')==='1',stencil:true})
 const scene=new T.Scene(),cam=new T.PerspectiveCamera(66,1,.07,1800)
 const [places,terrain]=await Promise.all([read('places.json'),read('terrain.json')])
 const arrival=args.get('arrival')==='1'&&!args.has('drive')
 const precinct=arrival?forecourt313(scene,terrain):null
 let stroll=null,avenue=null
 if(arrival){
  document.documentElement.dataset.arrival313='south'
  for(const [u,v] of saplings314)terrain.ellipses.push([u,v,.39,.39])
 }
 const find=id=>places.find(p=>p.id===id)
 let saved=choose(args.get('from'),args.get('to'),args.get('via')),savedDistance=0
 const point=args.get('origin')?.split(',').map(Number)
 if(point?.length===2&&find(args.get('from'))&&find(args.get('to'))){
  saved=fromPosition(terrain,...point,args.get('to'),args.get('from'))||saved
 }
 let route=saved,manual=false,offPath=0,lastDrift=0
 let guide,track
 let spawn=find(args.get('place'))||find('p22')
 const approaches=new Map(places.map(p=>[p.id,entrances[+p.id.slice(1)].split(',').map(Number)]))
 const coords=p=>approaches.get(p.id)
 let x,y,yaw,pitch,height,distance=0,speed=3,running=false,dirty=true,texture
 window.checkIn151=()=>{if(!document.body.classList.contains('indoors'))stamp(places,coords,x,y,notice)}
 const dome=sky(arrival)
 dome.renderOrder=1000
 const tiles=[]
 const set=(id,text)=>{const node=el(id);if(node.textContent!==text)node.textContent=text}
 let lean=false,level=2,refreshRange=true
 const ranges=[]
 const keys=new Set(),ride=transit()
 let sideView=false,orbit=0,chaseSpeed=0
 function cycleView(){
  if(!ride.mode||window.racing27)return
  sideView=!sideView;dirty=true
  if(!third)el('pov').click()
 }
 el('sideView').onclick=cycleView
 const blocked=()=>inside.active||!walker||document.querySelector('dialog[open]')||!el('loading').hidden
 function modeTo(id){
  if(window.racing27||blocked())return
  if(running)pause()
  if(!ride.switchTo(id))return
  facing=yaw;dirty=true
  if(!id)sideView=false
  if(id&&!third)el('pov').click()
 }
 function leap(){
  if(blocked())return
  if(running)pause()
  if(ride.mode)ride.brake()
  else ride.jump()
  dirty=true
 }
 el('leap').onclick=leap
 el('leap').onpointerdown=e=>{
  if(ride.mode){
   el('leap').setPointerCapture(e.pointerId)
   keys.add('touchBrake');ride.brake();dirty=true
  }
 }
 el('leap').onlostpointercapture=()=>keys.delete('touchBrake')
 el('rideDock').addEventListener('click',e=>e.target.blur())
 el('travelMode').onclick=()=>modeTo((ride.mode+1)%3)
 el('keysHelp').onclick=()=>{
  keys.clear();ride.brake();stick.onlostpointercapture();if(running)pause()
  el('keyMap').showModal()
 }
 el('keyMap').querySelector('button').onclick=()=>el('keyMap').close()
 function park(){sideView=false;orbit=0;ride.reset();dirty=true}

 let shadowX=Infinity,release=null
 let featured=null,third=true,facing=null,settling=false,nearDoor=null
 let motorGame=null,walkRoad=null,quest106=null,motion106=null
 const inside=interior(renderer,cam,()=>{
  keys.clear();drag=null;stick.onlostpointercapture()
  if(release){
   const back=new URL(location.href)
   for(const k of ['inside','room','floor'])back.searchParams.delete(k)
   back.searchParams.set('place',spawn.id);history.replaceState(null,'',back)
   el('loading').hidden=false
   release();release=null
  }
  motorGame?.clear();shadowX=Infinity;dirty=true;renderer.shadowMap.needsUpdate=true
 })
 let walker=null,lastRest=0,greetNearby=null
 window.campusLocation=()=>inside.active?el('rooms').dataset.place:walker?nearest().id:spawn.id
 const stops=args.get('stops')?.split('.')||[]
 let leg=Number(args.get('leg'))
 const onward=el('onward')
 const filmTour=args.get('tour')==='film'&&stops.length===4&&new Set(stops).size===4&&stops.every(id=>['p29','p33','p22','p23'].includes(id))
 // Retain a distance only for a matching leg on an unchanged network.
 let lastCheckpoint=-Infinity
 function recordTrail(finish=false){
  if(!filmTour||!onPlan(route)||route.origin||manual)return
  try{
   const state=JSON.parse(localStorage.getItem('ql.trail170')||'null')
   if(!state||state.order?.join('.')!==stops.join('.')||state.done!==leg)return
   if(finish){
    state.done=leg+1;delete state.at;delete state.via
   }else{
    if(!Number.isFinite(distance)||distance<=0||distance>=route.meters)return
    state.at=Math.round(distance*10)/10;state.via=route.via
   }
   localStorage.setItem('ql.trail170',JSON.stringify(state))
  }catch{}
 }
 function commitTour(){recordTrail(true)}
 if(filmTour){
  addEventListener('pagehide',()=>recordTrail())
  document.addEventListener('visibilitychange',()=>{if(document.hidden)recordTrail()})
 }
 function onPlan(r){
  return !!r&&stops.length>=2&&stops.length<=6&&new Set(stops).size===stops.length&&stops.every(find)&&Number.isInteger(leg)&&leg>=0&&r.from===stops[leg]&&r.to===stops[leg+1]
 }
 function preservePlan(params){
  if(args.get('save')==='1')params.set('save','1')
  onward.hidden=true;onward.removeAttribute('href')
  if(!onPlan(saved))return
  params.set('stops',stops.join('.'));params.set('leg',leg);if(filmTour)params.set('tour','film')
  if(filmTour)el('back').setAttribute('aria-label','返回四站路线')
  const next=find(stops[leg+2])
  if(!next){if(filmTour){onward.href='trail170.html';onward.textContent='完成 · 查看路线 →'}return}
  onward.textContent='下一站 · '+next.name+' →'
  onward.href='explore.html?'+new URLSearchParams({from:saved.to,to:next.id,stops:stops.join('.'),leg:leg+1,...(filmTour?{tour:'film',go:1}:{}),...(args.get('save')==='1'?{save:1}:{})})
 }
 // Reuse the current scene and socket. Re-plan the next leg against the latest closures.
 onward.onclick=e=>{
  if(e.ctrlKey||e.metaKey||e.shiftKey||e.altKey||filmTour&&leg===2)return
  e.preventDefault()
  if(!onPlan(route)||manual||distance<route.meters-.01)return
  const next=plan(route.to,stops[leg+2])
  if(!next){notice('下一段暂时无法通行，请在助手中调整行程');return}
  leg++;nearDoor=null;el('enter').hidden=true
  openTrip(next)
  el('play').click()
 }
 snapshotButton(renderer,cam,()=>inside.active?inside.portrait():walker&&{actor:walker,scene,yaw,label:(featured||nearest()).name},(name)=>{
  if(name==='wave'&&!inside.active)greetNearby?.()
  if(name&&ride.mode)park()
  if(name&&!third)el('pov').click()
  dirty=true
 })
 function enter(quick=false){
  if(window.racing27||!nearDoor||inside.active||ride.lift)return
  park()
  keys.clear();drag=null;stick.onlostpointercapture();if(running)pause()
  motorGame?.clear()
  stroll?.pause();avenue?.release()
  inside.enter(nearDoor,quick,quick?args:null)
 }
 el('enter').onclick=()=>enter()
 el('pov').onclick=()=>{
  third=!third;set('pov',third?'切到第一人称':'切到第三人称');dirty=true
 }
 let drag=null,joy=null,forward=0,side=0
 let examining=false,spin=0,tilt=0,closeUp=true
 const inspect=document.createElement('button')
 inspect.id='inspect39';inspect.hidden=true
 const lens=document.createElement('div')
 lens.id='lens39';lens.hidden=true
 lens.innerHTML='<button data-look="wave">挥手</button><button data-look="zoom">全身</button><button data-look="exit">返回漫游</button>'
 document.body.append(inspect,lens)
 function endInspect(){
  if(!examining)return
  cam.fov=cam.aspect<1?79:64;cam.updateProjectionMatrix()
  examining=false;walker.watch(false);dirty=true;lens.hidden=true
  document.body.classList.remove('inspect')
 }
 function examine(){
  if(examining){endInspect();return}
  if(blocked()||ride.lift||window.racing27)return
  dispatchEvent(new Event('portalopen'))
  spin=(facing??yaw)+Math.PI-.24;tilt=.04;closeUp=!ride.mode
  lens.querySelector('[data-look=zoom]').textContent=closeUp?'全身':'特写'
  lens.querySelector('[data-look=wave]').hidden=!!ride.mode
  examining=true;walker.watch(true);lens.hidden=false;dirty=true
  document.body.classList.add('inspect')
 }
 inspect.onclick=examine
 lens.onclick=e=>{
  if(e.target.dataset.look==='wave'){wave309()}
  if(e.target.dataset.look==='zoom'){closeUp=!closeUp;e.target.textContent=closeUp?'全身':'特写'}
  if(e.target.dataset.look==='exit')endInspect()
  dirty=true
 }
 addEventListener('portalopen',endInspect)
 function wave309(){
  if(blocked()||ride.mode||ride.lift||window.racing27)return
  walker.gesture('wave');greetNearby?.();window.campusLive?.act('wave')
  dirty=true
 }
 function inspectView(){
  const target=walker.root.position,dx=Math.sin(spin),dz=-Math.cos(spin)
  const fov=closeUp?37:46
  if(cam.fov!==fov){cam.fov=fov;cam.updateProjectionMatrix()}
  const span=(closeUp?1.16:ride.mode?3.5:2.86)*Math.max(1,.58/cam.aspect)
  let d=span/(2*Math.tan(cam.fov*Math.PI/360))
  for(let m=.35;m<d;m+=.13)if(!canWalk(terrain,x-dx*m/unit,y-dz*m/unit)){d=m-.09;break}
  if(d<.45){endInspect();notice('前面有遮挡，换个开阔的位置再试');return}
  const up=target.y+(closeUp?(ride.mode?1.39:1.506):.91)
  walker.root.visible=true
  cam.position.set(target.x-dx*d,up+d*tilt,target.z-dz*d)
  cam.lookAt(target.x,up,target.z)
 }
 addEventListener('keydown',e=>{
  if(e.target.closest?.('#socialPanel')||document.querySelector('dialog[open]')||e.target.tagName==='SELECT'||e.target.id==='scrub'&&e.code.startsWith('Arrow')||e.ctrlKey||e.metaKey||e.altKey)return
  if(e.target.closest?.('input,textarea,[contenteditable=true]')||e.isComposing)return
  if(e.code==='KeyG'&&!e.repeat){wave309();return}
  if(e.code==='KeyR'&&!e.repeat){examine();return}
  if(examining&&['Escape','KeyW','KeyS','KeyA','KeyD','KeyB','KeyV','KeyF','Space','KeyE','ArrowUp','ArrowDown','ArrowLeft','ArrowRight'].includes(e.code))endInspect()
  if(e.code==='KeyC'&&!inside.active&&!e.repeat){cycleView();return}
  if(e.code==='Slash'&&!inside.active&&!e.repeat){e.preventDefault();el('keysHelp').click();return}
  if(!inside.active&&['KeyB','KeyV','KeyF','Space'].includes(e.code)){
   if(!window.racing27&&e.code==='Space'&&e.target.matches('button:focus-visible,a:focus-visible')&&!e.target.closest('#rideDock'))return
   e.preventDefault()
   if(!e.repeat){
    if(e.code==='Space'){keys.add('Space');leap()}
    else{const mode={KeyB:1,KeyV:2,KeyF:0}[e.code];modeTo(mode===ride.mode?0:mode)}
   }
   return
  }
  if(e.code==='KeyE'&&!e.repeat){
   if(inside.active)inside.exit();else enter()
   return
  }
  if(e.code==='Escape'&&inside.active){if(!el('lesson').hidden)el('lessonLeave').click();else inside.exit();return}
  if(['KeyW','KeyS','KeyA','KeyD','ShiftLeft','ShiftRight','ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].includes(e.code)){
   e.preventDefault();keys.add(e.code)
  }
 })
 addEventListener('keyup',e=>keys.delete(e.code))
 canvas.onpointerdown=e=>{
  if(drag)return
  stroll?.pause()
  canvas.setPointerCapture(e.pointerId)
  drag={id:e.pointerId,x:e.clientX,y:e.clientY}
  if(running)pause()
 }
 canvas.onpointermove=e=>{
  if(e.pointerId!==drag?.id)return
  const dx=(e.clientX-drag.x)*.005,dy=(drag.y-e.clientY)*.004
  if(examining){spin+=dx;tilt=clamp(tilt+dy,-.38,.55);dirty=true}
  else if(inside.active)inside.turn(dx*(window.turn27||1),dy*(window.turn27||1))
  else{yaw+=dx*(window.turn27||1);pitch=clamp(pitch+dy*(window.turn27||1),-1.2,1.25);facing=yaw}
  drag.x=e.clientX;drag.y=e.clientY;dirty=true
 }
 canvas.onlostpointercapture=()=>drag=null
 const stick=el('stick')
 function steer(e){
  if(e.pointerId!==joy)return
  const r=stick.getBoundingClientRect(),a=e.clientX-r.left-r.width/2,b=e.clientY-r.top-r.height/2
  const k=Math.max(32,Math.hypot(a,b));forward=-b/k;side=a/k
  stick.firstChild.style.transform='translate('+side*29+'px,'+(-forward*29)+'px)'
 }
 stick.onpointerdown=e=>{endInspect();joy=e.pointerId;stick.setPointerCapture(joy);steer(e)}
 stick.onpointermove=steer
 stick.onlostpointercapture=()=>{joy=null;forward=side=0;stick.firstChild.style.transform=''}
 addEventListener('portalopen',()=>{keys.clear();ride.brake();stick.onlostpointercapture();drag=null;if(running)pause()})
 addEventListener('blur',()=>{keys.clear();ride.brake();stick.onlostpointercapture();drag=null;if(running)pause()})
 function controls(){
  return [forward+Number(keys.has('KeyW')||keys.has('ArrowUp'))-Number(keys.has('KeyS')||keys.has('ArrowDown')),
   side+Number(keys.has('KeyD'))-Number(keys.has('KeyA')),Number(keys.has('ArrowRight'))-Number(keys.has('ArrowLeft'))]
 }
 const geo77=installGeo77(places)
 const quality=createQuality((next,ratio)=>{
  level=next;lean=level===0;refreshRange=true
  renderer.shadowMap.enabled=!phoneDrive||level>0
  renderer.shadowMap.needsUpdate=true
  renderer.setDrawingBufferSize(innerWidth,innerHeight,ratio)
  cam.aspect=innerWidth/innerHeight;cam.fov=cam.aspect<1?79:64;cam.updateProjectionMatrix()
  dirty=true
 })

 installPerf70(renderer);
 const clock=clock65(()=>{dirty=true})

 // Direct room links are usable without downloading the outdoor GLB.
 if(!route&&args.get('inside')==='1'&&indoors(spawn.id)){
  const resume=new Promise(resolve=>{release=resolve})
  nearDoor=spawn;enter(true);el('loading').hidden=true
  let prev=performance.now()
  function indoorFrame(now){
   if(!release)return
   inside.tick(walkTime(now-prev),...controls(),third,dirty)
   prev=now;dirty=false;requestAnimationFrame(indoorFrame)
  }
  indoorFrame(prev)
  await resume
  nearDoor=null;dirty=true
 }
 const attachArchitecture=streamArchitecture(new GLTFLoader())
 const model=await loadCampus(new GLTFLoader())
 scene.fog=new T.FogExp2(0xc7e1ed,.0037)
 const ambient=new T.HemisphereLight()
 scene.add(model.scene,dome,ambient)
 if(args.get('evidence'))await installEvidence105(T,scene,elevation,unit,args.get('evidence'),()=>{dirty=true})
 const sun=new T.DirectionalLight(0xfff3db,2.45)
 scene.add(sun,sun.target)
 renderer.shadowMap.enabled=!phoneDrive||level>0
 renderer.shadowMap.autoUpdate=false
 renderer.shadowMap.type=T.PCFSoftShadowMap
 sun.castShadow=true
 const res=args.get('hd')==='1'?2048:innerWidth<650?1024:2048
 sun.shadow.mapSize.set(res,res)
 Object.assign(sun.shadow.camera,{left:-69,right:69,top:69,bottom:-69,near:1,far:540})
 sun.shadow.camera.updateProjectionMatrix()
 sun.shadow.normalBias=.037;sun.shadow.bias=-.000092
 model.scene.updateMatrixWorld(true)
 function prepareMesh(o){
  if(!o.isMesh)return
  if(arrival){reviseGate313(o);trimAxis314(o)}
  o.receiveShadow=true
  o.matrixAutoUpdate=false;o.updateMatrix()
  if(o.name.startsWith('树阵_')){
   o.geometry.computeBoundingSphere()
   tiles.push({mesh:o,near:o.name.startsWith('树阵_近景'),sphere:o.geometry.boundingSphere.clone().applyMatrix4(o.matrixWorld)})
  }
  else if(!o.material.map){
   o.geometry.computeBoundingBox()
   const bounds=o.geometry.boundingBox.clone().applyMatrix4(o.matrixWorld)
   const fine=/门廊|门厅|铭牌|灯柱|窗格|校名|灯饰|铺装|栏杆|格栅/.test(o.name)
   ranges.push({mesh:o,bounds,fine})
  }
  if(o.material.map){
   texture=o.material.map
   texture.anisotropy=Math.min(6,renderer.capabilities.getMaxAnisotropy())
  }else o.castShadow=!o.name.includes("广场铺装")
 }
 model.scene.traverse(prepareMesh)
 const actor=student(true,bikeStyle()),grass=meadow(scene,texture,arrival)
 walker=actor;scene.add(actor.root)
 addEventListener('wear',e=>{actor.dress(e.detail);dirty=true})
 const trips=trips65(terrain)
 const life=createLife(scene,el('life'),trips,terrain)
 greetNearby=life.greet
 if(arrival)avenue=axis314(scene)
 const details210=landscape210(scene,avenue?.water,arrival),landmark150=architecture150(scene),exterior=exterior65(scene),flights=flights65(scene)
 canvas.dataset.trips65=String(trips.length)
 let dressLighting
 const lightOffset=createLighting({onMaterialReady:fn=>{dressLighting=fn},campus:model.scene,scene,sun,ambient,dome,renderer,onChange:()=>{dirty=true}})
 actor.silhouette(scene,lightOffset)
 // Keep a single light in the program across mount/dismount and time changes.
 const headlight=new T.SpotLight(0xffedca,0,15,.44,.77,1.63)
 headlight.castShadow=false
 scene.add(headlight,headlight.target)
 function nightRide(){
  const time=document.documentElement.dataset.light
  actor.shade(level,time,keys.has('Space')||keys.has('touchBrake'))
  const gain=time==='night'?1:document.documentElement.dataset.weather==='rain'?.58:time==='sunset'?.36:0
  headlight.intensity=ride.mode?(ride.mode===2?54:39)*gain:0
  if(!headlight.intensity)return
  const dx=Math.sin(facing),dz=-Math.cos(facing),p=actor.root.position
  headlight.position.set(p.x+dx*.79,p.y+(ride.mode===2?.89:.94),p.z+dz*.79)
  headlight.target.position.set(p.x+dx*5,p.y-.19,p.z+dz*5)
 }
 const climate=weather(scene,cam,()=>{dirty=true})
 const seasons=highland(scene,model.scene,renderer,args,()=>{dirty=true})
 const showers=atmosphere(scene,cam,dome,sun)
 for(const p of [...places].sort((a,b)=>a.cat.localeCompare(b.cat,'zh')))el('jump').append(new Option(p.name+(indoors(p.id)?' · 可进入':''),p.id))

 const gardens=gardens51(scene,arrival)
 const artPark=createArtPark(scene,dome)
 const canopy=grove(scene,model.scene,terrain,renderer,false,arrival,arrival?saplings314:[])
 model.scene.traverse(o=>{if(o.isMesh&&o.name.startsWith('树阵_'))o.visible=false})
 tiles.length=0
 const mini=el('mini').getContext('2d')
 // Rasterize the static site plan and building footprints once.
 const atlas=document.createElement('canvas')
 atlas.width=1650;atlas.height=1521
 const bg=atlas.getContext('2d',{alpha:false})
 bg.drawImage(texture.image,0,0,1650,1521)
 bg.fillStyle='#5a778c'
 for(const [a,b,c,d] of terrain.boxes)bg.fillRect(a,b,c-a,d-b)
 for(const [a,b,c,d] of terrain.ellipses){bg.beginPath();bg.ellipse(a,b,c,d,0,0,7);bg.fill()}
 let lastRadar=-Infinity
 function radar(){
  const w=245
  mini.save();mini.scale(400/w,400/w);mini.translate(w/2-x,w/2-y)
  mini.fillStyle='#9cbfa6';mini.fillRect(x-w/2,y-w/2,w,w)
  mini.drawImage(atlas,x-w/2,y-w/2,w,w,x-w/2,y-w/2,w,w)
  if(route){
   mini.beginPath()
   for(const [a,b] of route.points)mini.lineTo(a,b)
   mini.lineWidth=10;mini.strokeStyle='white';mini.stroke()
   mini.lineWidth=6;mini.strokeStyle='#096ddd';mini.stroke()
  }
  if(!route)stroll?.radar(mini)
  mini.font='bold 19px Microsoft YaHei';mini.textAlign='center';mini.textBaseline='middle'
  let labelY=-1000
  for(const p of places){
   const dx=p.x-x,dy=p.y-y
   if(dx*dx+dy*dy>88*88||Math.abs(dy)<20&&Math.abs(dx)<36||Math.abs(p.y-labelY)<26)continue
   labelY=p.y;const name=p.name.replace('智慧学术中心','学术中心').replace('体育运动中心','体育馆')
   const size=mini.measureText(name).width+10
   mini.fillStyle='#062842da';mini.fillRect(p.x-size/2,p.y-13,size,26)
   mini.fillStyle='white';mini.fillText(name,p.x,p.y+1)
  }
  window.challenge27?.radar(mini)
  motorGame?.radar(mini)
  quest106?.radar(mini)
  mini.translate(x,y);mini.rotate(yaw)
  mini.beginPath();mini.moveTo(0,0);mini.arc(0,0,58,-2.21,-.93);mini.fillStyle='#007aff55';mini.fill()
  mini.beginPath();mini.moveTo(0,-19);mini.lineTo(13,12);mini.lineTo(0,7);mini.lineTo(-13,12);mini.closePath()
  mini.lineWidth=4;mini.strokeStyle='white';mini.stroke();mini.fillStyle='#075ad5';mini.fill()
  mini.restore()
 }
 function pause(){
  running=false
  set('play',manual?'回到路线':route&&distance>=route.meters?'重新带路':distance?'继续带路':'开始带路')
 }
 function look(a,b){return Math.atan2(a-x,y-b)}
 function reset(){
  stroll?.reset()
  quest106?.invalidate('使用返回起点，挑战结束。')
  park()
  featured=route?null:spawn
  facing=null;distance=0;manual=false;offPath=0;pause();lastRadar=-Infinity
  if(route){
   ;[x,y]=track(0);yaw=look(...track(3));pitch=.055
   el('back').href='map.html?from='+route.from+'&to='+route.to
   el('goal').textContent=(route.origin?'当前位置':find(route.from).name)+' → '+find(route.to).name
  }else{
   const views={p12:[1207,523,.19],p13:[974,512,.19],p02:[1431,714,.236],p03:[1537,718,.236],p19:[1217,721,.213],p25:[1331,1460,.27],...Object.fromEntries(window.stations210.map(st=>[st.id,st.view]))}
   if(args.has('stamp')){[x,y]=coords(spawn);pitch=.18}
   else if(views[spawn.id]){
    ;[x,y,pitch]=views[spawn.id]
   }else{
    ;[x,y]=coords(spawn);pitch=.25
    // Back away on the approach until the entrance is in view.
    const dx=x-spawn.x,dy=y-spawn.y,len=Math.hypot(dx,dy)||1
    for(let n=0;n<18;n++){
     if(!canWalk(terrain,x+dx/len,y+dy/len))break
     x+=dx/len;y+=dy/len
    }
   }
   yaw=spawn.id==="p25"?look(1361,1411):look(spawn.x,spawn.id==="p22"?904:spawn.y)
   if(['p30','p31','p32'].includes(spawn.id)){
    yaw={p30:0,p31:-Math.PI/2,p32:Math.PI/2}[spawn.id];pitch=.04
   }
   el('back').href='map.html?place='+spawn.id
  }
  height=elevation(x,y);dirty=true
 }
 // Batched guide arrows follow the same metric polyline as the camera.
 const arrows=new T.Group()
 scene.add(arrows)
 const shape=new T.Shape()
 shape.moveTo(-.75,-.48);shape.lineTo(0,.22);shape.lineTo(.75,-.48)
 shape.lineTo(.75,0);shape.lineTo(0,.72);shape.lineTo(-.75,0);shape.closePath()
 const glyph=new T.ShapeGeometry(shape)
 const marker=new T.Object3D()
 // Retain the arrow geometry, materials and GPU buffers for successive trips.
 // A longer route may grow the buffers. Recompute bounds after every change.
 function updateArrows(){
  const count=Math.ceil(route.meters/4)
  if(!arrows.children.length||arrows.children[0].instanceMatrix.count<count){
   const capacity=2**Math.ceil(Math.log2(count))
   for(const item of arrows.children){item.dispose();item.material.dispose()}
   arrows.clear()
   for(const color of [0xffffff,0x008ee6]){
    const material=new T.MeshBasicMaterial({color,side:T.DoubleSide})
    arrows.add(new T.InstancedMesh(glyph,material,capacity))
   }
  }
  for(let i=0;i<count;i++){
   const d=Math.min(i*4+2,route.meters-.12)
   const [a,b]=track(d),[u,v]=track(d+.8)
   marker.rotation.set(-Math.PI/2,-Math.atan2(u-a,b-v),0,'YXZ')
   for(const [layer,item] of arrows.children.entries()){
    marker.position.set((a-825)*unit,elevation(a,b)*unit+(layer?.083:.07),(b-760.5)*unit)
    marker.scale.setScalar(layer?1:1.24)
    marker.updateMatrix();item.setMatrixAt(i,marker.matrix)
   }
  }
  for(const item of arrows.children){
   item.count=count;item.instanceMatrix.needsUpdate=true;item.computeBoundingSphere()
  }
 }
 function syncMode(){
  arrows.visible=!!route
  el('free').hidden=!!route;el('nav').hidden=!route;el('cue').hidden=!route
  el('returnRoute').hidden=!!route||!saved
  lastRadar=-Infinity;dirty=true
 }
 function openTrip(next,at=0){
  quest106?.invalidate('切换到自动路线，挑战结束。')
  if(window.racing27)window.challenge27.leave()
  const changed=next!==saved||!track
  saved=route=next
  if(changed){
   guide=instructions(route);track=makeTrack(route);updateArrows()
  }
  syncMode()
  const pair=Object.fromEntries(tripParams(route))
  const param=new URLSearchParams(pair)
  preservePlan(param)
  el('back').href=filmTour&&onPlan(route)?'trail170.html':route.origin?'map.html?place='+route.to:'map.html?'+param
  if(route.origin)param.set('origin',route.origin.join(','))
  el('goal').textContent=(route.origin?'当前位置':find(route.from).name)+' → '+find(route.to).name
  if(!route.origin)try{sessionStorage.setItem('campus-route',JSON.stringify(pair))}catch{}
  seek(at)
  if(distance>0)param.set('at',distance.toFixed(3))
  history.replaceState(null,'','explore.html?'+param)
 }
 function doFree(target=null){
  if(route)savedDistance=distance
  route=null;pause()
  spawn=target||nearest()
  syncMode()
  if(target)reset()
  el('back').href='map.html?place='+spawn.id
  const params=new URLSearchParams({place:spawn.id})
  if(saved){
   preservePlan(params)
   if(saved.origin)params.set('origin',saved.origin.join(','))
   params.set('via',saved.via);params.set('from',saved.from);params.set('to',saved.to)
   params.set('free','1');params.set('at',savedDistance.toFixed(3))
  }
  history.replaceState(null,'','explore.html?'+params)
 }
 el('returnRoute').onclick=()=>openTrip(saved,savedDistance)
 el('jump').onchange=e=>{
  const place=find(e.target.value)
  if(place&&!window.racing27)doFree(place)
  e.target.value='';e.target.blur()
 }
 function seek(m){
  quest106?.invalidate('使用路线进度跳转，挑战结束。')
  park()
  featured=null;lastDrift=0
  facing=null
  manual=false;offPath=0
  distance=clamp(m,0,route.meters)
  ;[x,y]=track(distance)
  height=elevation(x,y)
  const dest=find(route.to)
  const arrived=distance>=route.meters
  if(arrived)commitTour();else if(filmTour&&distance>0)recordTrail()
  if(arrived&&dest.cat==='校门'){
   const [u,v]=track(distance-1)
   yaw=Math.atan2(x-u,v-y)
  }else yaw=arrived?look(dest.x,dest.y):look(...track(distance+4))
  pitch=arrived?.29:.045
  pause();lastRadar=-Infinity;dirty=true
 }
 el('scrub').oninput=e=>seek(route.meters*Number(e.target.value)/1000)
 el('reset').onclick=()=>{
  if(filmTour&&onPlan(route))try{
   const key='ql.trail170',s=JSON.parse(localStorage.getItem(key))
   if(s?.order?.join('.')===stops.join('.')){s.done=leg;delete s.at;delete s.via;localStorage.setItem(key,JSON.stringify(s))}
  }catch{}
  route?openTrip(route):reset()
 };el('exit').onclick=()=>doFree()
 el('play').onclick=()=>{
  park()
  if(running){pause();recordTrail();return}
  if(offPath>.05){
   if(!reroute()){notice('附近没有可接入的步道，请先走到路边');return}
  }
  if(distance>=route.meters)reset()
  running=true;el('play').textContent='暂停'
 }
 el('speed').onclick=()=>{speed=speed===3?8:speed===8?1:3;el('speed').textContent=speed+'×'}
 const outdated=args.has('via')&&args.get('via')!==saved?.via
 let startAt=outdated?0:Number(args.get('at'))
 if(args.has('section')&&saved){
  const [a,b]=args.get('section').split('-').map(Number)
  const match=Number.isInteger(a)&&Number.isInteger(b)&&a>=0&&a<b&&b<saved.points.length&&saved.points.slice(a,b+1).join(';')===args.get('edge')
  // If a closure changed the prefix, use its actual distance. Discard stale steps.
  startAt=0
  if(match)for(let i=1;i<=a;i++){
   const [x,y]=saved.points[i-1],[u,v]=saved.points[i]
   startAt+=Math.hypot(u-x,v-y)*unit
  }
 }
 if(saved){
  openTrip(saved,Number.isFinite(startAt)?startAt:0)
  if(args.has('free'))doFree(spawn)
 }else{syncMode();reset()}
 if(arrival&&!route&&spawn.id==='p29'&&!args.has('stamp')&&!args.has('inside')){
  stroll=stroll314(args,terrain,({x:u,y:v,yaw:a,pitch:b,heading},jump,dt)=>{
   if(!third)b=(b-.18)*.6
   if(jump){
    park();height=elevation(u,v)
    yaw=a;facing=heading;pitch=b;lastRadar=-Infinity;refreshRange=true
   }else{
    yaw+=Math.atan2(Math.sin(a-yaw),Math.cos(a-yaw))*(1-Math.exp(-dt*4.8))
    pitch+=(b-pitch)*(1-Math.exp(-dt*2.4))
   }
   x=u;y=v;featured=null;dirty=true
  })
 }
 function nearest(){
  let best=Infinity,winner
  for(const p of places){
   const [a,b]=coords(p),d=Math.hypot(x-a,y-b)
   if(d<best){winner=p;best=d}
  }
  return winner
 }

 const locate=to=>fromPosition(terrain,x,y,to)
 function reroute(){
  if(!route)return false
  const next=fromPosition(terrain,x,y,route.to,route.from)
  if(!next)return false
  const direction=[yaw,pitch,facing],currentRide=ride.mode
  openTrip(next)
  ride.switchTo(currentRide)
  ;[yaw,pitch,facing]=direction
  lastDrift=0
  return true
 }
 window.campusNavigator={
  places,destination:()=>route?.to,name:id=>find(id)?.name,notify:notice,available:()=>!inside.active,
  preview:to=>!inside.active&&find(to)?locate(to):null,
  start(to){
   if(window.racing27||inside.active||!find(to))return false
   const next=locate(to)
   if(!next){notice('已在目的地或附近没有可接入的步道');return false}
   openTrip(next);el('play').click();return true
  }
 }
 const overview=createOverview({places,atlas,openTrip,locate,inspect(){
  keys.clear();ride.brake();stick.onlostpointercapture();drag=null
  if(running)pause()
  return {trip:route,distance,near:nearest().id}
 }})
 let noticeTimer
 function notice(msg){
  clearTimeout(noticeTimer)
  el('tripNotice').textContent=msg
  el('tripNotice').hidden=false
  noticeTimer=setTimeout(()=>el('tripNotice').hidden=true,6400)
 }
 if(!saved&&find(args.get('from'))&&find(args.get('to'))){
  el('back').href='map.html?'+new URLSearchParams({from:args.get('from'),to:args.get('to')})
  notice('当前路线不可用，已进入自由漫游')
 }else if(outdated)notice('原方案不可用，已从起点重新规划')
 else if(stale)notice('路况未同步，仅供演示')
 onTraffic(()=>{
  if(stale){notice('路况未同步，沿用上一次的路网');return}
  if(saved?.keys.some(key=>closures.has(key))){
   const next=route?fromPosition(terrain,x,y,saved.to,saved.from):saved.origin?fromPosition(terrain,...saved.origin,saved.to,saved.from):plan(saved.from,saved.to)
   const params=tripParams(saved)
   if(!next){
    pause();saved=route=null;syncMode()
    history.replaceState(null,'','explore.html?place='+nearest().id)
    el('back').href='map.html?'+params
    notice('道路封闭，暂无可通行路线，已停止带路')
   }else if(route){
    const projection=instructions(next).project(x,y)
    const wasRunning=running,near=projection.offset<.25
    const previous=[x,y,yaw,pitch,height]
    openTrip(next,projection.distance)
    if(!near){
     ;[x,y,yaw,pitch,height]=previous
     manual=true;offPath=projection.offset;pause()
    }else if(wasRunning)el('play').click()
    notice(near?'前方路况变化，已自动绕行':'原路线已封闭，点「回到路线」接入新路线')
   }else{
    saved=next;savedDistance=0
    notice('原路线已封闭，恢复带路时将从起点绕行')
   }
  }
  overview.refreshTraffic()
 })
 function advance(dt){
  if(keys.has('ArrowLeft')||keys.has('ArrowRight')){
   if(running)pause()
   yaw+=controls()[2]*dt*1.8;facing=yaw;dirty=true
  }
  const [a,b]=controls()
  const braking=keys.has('Space')||keys.has('touchBrake')||!!document.querySelector('dialog[open]')
  if(ride.lift||ride.speed)dirty=true
  const boost=window.challenge27?.accelerate?.(dt,a,braking,keys.has("ShiftLeft")||keys.has("ShiftRight"))
  const roadStep=ride.step(dt,a,braking,boost)
  if(ride.lift)dirty=true
  if(ride.mode){
   if(a>.08&&Math.abs(b)<.08&&!braking&&!keys.has('ArrowLeft')&&!keys.has('ArrowRight')&&drag===null&&window.challenge27?.steer)yaw=window.challenge27.steer(x,y,yaw,dt)
   if(b){yaw+=clamp(b,-1,1)*dt*1.72;dirty=true}
   facing=yaw
   if(roadStep>0){
    featured=null
    const count=Math.ceil(roadStep/.16),ds=roadStep/count/unit
    const dx=Math.sin(yaw),dy=-Math.cos(yaw)
    for(let i=0;i<count;i++){
     const u=x+dx*ds,v=y+dy*ds
     if(!canWalk(terrain,u,v)||!canWalk(terrain,u+dx*.94/unit,v+dy*.94/unit)){
      ride.brake();break
     }
     x=u;y=v
    }
    dirty=true
   }
  }
  if(!ride.mode&&Math.hypot(a,b)>.08){
   featured=null
   if(running)pause()
   const ds=dt*footSpeed(keys.has('ShiftLeft')||keys.has('ShiftRight'))/unit/Math.max(1,Math.hypot(a,b))
   const u=x+(Math.sin(yaw)*a+Math.cos(yaw)*b)*ds,v=y+(Math.sin(yaw)*b-Math.cos(yaw)*a)*ds
   if(canWalk(terrain,u,y))x=u
   if(canWalk(terrain,x,v))y=v
  }
  if(roadStep>0||!ride.mode&&Math.hypot(a,b)>.08){
   if(route){
    const projected=guide.project(x,y)
    distance=projected.distance;offPath=projected.offset;manual=offPath>2
    pause()
   }
   dirty=true
  }
  if(!manual||offPath<=4)lastDrift=0
  if(manual&&route&&offPath>4&&(roadStep||Math.hypot(a,b)>.08))lastDrift=performance.now()
  if(manual&&route&&lastDrift&&performance.now()-lastDrift>650&&!document.querySelector('dialog[open]')){
   lastDrift=0
   if(reroute())notice('已从脚下重新规划 · 点击开始带路')
   else notice('当前位置无法接入步道，请先走到路边')
  }
  if(!running)return
  distance=Math.min(route.meters,distance+dt*1.25*speed)
  if(filmTour&&performance.now()-lastCheckpoint>3000){
   lastCheckpoint=performance.now();recordTrail()
  }
  ;[x,y]=track(distance)
  const dest=find(route.to),remain=route.meters-distance
  const t=dest.cat==='校门'?0:clamp(1-remain/Math.max(6,speed*1.65),0,1)
  const ahead=remain>.05?look(...track(distance+Math.max(3.4,speed*.85))):yaw
  const diff=look(dest.x,dest.y)-ahead
  const angle=ahead+Math.atan2(Math.sin(diff),Math.cos(diff))*t*t*(3-2*t)
  yaw+=Math.atan2(Math.sin(angle-yaw),Math.cos(angle-yaw))*(1-Math.exp(-dt*8))
  pitch+=(.05+t*.29-pitch)*(1-Math.exp(-dt*6));dirty=true
  if(distance>=route.meters){
   commitTour();pause();el('play').textContent='重新带路'
   lastRadar=-Infinity
  }
 }
 let last=performance.now(),shadowY=Infinity,treeX=Infinity,treeY=Infinity
 document.addEventListener('visibilitychange',()=>{last=performance.now();keys.clear();stick.onlostpointercapture()})
 function tick(now){
  requestAnimationFrame(tick)
  const elapsed=now-last,footDt=walkTime(elapsed),dt=clamp(elapsed/1000,0,.1);last=now
  // Do not stall the wheel at 1–2fps or replay a long background pause.
  const vehicleDt=document.hidden||elapsed<=0||elapsed>1500?0:Math.min(elapsed/1000,.5)
  if(clock.step(dt))dirty=true
  quality.sample(elapsed,!inside.active&&!!(motorGame?.moving||stroll?.active||running||joy!==null||keys.size||drag))
  if(inside.active){
   geo77.update({inside:true,now})
   quest106?.invalidate('进入室内，挑战结束。')
   motion106?.update({inside:true})
   inside.tick(footDt,...(motorGame?motorGame.indoor():controls()),third,dirty);dirty=false;return
  }
  if(!lean&&!document.documentElement.classList.contains("quiet27"))dome.material.uniforms.drift.value+=dt*.003
  const snowFrame=climate(now,lean)
  if(showers(now,lean)||snowFrame)dirty=true
  const prevX=x,prevY=y
  if(motorGame){
   const current=motorGame.step(vehicleDt,footDt)
   x=current.x;y=current.y;facing=yaw=current.a;dirty=true
  }else if(!window.challenge27?.locked()){
   // Divide long walking frames into short collision checks. Vehicle integration stays independent.
   const travel=ride.mode?dt:footDt
   const count=Math.max(1,Math.ceil(travel/.04))
   for(let i=0;i<count;i++)advance(travel/count)
  }
  if(stroll){
   const manual=!!(keys.size||drag||joy!==null||ride.lift)
   const hide=!!(ride.mode||route||examining||window.racing27||window.challenge27?.locked()||spawn.id!=='p29')
   stroll.step(footDt,x,y,manual,hide,footSpeed())
  }
  const moved=Math.hypot(x-prevX,y-prevY)*unit
  if(window.challenge27?.frame(now,x,y,yaw,moved))dirty=true
  if(motorGame)facing=yaw
  else if(ride.mode)facing=yaw
  else if(moved>.0001)facing=Math.atan2(x-prevX,prevY-y)
  else if(facing===null||running)facing=yaw
  geo77.update({x,y,heading:facing??yaw,mode:motorGame?(el('road43')?.dataset.mode==='drive'?'驾驶':el('road43')?.dataset.mode==='transfer'?'上下车':'步行'):ride.mode?'骑行':'步行',route:route?{name:find(route.to)?.name||'目的地',remaining:Math.max(0,route.meters-distance)}:null,now})
  const qMode=motorGame?(el('road43')?.dataset.mode==='drive'?'drive':'walk'):ride.mode?'bike':'walk'
  const actorDt=qMode==='walk'?footDt:dt
  const qSpeed=qMode==='drive'?(Number(el('road43')?.dataset.driveSpeed)||0):actorDt>0?moved/actorDt:0
  motion106?.update({x,y,heading:facing??yaw,now,dt,speed:qSpeed,kind:qMode})
  quest106?.update({x,y,heading:yaw,now,dt,speed:qSpeed,kind:qMode,eligible:!route&&!window.racing27&&!running&&!args.has('wind')&&!args.has('race')&&(!motorGame||args.get('line')!=='1'),paused:document.hidden||!!document.querySelector('dialog[open]')})
  if(examining&&!document.documentElement.classList.contains('quiet27')&&now-lastRest>32){dirty=true;lastRest=now}
  if(settling||(!lean&&!running&&now-lastRest>120&&!document.hidden&&!document.querySelector('dialog[open]'))){dirty=true;lastRest=now}
  const delta=elevation(x,y)-height
  if(Math.abs(delta)>.002){height+=delta*(1-Math.exp(-(stroll?.active?footDt*31:dt*14)));dirty=true}
  const remote=window.campusLive?.frame(scene,cam,dt,'yard',(x-825)*unit,.022+height*unit+(arrival?rise313(x,y):0),(y-760.5)*unit,facing,false,motorGame?.ride59??ride.mode,ride.lift,motorGame?.paint59??0,motorGame?.model59??0)
  const motion=!motorGame&&!el('overview').open&&life(now,x,y,lean,dirty,yaw,arrival&&third&&!examining&&!ride.mode)
  artPark(now,lean,x,y)
  if(!dirty){
   if(remote||motion){window.campusLive?.labels();renderer.render(scene,cam)}
   return
  }
  dirty=false
  actor.root.position.set((x-825)*unit,.022+height*unit+(arrival?rise313(x,y):0),(y-760.5)*unit)
  if(motorGame)motorGame.render(Math.min(vehicleDt,.25),moved)
  else{
  if(examining)walker.watch(true,spin-Math.PI-facing,tilt-(closeUp?.065:.18))
  settling=actor.pose(actorDt,moved,facing,false,(lean&&!examining)||document.documentElement.classList.contains('quiet27')?0:now/1000,ride.mode,ride.lift)
  const cover=third&&!examining&&!ride.mode&&document.documentElement.dataset.weather==='rain'
  actor.carry312(cover,lean||document.documentElement.classList.contains('quiet27')?0:now*.001)
  if(canvas.dataset.umbrella312!==String(cover))canvas.dataset.umbrella312=String(cover)
  const viewAngle=ride.mode&&third&&!window.racing27?(sideView?1.95:.86*(1-T.MathUtils.smoothstep(ride.speed,0,3))):0
  orbit=T.MathUtils.damp(orbit,viewAngle,8,dt)
  if(Math.abs(orbit-viewAngle)>.002)dirty=true
  else orbit=viewAngle
  el('sideView').hidden=!ride.mode
  el('enter').disabled=ride.lift>0
  set('sideView',sideView?'跟随':'侧拍')
  const chase=third&&!examining&&!sideView&&!window.racing27&&!document.documentElement.classList.contains('wide41')
  const targetSpeed=chase&&!document.documentElement.classList.contains('quiet27')?T.MathUtils.smoothstep(Math.max(ride.speed,moved/Math.max(.001,actorDt)),1.6,10.4):0
  chaseSpeed=T.MathUtils.damp(chaseSpeed,targetSpeed,6,dt)
  if(Math.abs(chaseSpeed-targetSpeed)<.008)chaseSpeed=targetSpeed
  else dirty=true
  const street=arrival&&chase&&!ride.mode
  if(!examining){
   const fov=street?(cam.aspect<1?73:57)+4*chaseSpeed:(cam.aspect<1?79:64)+(chase?-9+9*chaseSpeed:0)
   if(Math.abs(cam.fov-fov)>.025){cam.fov=fov;cam.updateProjectionMatrix()}
  }
  follow(cam,actor.root,yaw+(third?orbit:0),ride.mode&&third?Math.min(.113,pitch):pitch,third,false,(u,v)=>canWalk(terrain,825+u/unit,760.5+v/unit),chase,chaseSpeed,street)
  if(examining)inspectView()
  nightRide()
  cam.position.y+=ride.lift*(third?.43:1)
  set('leap',ride.mode?'刹车':'跳跃')
  set('travelMode',['骑单车','骑电动车','下车'][ride.mode])
  set('rideSpeed',ride.mode?(ride.mode===1?'单车 ':'电动 ')+Math.round(ride.speed*3.6)+' km/h':'')
  canvas.dataset.ride=String(ride.mode);canvas.dataset.lift=ride.lift.toFixed(3)
  }
  if(!motorGame)seasons.trail(actor.root.position,facing,!ride.mode&&!ride.lift&&!lean)
  precinct?.(x,y,seasons.level.value)
  gardens(x,y,seasons.level.value)
  canopy(x,y,level,seasons.level.value,dome.material.uniforms.drift.value*460.)
  walkRoad?.()
  exterior(x,y,level);landmark150(x,y,level);details210(x,y,level,now)
  flights(cam,now/1000,level)
  grass(x,y,lean,seasons.level.value,now)
  onward.hidden=!(onward.hasAttribute("href")&&route&&route.from===stops[leg]&&route.to===stops[leg+1]&&!manual&&distance>=route.meters-.01)
  const close=route&&distance>=route.meters&&!manual?find(route.to):nearest(),[doorX,doorY]=coords(close)
  nearDoor=running?null:featured?(indoors(featured.id)?featured:null):indoors(close.id)&&Math.hypot(x-doorX,y-doorY)<=20?close:null
  if(motorGame||stroll?.active||arrival&&nearDoor?.id==='p29'&&Math.hypot(x-945,y-1405)>14)nearDoor=null
  el('enter').hidden=!nearDoor
  if(nearDoor)set('enter',(ride.mode?'下车进入':'进入')+nearDoor.name+'  ↗')
  canvas.dataset.heading=String(Math.round(yaw*180/Math.PI))
  canvas.dataset.pos=x.toFixed(3)+','+y.toFixed(3)
  dome.position.copy(cam.position)
  if(refreshRange||Math.hypot(x-treeX,y-treeY)>14){
   refreshRange=false
   for(const {mesh,bounds,fine} of ranges){
    const limit=level===2&&/学术中心|深窗格/.test(mesh.name)?580:fine?[115,165,245][level]:[345,460,680][level]
    mesh.visible=bounds.distanceToPoint(cam.position)<limit+(mesh.visible?12:0)
   }
   treeX=x;treeY=y
   for(const {mesh,sphere,near} of tiles){
    const d=sphere.distanceToPoint(cam.position)
    mesh.visible=d<(near?[95,150,215][level]:[222,315,390][level])
    mesh.castShadow=d<175
   }
  }
  if(renderer.shadowMap.enabled&&Math.hypot(x-shadowX,y-shadowY)>34){
   shadowX=x;shadowY=y
   sun.target.position.copy(cam.position)
   sun.position.copy(cam.position).add(lightOffset);renderer.shadowMap.needsUpdate=true
  }
  avenue?.frame(x,y,level,now,seasons.level.value,renderer,cam)
  window.campusLive?.labels()
  renderer.render(scene,cam)
  if(now-lastRadar>=64||!motorGame&&!running&&!keys.size&&joy===null){radar();lastRadar=now}
  const deg=(Math.round(yaw*180/Math.PI)%360+360)%360
  set('heading',['北','东北','东','东南','南','西南','西','西北'][Math.round(deg/45)%8]+' '+deg+'°')
  if(route){
   const next=guide.next(distance),left=distance>=route.meters?0:Math.max(1,Math.round(route.meters-distance))
   const arrived=left===0&&!manual
   const gap=Math.max(1,Math.ceil(next.meters-distance))
   const road=guide.road(distance)
   let text=gap+' 米后'+next.text,icon=next.icon,subtext=next.next&&next.next!==road?'进入'+next.next:road
   if(manual){
    const angle=look(...track(distance))-yaw
    icon='↑';text='距路线 '+Math.ceil(offPath)+' 米';subtext='点击「回到路线」继续'
    el('direction').style.transform='rotate('+angle+'rad)'
   }else el('direction').style.transform=''
   if(!manual&&!arrived&&!running&&left>1){
    const delta=look(...track(distance+3))-yaw
    if(Math.cos(delta)<.26){
     icon='↑';text='转向路线';subtext=road
     el('direction').style.transform='rotate('+delta+'rad)'
    }
   }
   if(arrived){icon='✓';text='已到达';subtext=find(route.to).name}
   set('direction',icon);set('cueText',text);set('cueRoad',subtext)
   set('road',arrived?'已到达'+find(route.to).name:road+' · 剩余 '+left+' 米')
   const ratio=distance/route.meters
   el('scrub').value=Math.round(1000*ratio)
   el('progress').firstChild.style.transform='scaleX('+ratio+')'
  }else set('near',(featured||nearest()).name+'附近')
 }
 if(route&&args.get('go')==='1'&&!document.querySelector('dialog[open]'))el('play').click()
 const relocateRider=(start,ahead,mode)=>{
  quest106?.invalidate('进入其他游戏模式，挑战结束。')
  park();pause();route=saved=featured=null;syncMode()
  ;[x,y]=start;yaw=look(...ahead);facing=yaw;pitch=.083;third=true
  sideView=false;distance=0;manual=false;offPath=0;lastDrift=0;orbit=0
  set('pov','切到第一人称')
  height=elevation(x,y);ride.switchTo(mode);dirty=true
  spawn=nearest()
  el('back').href='map.html?place='+spawn.id
  history.replaceState(null,'','explore.html?place='+spawn.id)
 }
 if(args.get('drive')==='1'&&!route&&!['game','wind','friends','race','inside','portrait'].some(k=>args.has(k))){
  const {motor}=await import('./motor.js?v=300d')
  motorGame=motor({scene,cam,terrain,actor,
   venues:places.filter(p=>indoors(p.id)).map(p=>({...p,door:coords(p)})),
   goInside:p=>{nearDoor=p;enter()},
   beam:headlight,controls,release:()=>{keys.clear();stick.onlostpointercapture()}})
  el('radar').disabled=true
  window.campusNavigator.available=()=>false
 }else{
  window.challenge27=courier(scene,relocateRider,atlas)
  const {highway}=await import('./road45.js')
  walkRoad=highway(scene,false,true,arrival)
  renderer.shadowMap.needsUpdate=true
 }
 if(args.has('wind')&&!args.has('game')&&!inside.active&&!args.has('friends')&&!args.has('race')&&!document.querySelector('dialog[open]')){
  try{
   const {journey}=await import('./journey.js')
   const chapter=Number(args.get('wind'))
   const {stories}=await import('./story.js')
   const makePacer=stories[chapter]?.speed?(await import('./pacer.js')).pacer:null
   journey({scene,move:relocateRider,ride,terrain,chapter,atlas,makePacer})
  }catch(error){console.warn(error);notice('故事加载失败，请返回游戏大厅重试')}
 }
 if(args.has('quest106'))quest106=installQuest106({T,scene,places,terrain,onDraw:()=>{dirty=true;lastRadar=-Infinity},auto:args.get('quest106'),canStart(kind){
  if(inside.active||route||running||window.racing27||args.has('wind')||args.has('race'))return '请先回到室外自由漫游'
  if(kind==='drive'&&(!motorGame||el('road43')?.dataset.mode==='foot'||args.get('line')==='1'))return '请进入自由驾车模式'
  if(kind==='walk'&&(motorGame||ride.mode))return '请在自由漫游中徒步'
  return ''
 }})
 motion106=installMotion106()
 quest106?.boot()
 addEventListener('ql-draw',()=>{lastRadar=-Infinity;dirty=true})
 dispatchEvent(new Event('game-ready'))
 tick(last);el('loading').hidden=true
 attachArchitecture(({scene:root})=>{
  model.scene.add(root)
  root.updateMatrixWorld(true)
  root.traverse(o=>{
   if(!o.isMesh)return
   if(o.name.includes('广场铺装')){
    o.material=o.material.clone()
    o.material.polygonOffset=true;o.material.polygonOffsetFactor=-2;o.material.polygonOffsetUnits=-3
   }
   prepareMesh(o);dressLighting(o);seasons.dress(o)
   if(o.name.startsWith('树阵_'))o.visible=false
  })
  refreshRange=true;renderer.shadowMap.needsUpdate=true;dirty=true
 })
 if(args.has('stamp'))notice('已抵达'+spawn.name+'，点击「打卡」点亮足迹')
 enrich(new GLTFLoader(),model.scene,()=>{
  treeX=Infinity;renderer.shadowMap.needsUpdate=true;dirty=true
 })
 if(args.get('portrait')==='1'&&!args.has('wind')&&!route)requestAnimationFrame(examine)
 if(args.get('game')==='1'&&!document.querySelector('dialog[open]'))window.challenge27.open()

}
export const ready=start()
