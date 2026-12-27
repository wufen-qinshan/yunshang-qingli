import {matches,parseWalk,routeUrl,nearestGates} from './guide.js'
import {onTraffic} from './traffic.js'
import {plan} from './walk.js'
const el = id => document.getElementById(id)
const all = query => [...document.querySelectorAll(query)]
import {setScene,motion} from './projection.js'
const icons = {
  scan:'M3 8V4h5m8 0h5v4M3 16v4h5m8 0h5v-4M1 12h22M7 9l5-3 5 3M7 15l5 3 5-3',
  pause:'M9 6v12m6-12v12',
  resume:'M7 5l11 7-11 7Z',
  way:'M6 15a3 3 0 1 0 .01 0M18 3a3 3 0 1 0 .01 0M9 18h8a3 3 0 0 0 0-6H7a3 3 0 1 1 0-6h8',
  search:'M17.5 10.5a7 7 0 1 1-14 0 7 7 0 1 1 14 0 M16 16l5 5',
  wave:['M3 10v4','M7.5 6v12','M12 3v18','M16.5 8v8','M21 10v4'],
  menu:'M3 6h18M3 12h18M3 18h18',
  close:'M5 5l14 14M5 19 19 5',
  left:'M15 5l-7 7 7 7',right:'M9 5l7 7-7 7',
  arrow:'M2 12h19M14 5l7 7-7 7',
  external:'M5 19 19 5M6 5h13v13',
  play:'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M10 8l6 4-6 4Z',
  crosshair:'M20 12a8 8 0 1 1-16 0 8 8 0 1 1 16 0M12 1v6m0 10v6M1 12h6m10 0h6M14 12a2 2 0 1 1-4 0 2 2 0 1 1 4 0',
  info:'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M12 11v6m0-10v.2',
  building:'M2 21h20M4 18h16M6 10v5m4-5v5m4-5v5m4-5v5M2 7l10-5 10 5H2Z',
  point:'M20 10Q20 15 12 22Q4 15 4 10a8 8 0 1 1 16 0M15 10a3 3 0 1 1-6 0 3 3 0 1 1 6 0'
}
const icon = key => '<svg aria-hidden="true" viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.75" fill="none" stroke-linejoin="round" stroke-linecap="round">'+[icons[key]].flat().map(d=>'<path d="'+d+'"/>').join('')+'</svg>'
all('[data-icon]').forEach(i=>i.innerHTML=icon(i.dataset.icon))

// Anchor in image coordinates so the point stays attached to the roof after cropping.
const scenes = [
  {id:'p22',name:'智慧学术中心',x:.693,y:.458},
  {id:'p23',name:'体育运动中心',x:.74,y:.52},
  {id:'p19',name:'学思楼',x:.701,y:.54}
]
const images = all('.view'), thumbs=all('.frames button'), pin=el('pin')
const landscape=document.querySelector('.landscape')
let current=0,started=false,stamp=0
function preload(img){if(img.dataset.src){img.src=img.dataset.src;delete img.dataset.src}}
const clock=new Intl.DateTimeFormat('zh-CN',{timeZone:'Asia/Shanghai',hour:'2-digit',minute:'2-digit',second:'2-digit',hourCycle:'h23'})
function tick(){el('zone').textContent=clock.format(new Date())}
tick();setInterval(tick,1000)
function updateMotion(){
 const label=motion.play?'暂停动态效果':'播放动态效果'
 el('motion').setAttribute('aria-label',label);el('motion').title=label
 el('motion').querySelector('i').innerHTML=icon(motion.play?'pause':'resume')
 document.body.classList.toggle('still',!motion.play)
}
el('motion').onclick=()=>{motion.toggle();updateMotion()}
motion.next=()=>showScene(current+1)
updateMotion()

