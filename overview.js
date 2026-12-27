import {plan,tripParams} from './walk.js'
import {makeTrack} from './terrain.js'

const el=id=>document.getElementById(id)

// The overview uses the same survey grid as the GLB and the live radar.
// Fit the route to the actual canvas to keep labels readable on phones.
function preview(atlas,trip,at,places){
 const canvas=el('overviewMap'),ctx=canvas.getContext('2d')
 const {width:w,height:h}=canvas.getBoundingClientRect()
 if(!w||!h)return
 const dpi=Math.min(devicePixelRatio,2)
 canvas.width=Math.round(w*dpi);canvas.height=Math.round(h*dpi)
 ctx.scale(dpi,dpi)
 const bounds=trip?.points||[[0,0],[1650,1521]]
 const xs=bounds.map(p=>p[0]),ys=bounds.map(p=>p[1])
 const left=Math.min(...xs),right=Math.max(...xs),top=Math.min(...ys),bottom=Math.max(...ys)
 const s=Math.min((w-90)/Math.max(60,right-left),(h-66)/Math.max(60,bottom-top),2.1)
 const tx=w/2-s*(left+right)/2,ty=h/2-s*(top+bottom)/2
 const project=([x,y])=>[tx+x*s,ty+y*s]
 ctx.fillStyle='#92b9c4';ctx.fillRect(0,0,w,h)
 ctx.drawImage(atlas,tx,ty,atlas.width*s,atlas.height*s)
 ctx.fillStyle='#112e4840';ctx.fillRect(0,0,w,h)
 const labels=[]
 const sorted=places.slice().sort((a,b)=>Number([trip?.to,trip?.from].includes(b.id))-Number([trip?.to,trip?.from].includes(a.id)))
 for(const p of sorted){
  const [x,y]=project([p.x,p.y]),name=p.name
  ctx.font='600 12px Microsoft YaHei'
  const bw=ctx.measureText(name).width+12
  if(x-bw/2<0||x+bw/2>w||y<13||y>h-12||labels.some(q=>Math.abs(x-q.x)<(bw+q.bw)/2+3&&Math.abs(y-q.y)<25))continue
  labels.push({x,y,bw});ctx.fillStyle='#06253bdb';ctx.beginPath();ctx.roundRect(x-bw/2,y-11,bw,22,6);ctx.fill()
  ctx.fillStyle='#fff';ctx.textAlign='center';ctx.fillText(name,x,y+4)
 }
 if(!trip)return
 const path=trip.points.map(project)
 ctx.lineJoin=ctx.lineCap='round'
 ctx.beginPath();for(const [x,y] of path)ctx.lineTo(x,y)
 for(const [size,color] of [[11,'#00234866'],[9,'white'],[5,'#0168e4']]){
  ctx.strokeStyle=color;ctx.lineWidth=size;ctx.stroke()
 }
 function dot([x,y],color,r,label){
  ctx.beginPath();ctx.arc(x,y,r,0,Math.PI*2)
  ctx.fillStyle=color;ctx.fill();ctx.lineWidth=2;ctx.strokeStyle='#fff';ctx.stroke()
  if(label){
   ctx.fillStyle='#fff';ctx.font='bold 12px "Microsoft YaHei",sans-serif'
   ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(label,x,y)
  }
 }
 for(const step of trip.steps.slice(1))dot(project(step.start.split(',').map(Number)),'#0767ce',4)
 dot(path[0],'#007b68',13,'起');dot(path.at(-1),'#c84131',13,'终')
 if(at>0&&at<trip.meters){
  const here=project(makeTrack(trip)(at))
  dot(here,'#0a3455',9);dot(here,'#42e7ff',4)
 }
}

export function createOverview({places,atlas,openTrip,inspect,locate}){
 const box=el('overview'),from=el('tripFrom'),to=el('tripTo')
 const list=el('segments'),go=el('applyTrip')
 let current,trip,at=0
 for(const field of [from,to]){
  for(const cat of new Set(places.map(p=>p.cat))){
   const group=document.createElement('optgroup')
   group.label=cat
   for(const p of places.filter(p=>p.cat===cat))group.append(new Option(p.name,p.id))
   field.append(group)
  }
 }
 if(locate)from.add(new Option('角色当前位置','here'),0)
 function activate(meters){
  if(!trip)return
  box.close()
  openTrip(trip,meters)
 }
 function draw(){
  if(box.open)preview(atlas,trip,at,places)
 }
 function refresh(){
  const dynamic=from.value==='here'
  const sameStart=current.trip&&(current.trip.origin?'here':current.trip.from)===from.value
  trip=sameStart&&current.trip.to===to.value?current.trip:dynamic?locate(to.value):plan(from.value,to.value)
  const same=trip&&current.trip===trip
  el('swapTrip').disabled=dynamic
  el('compare').hidden=dynamic||from.value===to.value
  el('compare').href='map.html?'+(trip?tripParams(trip):new URLSearchParams({from:from.value,to:to.value}))
  at=same?current.distance:0
  list.replaceChildren();go.disabled=!trip
  go.textContent=same&&at>0&&at<trip.meters?'回到当前进度':dynamic?'从当前位置出发':'进入这条路线'
  el('tripInfo').textContent=trip?'约 '+Math.round(trip.meters)+' 米  ·  步行 '+trip.minutes+' 分钟':dynamic?'已在目的地或附近没有可接入的步道，请走到路边再试。':from.value===to.value?'请选择不同的起点和终点':'道路封闭，暂无可用路线'
  if(trip){
   let start=0
   for(const [i,step] of trip.steps.entries()){
    const offset=start
    start+=step.meters
    const row=document.createElement('button')
    row.type='button'
    row.onclick=()=>activate(offset)
    const num=document.createElement('b'),name=document.createElement('span'),meter=document.createElement('span')
    num.textContent=i+1;name.textContent=step.road+' · 向'+step.heading
    meter.textContent=Math.round(step.meters)+' 米'
    row.append(num,name,meter)
    if(same&&at>=offset&&(at<start||i===trip.steps.length-1))row.setAttribute('aria-current','step')
    list.append(row)
   }
  }
  list.scrollTop=0
  const active=list.querySelector('[aria-current]')
  if(active)list.scrollTop=Math.max(0,active.offsetTop-42)
  draw()
 }
 el('radar').onclick=()=>{
  current=inspect()
  from.value=(current.trip?.origin||(!current.trip&&locate))?'here':current.trip?.from||current.near
  to.value=current.trip?.to||(current.near==='p22'?'p29':'p22')
  box.showModal();refresh()
 }
 el('dismissTrip').onclick=()=>box.close()
 el('swapTrip').onclick=()=>{
  const first=from.value;from.value=to.value;to.value=first
  refresh()
 }
 go.onclick=()=>activate(at===trip?.meters?0:at)
 from.onchange=to.onchange=refresh
 new ResizeObserver(draw).observe(el('overviewMap'))
 return {refreshTraffic(){if(box.open){current=inspect();refresh()}}}
}
