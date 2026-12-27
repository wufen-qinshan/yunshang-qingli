import {profile,types,visitURL,readSaved} from './campus.js'
import {lookSlots65} from './wardrobe65.js'
const panel=document.createElement('dialog')
panel.id='portal'
panel.setAttribute('aria-labelledby','portalTitle')
panel.innerHTML='<div class="portalTop"><h2 id="portalTitle"></h2><button type="button" aria-label="关闭" id="portalClose">×</button></div><div class="portalInner"></div>'
document.body.append(panel)
const content=panel.lastElementChild
const byId=id=>document.getElementById(id)
let dispose,revision=0
function open(title,mode){
 revision++;dispose?.();dispose=null
 panel.dataset.mode=mode;byId('portalTitle').textContent=title
 content.replaceChildren()
 if(!panel.open){window.dispatchEvent(new Event('portalopen'));panel.showModal()}
 return revision
}
panel.onclose=()=>{if(panel.open)return;revision++;dispose?.();dispose=null;content.replaceChildren()}
panel.onclick=e=>{if(e.target===panel){const r=panel.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)panel.close()}}
byId('portalClose').onclick=()=>panel.close()
function button(text,fn){
 const b=document.createElement('button');b.textContent=text;b.onclick=fn;return b
}
let list
async function directory(){
 const now=open('校园地点','directory')
 content.innerHTML='<div class="portalSearch"><input type="search" id="portalQuery" placeholder="找楼名、食堂、图书馆…" aria-label="查找地点"><span id="portalCount"></span></div><div id="portalTabs"></div><div class="directoryNote">室内为模拟场景　·　✓ 表示已到访</div><div id="portalPlaces">正在读取校园地点…</div>'
 const results=byId('portalPlaces'),input=byId('portalQuery'),tabs=byId('portalTabs')
 try{list??=await fetch('places.json').then(r=>r.json())}catch{results.textContent='地点加载失败，请关闭后重试。';return}
 if(now!==revision)return
 let category='全部'
 const groups=['全部',...new Set(list.map(p=>profile(p.id)?.group).filter(Boolean))]
 const visited=readSaved('visited',[])
 function display(){
  const q=input.value.trim()
  const visible=list.filter(p=>{
   const a=profile(p.id)
   return a&&(category==='全部'||category===a.group)&&[p.name,a.words,a.group,...a.rooms.map(k=>types[k])].join(' ').includes(q)
  })
  for(const b of tabs.children)b.setAttribute('aria-pressed',String(b.textContent===category))
  byId('portalCount').textContent=visible.length+' 处'
  results.replaceChildren()
  if(!visible.length)results.textContent='没有找到，试试其他名称或切换到全部。'
  for(const p of visible){
   const a=profile(p.id),link=document.createElement('a')
   link.href=visitURL(p.id);link.dataset.place=p.id
   const label=document.createElement('strong'),info=document.createElement('small'),arrow=document.createElement('span')
   label.textContent=p.name;info.textContent=types[a.first]+(a.floors.length>1?' · '+(p.id==='p12'?'B1 至 4 层':a.floors.length+' 层'):'')
   arrow.textContent=Array.isArray(visited)&&visited.includes(p.id)?'✓':'↗'
   if(arrow.textContent==='✓')arrow.title='已到访'
   link.append(label,info,arrow);results.append(link)
  }
  results.scrollTop=0
 }
 for(const group of groups)tabs.append(button(group,()=>{category=group;display()}))
 input.oninput=display
 input.onkeydown=e=>{if(e.key==='Enter'&&!e.isComposing)results.querySelector('a')?.click()}
 display()
}
export async function wardrobe(){
 const now=open('角色衣橱','closet')
 content.innerHTML='<div id="fitting"><div id="mirror"><canvas tabindex="0" aria-label="角色换装预览，左右方向键转动，Home 键回正"></canvas><button id="compare230" type="button" aria-pressed="false">看原装</button><div id="mirrorTools"><button id="portrait">特写</button><button id="stride">试走</button><button id="greet">挥手</button><button id="turnStudent">转身</button></div></div><div id="looks">正在准备试衣镜…</div></div><div class="tailor"><button id="lookReset">恢复默认</button><button id="print61"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><path d="M3 6h4l2-3h6l2 3h4q1 0 1 2v10q0 2-2 2H4q-2 0-2-2V8q0-2 1-2Z"/><circle cx="12" cy="13" r="4"/></svg>拍头像</button><button id="wearLook">保存穿搭</button></div><dialog id="proof61" aria-label="雪山头像"><img alt="角色的雪山头像"><small>1024 × 1024 · 手机可长按图片保存</small><div><button>返回衣橱</button><a id="save61" download="云上青理-雪山头像.png">下载头像</a></div></dialog>'
 const rows=byId('looks')
 try{
 const [{student,options,readLook,defaults},T]=await Promise.all([import('./student.js'),import('./vendor/three.module.js')])
 if(now!==revision)return
 const baseline=readLook(),draft={...baseline},canvas=content.querySelector('canvas')
 const renderer=new T.WebGLRenderer({canvas,alpha:true,antialias:true}),scene=new T.Scene(),camera=new T.PerspectiveCamera(36,1,.05,25)
 const actor=student(true),sun=new T.DirectionalLight(0xfff0de,1.92)
 sun.position.set(3,5,4);scene.add(actor.root,sun,new T.HemisphereLight(0xeef7ff,0xffeadf,1.86))
 const rim=new T.DirectionalLight(0xb6edff,1.55)
 rim.position.set(-3,3,-2);scene.add(rim)
 let angle=Math.PI-.28,greetUntil=0,grab,portrait=false,walk=0,last=0,frame=0
 const quiet230=matchMedia('(prefers-reduced-motion:reduce)')
 const original=byId('compare230')
 function resetOriginal(){
  original.setAttribute('aria-pressed','false');original.textContent='看原装';byId('wearLook').disabled=false
 }
 original.onclick=()=>{
  if(original.getAttribute('aria-pressed')==='true'){resetOriginal();actor.dress(draft)}
  else{original.setAttribute('aria-pressed','true');original.textContent='回试穿';byId('wearLook').disabled=true;actor.dress(baseline)}
  draw()
 }
 canvas.onkeydown=e=>{
  if(!['ArrowRight','ArrowLeft','Home'].includes(e.key))return
  e.preventDefault();angle=e.key==='Home'?Math.PI:angle+(e.key==='ArrowLeft'?-.18:.18);draw()
 }
 function draw(){
  const w=canvas.clientWidth,h=canvas.clientHeight
  if(!w||!h)return
  camera.aspect=w/h;camera.position.set(0,portrait?1.557:1.11,portrait?Math.max(.935,.67/camera.aspect):Math.max(3.24,(performance.now()<greetUntil?1.98:1.6)/camera.aspect))
  camera.lookAt(0,portrait?(1.54):.936,0);camera.updateProjectionMatrix()
  if(renderer.domElement.width!==Math.floor(w*renderer.getPixelRatio())||renderer.domElement.height!==Math.floor(h*renderer.getPixelRatio())){renderer.setPixelRatio(Math.max(1.5,Math.min(2,devicePixelRatio)));renderer.setSize(w,h,false)}
  actor.root.rotation.set(0,angle,0);renderer.render(scene,camera)
 }
 const ro=new ResizeObserver(draw);ro.observe(canvas)
 function animate(t){
  frame=requestAnimationFrame(animate)
  if(t-last<32||document.hidden)return
  const dt=Math.min(.055,(t-last)/1000);last=t
  actor.root.userData.treadmill=true;actor.watch(portrait,portrait?angle-Math.PI:0);actor.pose(dt,dt*[0,1.37,3.48][walk],0,false,quiet230.matches&&!walk?0:t/1000);draw()
 }
 byId('portrait').onclick=()=>{if(!portrait&&walk)motion(0);portrait=!portrait;byId('portrait').textContent=portrait?'全身':'特写';draw()}
 function motion(n){
  walk=n
  byId('stride').textContent=['试走','试跑','站立'][n]
  canvas.dataset.motion=['idle','walk','run'][n]
  if(walk&&portrait)byId('portrait').click()
  if(walk)angle=Math.PI-1.08
 }
 byId('stride').onclick=()=>motion((walk+1)%3)
 motion(0)
 frame=requestAnimationFrame(animate)
 dispose=()=>{cancelAnimationFrame(frame);ro.disconnect();actor.dispose();renderer.dispose();renderer.forceContextLoss()}
 canvas.onpointerdown=e=>{canvas.setPointerCapture(e.pointerId);grab=e.clientX}
 canvas.onpointermove=e=>{if(grab==null)return;angle+=(e.clientX-grab)*.016;grab=e.clientX;draw()}
 canvas.onlostpointercapture=()=>grab=null
 byId('greet').onclick=()=>{if(walk)motion(0);if(portrait)byId('portrait').click();greetUntil=performance.now()+2450;angle=Math.PI;actor.gesture('wave')}
 byId('turnStudent').onclick=()=>{angle+=Math.PI;draw()}
 // Render a separate square frame without advancing simulation or changing the saved look.
 const print=byId('print61'),proof=byId('proof61'),photo=proof.querySelector('img')
 const download=byId('save61')
 print.onclick=()=>{
  if(original.getAttribute('aria-pressed')==='true')original.click()
  const size=1024,output=document.createElement('canvas'),ctx=output.getContext('2d')
  output.width=output.height=size
  const sky=ctx.createLinearGradient(0,0,0,960)
  sky.addColorStop(0,'#5ea7cb');sky.addColorStop(.58,'#ffecce');sky.addColorStop(1,'#ffb975')
  ctx.fillStyle=sky;ctx.fillRect(0,0,size,size)
  ctx.fillStyle='#ffedb9';ctx.beginPath();ctx.arc(800,280,130,0,Math.PI*2);ctx.fill()
  function ridge(points,c){
   ctx.fillStyle=c;ctx.beginPath();ctx.moveTo(0,size)
   for(let i=0;i<points.length;i+=2)ctx.lineTo(points[i],points[i+1])
   ctx.lineTo(size,size);ctx.fill()
  }
  ridge([0,486,85,441,108,447,169,357,203,398,259,432,339,504,550,569,765,496,816,438,842,451,925,372,955,414,1006,442,1024,467],'#f6fbf7')
  ridge([0,503,103,461,128,463,169,357,161,450,188,430,213,471,261,471,330,530,600,618,802,511,836,480,880,483,925,372,911,472,957,436,1024,489],'#98bacc')
  ridge([0,508,70,543,124,533,222,581,447,627,893,570,1024,511],'#50879e')
  ridge([0,657,97,636,236,686,530,783,846,673,933,701,1024,636],'#286378')
  const ratio=renderer.getPixelRatio(),cam=new T.PerspectiveCamera(36,1,.05,12)
  const center=(draft.role?1.484:1.518)+(draft.hair===2||draft.hat===2?.028:0)
  cam.position.set(0,center+.024,1.043);cam.lookAt(0,center,0)
  try{
   renderer.setPixelRatio(1);renderer.setSize(size,size,false)
   actor.portrait('idle',.055,()=>{
    renderer.render(scene,cam)
    ctx.drawImage(canvas,0,0)
   })
   download.href=photo.src=output.toDataURL('image/png')
   proof.showModal()
  }catch(e){print.textContent='请重试';console.warn('头像生成失败',e)}
  finally{renderer.setPixelRatio(ratio);draw()}
 }
 proof.querySelector('button').onclick=()=>proof.close()
 proof.onclose=()=>{photo.removeAttribute('src');download.removeAttribute('href')}
 const labels={role:'角色',face:'脸型',mood:'表情',tone:'发色',hair:'发型',top:'款式',coat:'上衣',pants:'长裤',bag:'背包',hat:'头饰',specs:'眼镜'}
 rows.replaceChildren()
 function sync(){
  resetOriginal()
  for(const b of rows.querySelectorAll('button[data-key]'))b.setAttribute('aria-pressed',String(draft[b.dataset.key]===+b.dataset.value))
  for(const [i,b] of [...heroes.children].entries())b.setAttribute('aria-pressed',String(theme(draft)===i));actor.dress(draft);for(const k of ['face','tone','mood'])canvas.dataset[k]=actor.root.userData[k];draw()
 }
 const tabs=document.createElement('div'),note=document.createElement('p')
 tabs.className='editTabs';note.className='faceNote'
 note.textContent='拖动人物可查看侧脸。保存后，漫游、室内和同行房间都会沿用这套形象。'
 const groups=[['面容',['role','face','mood','specs']],['发型',['hair','tone','hat']],['着装',['top','coat','pants','bag']],['角色',['heroes']],['套装',['kits','slots']]]
 function showGroup(index){
  if(walk)motion(0)
  if(portrait!==(index<2))byId('portrait').click()
  angle=Math.PI-(index===0?.12:index===1?.44:.29)
  for(const [i,b] of [...tabs.children].entries())b.setAttribute('aria-pressed',String(i===index))
  for(const row of rows.querySelectorAll('[data-row]'))row.hidden=!groups[index][1].includes(row.dataset.row)
  rows.scrollTop=0
  note.hidden=index>=2
  note.textContent=index===1?'拖动查看发色和背面。丸子头不能与头饰同时佩戴。':'拖动或按左右键转身，按 Home 回正。看原装可对照上次保存的形象。'
  draw()
 }
 groups.forEach(([title],index)=>tabs.append(button(title,()=>showGroup(index))))
 rows.append(tabs)
 const heroes=document.createElement('div')
 heroes.className='kits';heroes.dataset.row='heroes'
 const {kits152,theme}=await import('./atelier152.js')
 kits152.forEach(([name,,,,,coat],id)=>heroes.append(button(name,()=>{
  Object.assign(draft,{role:id===6?0:1,hair:id===0?3:0,tone:[0,2,4,0,3,1,0][id],top:6,coat,pants:1,bag:3,hat:0,specs:0,face:id===6?3:2,mood:0})
  if(portrait)byId('portrait').click()
  angle=Math.PI-.14;sync()
 })))
 heroes.onpointermove=e=>{
  const b=e.target.closest('button');if(!b||e.pointerType!=='mouse')return
  const box=b.getBoundingClientRect()
  b.style.setProperty('--x',e.clientX-box.left+'px');b.style.setProperty('--y',e.clientY-box.top+'px')
 }
 rows.append(heroes)
 const kits=document.createElement('div')
 kits.dataset.row='kits'
 kits.className='kits'
 for(const [name,coat,top,pants,hat,bag] of [['山野队员',10,6,1,0,6],['冰川田径',9,7,0,3,3],['星野邮差',1,5,1,0,5],['高原采风',0,3,2,0,4],['高原勘测',3,3,1,3,1],['环湖骑行',6,3,1,4,0],['雪山来信',5,4,0,2,1],['湖畔晨跑',6,2,1,1,3],['秋日书院',7,1,2,0,1],['雪夜散步',8,0,0,2,0]]){
  const b=button(name,()=>{Object.assign(draft,{coat,top,pants,hat,bag,specs:top===4?1:0});if(portrait)byId('portrait').click();if(bag>=4||top===7)angle=Math.PI-.38;if(hat&&draft.hair===2)draft.hair=draft.role;sync()})
  kits.append(b)
 }
 rows.append(kits)
 const slots=lookSlots65(options,defaults),saved=document.createElement('div'),status=document.createElement('small')
 saved.id='lookSlots65';saved.dataset.row='slots';status.setAttribute('role','status')
 for(let i=0;i<3;i++){
  const line=document.createElement('div'),load=button('读取 '+(i+1),()=>{const look=slots.get(i);if(!look)return;Object.assign(draft,look);sync();status.textContent='已载入穿搭 '+(i+1)})
  load.disabled=!slots.get(i)
  line.append(load,button('保存到 '+(i+1),()=>{if(slots.save(i,draft)){load.disabled=false;status.textContent='已保存穿搭 '+(i+1)}else status.textContent='本机无法保存穿搭'}));saved.append(line)
 }
 saved.append(status);rows.append(saved)
 for(const [key,items] of Object.entries(options)){
  const row=document.createElement('div'),label=document.createElement('b')
  row.dataset.row=key;label.textContent=labels[key];row.append(label)
  items.forEach((item,i)=>{
   const swatch=Array.isArray(item),name=swatch?item[0]:item
   const b=button(swatch&&item[1]&&!(key==='bag'&&i>=4)?'':name,()=>{
    draft[key]=i
    if(key==='role')draft.hair=draft.top===6&&draft.bag===3?0:i
    if(key==='hair'&&i===2)draft.hat=0
    if(key==='hat'&&i&&draft.hair===2)draft.hair=draft.role
    if(key==='bag')angle=.43
    if(key==='hair')angle=Math.PI-(i===0?.21:.57)
    if(portrait&&['top','bag','pants','coat'].includes(key))byId('portrait').click()
    if(['role','face','mood','top','hat','specs'].includes(key))angle=Math.PI-.12
    sync()
   })
   if(swatch&&item[1]&&!(key==='bag'&&i>=4)){b.className='swatch';b.style.background='#'+item[1].toString(16).padStart(6,'0')}
   Object.assign(b.dataset,{key,value:i})
   b.title=name;b.setAttribute('aria-label',labels[key]+' · '+name);row.append(b)
  })
  rows.append(row)
 }
 rows.append(note);showGroup(3)
 byId('lookReset').onclick=()=>{Object.assign(draft,defaults);angle=Math.PI-.28;sync()}
 byId('wearLook').onclick=()=>{
  if(original.getAttribute('aria-pressed')==='true')original.click()
  try{localStorage.setItem('qingli.look',JSON.stringify(draft))}catch{byId('wearLook').textContent='本机无法保存';return}
  window.dispatchEvent(new CustomEvent('wear',{detail:{...draft}}));panel.close()
 }
 sync()
 }catch(e){rows.textContent='试衣镜加载失败，请检查浏览器 WebGL 支持。';console.error(e)}
}
document.addEventListener('click',e=>{
 const b=e.target.closest('[data-portal]')
 if(!b)return
 if(b.dataset.portal==='album')album()
 else if(b.dataset.portal==='closet')wardrobe()
 else directory()
})


function album(){
 open('采风相册','album')
 const node=document.createElement('div')
 node.textContent='正在读取本机照片…';content.append(node)
 import('./album.js').then(m=>m.showAlbum(node,album)).catch(()=>{
  node.textContent='当前浏览器无法读取本机相册。仍可在留影时直接下载照片。'
 })
}
