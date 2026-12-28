import * as T from './vendor/three.module.js'
import {hoop,spots,launch,predict,advance,step} from './shot307.js'

const clamp=T.MathUtils.clamp
export function practice({ball,net,shadow,dots,cam,renderer,scene,update,done}){
 const hud=document.createElement('dialog')
 hud.id='shoot307';hud.setAttribute('aria-label','自由投篮')
 hud.innerHTML=`<div class="courtBar">
  <button type="button" data-exit>← 返回球馆</button>
  <div class="stats307">命中 <b>0 / 0</b><span>连中 0</span></div>
  <button type="button" data-help aria-pressed="true">辅助线 开</button>
 </div>
 <div id="target307" aria-hidden="true"></div>
 <div id="aim307" aria-hidden="true"></div>
 <div id="result307" role="status"></div>
 <div class="courtFoot"><small></small>
  <nav aria-label="选择投篮位置"></nav>
 </div>`
 const $=s=>hud.querySelector(s),marker=$('#target307'),aimDot=$('#aim307'),result=$('#result307'),help=$('[data-help]'),hint=$('small')
 const stats={made:0,attempts:0,streak:0}
 let spot=1,drag=null,flight=null,guide=true,across=0,depth=0,acc=0,bend=0,outcome='',lastAspect=0,active=false
 const point=new T.Vector3(),mat=new T.Matrix4(),focus=new T.Vector3(0,hoop.y,hoop.z)
 // Short non-musical impacts. Honour the site's existing sound switches.
 let ctx
 function sound(kind){
  try{
   const level=Number(localStorage.getItem('ql27-sound')??35)
   if(!window.AudioContext||level<=0||localStorage.getItem('ql27-quiet151')==='1')return
   if(kind==='enable'){ctx??=new AudioContext();if(ctx.state==='suspended')ctx.resume().catch(()=>{});return}
   if(!ctx||ctx.state!=='running')return
   const duration=kind==='basket'?.22:kind==='rim'?.14:.11
   const buffer=ctx.createBuffer(1,Math.floor(ctx.sampleRate*duration),ctx.sampleRate)
   const samples=buffer.getChannelData(0)
   let low=0
   for(let i=0;i<samples.length;i++){
    const u=i/samples.length,t=i/ctx.sampleRate
    low=low*.63+(Math.random()-.5)*.37
    const sample=kind==='basket'?low*2.8*Math.sin(Math.PI*u):
     (kind==='rim'?.25*Math.sin(4320*t)+.19*Math.sin(7110*t):.52*Math.sin((kind==='board'?1140:680)*t*(1-.29*u)))+low*.87
    samples[i]=clamp(level/100,0,1)*sample*(1-u)**(kind==='basket'?1:3)
   }
   const src=ctx.createBufferSource();src.buffer=buffer;src.connect(ctx.destination);src.start()
  }catch{}
 }
 function score(){
  $('b').textContent=stats.made+' / '+stats.attempts;$('.stats307 span').textContent='连中 '+stats.streak
  update(stats)
 }
 function camera(){
  const [,x,z]=spots[spot],d=Math.hypot(x,z-hoop.z)
  const boom=cam.aspect<.85?1.07:1.17,side=cam.aspect<.85?.144:.37
  cam.position.set(x+boom*x/d+side*(z-hoop.z)/d,cam.aspect<.85?1.61:1.536,z+boom*(z-hoop.z)/d-side*x/d)
  cam.fov=cam.aspect<.85?82:77
  cam.lookAt(0,2.42,hoop.z);cam.updateProjectionMatrix();cam.updateMatrixWorld()
  point.copy(focus).project(cam)
  marker.style.left=(50+point.x*50)+'%';marker.style.top=(50-point.y*50)+'%'
  lastAspect=cam.aspect
 }
 function aimScale(){return clamp(Math.min(innerWidth,innerHeight)*.26,78,230)}
 function guidePath(){
  // Keyboard users need a release point even when the trajectory is switched off.
  aimDot.hidden=!!flight||!!drag||matchMedia('(pointer:coarse)').matches
  if(!aimDot.hidden){
   aimDot.style.left='calc('+marker.style.left+' + '+(across*aimScale())+'px)'
   aimDot.style.top='calc('+marker.style.top+' - '+(depth*aimScale())+'px)'
  }
  dots.visible=guide&&!flight
  if(!dots.visible)return
  const b=launch(spot,across,depth)
  for(let i=0;i<dots.count;i++){
   const u=(i+1)/(dots.count+1)
   const [x,y,z]=predict(b,u),r=i===dots.count-1?1.74:.56+u*.38
   mat.makeScale(r,r,r).setPosition(x,y,z);dots.setMatrixAt(i,mat)
  }
  dots.instanceMatrix.needsUpdate=true
  const centred=Math.hypot(across,depth)<.077
  dots.material.color.setHex(centred?0x83f9d3:0xffcf73)
  marker.classList.toggle('centred',centred)
 }
 function setSpot(i){
  spot=i;drag=null;flight=null;acc=0;
  // Start on target for the tutorial. Subsequent catch positions cycle without RNG.
  const offset=stats.attempts?[[6,0],[-5,4],[0,-6],[5,-3],[-7,0]][(stats.attempts-1)%5]:[0,0]
  across=offset[0]*.045;depth=offset[1]*.045
  outcome='';bend=0
  hud.dataset.phase='ready';result.textContent=''
  marker.hidden=false
  for(const [j,button] of [...$('nav').children].entries()){
   button.setAttribute('aria-pressed',String(j===spot));button.disabled=false
  }
  const [,x,z]=spots[spot]
  ball.position.set(x,1.36,z);ball.rotation.set(0,Math.atan2(x,z-hoop.z),-.24)
  hint.textContent=matchMedia('(pointer:coarse)').matches?'从球向上滑到篮筐，松手投篮':'向上拖到篮筐松手　·　或用方向键移动白点，空格出手'
  camera();guidePath()
 }
 function shoot(){
  if(flight||!active)return
  sound('enable')
  flight=launch(spot,across,depth);stats.attempts++;score()
  drag=null;hud.dataset.phase='flight';dots.visible=false;marker.hidden=aimDot.hidden=true
  hint.textContent='';result.textContent=''
  for(const b of $('nav').children)b.disabled=true
 }
 function aim(e){
  const box=marker.getBoundingClientRect()
  const scale=aimScale()
  function shift(v){return Math.sign(v)*clamp((Math.abs(v)-10)/scale,0,1.6)}
  across=shift(e.clientX-(box.left+box.width/2))
  depth=shift((box.top+box.height/2)-e.clientY)
  guidePath()
 }
 for(const [i,[name]] of spots.entries()){
  const b=document.createElement('button');b.textContent=name
  b.onclick=()=>{if(!flight){setSpot(i);hud.focus()}}
  $('nav').append(b)
 }
 help.onclick=()=>{
  hud.focus();guide=!guide;help.setAttribute('aria-pressed',String(guide));help.textContent='辅助线 '+(guide?'开':'关')
  marker.classList.toggle('noGuide',!guide)
  guidePath()
 }
 hud.onpointerdown=e=>{
  if(e.target.closest('button')||flight||drag||e.button!==0||!e.isPrimary)return
  hud.focus();sound('enable');hud.setPointerCapture(e.pointerId)
  drag={id:e.pointerId,x:e.clientX,y:e.clientY}
  hud.dataset.phase='aim';aim(e)
 }
 hud.onpointermove=e=>{if(e.pointerId===drag?.id)aim(e)}
 hud.onpointerup=e=>{
  if(e.pointerId!==drag?.id)return
  if(drag.y-e.clientY<24){setSpot(spot);return}
  aim(e);shoot()
 }
 hud.onpointercancel=hud.onlostpointercapture=e=>{if(e.pointerId===drag?.id)setSpot(spot)}
 hud.onkeydown=e=>{
  e.stopPropagation()
  if(e.key==='Escape'){e.preventDefault();stop();return}
  if(e.code==='KeyF'||(e.code==='Space'&&!e.target.matches('button:focus-visible'))){
   e.preventDefault();if(!e.repeat)shoot()
  }else if(!flight&&e.key.startsWith('Arrow')){
   e.preventDefault()
   across=clamp(across+.045*((e.key==='ArrowRight')-(e.key==='ArrowLeft')),-1.3,1.3)
   depth=clamp(depth+.045*((e.key==='ArrowUp')-(e.key==='ArrowDown')),-1.3,1.3)
   guidePath()
  }
 }
 hud.oncancel=e=>{e.preventDefault();stop()}
 hud.onclose=()=>{if(active&&!hud.open)stop()}
 $('[data-exit]').onclick=()=>stop()
 function stop(){
  if(!active)return
  if(flight&&!outcome){stats.attempts--;score()}
  document.body.classList.remove('practice307')
  active=false;drag=flight=null;net.scale.set(1,1,1);net.rotation.set(0,0,0)
  ball.visible=dots.visible=shadow.visible=false
  if(hud.open)hud.close()
  hud.remove()
  ctx?.close().catch(()=>{});ctx=null
  done()
 }
 ball.visible=dots.visible=shadow.visible=false
 return {stop,get active(){return active},
  start(){
   if(active)return
   active=true;dispatchEvent(new Event('portalopen'))
   ball.visible=shadow.visible=true
   document.body.append(hud);hud.showModal();document.body.classList.add('practice307');hud.focus()
   score();setSpot(spot)
  },
  frame(dt){
   if(!active)return
   if(lastAspect!==cam.aspect||cam.fov!==(cam.aspect<.85?82:77)){camera();guidePath()}
   if(flight){
    acc+=Math.min(.25,dt)
    while(acc>=step){
     const e=advance(flight);acc-=step
     if(e)sound(e)
     if(e==='basket'){
      bend=1;stats.made++;stats.streak++
      outcome=flight.bank?'打板命中':flight.rim?'颠筐入网':'空心入网'
      result.textContent=outcome;result.dataset.good='true';score()
     }else if(e==='floor'&&!outcome){
      stats.streak=0;score()
      outcome=flight.rim?'碰筐弹出':flight.bank?'打板弹出':Math.abs(across)>.11?(across<0?'偏左':'偏右'):depth<0?'短了':'稍远'
      result.textContent=outcome;result.dataset.good='false'
     }
    }
    ball.position.set(flight.x,flight.y,flight.z)
    ball.rotation.x=flight.elapsed*10.7
    if(flight.elapsed>Math.max(3,flight.t+1.58))setSpot(spot)
   }
   bend=Math.max(0,bend-dt*1.86)
   net.scale.y=1+.39*bend;net.rotation.x=.23*bend*Math.sin(bend*7)
   shadow.position.set(ball.position.x,.009,ball.position.z);shadow.material.opacity=.59/(1+ball.position.y*.58)
   renderer.render(scene,cam)
  }
 }
}
