import {student,readLook} from './student.js'
import {bikeStyle} from './ride.js'
import * as T from './vendor/three.module.js'
import {stories,record} from './story.js'

export function studio(dialog){
 const body=dialog.querySelector('section')
 body.innerHTML='<canvas aria-label="骑行姿态预览，可水平拖动旋转"></canvas><div class="riderOptions"></div><div class="riderPaint"></div><p role="status"></p><div class="riderEnd"><button id="rotateBike">转身</button><button id="nextBike">试电动车</button><button id="useBike">保存搭配</button></div>'
 const canvas=body.querySelector('canvas'),status=body.querySelector('p')
 const render=new T.WebGLRenderer({canvas,alpha:true,antialias:true})
 const scene=new T.Scene(),camera=new T.PerspectiveCamera(36,1,.05,30)
 const lamp=new T.DirectionalLight(0xffefd0,2.4),back=new T.DirectionalLight(0xa6d7ff,2)
 lamp.position.set(1,4,3);back.position.set(-1,2,-3)
 scene.add(lamp,back,new T.HemisphereLight(0xfffcf6,0xcacdd1,1.7))
 let style=bikeStyle(),look=readLook(),actor,mode=1,angle=2.24,drag=null,frame,prev=0
 const complete=stories.filter((_,i)=>record(i)).length
 function draw(t){
  const dt=t?Math.min(.08,(t-prev)/1000):0
  if(t)prev=t
  actor.pose(dt,dt*1.22,0,false,(t||0)/1000,mode)
  actor.root.rotation.y=angle
  render.render(scene,camera)
 }
 function loop(t){
  if(t-prev>33)draw(t)
  frame=requestAnimationFrame(loop)
 }
 function resize(){
  const w=canvas.clientWidth,h=canvas.clientHeight
  if(!w||!h)return
  render.setPixelRatio(Math.min(2,devicePixelRatio))
  render.setSize(w,h,false);camera.aspect=w/h;camera.updateProjectionMatrix()
  camera.position.set(0,1.26,Math.max(3.78,3.87/camera.aspect));camera.lookAt(0,.88,0);draw()
 }
 function paint(){
  if(actor){scene.remove(actor.root);actor.dispose()}
  actor=student(true,style);actor.dress(look);scene.add(actor.root)
  for(const b of body.querySelectorAll('[data-paint]'))b.setAttribute('aria-pressed',String(Number(b.dataset.paint)===style))
  draw()
 }
 const sets=[['我的穿搭',readLook()],['落日信使',{top:5,coat:1,bag:5,hat:3,pants:1}],['环湖骑手',{top:3,coat:6,bag:0,hat:4,pants:1}],['雪线先锋',{top:4,coat:5,bag:4,hat:4,pants:0}]]
 const add=(group,name,fn)=>{
  const b=document.createElement('button');b.textContent=name;b.onclick=fn
  body.querySelector(group).append(b);return b
 }
 sets.forEach(([name,items],i)=>{
  const btn=add('.riderOptions',name,()=>{
   look={...look,...items}
   for(const b of btn.parentElement.children)b.setAttribute('aria-pressed',String(btn===b))
   actor.dress(look);draw()
  })
  btn.setAttribute('aria-pressed',String(i===0))
 })
 ;['原厂','夕照橙','湖水青','丁香紫','日轮金'].forEach((name,i)=>{
  const btn=add('.riderPaint',name,()=>{style=i;paint()})
  btn.dataset.paint=i;btn.disabled=i===4&&complete<3
 })
 status.textContent=complete>=3?'日轮金已解锁。车漆仅本机可见。':'完成任意三章解锁日轮金。车漆仅本机可见。'
 body.querySelector('#nextBike').onclick=e=>{mode=3-mode;e.target.textContent=mode===1?'试电动车':'试单车';draw()}
 body.querySelector('#rotateBike').onclick=()=>{angle+=Math.PI;draw()}
 body.querySelector('#useBike').onclick=()=>{
  try{
   localStorage.setItem('wind-paint',String(style))
   localStorage.setItem('qingli.look',JSON.stringify(look));dialog.close()
  }catch{status.textContent='浏览器未允许保存，搭配仅供预览。'}
 }
 canvas.onpointerdown=e=>{canvas.setPointerCapture(e.pointerId);drag=e.clientX}
 canvas.onpointermove=e=>{if(drag!==null){angle+=(e.clientX-drag)*.016;drag=e.clientX;draw()}}
 canvas.onlostpointercapture=()=>drag=null
 paint();resize()
 const resizeWatch=new ResizeObserver(resize);resizeWatch.observe(canvas)
 let quiet=matchMedia('(prefers-reduced-motion: reduce)').matches
 try{quiet||=localStorage.getItem('ql27-quiet')==='true'}catch{}
 if(!quiet)frame=requestAnimationFrame(loop)
 dialog.addEventListener('close',()=>{
  cancelAnimationFrame(frame);resizeWatch.disconnect();actor.dispose();render.dispose();render.forceContextLoss();body.replaceChildren()
 },{once:true})
}
