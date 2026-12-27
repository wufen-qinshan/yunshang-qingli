(()=>{
 const $=id=>document.getElementById(id),core=Qingli69.core
 const base=['p29','p33','p22','p23'],key='ql.trail170'
 const imgs={p29:'https://www.qhit.edu.cn/xyjs/kfrzxm.jpg',p33:'https://www.qhit.edu.cn/xyjs/xyjs2.jpg',p22:'https://www.qhit.edu.cn/xyjs/zhxszx3.JPG',p23:'https://www.qhit.edu.cn/xyjs/tyhdzx.jpg'}
 function read(k){try{return JSON.parse(localStorage.getItem(k))||{}}catch{return {}}}
 const saved=read(key)
 let order=Array.isArray(saved.order)&&saved.order.length===4&&new Set(saved.order).size===4&&saved.order.every(x=>base.includes(x))?saved.order:base.slice()
 let done=Number.isInteger(saved.done)&&saved.done>=0&&saved.done<=3?saved.done:0
 let at=done<3&&Number.isFinite(saved.at)&&saved.at>0&&saved.at<core.route(order[done],order[done+1]).meters?saved.at:0
 let via=at&&typeof saved.via==='string'&&/^[a-zA-Z0-9_-]{1,48}$/.test(saved.via)?saved.via:''
 let active=order[done],roads=[],buildings={},cuts=[]
 $('lite').checked=!net180.chosen()&&saved.lite!==undefined?!!saved.lite:net180.low()
 function save(){
  try{localStorage.setItem(key,JSON.stringify({order,done,...(at?{at,via}:{}),lite:$('lite').checked}))}
  catch{$('notice').textContent='浏览器未允许保存，下次打开需重新选择。'}
 }
 const path=(a,b)=>core.route(a,b)
 const length=list=>list.slice(1).reduce((sum,x,i)=>sum+path(list[i],x).meters,0)
 const parse=s=>s.split(/[; ]+/).filter(Boolean).map(p=>p.split(',').map(Number))
 const svg=$('atlas')
 function paint(){
  svg.replaceChildren()
  const draw=(tag,attrs,text)=>{
   const e=document.createElementNS(svg.namespaceURI,tag)
   for(const [k,v] of Object.entries(attrs))e.setAttribute(k,v)
   if(text)e.textContent=text
   svg.append(e);return e
  }
  const legs=order.slice(1).map((id,i)=>parse(path(order[i],id).shape))
  let xs=legs.flat().map(p=>p[0]),ys=legs.flat().map(p=>p[1])
  const w=Math.max(...xs)-Math.min(...xs)+310,h=Math.max(...ys)-Math.min(...ys)+250
  svg.setAttribute('viewBox',[Math.min(...xs)-105,Math.min(...ys)-145,w,h].join(' '))
  for(const [,route] of roads)draw('polyline',{points:route,stroke:'#305366','stroke-width':7,fill:'none'})
  for(let {geometry:g} of Object.values(buildings)){
   for(const rings of g.type==='Polygon'?[g.coordinates]:g.coordinates){
    draw('path',{d:rings.map(r=>'M'+r.join(' ')+'Z').join(' '),fill:'#274755',stroke:'#7197a5','stroke-width':1.7,'fill-rule':'evenodd'})
   }
  }
  for(const [i,line] of legs.entries()){
   if(i)line.unshift(legs[i-1].at(-1))
   const pts=line.join(' ')
   draw('polyline',{points:pts,fill:'none',stroke:'#091a2a','stroke-width':13,'stroke-linejoin':'round'})
   draw('polyline',{points:pts,fill:'none',stroke:i<done?'#63daca':'#ffc977','stroke-width':7,'stroke-linejoin':'round'})
   if(i===done)draw('polyline',{points:pts,fill:'none',stroke:'#fff','stroke-dasharray':'16 36','stroke-width':4,class:'trace'})
  }
  for(let [i,id] of order.entries()){
   const [x,y]=i?legs[i-1].at(-1):legs[0][0],selected=id===active
   const circle=draw('circle',{cx:x,cy:y,r:selected?28:23,fill:selected?'#fff3ce':'#0e2537',stroke:'#ffcc7d','stroke-width':4,cursor:'pointer'})
   draw('text',{x,y:y+10,'text-anchor':'middle',fill:selected?'#0a1924':'#fff','font-size':30,'font-weight':700,'pointer-events':'none'},String(i+1))
   const label=core.place(id).name
   const font=Math.min(32,Math.max(22,14*Math.max(w/svg.clientWidth,h/svg.clientHeight)))
   const side=id==='p23'?-1:1
   const text=draw('text',{x:x+side*38,y:y+(id==='p23'?58:id==='p22'?-31:9),'text-anchor':side===1?'start':'end',fill:'#f2f6ff','font-size':font,'font-weight':600,'paint-order':'stroke',stroke:'#081723','stroke-width':8,cursor:'pointer'},label)
   text.onclick=circle.onclick=()=>select(id)
   circle.setAttribute('tabindex','0');circle.setAttribute('role','button')
   circle.setAttribute('aria-label','查看第 '+(i+1)+' 站 '+label)
   circle.setAttribute('aria-pressed',selected)
   circle.onkeydown=e=>{
    if(!['Enter',' '].includes(e.key))return
    e.preventDefault();select(id);svg.querySelectorAll('circle')[i].focus({preventScroll:true})
   }
  }
 }
 function select(id){
  active=id
  const i=order.indexOf(id),p=core.place(id)
  $('number').textContent='0'+(i+1)+' / 04'
  $('name').textContent=p.name
  const src=$('lite').checked&&['p23','p33'].includes(id)?null:imgs[id]
  $('shot').hidden=!src
  if(src)$('shot').src=src;else $('shot').removeAttribute('src')
  $('shot').alt=p.name+'学校官网实景'
  const cut=cuts.find(c=>c.place===id)
  $('reel').hidden=!cut;$('reel').href='./?film='+(cut?.time??30)
  $('arrive').href='explore.html?place='+id+($('lite').checked?'&save=1':'&save=0')
  document.querySelectorAll('.choose').forEach((b,k)=>b.setAttribute('aria-pressed',String(i===k)))
  paint()
 }
 function change(next,why){
  if(next.join('.')===order.join('.')&&why!=='恢复原路线'){$('notice').textContent='从当前起点出发，现有顺序已最短。';return}
  const diff=length(order)-length(next)
  order=next;done=0;at=0;via="";active=order[0];$('notice').textContent=why+(diff>0?'，少走 '+diff+' 米':'，从首站出发')
  save();render()
 }
 function render(){
  const meters=length(order),marks=read('qlStamps151'),list=$('stops')
  $('summary').textContent=meters+' 米 · 约 '+Math.ceil(meters/72)+' 分钟 · 已打卡 '+order.filter(x=>marks[x]).length+'/4'
  const traveled=length(order.slice(0,done+1))+at
  $('progress').style.width=Math.min(100,100*traveled/meters)+'%'
  if(at)$('notice').textContent='已行进 '+Math.round(traveled)+' 米，下次从第 '+(done+1)+' 段继续。'
  itinerary()
  list.replaceChildren()
  order.forEach((id,i)=>{
   const row=document.createElement('div');row.className='stop'
   const btn=document.createElement('button');btn.className='choose'
   const title=core.place(id).name
   btn.innerHTML='<b>'+(i+1)+'</b><span>'+title+'<small>'+(i?'距上一站 '+path(order[i-1],id).meters+' 米':'出发点')+(i&&i<=done?' · 已走过':'')+(marks[id]?' · 已打卡':'')+'</small></span>'
   btn.onclick=()=>select(id);row.append(btn)
   for(const offset of [-1,1]){
    const b=document.createElement('button'),n=i+offset
    b.textContent=offset<0?'↑':'↓';b.disabled=n<0||n>3;b.setAttribute('aria-label',(offset<0?'上移':'下移')+title)
    b.onclick=()=>{const a=order.slice();[a[i],a[n]]=[a[n],a[i]];change(a,'顺序已改');list.children[n].querySelector('.choose').focus({preventScroll:true})}
    row.append(b)
   }
   list.append(row)
  })
  const leg=done===3?0:done
  $('start').href='explore.html?'+new URLSearchParams({tour:'film',from:order[leg],to:order[leg+1],leg,stops:order.join('.'),go:1,...(at?{at}:{}),...(via?{via}:{}),save:$('lite').checked?1:0})
  $('start').textContent=done===3?'再走一次 →':(done||at)?'继续第 '+(leg+1)+' 段 →':'三维带路 →'
  select(active)
 }
 // Keep a text-only copy in this tab if model loading fails mid-trip.
 function rememberLegs(){
  try{
   const legs=[...$('itinerary').querySelectorAll('h3')].map(h=>[h.textContent,...Array.from(h.nextElementSibling.children,li=>li.textContent)])
   sessionStorage.setItem('ql.legs180',JSON.stringify({stops:order.join('.'),legs}))
  }catch{}
 }
 $('start').addEventListener('click',rememberLegs)
 $('start').onclick=e=>{if(!e.ctrlKey&&!e.metaKey){if(done===3)done=0;save()}}
 $('reverse').onclick=()=>change(order.slice().reverse(),'已反向')
 $('reset').onclick=()=>change(base.slice(),'恢复原路线')
 $('lite').onchange=()=>{net180.set($('lite').checked?'lite':'full');save();render()}
 $('opt').onclick=()=>{
  let best=order
  function visit(a,todo){
   if(!todo.length&&length(a)<length(best))best=a
   for(let x of todo)visit([...a,x],todo.filter(y=>x!==y))
  }
  visit([order[0]],order.slice(1));change(best,'已保留起点并优化')
 }
 function itinerary(){
  const list=$('itinerary')
  list.replaceChildren()
  for(let i=1;i<order.length;i++){
   const a=order[i-1],b=order[i],r=path(a,b)
   const heading=document.createElement('h3')
   heading.textContent=core.place(a).name+' → '+core.place(b).name+' · '+r.meters+' 米'
   const ol=document.createElement('ol')
   for(let item of r.steps){
    const li=document.createElement('li')
    li.textContent=item.road+'，向'+item.heading+'约 '+item.meters+' 米'
    ol.append(li)
   }
   list.append(heading,ol)
  }
 }
 $('offline').onclick=()=>{
  const diagram=svg.cloneNode(true)
  diagram.querySelectorAll('circle').forEach(c=>['tabindex','role','aria-pressed'].forEach(k=>c.removeAttribute(k)))
  diagram.querySelectorAll('.trace').forEach(l=>l.remove())
  const file='<!doctype html><html lang="zh-CN"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>云上青理 · 四站路书</title><style>body{max-width:690px;margin:28px auto;padding:0 18px;color:#16304a;font:16px/1.7 sans-serif}svg{display:block;width:100%;height:47vh;max-height:520px;background:#0d2233;border-radius:12px}h1{margin-bottom:0}h3{margin-bottom:4px;font-size:17px}ol{margin-top:0}li{padding-left:8px}p{color:#526879}@media print{svg{height:290px;print-color-adjust:exact}body{font-size:12px}h3{break-after:avoid}ol{break-inside:avoid}}</style><h1>沿着镜头走</h1><p>青海理工学院 · '+length(order)+' 米 · 约 '+Math.ceil(length(order)/72)+' 分钟</p>'+diagram.outerHTML+$('itinerary').innerHTML+'<p>校内模型步行示意。方向以北为上，距离已取整，实际通行请以现场为准。</p></html>'
  const blob=new Blob([file],{type:'text/html;charset=utf-8'})
  const link=document.createElement('a');link.download='青理四站路书.html';link.href=URL.createObjectURL(blob);link.click()
  setTimeout(()=>URL.revokeObjectURL(link.href),30000)
 }
 addEventListener('pageshow',e=>{if(e.persisted)location.reload()})
 new ResizeObserver(paint).observe(svg)
 render()
 Promise.all(['roads77.json','projections150.json','cuts170.json'].map(n=>fetch(n).then(r=>r.json()))).then(([r,b,c])=>{
  roads=r;buildings=b;cuts=c;select(active)
 }).catch(()=>{$('notice').textContent='底图未完整加载，仍可查看路线。'})
})()