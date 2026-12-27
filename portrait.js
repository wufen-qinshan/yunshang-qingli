import {gestures} from './student.js'
import * as T from './vendor/three.module.js'

export function snapshotButton(renderer,camera,current,onReturn){
 const tools=document.querySelector('.travelTools')
 const button=(id,name,svg)=>{
  const b=document.createElement('button')
  b.id=id;b.title=name;b.setAttribute('aria-label',name)
  b.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true">'+svg+'</svg><span>'+name+'</span>'
  tools.append(b);return b
 }
 const emote=button('emote','动作','<circle cx="12" cy="12" r="9"/><path d="M8 14q4 6 8 0M9 9v1M15 9v1"/>')
 const trigger=button('campusSnap','留影','<path d="M3 7h4l2-3h6l2 3h4v13H3Z"/><circle cx="12" cy="13" r="4"/>')
 trigger.setAttribute('aria-label','校园留影')
 function modal(id,name,content){
  const dlg=document.createElement('dialog')
  dlg.id=id;dlg.setAttribute('aria-label',name);dlg.innerHTML=content
  document.body.append(dlg)
  dlg.onclick=e=>{
   const r=dlg.getBoundingClientRect()
   if(e.target===dlg&&(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom))dlg.close()
  }
  dlg.onkeydown=e=>e.stopPropagation()
  return dlg
 }
 const menu=modal('emotes','动作','<strong>打个招呼</strong><div></div><button>取消</button>')
 menu.querySelector('button').onclick=()=>menu.close()
 emote.onclick=()=>{
  window.dispatchEvent(new Event('portalopen'))
  menu.showModal()
 }
 for(const [name,text] of Object.entries(gestures)){
  const b=document.createElement('button')
  b.dataset.action=name;b.textContent=text
  b.onclick=()=>{
   menu.close()
   const view=current()
   if(!view)return
   view.actor.gesture(name);window.campusLive?.act(name);onReturn(name)
  }
  menu.querySelector('div').append(b)
 }
 const dialog=modal('souvenir','校园留影',
  '<div class="photoBar"><button aria-label="返回漫游">← 返回</button><strong>校园留影</strong><a>保存照片 ↓</a></div>'+
  '<figure><img alt="校园留影预览"></figure><div id="photoControls"></div><div class="keepBar"><button id="collectSnap">存入相册</button><button data-portal="album">查看相册 ↗</button><small role="status">仅保存在当前浏览器</small></div>')
 const img=dialog.querySelector('img'),save=dialog.querySelector('a')
 const controls=dialog.querySelector('#photoControls')
 dialog.querySelector('button').onclick=()=>dialog.close()
 dialog.onclose=()=>{img.removeAttribute('src');save.removeAttribute('href');onReturn()}
 const canvas=document.createElement('canvas'),g=canvas.getContext('2d')
 const state={pose:'wave',zoom:'full',shape:'auto',frame:'card'}
 let view,photo
 const collect=dialog.querySelector('#collectSnap'),note=dialog.querySelector('small')
 collect.onclick=async()=>{
  const entry=photo
  collect.disabled=true
  try{
   const {keep}=await import('./album.js')
   const ok=await keep(entry)
   if(photo!==entry)return
   collect.disabled=ok
   collect.textContent=ok?'已存入相册':'存入相册'
   note.textContent=ok?'已保存在当前浏览器':'相册已满，请先下载并删除旧照片'
  }catch{
   if(photo!==entry)return
   collect.disabled=false;note.textContent='浏览器存储不可用，请直接保存照片'
  }
 }
 function choices(key,title,options){
  const row=document.createElement('div'),label=document.createElement('b')
  row.className=key;row.append(label);label.textContent=title
  for(const [id,text] of Object.entries(options)){
   const b=document.createElement('button')
   b.dataset.id=id;b.textContent=text;b.setAttribute('aria-pressed',id===state[key])
   b.onclick=()=>{
    if(id===state[key])return
    state[key]=id
    for(const n of row.querySelectorAll('button'))n.setAttribute('aria-pressed',n===b)
    capture()
   }
   row.append(b)
  }
  controls.append(row)
 }
 choices('pose','动作',{idle:'自然',...gestures})
 choices('zoom','景别',{wide:'远景',full:'全身',close:'特写'})
 choices('shape','画幅',{auto:'原比例',tall:'竖版 3:4',wide:'横版 16:9'})
 choices('frame','样式',{card:'明信片',journal:'采风手记',plain:'纯照片'})
 trigger.onclick=()=>{
  view=current()
  if(!view)return
  window.dispatchEvent(new Event('portalopen'))
  controls.querySelector('.pose').hidden=!view.actor.root.visible
  capture()
  dialog.showModal()
 }
 function capture(){
  const {scene,actor,yaw,label}=view,subject=actor.root.visible
  const cam=camera.clone(),old=renderer.getSize(new T.Vector2()),ratio=renderer.getPixelRatio()
  const aspect=state.shape==='auto'?cam.aspect:state.shape==='tall'?.75:16/9
  const size=innerWidth<700?1280:1600
  canvas.width=Math.round(size*Math.min(1,aspect));canvas.height=Math.round(size/Math.max(1,aspect))
  cam.aspect=canvas.width/canvas.height
  if(subject){
   const close=state.zoom==='close',target=actor.root.position.clone()
   const outdoor=!document.body.classList.contains('indoors')
   const wide=state.zoom==='wide'
   // Retain the collision-safe boom direction. Aim upwards a little to show the campus.
   if(outdoor){
    cam.position.lerp(target,close?.48:wide?0:.19)
    cam.position.y=target.y+(close?1.074:.89)
   }
   target.y+=close?1.31:wide?1.51:1.13
   cam.lookAt(target)
   const height=wide?4.8:close?1.57:3.14
   const reach=state.pose==='open'?2.27:state.pose==='idle'||state.pose==='bow'?.94:1.66
   const span=Math.max(height,reach/aspect)
   cam.fov=2*Math.atan(span/(2*cam.position.distanceTo(target)))*180/Math.PI
   cam.zoom=1
  }else cam.zoom={wide:.83,full:1,close:1.8}[state.zoom]
  cam.updateProjectionMatrix()
  const fill=new T.PointLight(0xfff0dd,document.documentElement.dataset.light==='night'?9:3.3,4)
  if(subject){
   fill.position.copy(actor.root.position).lerp(cam.position,.42);fill.position.y=actor.root.position.y+2.1
   scene.add(fill)
  }
  // Only the WebGL framebuffer goes to the JPEG. UI, chat and user labels stay in the DOM.
  try{
   renderer.setSize(canvas.width/ratio,canvas.height/ratio,false)
   const draw=()=>{renderer.render(scene,cam);g.drawImage(renderer.domElement,0,0,canvas.width,canvas.height)}
   if(subject)actor.portrait(state.pose,yaw,draw)
   else draw()
  }finally{
   fill.removeFromParent()
   renderer.setSize(old.x,old.y,false)
   renderer.render(scene,camera)
  }
  const day=new Intl.DateTimeFormat('zh-CN',{timeZone:'Asia/Shanghai',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date()).replaceAll('/','.')
  if(state.frame==='card'){
   const w=canvas.width,h=canvas.height,f=Math.min(w/19,h/26)
   const shade=g.createLinearGradient(0,h-f*6,0,h)
   shade.addColorStop(0,'rgba(7,24,44,0)');shade.addColorStop(1,'rgba(7,24,44,.81)')
   g.fillStyle=shade;g.fillRect(0,h-6*f,w,f*6)
   g.fillStyle='#ffda87';g.fillRect(f,h-2.9*f,f*.12,1.85*f)
   g.fillStyle='white';g.font='bold '+f+'px Microsoft YaHei,sans-serif'
   g.fillText(label,1.5*f,h-2.06*f,w-3*f)
   g.font='500 '+f*.52+'px Microsoft YaHei,sans-serif'
   g.fillText('云上青理    /    QINGLI CAMPUS      '+day,1.5*f,h-1.09*f)
  }
  const season=document.documentElement.dataset.season
  if(state.frame==='journal'){
   const w=canvas.width,h=canvas.height,u=Math.min(w,h)/32
   const snap=document.createElement('canvas')
   snap.width=w;snap.height=h;snap.getContext('2d').drawImage(canvas,0,0)
   canvas.width=w+2*u;canvas.height=h+5*u
   g.fillStyle='#fbf6e8';g.fillRect(0,0,canvas.width,canvas.height)
   g.drawImage(snap,u,u)
   g.fillStyle='#143d45';g.font='bold '+u*1.14+'px KaiTi,STKaiti,serif'
   g.fillText(label,u,h+2.84*u,w-10*u)
   g.font='500 '+u*.56+'px Microsoft YaHei,sans-serif'
   g.fillStyle='#50696b'
   const name=({snow:'冬雪',green:'盛夏',plateau:'金秋'})[season]||'校园'
   g.fillText('西宁  /  '+name+'       '+day,u,h+4.03*u)
   g.save();g.translate(w-1.6*u,h+2.98*u);g.rotate(-.083)
   g.strokeStyle=g.fillStyle='#aa4433';g.lineWidth=.064*u
   g.beginPath();g.arc(0,0,1.52*u,0,Math.PI*2);g.stroke()
   g.beginPath();g.moveTo(-1*u,0);g.lineTo(-.39*u,-.82*u);g.lineTo(.1*u,-.27*u);g.lineTo(.47*u,-.68*u);g.lineTo(1*u,.05*u);g.stroke()
   g.textAlign='center';g.font='bold '+u*.49+'px KaiTi,serif';g.fillText('云上青理',0,.75*u);g.restore()
  }
  save.download='云上青理-'+label+'-'+day+'.jpg'
  img.src=save.href=canvas.toDataURL('image/jpeg',.94)
  photo={data:img.src,label,season,date:day}
  collect.disabled=false;collect.textContent='存入相册';note.textContent='仅保存在当前浏览器'
 }
}
