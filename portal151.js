(()=>{

 const $=id=>document.getElementById(id),modal=$('cinema'),v=$('film'),trigger=$('seeFilm'),jump=$('intoFrame')

 const chapters=[...document.querySelectorAll('#chapters button')]
 let pending=null,sequence=[],buffer
 const shots=[0,11.25,22.5,30,38.5,51.5]
 function mark(t){
  const i=Math.max(0,shots.findLastIndex(s=>s<=t))
  chapters.forEach((x,n)=>x.setAttribute('aria-pressed',String(n===i)))
  $('played170').style.transform='scaleX('+Math.min(1,t/60)+')'
  const shot=sequence.filter(x=>x.time<=t).at(-1)
  jump.hidden=!shot?.place
  if(!jump.hidden){
   const room=[12,13,14].includes(shot.n)
   jump.href='explore.html?place='+shot.place+(room?'&inside=1':shot.n===17?'&time=night':'')
   jump.textContent='进入'+(room?'图书馆':Qingli69.core.place(shot.place).name)+' ↗'
  }
 }
 fetch('cuts170.json').then(r=>r.json()).then(list=>{sequence=list;mark(v.currentTime)}).catch(()=>{})
 function clearBuffer(){clearTimeout(buffer);$('network170').textContent=''}
 v.onwaiting=()=>{clearBuffer();buffer=setTimeout(()=>{if(modal.open&&v.readyState<3)$('network170').textContent='正在缓冲，可先打开下方四站路线。'},1500)}
 v.onplaying=clearBuffer
 v.onended=()=>{$('trail170').focus({preventScroll:true});$('network170').textContent='从正南门出发，走进片中的校园。'}
 const original='sky170.mp4'
 const mirror='https://yunshang-qingli.proudherb8.chatgpt.site/sky170.mp4'
 const sources=[...new Set([new URL(original,location.href).href,mirror])]
 const direct=modal.querySelector('a[download]')
 let source=0,attempt=0,failed=false
 function attach(i,t){
  source=i;pending=t;failed=false
  direct.href=sources[i]
  direct.toggleAttribute('download',new URL(sources[i]).origin===location.origin)
  v.src=sources[i];v.preload='auto'
  mark(t)
 }
 function play(){
  const id=++attempt
  clearBuffer()
  if(failed||!v.getAttribute('src'))attach(0,pending??0)
  if(v.ended)v.currentTime=0
  const promise=v.play()
  promise?.catch(err=>{
   if(id!==attempt||!modal.open||!v.paused||err.name==='AbortError'||v.error)return
   $('network170').textContent='请点播放器内的播放键继续。'
  })
 }
 trigger.onclick=()=>{modal.showModal();play()}
 $('closeFilm').onclick=()=>modal.close()
 modal.onclose=()=>{attempt++;clearBuffer();v.pause();trigger.focus({preventScroll:true})}
 v.ontimeupdate=()=>mark(v.currentTime)
 v.onerror=()=>{
  clearBuffer()
  const t=pending??v.currentTime
  if(modal.open&&source+1<sources.length){
   attach(source+1,t);play()
  }else{
   failed=true;pending=t
   $('network170').textContent='视频暂时无法加载，点击章节重试，或直接打开影片。'
   direct.textContent='打开影片 ↗'
  }
 }
 v.onloadedmetadata=()=>{
  if(pending!==null)v.currentTime=pending
  pending=null
 }
 chapters.forEach((x,i)=>x.onclick=()=>{
  const t=shots[i]+.05
  if(v.readyState&&!failed)v.currentTime=t
  else pending=t
  mark(t);play()
 })
 mark(0)
 const query=new URLSearchParams(location.search)
 if(query.has('film')){
  const start=Number(query.get('film'))
  if(Number.isFinite(start)&&start>=0&&start<60){
   modal.showModal();attach(0,start)
   $('network170').textContent='已定位到所选场景，点播放继续。'
  }
 }
 if(location.hash==='#source300'||location.hash==='#routes'||location.hash==='#model'){
  location.replace('https://yunshang-qingli.proudherb8.chatgpt.site/guide300/'+location.hash)
 }
 addEventListener('pagehide',()=>v.pause())

 function stampCount(){try{$('stampsCount').textContent='已点亮 '+Object.keys(JSON.parse(localStorage.qlStamps151||'{}')).length+' / 34 处'}catch{}}

 stampCount();addEventListener('pageshow',stampCount);addEventListener('storage',stampCount)

 const menu=$('directory'),finder=$('placePicker')

 $('more').onclick=()=>menu.showModal()

 $('closeMenu').onclick=()=>menu.close()

 $('findPlace').onclick=()=>{finder.showModal();$('search').focus()}

 $('closePlaces').onclick=()=>finder.close()

 for(const dialog of [menu,finder]){

  dialog.addEventListener('click',e=>{

   if(e.target.closest('[data-tab],.row'))dialog.close()

   if(e.target!==dialog)return

   const r=dialog.getBoundingClientRect()

   if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)dialog.close()

  })

 }

 if(false)$('roofLink').hidden=false

})()


