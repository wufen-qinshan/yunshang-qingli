import {guideFromHere} from './companion.js'
let onFoot,queued='',loading=false,opening=0
import {edges} from './walk.js'
import {onTraffic} from './traffic.js'
import {createAssistant} from './assistant.js'

const host=document.createElement('div')
host.id='helperHost';document.body.append(host)
const root=host.attachShadow({mode:'open'})
root.innerHTML=`<link rel="stylesheet" href="chat.css">
<dialog aria-labelledby="title">
 <header><div class="spark"><svg viewBox="0 0 32 32"><path fill="#84f7ff" d="M15 2Q16 15 29 16Q16 17 15 30Q14 17 1 16Q14 15 15 2"/><path fill="white" d="M25 1Q25 7 31 7Q25 7 25 13Q25 7 19 7Q25 7 25 1"/></svg></div>
 <div><h2 id="title">青理校园助手</h2><small id="assistStatus"></small></div>
 <button id="clear">新对话</button><button id="close" aria-label="关闭助手">×</button></header>
 <section role="log" aria-live="polite"></section>
 <div class="needBar"><button id="needs" type="button">口语找地点</button><span>可直接说「我饿了」</span></div>
 <form><input required maxlength="100" aria-label="问校园助手" placeholder="例如，从南门出发，半小时逛校园" autocomplete="off"><button aria-label="发送"><svg fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><path d="M12 20V4M5 11l7-7 7 7"/></svg></button></form>
 <div class="coach67Connector"><a id="coach67Jump" href="coach67.html">V67 &#26234;&#24935;&#24037;&#20316;&#21488; &#8599;</a></div>
 <footer>路线为模拟结果，实际通行请以现场指引为准</footer>
</dialog>`
const $=s=>root.querySelector(s)
const dialog=$('dialog'),log=$('section'),input=$('input')
let ask,places,model,context
// Fit each itinerary to the same grid used by the 3D radar. No extra tile requests.
function sketch(legs){
 const canvas=document.createElement('canvas'),g=canvas.getContext('2d')
 canvas.className='sketch';canvas.width=640;canvas.height=264
 canvas.setAttribute('role','img')
 canvas.setAttribute('aria-label','步行路线示意图，从'+legs[0].from+'到'+legs.at(-1).to+'，上北下南')
 g.scale(2,2)
 const path=legs.flatMap(l=>l.points),xs=path.map(p=>p[0]),ys=path.map(p=>p[1])
 const left=Math.min(...xs),right=Math.max(...xs),top=Math.min(...ys),bottom=Math.max(...ys)
 const s=Math.min(265/Math.max(1,right-left),96/Math.max(1,bottom-top),1.7)
 const project=([x,y])=>[155+(x-(left+right)/2)*s,66+(y-(top+bottom)/2)*s]
 g.fillStyle='#0c2838';g.fillRect(0,0,320,132)
 g.fillStyle='#234554'
 for(const p of places){
  const [x,y]=project([p.x,p.y]),d=Math.min(18,30*s)
  g.fillRect(x-d*.75,y-d*.5,1.5*d,d)
 }
 g.beginPath()
 for(const {a,b} of edges.values()){
  g.moveTo(...project(a.split(',').map(Number)));g.lineTo(...project(b.split(',').map(Number)))
 }
 g.lineWidth=1.5;g.strokeStyle='#365b6b';g.stroke()
 g.lineJoin=g.lineCap='round'
 for(const [i,l] of legs.entries()){
  g.beginPath()
  for(const p of l.points)g.lineTo(...project(p))
  g.lineWidth=6;g.strokeStyle='#0a1f2c';g.stroke()
  g.lineWidth=3.5;g.strokeStyle=i%2?'#ffcd82':'#89f5d6';g.stroke()
 }
 const marks=[path[0],...legs.map(l=>l.points.at(-1))],seen=[]
 g.textAlign='center';g.textBaseline='middle';g.font='bold 11px Microsoft YaHei,sans-serif'
 marks.forEach((point,i)=>{
  const [u,v]=project(point)
  let x=u,y=v
  for(let n=0;n<40&&seen.some(([a,b])=>Math.hypot(a-x,b-y)<23);n++){
   const r=24+Math.floor(n/8)*22,t=Math.PI*n/4
   x=Math.min(306,Math.max(13,u+r*Math.cos(t)));y=Math.min(119,Math.max(13,v+r*Math.sin(t)))
  }
  seen.push([x,y])
  g.beginPath();g.moveTo(u,v);g.lineTo(x,y);g.lineWidth=1.5;g.strokeStyle='#fff';g.stroke()
  g.beginPath();g.arc(x,y,10,0,2*Math.PI);g.fillStyle=i===0?'#fff':i%2?'#89f5d6':'#ffcd82';g.fill()
  g.strokeStyle='#112635';g.stroke()
  g.fillStyle='#0c2438';g.fillText(i||'起',x,y+.5)
 })
 g.fillStyle='#c1e0e6';g.fillText('↑ 北',298,15)
 return canvas
}