function positionPin(){
  const img=images[current],s=scenes[current]
  const w=landscape.clientWidth,h=landscape.clientHeight
  const r=img.naturalWidth/img.naturalHeight || 16/9
  const iw=Math.max(w,h*r),ih=iw/r
  const [ox,oy]=getComputedStyle(img).objectPosition.split(' ').map(n=>parseFloat(n)/100)
  const x=(w-iw)*ox+iw*s.x
  const y=landscape.offsetTop+(h-ih)*oy+ih*s.y
  setScene(current,(w-iw)*ox,landscape.offsetTop+(h-ih)*oy,iw,ih)
  pin.style.left=x+'px'
  pin.style.top=y+'px'
  // On a small screen keep the floating label within the viewport.
  const label=pin.firstElementChild
  label.style.translate=Math.min(0,w-x-label.offsetWidth/2-15)+'px 0'
}
async function showScene(idx){
  const index=(idx+scenes.length)%scenes.length,id=++stamp
  const next=images[index]
  preload(next)
  if(index!==current&&!next.complete){
    try{await next.decode()}catch{}
    if(id!==stamp)return
  }
  if(next.complete&&!next.naturalWidth&&index!==current){motion.reset();return}
  if(!started||index!==current){motion.reset();started=true}
  current=index
  const s=scenes[current]
  images.forEach((img,i)=>{
    img.classList.toggle('active',i===current)
    thumbs[i].setAttribute('aria-pressed',i===current)
  })
  el('index').textContent=String(current+1).padStart(2,'0')
  el('place').textContent=s.name
  pin.href='map.html?place='+s.id
  pin.setAttribute('aria-label','在三维地图中查看'+s.name)
  positionPin()
  if(motion.play&&pin.animate)pin.animate([{opacity:0},{opacity:1}],{duration:520})
}
images.forEach(img=>img.addEventListener('load',positionPin))
new ResizeObserver(positionPin).observe(landscape)
thumbs.forEach((btn,i)=>btn.onclick=()=>showScene(i))
el('prev').onclick=()=>showScene(current-1)
el('next').onclick=()=>showScene(current+1)
if(!document.body.classList.contains('arrival'))showScene(0)
window.addEventListener('load',()=>{if(!document.body.classList.contains('arrival')&&!navigator.connection?.saveData)setTimeout(()=>images.forEach(preload),1800)})
let start
el('start').addEventListener('touchstart',e=>{
  start=!document.body.classList.contains('arrival')&&e.touches.length===1&&!e.target.closest('button,a,nav')?e.touches[0]:null
},{passive:true})
el('start').addEventListener('touchend',e=>{
  if(!start)return
  const dx=e.changedTouches[0].clientX-start.clientX,dy=e.changedTouches[0].clientY-start.clientY
  if(Math.abs(dx)>65&&Math.abs(dx)>2*Math.abs(dy))showScene(current+(dx<0?1:-1))
  start=null
},{passive:true})

// Contour lines reference the terrain of the plateau.
const terrain=document.querySelector('.terrain')
for(let n=0;n<19;n++){
  const line=document.createElementNS('http://www.w3.org/2000/svg','path')
  line.setAttribute('d','M-40 '+(4+n*6)+' C120 '+(42+n*6)+',120 '+(180+n*5)+',333 '+(133+n*5)+' S495 '+(26+n*4)+',666 '+(92+n*7)+' S870 '+(125+n*5)+',950 '+(80+n*4))
  line.setAttribute('stroke','#50cdef')
  line.setAttribute('opacity','.17')
  line.setAttribute('fill','none')
  line.setAttribute('stroke-width','.65')
  terrain.append(line)
}

const nav=el('nav'),dialog=document.querySelector('dialog'),input=el('keyword')
function menu(open){
  nav.classList.toggle('open',open)
  el('menu').setAttribute('aria-expanded',open)
  el('menu').setAttribute('aria-label',open?'关闭导航':'打开导航')
  el('menu').innerHTML=icon(open?'close':'menu')
}
el('menu').onclick=()=>menu(!nav.classList.contains('open'))
document.addEventListener('click',e=>{if(!e.composedPath().includes(el('menu'))&&!e.composedPath().includes(nav)&&nav.classList.contains('open'))menu(false)})
const titles={about:'学校概况',search:'查找校园地点',credits:'关于云上青理'}
function openPanel(id){
  menu(false)
  el('panelTitle').textContent=titles[id]
  for(const key of Object.keys(titles))el(key).hidden=id!==key
  dialog.showModal()
  if(id==='search'){
    input.value='';category='全部';results();input.focus()
  }
}
all('[data-panel]').forEach(b=>b.onclick=()=>openPanel(b.dataset.panel))
el('close').onclick=()=>dialog.close()
dialog.onclick=e=>{
  const r=dialog.getBoundingClientRect()
  if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)dialog.close()
}
document.addEventListener('keydown',e=>{
  if(document.querySelector('dialog[open]')||e.defaultPrevented||e.ctrlKey||e.metaKey||e.altKey)return
  if(e.key==='Escape')menu(false)
  if(e.key==='/'){e.preventDefault();openPanel('search')}
  if(e.key==='ArrowRight')showScene(current+1)
  if(e.key==='ArrowLeft')showScene(current-1)
})