;(()=>{
 const $=id=>document.getElementById(id),panel=$('gallery152'),pic=$('stopPhoto'),model=$('model210')
 const data=window.stations210,buttons=[...panel.querySelectorAll('nav button')]
 const frame=$('scene210'),split=$('split210'),url=new URL(location.href)
 const reduced=matchMedia('(prefers-reduced-motion: reduce)')
 let index=0,ticket=0
 const warmed=new Map()
 function warm(i){if(warmed.has(i)||!panel.open)return;const img=new Image();img.fetchPriority='low';img.src=data[i].photo;warmed.set(i,img)}
 function reveal(){
  const value=Number(split.value)
  frame.style.setProperty('--split',value+'%')
  split.setAttribute('aria-valuetext','实景 '+value+'%，模型 '+(100-value)+'%')
  $('labelActual').hidden=value<25;$('labelModel').hidden=value>75
 }
 split.oninput=reveal
 function setLink(){
  const station=data[index]
  const params=new URLSearchParams({place:station.id,time:$('period210').value})
  if(window.net180?.low())params.set('save','1')
  $('visitStop').href='explore.html?'+params
 }
 $('period210').onchange=setLink
 async function show(i,request=false){
  const current=++ticket
  index=i;const st=data[i]
  buttons.forEach((b,j)=>b.setAttribute('aria-pressed',String(i===j)))
  $('caption210').textContent=st.hint+' 正在加载校园实景…'
  $('source210').href=['https://www.qhit.edu.cn/xyjs/kfrzxm.jpg','https://www.qhit.edu.cn/xyjs/xyjs2.jpg','https://www.qhit.edu.cn/xyjs/zhxszx3.JPG','https://www.qhit.edu.cn/xyjs/tyhdzx.jpg'][i]
  $('count210').textContent='0'+(i+1)+' / 04'
  setLink()
  const lite=false
  frame.classList.add('single')
  pic.hidden=true;pic.removeAttribute('src')
  $('fetch210').hidden=true
  split.disabled=true;split.value=0;reveal()
  model.alt=st.name+' · 三维漫游画面';model.src='view210-'+st.id+'.jpg'
  model.hidden=false
  if(!reduced.matches)model.animate([{opacity:.45,transform:'scale(1.025)'},{opacity:1,transform:'scale(1)'}],{duration:340,easing:'ease-out'})
  if(lite){
   $('fetch210').textContent='载入实景 · '+st.size
   $('fetch210').hidden=false
   return
  }
  pic.alt=st.name+' · 学校官网实景';pic.referrerPolicy='no-referrer';pic.fetchPriority='high';pic.src=st.photo
  try{
   await Promise.all([pic.decode(),model.decode()])
   if(ticket!==current)return
   $('caption210').textContent=st.hint+' 实景来自学校官网，右图为原版 V300 三维运行画面。'
   frame.classList.remove('single')
   pic.hidden=false;split.disabled=false;split.value=50;reveal()
   // Cache just the next station once the current photograph is visible.
   setTimeout(()=>{if(ticket===current)warm((i+1)%data.length)},700)
  }catch{
   if(ticket!==current)return
   if(pic.naturalWidth){model.hidden=true;pic.hidden=false;split.value=100;reveal()}
   $('caption210').textContent=st.hint+' 照片暂未加载，可查看学校官网或重试。'
   $('fetch210').hidden=false;$('fetch210').textContent='重新加载实景'
  }
 }
 $('fetch210').onclick=()=>show(index,true)
 buttons.forEach((b,i)=>{
  b.onclick=()=>show(i)
  b.onkeydown=e=>{
   if(e.key!=='ArrowRight'&&e.key!=='ArrowLeft')return
   e.preventDefault();const n=(i+(e.key==='ArrowLeft'?3:1))%4;buttons[n].focus();show(n)
  }
  b.onpointermove=e=>{
   if(reduced.matches||e.pointerType!=='mouse')return
   const r=b.getBoundingClientRect()
   b.style.setProperty('--spot',(e.clientX-r.left)+'px '+(e.clientY-r.top)+'px')
  }
 })
 const film=$('seeFilm')
 film.onpointermove=e=>{
  if(reduced.matches||e.pointerType!=='mouse')return
  const rect=film.getBoundingClientRect()
  film.style.setProperty('--dx',((e.clientX-rect.left)/rect.width-.5)*8+'px')
  film.style.setProperty('--dy',((e.clientY-rect.top)/rect.height-.5)*6+'px')
 }
 film.onpointerleave=()=>{film.style.removeProperty('--dx');film.style.removeProperty('--dy')}
 let restore300=null
 function open(i){restore300=document.activeElement;$('directory').close();panel.showModal();show(i)}
 window.compare250=id=>{const i=data.findIndex(x=>x.id===id);if(i>=0)open(i)}
 $('photoWalk').onclick=()=>open(index)
 $('closeGallery').onclick=()=>panel.close()
 panel.onclose=()=>{
  ticket++
  if(url.searchParams.has('compare')){url.searchParams.delete('compare');history.replaceState(history.state,'',url)}
  ;(restore300?.offsetWidth?restore300:$('more')).focus({preventScroll:true})
 }
 const direct=data.findIndex(x=>x.id===url.searchParams.get('compare'))
 if(direct>=0&&!url.searchParams.has('film'))open(direct)
})()

