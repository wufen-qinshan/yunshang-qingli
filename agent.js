import {profile,types,available,visitURL,indoors} from './campus.js'
import {plan,closures} from './walk.js'
import {routeUrl} from './guide.js'

// Tools accept resolved catalogue records only. Each distance comes from a walkable path.
const roomTerms=[
 ['market',/超市|买东西/],['staff',/教工餐厅/],['dining',/学生食堂|吃饭|干饭|食堂/],
 ['computer',/机房|上机|算法练习|练算法|学编程/],['study',/自习|复习/],['library',/图书馆|借书|借一本书|借本书|阅览|还书/],
 ['wash',/洗衣|洗个衣/],['bed',/寝室|卧室|床位/],['classroom',/上课|教室/],['court',/篮球|投篮/],
 ['hall',/走廊/],['studio',/工坊|建模小测/],['club',/剧场/],['lounge',/会客厅/]
]
export function roomRequest(q){
 const floor=q.match(/(地下[一1]|B1|[一二三四五六七八九十]|\d+)(?:层|楼|F)|B1/i)
 let n=floor?.[1]||floor?.[0]
 if(n)n=/地下|B/i.test(n)?-1:Number.isFinite(+n)?+n:'零一二三四五六七八九十'.indexOf(n)
 return {kind:roomTerms.find(([,re])=>re.test(q))?.[0],floor:n}
}
export function insideTool(p,q){
 const entry=profile(p.id)
 if(!entry||!indoors(p.id))return {message:p.name+'是露天区域。',links:[['去广场',visitURL(p.id)]]}
 let {floor,kind}=roomRequest(q)
 const {floors,rooms}=entry
 const label=f=>f===-1?'B1':f+'F'
 const options=rooms.map(k=>{
  const fs=floors.filter(f=>available(p.id,f).includes(k))
  return {k,fs,tag:types[k]+(fs.length===floors.length?'':' · '+fs.map(label).join('/'))}
 })
 const valid=options.filter(o=>(!kind||kind===o.k)&&(floor==null||o.fs.includes(floor)))
 const links=(valid.length?valid:options).map(({k,tag,fs})=>{
  const n=fs.includes(floor)?floor:fs[0]
  return [types[k]+' · '+label(n),visitURL(p.id)+'&room='+k+'&floor='+n]
 })
 const prefix=valid.length?'':'模拟场景中没有这个楼层或房间，可以改选下方入口。\n'
 return {message:prefix+p.name+' · 模拟室内\n'+floors.map(label).join(' / ')+'\n'+options.map(o=>o.tag).join('、'),links,suggestions:['附近有什么','最近的校门']}
}
export function nearbyTool(places,p,q){
 const {kind}=roomRequest(q)
 const topic=q.replace(p.name,'')
 const category=/操场|田径场|体育场/.test(topic)?'运动场':/教学楼/.test(topic)?'教学':/宿舍|书院/.test(topic)?'书院':null
 const match=a=>kind?profile(a.id)?.rooms.includes(kind):category==='运动场'?['p24','p25'].includes(a.id):!category||profile(a.id)?.group===category
 const rows=places.filter(a=>a!==p&&match(a)).map(a=>({a,r:plan(p.id,a.id)})).filter(o=>o.r).sort((a,b)=>a.r.meters-b.r.meters).slice(0,3)
 const here=match(p)&&(kind||category)
 const lines=rows.map(({a,r})=>a.name+'   '+Math.round(r.meters)+' 米 · '+r.minutes+' 分钟')
 const links=rows.map(({a})=>['去'+a.name,routeUrl(p.id,a.id).replace('map.html','explore.html')])
 if(here)links.unshift(insideTool(p,q).links[0])
 return {message:(here?p.name+'就有'+(types[kind]||category)+'。其他地点按步行距离排列':p.name+'附近 · 按步行距离排列')+'\n'+(lines.join('\n')||'没有其他可达地点'),links,suggestions:rows.map(({a})=>'去'+a.name)}
}
export function budget(q){
 if(/半小时|半个小时/.test(q))return 30
 if(/一小时|一个小时/.test(q))return 60
 const m=q.match(/(\d+|[一二两三四五六七八九十]+)分钟/)
 if(!m)return null
 const digit=s=>'零一二三四五六七八九'.indexOf(s.replace('两','二'))
 const [a,b]=m[1].split('十')
 return /^\d+$/.test(m[1])?Number(m[1]):b==null?digit(a):(digit(a)||1)*10+digit(b)
}
function paths(){
 const cache=new Map()
 return (a,b)=>{
  const k=a.id+b.id
  if(!cache.has(k))cache.set(k,plan(a.id,b.id))
  return cache.get(k)
 }
}
// At most five destinations. Enumerate all orders with pruning, keeping explicit endpoints fixed.
export function itinerary(points,{optimize=false,limit=null,tour=false}={}){
 const route=paths(),first=points[0]
 let best=null
 function visit(path,remaining,meters){
  if(tour&&meters>limit*75)return
  if(!remaining.length||tour&&path.length>1){
   if(!best||best.path.length<path.length||best.path.length===path.length&&best.meters>meters)best={path,meters}
  }
  if(!remaining.length||!tour&&best&&meters>=best.meters)return
  const choices=tour?remaining:optimize&&remaining.length>1?remaining.slice(0,-1):remaining.slice(0,1)
  for(const next of choices){
   const r=route(path.at(-1),next)
   if(r)visit([...path,next],remaining.filter(p=>p!==next),meters+r.meters)
  }
 }
 visit([first],points.slice(1),0)
 if(!best)return {message:tour?'在这个步行预算内到不了候选景点，试试增加时间。':'当前路网无法走完全程，请更换途经点。',suggestions:['30分钟逛校园','查看路况']}
 const {path,meters}=best,minutes=Math.ceil(meters/75)
 const legs=path.slice(1).map((b,i)=>{
  const a=path[i],r=route(a,b)
  return {from:a.name,to:b.name,points:r.points,meters:Math.round(r.meters),url:routeUrl(a.id,b.id).replace('map.html','explore.html'),steps:r.steps.map(s=>s.road+' · 向'+s.heading+'走 '+Math.round(s.meters)+' 米')}
 })
 const extra=limit==null?'':minutes>limit?'超出预算 '+(minutes-limit)+' 分钟。':'预计还剩 '+(limit-minutes)+' 分钟。'
 const mode=tour?'限时游览 · '+limit+' 分钟':optimize?'固定起终点 · 最短顺序':'按指定顺序'
 return {path,legs,minutes,meters:Math.round(meters),message:mode+'\n'+path.map(p=>p.name).join(' → ')+(extra||closures.size?'\n':'')+extra+(closures.size?'已计入模拟封路。':''),
  steps:legs.flatMap((leg,i)=>['第 '+(i+1)+' 站 · '+leg.to,...leg.steps]),
  suggestions:[...(legs.length>2?['优化顺序']:[]),'反过来','最后一站进去看看']}
}
export function usage(q){
 if(/联机|聊天|一起玩/.test(q))return {message:'联机版里可以加入校园，与同一场景 45 米内的同学聊天、挥手。公开体验页只支持单人。'}
 if(/换衣|换装|穿搭/.test(q))return {message:'进入漫游，点左上角「换装」，可以试穿、转身和保存造型。'}
 if(/拍照|留影|合影|挥手|动作/.test(q))return {message:'漫游时选「动作」即可挥手。用「留影」选择姿势和取景，再下载或长按照片保存。'}
 return {message:'用 WASD 或左下摇杆移动，拖动画面转向。在室外按住 Shift 加速。走近入口后按 E 或点进入。',links:[['从南门试试','explore.html?place=p29']]}
}
