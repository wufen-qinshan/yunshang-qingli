import * as T from './vendor/three.module.js'
import {stories,link,save,record} from './story.js'
import {plan} from './walk.js'
import {unit,elevation,makeTrack} from './terrain.js'

export function pathFor(s){
 const road=plan(s.from,s.to)
 if(!road)return null
 const points=s.trim?road.points.slice(1,-1):road.points
 let length=0
 const distances=points.map(([x,y],i)=>{
  if(i)length+=Math.hypot(x-points[i-1][0],y-points[i-1][1])*unit
  return length
 })
 return {at:makeTrack({points}),length,points,distances}
}
const $=id=>document.getElementById(id)
const signal=detail=>dispatchEvent(new CustomEvent('ql-chime',{detail}))
const position=([x,y],dy=0)=>[(x-825)*unit,elevation(x,y)*unit+dy,(y-760.5)*unit]
const angle=([x,y],[a,b])=>Math.atan2(a-x,y-b)
const distance=([x,y],[a,b])=>unit*Math.hypot(x-a,y-b)
function node(tag,id,html){
 const el=document.createElement(tag);el.id=id;el.innerHTML=html;document.body.append(el);return el
}
export function checkpoints(path,s){
 if(s.count)return Array.from({length:s.count},(_,i)=>path.length*(i+1)/s.count)
 // Preserve each junction and subdivide long straights.
 const list=[]
 for(let i=1;i<path.distances.length;i++){
  const start=path.distances[i-1],len=path.distances[i]-start,n=Math.ceil(len/36)
  for(let j=1;j<=n;j++)list.push(start+len*j/n)
 }
 return list
}
export function journey({scene,move,ride,terrain,chapter,atlas,makePacer}){
 const s=stories[chapter]
 if(!s||!Number.isInteger(chapter))return
 let path=pathFor(s)
 if(!path)return
 const rival=s.speed?makePacer(scene,terrain,path,s):null
 const old=window.challenge27
 const stage=new T.Group()
 stage.visible=false;scene.add(stage)
 const hud=node('button','windHud','<i>↑</i><span><b></b><small></small></span><strong></strong><em>Ⅱ</em><u></u>')
 const dialog=node('dialog','windPanel','')
 dialog.setAttribute('aria-label',s.name)
 const heading=hud.querySelector('b')
 const arrow=hud.querySelector('i'),detail=hud.querySelector('small'),clock=hud.querySelector('strong'),bar=hud.querySelector('u')
 hud.hidden=true
 const dash=node('button','windDash','<span>冲刺</span><small></small>')
 dash.hidden=true
 let charge=100,burst=0,held=false,requested=false
 function gauge(){
  const energy=Math.floor(charge),mode=burst>0?'active':charge>=40?'ready':'wait'
  const signature=mode+energy
  if(dash.dataset.gauge===signature)return
  dash.dataset.gauge=signature
  dash.style.setProperty('--energy',energy+'%')
  dash.querySelector('small').textContent=burst>0?'加速中':charge>=40?'Shift':Math.floor(charge)+'%'
  dash.disabled=charge<40||burst>0
 }
 function accelerate(dt,a,brake,shift){
  if(brake)burst=0
  if((requested||shift&&!held)&&charge>=40&&burst<=0&&!brake){
   charge-=40;burst=2.3;signal('dash')
  }
  requested=false;held=shift
  if(burst>0)burst=Math.max(0,burst-dt)
  else charge=Math.min(100,charge+dt*(a>0?6:3))
  const on=burst>0&&a>.01
  if(document.body.classList.contains('surge')!==on)document.body.classList.toggle('surge',on)
  gauge()
  return on
 }
 // A joystick finger already owns the primary pointer. Browsers can drop
 // the synthetic click from a second finger, so respond directly on contact.
 dash.onpointerdown=e=>{
  if(e.pointerType==='touch'||e.pointerType==='pen'){e.preventDefault();requested=true}
 }
 dash.onclick=e=>{if(e.pointerType!=='touch'&&e.pointerType!=='pen')requested=true;dash.blur()}
 function cancelDash(){burst=0;requested=held=false;document.body.classList.remove('surge')}
 addEventListener('portalopen',cancelDash);addEventListener('blur',cancelDash)
 const amber=new T.MeshBasicMaterial({color:0xffbd30,side:T.DoubleSide})
 const ivory=new T.MeshBasicMaterial({color:0xfff2ba,side:T.DoubleSide})
 const marker=new T.Group();stage.add(marker)
 const disc=new T.Mesh(new T.RingGeometry(3.43,3.8,48).rotateX(-Math.PI/2),amber)
 const halo=new T.Mesh(new T.TorusGeometry(1.46,.06,6,40),ivory)
 halo.position.y=1.65
 const film=new T.Mesh(new T.BoxGeometry(1.16,.83,.08),amber)
 film.position.y=1.68
 for(const x of [-.42,-.14,.14,.42])for(const y of [-.31,.31]){
  const hole=new T.Mesh(new T.BoxGeometry(.14,.08,.105),ivory)
  hole.position.set(x,y,0);film.add(hole)
 }
 marker.add(disc,halo,film)
 const trail=new T.InstancedMesh(new T.ConeGeometry(.38,.86,3).rotateX(-Math.PI/2),new T.MeshBasicMaterial({color:0x35edd1}),180)
 trail.frustumCulled=false;stage.add(trail)
 const point=new T.Object3D()
 let started=false,over=false,index=0,time=0,previous=0,begun=false
 let branch='',parking=0,assist=true,choosing=false
 const initial=path
 const targets=checkpoints(path,s)
 // Bend the heading gradually toward the next gate, never override manual steering.
 function steer(x,y,yaw,dt){
  if(!assist||!started||choosing||parking)return yaw
  const p=to(targets[index])
  const delta=angle([x,y],p)-yaw
  const error=Math.atan2(Math.sin(delta),Math.cos(delta))
  if(Math.abs(error)>2.18)return yaw
  return yaw+T.MathUtils.clamp(error*(1-Math.exp(-dt*5)),-dt*2,dt*2)
 }
 const moves=()=>index?targets[index-1]:0
 const to=d=>path.at(Math.min(path.length,d))
 const quiet=()=>document.documentElement.classList.contains('quiet27')
 function place(){
  const d=moves()
  move(to(d),to(d+1),s.mode)
  history.replaceState(null,'',link(chapter).replace(/time=\w+/, 'time='+(document.documentElement.dataset.light||'sunset')))
 }
 function drawTrack(){
  marker.position.set(...position(to(targets[index]),.15))
  trail.count=0
  for(let d=moves()+2;d<targets[index]-2&&trail.count<180;d+=3.8){
   point.position.set(...position(to(d),.135));point.rotation.y=-angle(to(d),to(d+.5));point.updateMatrix()
   trail.setMatrixAt(trail.count++,point.matrix)
  }
  trail.instanceMatrix.needsUpdate=true
 }
 const button=(act,text)=>'<button data-wind="'+act+'">'+text+'</button>'
 const lobby='<a href="game.html">游戏大厅</a>'
 function panel(label,title,text,actions){
  dispatchEvent(new Event('portalopen'))
  dialog.innerHTML='<small>'+label+'</small><h2>'+title+'</h2><p>'+text+'</p><div>'+actions+'</div>'
  if(!dialog.open)dialog.showModal()
  dialog.scrollTop=0
 }
 function intro(){
  panel('高原来信　/　'+s.area,s.name,s.intro+'<br><br>'+Math.round(path.length)+' 米　·　'+(s.mode===1?'单车':'电动车')+'<br>按 W 或上推摇杆出发，A / D 转向，空格刹车。按 Shift 或点冲刺。直行时辅助转弯，可在暂停菜单关闭。',button('start','开始行动')+lobby)
 }
 function pause(){
  if(over)return
  if(!started)return intro()
  panel('暂停　/　'+s.name,'旅程进度',s.item+' '+index+' / '+targets.length+'　·　用时 '+time.toFixed(1)+' 秒',button('resume','继续骑行')+button('assist',assist?'转向辅助 · 开':'转向辅助 · 关')+button('reset','回上站 +3 秒')+button('start','重新开始')+button('exit','自由漫游')+lobby)
 }
 function active(){
  document.body.classList.add('racing27','windRun')
  window.racing27=true;$('radar').disabled=true
  branch='';parking=0;choosing=false;path=initial;targets.splice(0,targets.length,...checkpoints(path,s))
  charge=100;cancelDash();dash.hidden=false;gauge();index=time=previous=0;begun=false;started=true
  place();drawTrack();rival?.tick(0,.016)
  stage.visible=true;hud.hidden=false;dialog.close()
  signal('start')
 }
 function leave(){
  over=true;window.challenge27=old
  window.racing27=false;$('radar').disabled=false
  document.body.classList.remove('racing27','windRun')
  rival?.dispose();scene.remove(stage)
  const mats=new Set(),geos=new Set()
  stage.traverse(o=>{if(o.isMesh){mats.add(o.material);geos.add(o.geometry);if(o.isInstancedMesh)o.dispose()}})
  for(const thing of [...mats,...geos])thing.dispose()
  document.removeEventListener('visibilitychange',hidden)
  cancelDash();dash.remove()
  removeEventListener('portalopen',cancelDash);removeEventListener('blur',cancelDash)
  dialog.remove();hud.remove()
  history.replaceState(null,'','explore.html?place='+(window.campusLocation?.()||s.from))
  dispatchEvent(new Event('portalopen'));dispatchEvent(new Event('ql-draw'))
 }
 function finish(won=true){
  rival?.hide()
  started=false;stage.visible=false;hud.hidden=true;dash.hidden=true
  if(!won){
   signal('tick')
   panel('本次未完成','阿澜先到了','用时 '+time.toFixed(1)+' 秒。她的时间是 '+rival.limit.toFixed(1)+' 秒。试着在直道连续使用冲刺。',button('start','再追一次')+button('exit','自由漫游')+lobby)
   return
  }
  const stars=rival?1+Number(time<rival.limit*.96)+Number(time<rival.limit*.89):1+Number(time<path.length/3.5)+Number(time<path.length/5)
  const prev=record(chapter)
  const ok=save(chapter,time,stars)
  if(branch)try{localStorage.setItem('wind-ending-'+branch,'1')}catch{}
  signal('win')
  const next=stories[chapter+1]?'<a href="'+link(chapter+1)+'">下一章</a>':''
  panel('行动完成　/　'+'★'.repeat(stars),s.name,(branch==='east'?s.other:s.end)+'<br><br>'+time.toFixed(1)+' 秒　·　'+(!ok?'无法保存到本机':!prev||prev.time>time?'本机新纪录':'最佳 '+prev.time.toFixed(1)+' 秒'),next+button('start','再来一次')+button('exit','自由漫游')+lobby)
 }
 function frame(now,x,y,yaw,meters){
  const dt=previous?Math.max(0,now-previous)/1000:0;previous=now
  if(!started||document.hidden||document.querySelector('dialog[open]'))return false
  if(meters>.001)begun=true
  if(begun)time+=Math.min(.1,dt)
  const opponent=rival?.tick(time,Math.min(.1,dt))
  if(rival&&time>rival.limit){finish(false);return true}
  const here=[x,y],dest=to(targets[index]),gap=distance(here,dest)
  marker.rotation.y=-yaw
  film.rotation.z=quiet()?0:Math.sin(now*.003)*.22
  arrow.style.transform='rotate('+(angle(here,dest)-yaw)+'rad)'
  clock.textContent=time.toFixed(1)+'s'
  const caption=s.name+' · '+index+'/'+targets.length
  if(heading.textContent!==caption)heading.textContent=caption
  detail.textContent=begun?s.item+'　'+Math.ceil(gap)+' m':'按 W 或上推摇杆'
  if(s.fork&&branch)detail.textContent=(branch==='east'?'河湟书院':'三江书院')+' · '+Math.ceil(gap)+' m'
  if(rival&&begun){
   const lead=Math.min(targets[index],Math.max(moves(),targets[index]-gap))-opponent
   detail.textContent=(lead>0?'领先 ':'落后 ')+Math.round(Math.abs(lead))+' m · 信标 '+Math.ceil(gap)+' m'
  }
  bar.style.width=100*Math.max(0,targets[index]-gap)/path.length+'%'
  if(s.night&&index===targets.length-1){
   parking=gap<4.8&&ride.speed<.2?parking+Math.min(.1,dt):0
   detail.textContent=gap<4.8?'刹停交付 '+Math.min(100,Math.floor(parking*100))+'%':'在金圈内停车 · '+Math.ceil(gap)+' m'
   if(parking<1)return true
  }
  if(gap<3.8||parking>=1){
   charge=Math.min(100,charge+18)
   index++
   if(s.fork&&!branch&&Math.abs(moves()-initial.distances.at(-2))<.01){
    choosing=true
    panel('路口来电　/　阿澜','你想先送哪一张？','往右是三江书院，往左是河湟书院。只有一场落日，但你可以重玩这一章，找回另一段记忆。',button('west','三江 · 合影')+button('east','河湟 · 夕阳'))
   }else if(index===targets.length)finish()
   else{drawTrack();signal('gate')}
  }
  return true
 }
 function radar(ctx){
  if(!started)return
  ctx.beginPath();ctx.moveTo(...to(moves()))
  path.points.forEach((p,i)=>{if(path.distances[i]>moves())ctx.lineTo(...p)})
  ctx.lineWidth=7;ctx.strokeStyle='#005369';ctx.stroke()
  ctx.lineWidth=3;ctx.strokeStyle='#64ffe8';ctx.stroke()
  rival?.radar(ctx)
  ctx.beginPath();ctx.arc(...to(targets[index]),9,0,Math.PI*2);ctx.fillStyle='#ffae22';ctx.fill();ctx.strokeStyle='white';ctx.lineWidth=3;ctx.stroke()
 }
 function hidden(){if(started&&document.hidden&&!document.querySelector('dialog[open]'))pause();previous=0}
 document.addEventListener('visibilitychange',hidden)
 hud.onclick=pause
 dialog.oncancel=e=>{e.preventDefault();if(choosing)return;if(started)dialog.close();else leave()}
 dialog.onclick=e=>{
  const a=e.target.dataset.wind
  if(choosing&&(a==='west'||a==='east')){
   branch=a;choosing=false
   if(a==='east')path=pathFor({...s,to:'p05'})
   targets.splice(0,targets.length,...checkpoints(path,s))
   place();drawTrack();dialog.close();signal('gate')
  }
  if(a==='assist'){assist=!assist;pause()}
  if(a==='exit')leave()
  if(a==='resume')dialog.close()
  if(a==='start')active()
  if(a==='reset'){parking=0;time+=3;place();dialog.close()}
 }
 window.challenge27={open:pause,frame,radar,leave,accelerate,steer,locked:()=>!started||!!document.querySelector('dialog[open]'),lineup:()=>false,release:()=>{}}
 intro()
}