function render({message,source,links=[],suggestions=[],steps=[],legs=[],minutes,meters,mapPath},mine=false){
 const row=document.createElement('div')
 row.className=mine?'sent':'reply'
 const bubble=document.createElement('div')
 bubble.className='message'
 bubble.textContent=message
 if(source){
  const badge=document.createElement('small');badge.className='source';badge.textContent=source
  bubble.prepend(badge)
 }
 if(legs.length){
  const route=document.createElement('div')
  route.className='trip'
  const total=document.createElement('strong')
  total.textContent=minutes+' 分钟  ·  '+meters+' 米'
  route.append(total,sketch(legs))
  for(const [i,leg] of legs.entries()){
   const a=document.createElement('a')
   a.href=leg.url
   const n=document.createElement('b'),t=document.createElement('span'),dist=document.createElement('small')
   n.textContent=i+1;t.textContent=leg.to;dist.textContent=leg.meters+' 米  ↗'
   a.setAttribute('aria-label','从'+leg.from+'步行到'+leg.to)
   a.append(n,t,dist);route.append(a)
  }
  bubble.classList.add('schedule');bubble.append(route)
 }
 if(mapPath)bubble.append(sketch(mapPath))
 if(steps.length){
  const details=document.createElement('details'),summary=document.createElement('summary')
  summary.textContent='完整步行指引 · '+steps.length+' 段'
  const list=document.createElement('ol')
  for(const step of steps){
   const item=document.createElement('li')
   item.textContent=step;list.append(item)
  }
  details.append(summary,list);bubble.append(details)
  details.ontoggle=()=>{if(details.open)bubble.scrollIntoView({block:'nearest'})}
 }
 if(links.length){
  const actions=document.createElement('div')
  actions.className='links'
  for(const [label,url] of links){
   const a=document.createElement('a')
   a.textContent=label+' ↗';a.href=url
   if(/^#walk-p[0-9]{2}$/.test(url))a.onclick=e=>{
    e.preventDefault();dialog.close();window.campusNavigator?.start(url.slice(6))
   }
   actions.append(a)
  }
  bubble.append(actions)
 }
 row.append(bubble)
 if(suggestions.length){
  const buttons=document.createElement('div')
  buttons.className='examples'
  for(const text of suggestions){
   const b=document.createElement('button')
   b.textContent=text;b.onclick=()=>submit(text)
   buttons.append(b)
  }
  row.append(buttons)
 }
 log.append(row);log.scrollTop=Math.min(log.scrollHeight-log.clientHeight,row.offsetTop-12)
}
const endpoint=document.documentElement.dataset.intent
const needButton=$('#needs'),status=$('#assistStatus')
let mode=false,revision=0,controller
function cancel(){
 revision++;controller?.abort();controller=null
 input.disabled=false;$('form button').disabled=false
}
function setMode(on){
 mode=on
 needButton.setAttribute('aria-pressed',mode)
 status.textContent=mode?(endpoint?'本机千问 · 口语找地点':'本地匹配 · 口语找地点'):'校园路网 · 34 个地点'
 input.placeholder=mode?'说说你想做什么…':'例如，从南门出发，半小时逛校园'
}
setMode(false)
needButton.onclick=()=>{
 if(!ask||controller)return
 setMode(!mode)
 log.querySelectorAll('.examples').forEach(n=>n.remove())
 if(mode)render({message:'不用记楼名，告诉我你想做什么。'+(endpoint?'我会用电脑上的千问模型理解这句话，再查校园地图。':'我会从校园设施中匹配地点。'),suggestions:['饿了，想来碗热腾腾的面','期末想找个安静角落刷题','想练习写代码','想买支笔和本子']})
 else render({message:'已切换到地图问答，可以继续规划路线。',suggestions:['附近有什么','30分钟逛校园']})
}
dialog.addEventListener('close',()=>{opening++;loading=false;queued='';$('#clear').disabled=false;cancel();log.querySelector('.pending')?.remove()})
async function submit(text){
 text=text.trim()
 if(!text||controller)return
 if(loading){
  queued=text;input.disabled=true;$('form button').disabled=true
  log.textContent='已收到问题，正在读取校园地点…'
  return
 }
 if(!ask)return
 log.querySelectorAll('.examples').forEach(n=>n.remove())
 render({message:text},true)
 input.value=''
 if(matchMedia('(pointer:coarse)').matches)input.blur()
 const guided=onFoot?.(text)
 if(guided){setMode(false);render(guided);return}
 const simple=ask.simpleNeed(text)
 const explicit=/怎么走|几层|几楼|开门|营业|实时|价格|电话|路线|到达|导航|几点|有哪些|出发|分钟|门禁|课程表|房间|换成|改成|加一站|最近|附近|带路|反过来|定位|去哪儿|^去|^从|[楼院园门]到/.test(text)
 const useNeed=!explicit&&(mode||simple&&!places.some(p=>text.includes(p.name)))
 if(!useNeed){
  setMode(false)
  render(ask(text))
 }else{
  let intent,byModel=false
  if(endpoint){
   const rev=revision,req=controller=new AbortController()
   const pending=document.createElement('div')
   pending.className='pending';pending.textContent='本机千问正在理解需求…'
   log.append(pending);log.scrollTop=log.scrollHeight
   input.disabled=true;$('form button').disabled=true
   const timeout=setTimeout(()=>req.abort(),25500)
   try{
    const response=await fetch(endpoint,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({question:text}),signal:req.signal})
    if(response.ok){intent=(await response.json()).intent;byModel=!!intent&&intent!=='其他'}
   }catch{}finally{clearTimeout(timeout);pending.remove()}
   if(rev!==revision)return
   controller=null;input.disabled=false;$('form button').disabled=false
  }
  if(!byModel)intent=simple
  const answer=intent?ask.need(intent,text):ask(text)
  const source=byModel?'千问 1.5B':endpoint?'本地匹配 · 模型未命中或忙碌':'本地匹配'
  setMode(false)
  render({...answer,source:source+(intent?'  /  '+intent:'')})
 }
 if(!matchMedia('(pointer:coarse)').matches)input.focus()
}