;(()=>{
 const b=document.getElementById('fitting230')
 let css=null
 function style(){
  if(css)return css
  const node=document.createElement('link')
  node.rel='stylesheet';node.href='portal.css'
  css=new Promise((done,fail)=>{
   node.onload=done;node.onerror=()=>{node.remove();css=null;fail()}
  })
  document.head.append(node);return css
 }
 async function enter(){
  if(b.disabled)return
  b.disabled=true
  const label=b.querySelector('small')
  label.textContent='正在准备试衣镜…'
  try{
   const [module]=await Promise.all([import('./portal.js'),style()])
   if(!document.getElementById('directory').open&&!location.search.includes('wardrobe=1'))return
   document.getElementById('directory').close()
   await module.wardrobe()
   const dialog=document.getElementById('portal')
   dialog.addEventListener('close',()=>document.getElementById('more').focus({preventScroll:true}),{once:true})
   const url=new URL(location.href)
   if(url.searchParams.has('wardrobe')){url.searchParams.delete('wardrobe');history.replaceState(null,'',url)}
   label.textContent='换装与动作预览'
  }catch{label.textContent='无法加载，请重试'}
  finally{b.disabled=false}
 }
 b.onclick=enter
 const params=new URLSearchParams(location.search)
 if(params.get('wardrobe')==='1'&&!document.querySelector('dialog[open]'))enter()
})()
