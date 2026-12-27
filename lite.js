import {plan,edges,entrances,setClosures,closures} from './walk.js'
import {onTraffic,stale} from './traffic.js'
import {$,node} from './board.js'

let places,terrain,ids,version=0
const sample=['p29','p23','p19','p22']
const name=id=>places.find(p=>p.id===id)?.name
const point=s=>s.split(',').map(Number)
function draw(routes,order){
 const svg=$('atlas')
 svg.replaceChildren()
 function add(tag,attrs,label){
  const n=document.createElementNS('http://www.w3.org/2000/svg',tag)
  for(const [k,v] of Object.entries(attrs))n.setAttribute(k,v)
  if(label)n.textContent=label
  svg.append(n)
 }
 add('polygon',{points:terrain.outline.join(' '),fill:'#0a364b',stroke:'#28627c','stroke-width':5})
 for(const [x,y,a,b] of terrain.boxes)add('rect',{x,y,width:a-x,height:b-y,rx:4,fill:'#23516a'})
 for(const e of edges.values())add('polyline',{points:e.a+' '+e.b,stroke:closures.has(e.key)?'#ff934c':'#568097','stroke-width':6})
 for(const r of routes)for(const [color,width] of [['#05233d',22],['#66eaff',12]]){
  add('polyline',{points:r.points.join(' '),fill:'none',stroke:color,'stroke-width':width,'stroke-linejoin':'round'})
 }
 for(const [i,id] of order.entries()){
  const [x,y]=point(entrances[+id.slice(1)])
  add('circle',{cx:x,cy:y,r:46,fill:i===0?'#078468':i===order.length-1?'#d35821':'#136ac8',stroke:'#fff','stroke-width':7})
  add('text',{x,y:y+21,'text-anchor':'middle',fill:'white','font-size':62,'font-weight':700},String(i+1))
 }
}
// Held–Karp, fixed start and open end. Only eight vertices can be selected.
function local(stops){
 const n=stops.length
 const m=stops.map(a=>stops.map(b=>a===b?0:plan(a,b)?.meters??Infinity))
 const dp=Array.from({length:1<<n},()=>[])
 dp[1][0]={meters:0,order:[stops[0]]}
 for(let mask=1;mask<dp.length;mask+=2)dp[mask].forEach(({meters,order},i)=>{
  for(let j=1;j<n;j++){
   if(mask&(1<<j))continue
   const next=dp[mask|(1<<j)],cost=meters+m[i][j]
   if(cost<(next[j]?.meters??Infinity))next[j]={meters:cost,order:order.concat(stops[j])}
  }
 })
 const best=dp[dp.length-1].filter(Boolean).sort((a,b)=>a.meters-b.meters)[0]
 if(!best)throw Error('所选地点之间暂时无法通行')
 return {...best,original:m.slice(1).reduce((d,row,i)=>d+row[i],0)}
}
async function update(){
 const current=++version
 const params=new URLSearchParams({stops:ids.join(',')})
 history.replaceState(null,'','?'+params)
 $('start').value=ids[0];$('tags').replaceChildren();$('legs').replaceChildren()
 $('add').replaceChildren(new Option(ids.length===8?'已选满 8 站':'＋ 添加目的地',''))
 $('add').disabled=ids.length===8
 for(const p of places)if(!ids.includes(p.id))$('add').add(new Option(p.name,p.id))
 for(const id of ids.slice(1)){
  const b=node('button',name(id)+'　×');b.setAttribute('aria-label','移除'+name(id))
  b.onclick=()=>{ids=ids.filter(v=>v!==id);update()};$('tags').append(b)
 }
 $('summary').textContent='正在规划…'
 draw([],ids)
 if(ids.length===1){$('summary').textContent='请添加目的地';return}
 try{
  let answer,source='本机计算'
  if(current!==version)return
  const {order,meters,original}=answer||local(ids)
  const routes=order.slice(1).map((id,i)=>plan(order[i],id))
  if(routes.some(r=>!r))throw Error('请刷新后重试')
  $('source').textContent=stale&&!answer?'路况未同步':source
  $('summary').textContent=order.length+' 站 · '+Math.round(meters)+' 米 · 约 '+Math.ceil(meters/75)+' 分钟'
  const delta=Math.round(original-meters)
  $('summary').append(node('small',delta>0?'比按选择顺序少走 '+delta+' 米':'当前顺序已是最短路线'))
  for(const [i,r] of routes.entries()){
   const item=node('li'),url=new URLSearchParams({from:r.from,to:r.to})
   item.append(node('b',(i+1)+'　'+name(r.from)+' → '+(i+2)+'　'+name(r.to)),node('span',Math.round(r.meters)+' 米'))
   for(const [text,path] of [['三维地图','map'],['沿路线走 ↗','explore']]){
    const a=node('a',text);a.href=path+'.html?'+url;item.append(a)
   }
   $('legs').append(item)
  }
  draw(routes,order)
 }catch(e){$('summary').textContent=e.message}
}
async function init(){
 ;[places,terrain]=await Promise.all(['places','terrain'].map(k=>fetch(k+'.json').then(r=>r.json())))
 const query=new URLSearchParams(location.search)
 const selected=(query.get('stops')||[query.get('from'),query.get('to')].join(',')).split(',')
 ids=[...new Set(selected.filter(name))].slice(0,8)
 if(!ids.length)ids=[...sample]
 for(const p of places)$('start').add(new Option(p.name,p.id))
 $('start').onchange=e=>{ids=[e.target.value,...ids.slice(1).filter(v=>v!==e.target.value)];update()}
 $('add').onchange=e=>{if(e.target.value){ids.push(e.target.value);update()}}
 $('sample').onclick=()=>{ids=[...sample];update()}
 $('share').onclick=async()=>{
  try{await navigator.clipboard.writeText(location.href);$('share').textContent='链接已复制';setTimeout(()=>$('share').textContent='复制行程链接',2000)}
  catch{const d=document.querySelector('dialog'),i=d.querySelector('input');d.showModal();i.value=location.href;i.select();$('dismiss').onclick=()=>d.close()}
 }
 onTraffic(update);await update()
}
init().catch(()=>$('summary').textContent='路网读取失败，请刷新页面')