let places=[],category='全部',fetchFailed=false
fetch('places.json').then(r=>r.json()).then(data=>{places=data
  for(const [i,s] of scenes.entries()){
    const name=places.find(p=>p.id===s.id)?.name
    if(name&&name!==s.name){
      thumbs[i].title=thumbs[i].title.replace(s.name,name)
      thumbs[i].setAttribute('aria-label','切换到'+name)
      s.name=name
    }
  }
  showScene(current);results()}).catch(()=>{fetchFailed=true;results()})
for(const cat of ['全部','教学','生活','运动','服务','校门']){
  const b=document.createElement('button')
  b.textContent=cat;b.onclick=()=>{category=cat;results()}
  el('filters').append(b)
}
onTraffic(results)
function results(){
  const list=el('results'),q=input.value.trim()
  list.replaceChildren()
  all('#filters button').forEach(b=>b.setAttribute('aria-pressed',category===b.textContent))
  const route=parseWalk(places,q),gates=nearestGates(places,q,plan)
  if(route||gates.length){
    if(gates.length){
      const label=document.createElement('p')
      label.textContent='按步行距离排序，校门开放情况以现场为准。'
      list.append(label)
    }
    for(const option of gates.length?gates:[route]){
    const {from,to}=option
    const trip=option.trip||plan(from.id,to.id)
    const a=document.createElement('a')
    a.href=routeUrl(from.id,to.id)
    a.className='answer'
    a.innerHTML='<i>'+icon('point')+'</i><div><b></b><br><small></small></div><i>'+icon('arrow')+'</i>'
    a.querySelector('b').textContent=from.name+' → '+to.name
    a.querySelector('small').textContent=trip?'查看参考路线 · 约 '+trip.minutes+' 分钟 · '+Math.round(trip.meters)+' 米':'暂时没有可通行的步行路线'
    list.append(a)
    }
    list.scrollTop=0
    return
  }
  const hits=matches(places,q).filter(p=>category==='全部'||category===p.cat)
  for(const p of hits){
    const a=document.createElement('a')
    a.href='map.html?place='+encodeURIComponent(p.id)
    a.innerHTML='<i>'+icon('point')+'</i><span></span><small></small><i>'+icon('external')+'</i>'
    a.querySelector('span').textContent=p.name
    a.querySelector('small').textContent=p.cat
    list.append(a)
  }
  if(!hits.length)list.textContent=fetchFailed?'地点加载失败，请刷新后重试。':places.length?'没有匹配的地点，试试其他名称或类别。':'正在加载地点…'
  list.scrollTop=0
}
all('#guideExamples button').forEach(b=>b.onclick=()=>{input.value=b.textContent;category='全部';results();input.focus()})
input.oninput=results
input.onkeydown=e=>{
  if(!e.isComposing&&e.key==='Enter')el('results').querySelector('a')?.click()
}