function reset(inherit=false){
 cancel();setMode(false)
 if(!model||!places)return
 log.replaceChildren();ask=createAssistant(places,model);onFoot=guideFromHere(places,window.campusNavigator)
 const args=new URLSearchParams(location.search)
 const place=k=>places.find(p=>p.id===args.get(k))
 const current=places.find(p=>p.id===window.campusLocation?.())
 if(inherit&&current){
  ask(current.name)
  const stops=args.get('stops')?.split('.')||[],leg=Number(args.get('leg'))
  if(stops[leg]===args.get('from')&&stops[leg+1]===args.get('to')&&stops.length<=6){
   const resumed=ask.resume(stops,current)
   if(resumed?.legs){
    render({message:'当前位置参考 · '+current.name+'    /    第 '+(leg+1)+' 段\n'+resumed.path.map(p=>p.name).join(' → '),suggestions:['查看完整行程','附近有什么','这里面有什么','最近的校门']})
    return
   }
  }
  if(window.campusNavigator?.available()){
   render({message:'你在'+current.name+'附近。可以从脚下开始带路，也可以比较附近几处自习室。',suggestions:['附近哪里能自习','去图书馆','附近哪里能吃饭','20分钟逛校园']})
   return
  }
  render({message:'漫游参考点 · '+current.name+'\n按最近的建筑入口估算，从这里出发想去哪？',suggestions:['附近有什么','去图书馆','这里面有什么','20分钟逛校园']})
 }else if(inherit&&place('from')&&place('to')){
  render(ask(place('from').name+'到'+place('to').name))
 }else if(inherit&&place('place')){
  render(ask(place('place').name))
 }else render({message:'你好，今天想怎么逛青理？\n告诉我想去的几站，或者留给步行的时间。我会用校园路网排路线，也能带你进楼找房间。',suggestions:['从唐古出发，先吃饭再去图书馆','30分钟逛校园','进学思楼三楼机房','唐古附近哪里能自习','怎么挥手']})
}
$('#close').onclick=()=>dialog.close()
$('#clear').onclick=()=>{reset();input.focus()}
$('form').onsubmit=e=>{e.preventDefault();submit(input.value)}
dialog.onclick=e=>{
 if(e.target!==dialog)return
 const rect=dialog.getBoundingClientRect()
 if(e.clientX<rect.left||e.clientX>rect.right||e.clientY<rect.top||e.clientY>rect.bottom)dialog.close()
}
dialog.onkeydown=e=>e.stopPropagation()
async function getJSON(name){
 const ac=new AbortController(),timer=setTimeout(()=>ac.abort(),18000)
 try{
  const r=await fetch(name+'.json',{signal:ac.signal})
  if(!r.ok)throw Error('数据读取失败')
  return await r.json()
 }finally{clearTimeout(timer)}
}
async function open(){
 window.dispatchEvent(new Event('portalopen'))
 const id=window.campusLocation?.();$('#coach67Jump').href='coach67.html'+(id?'?current='+encodeURIComponent(id):'')
 const key=location.search+'|'+(window.campusLocation?.()||'')
 dialog.showModal()
 if(!matchMedia('(pointer:coarse)').matches)input.focus()
 if(!ask||context!==key){
  const requestId=++opening
  loading=true;queued='';ask=null;$('#clear').disabled=true
  log.textContent='正在读取校园地点…'
  try{
   const values=await Promise.all([window.campusNavigator?.places||getJSON('places'),model||getJSON('intent')])
   if(requestId!==opening||!dialog.open)return
   ;[places,model]=values
   context=key;loading=false
   reset(true)
   const first=queued;queued=''
   if(first)submit(first)
  }catch{
   if(requestId!==opening)return
   cancel();loading=false;queued=''
   log.textContent='校园数据未能加载，问题已留在输入框。请关闭后重试。'
  }finally{if(requestId===opening)$('#clear').disabled=false}
 }
 log.scrollTop=log.scrollHeight
}
document.querySelectorAll('[data-chat]').forEach(b=>b.onclick=open)
onTraffic(()=>{if(dialog.open&&ask)render({message:'模拟路况已更新，请重新查询路线。'});else context=null})
if(new URLSearchParams(location.search).has('assistant'))open()