// A soft, user-activated pentatonic soundscape. No external audio or autoplay.
const cover=document.querySelector('.arch')
const markers=[...document.querySelectorAll('[data-spot]')]
const anchors=[[1473,775],[1770,699],[939,670]]
function anchorSpots(){
 const {width:w,height:h}=cover.getBoundingClientRect()
 if(!w||!h)return
 const scale=Math.max(w/2160,h/1320)
 const [ox,oy]=getComputedStyle(cover).objectPosition.split(' ').map(v=>parseFloat(v)/100)
 markers.forEach((a,i)=>{
  const left=(w-scale*2160)*ox+anchors[i][0]*scale
  const top=(h-scale*1320)*oy+anchors[i][1]*scale
  a.style.left=left+'px';a.style.top=(top+cover.offsetTop)+'px'
  a.hidden=left<74||left>w-74||top+cover.offsetTop<135||top>h-94||(i===2&&left<w*.50)||(i===1&&left<w*.77)
 })
}
new ResizeObserver(anchorSpots).observe(cover)
cover.onload=anchorSpots;anchorSpots()
// Decorative relief lines on the page margin. The campus pins use projected mesh positions.
const relief=el('isohypses')
document.querySelector('.hero').prepend(relief)
for(let n=0;n<42;n++){
 const line=document.createElementNS(relief.namespaceURI,'path')
 let d=''
 for(let i=0;i<=100;i++){
  const t=i*.01,y=t*800,x=n*17-120+86*Math.sin(10*t+n*.04)+29*Math.cos(21*t+.1*n)+16*Math.cos(35*t+.06*n)
  d+=(i?'L':'M')+x.toFixed(1)+' '+y
 }
 line.setAttribute('d',d);line.setAttribute('stroke-width',n%5?'.78':'1.4')
 relief.append(line)
}
el('postcard').onclick=()=>{
 const gallery=!document.body.classList.toggle('arrival')
 if(!gallery)anchorSpots()
 document.querySelector('.intro').hidden=!gallery
 el('postcard').setAttribute('aria-pressed',String(gallery))
 el('postcard').querySelector('span').textContent=gallery?'回到全景':'光影画廊'
 if(gallery){showScene(current);positionPin();motion.reset();motion.wake()}
}
function falling(still){
 el('windPause').setAttribute('aria-pressed',String(still))
 el('windPause').setAttribute('aria-label',still?'播放动效':'暂停动效')
 el('windPause').innerHTML=icon(still?'resume':'pause')
 document.body.classList.toggle('calm',still)
}
falling(matchMedia('(prefers-reduced-motion: reduce)').matches)
el('windPause').onclick=()=>falling(!document.body.classList.contains('calm'))
const sound=el('sound')
let context,bus,loop,beat=0
function chord(){
  const notes=[[146.83,220,329.63,440],[110,164.81,246.94,369.99],[130.81,196,293.66,392],[98,146.83,220,293.66]][beat++%4]
  notes.forEach((f,i)=>{
    const osc=context.createOscillator(),gain=context.createGain(),t=context.currentTime+i*.53
    osc.type='sine';osc.frequency.value=f
    gain.gain.setValueAtTime(0,t);gain.gain.linearRampToValueAtTime(.042/(i+1),t+1.25)
    gain.gain.exponentialRampToValueAtTime(.00001,t+8)
    osc.connect(gain).connect(bus);osc.start(t);osc.stop(t+8.1)
  })
}
sound.onclick=()=>{
  const on=sound.getAttribute('aria-pressed')==='false'
  if(on){
    context??=new AudioContext()
    context.resume()
    bus=context.createGain();bus.connect(context.destination)
    chord();loop=setInterval(chord,4800)
  }else{
    clearInterval(loop)
    const last=bus
    last.gain.setTargetAtTime(0,context.currentTime,.07)
    setTimeout(()=>last.disconnect(),550)
  }
  sound.setAttribute('aria-pressed',on)
  sound.title=on?'关闭背景音乐':'播放背景音乐'
  sound.setAttribute('aria-label',sound.title)
}
window.addEventListener('pagehide',()=>{if(sound.getAttribute('aria-pressed')==='true')sound.click()})


const editions={green:'盛夏草木',plateau:'秋染青理',snow:'雪落青理',spring:'春芽青理'}
const seasonTabs=all('#seasons button'),caption=document.querySelector('.seasonText')
let generation=0
async function seasonView(name){
 if(!Object.hasOwn(editions,name))return
 const serial=++generation
 const img=new Image()
 img.src='scenes/'+(name==='spring'?'green':name)+'.webp'
 if(cover.src!==img.src){
  caption.textContent='正在取景…'
  try{await img.decode()}catch{if(generation===serial)caption.textContent='暂未加载，请重试';return}
  if(generation!==serial)return
  const old=cover.cloneNode()
  old.classList.add('previous');cover.after(old)
  cover.src=img.src
  if(!document.body.classList.contains('calm')&&old.animate){
   const fade=old.animate([{opacity:1},{opacity:0}],{duration:760,fill:'forwards'})
   fade.onfinish=()=>old.remove()
  }else old.remove()
 }
 document.body.dataset.season=name
 caption.textContent=editions[name]
 for(const b of seasonTabs)b.setAttribute('aria-pressed',String(b.dataset.season===name))
 for(const a of all('a[href^="explore.html"]')){
  const url=new URL(a.href)
  url.searchParams.set('season',name);a.href='explore.html'+url.search+url.hash
 }
 try{sessionStorage.setItem('qh-season',name)}catch{}
}
for(const button of seasonTabs)button.onclick=()=>seasonView(button.dataset.season)
const art=el('weatherArt')
for(let i=0;i<34;i++){
 const leaf=document.createElement('i')
 leaf.style.cssText='left:'+((i*37)%109)+'%;--r:'+(i*61%360)+'deg;animation-delay:-'+(i*1.67)+'s;animation-duration:'+(9+i%9)+'s'
 art.append(leaf)
}
let preferred
try{preferred=sessionStorage.getItem('qh-season')}catch{}
seasonView(preferred||'plateau')
