import {profile,available,types,visitURL} from './campus.js'
import {matches} from './guide.js'
import {roomRequest} from './agent.js'

// Only the current in-game position is used. No GPS, prompt history or live seat data.
export function guideFromHere(places,nav){
 let previous=[],chosen=null
 function describe(item){
  chosen=item
  const {p,kind}=item,route=nav.preview(p.id)
  const floors=kind?profile(p.id).floors.filter(n=>available(p.id,n).includes(kind)):[]
  const rooms=floors.length?'\n模拟'+types[kind]+' · '+floors.map(n=>n<0?'B1':n+'F').join(' / '):''
  const url=visitURL(p.id)+(floors.length?'&floor='+floors[0]+'&room='+kind:'')
  const result={message:p.name+'\n'+p.desc+rooms,links:[['查看场景',url]],source:'校园地点库 · 模拟楼层',suggestions:['还有多远','附近哪里能自习']}
  if(route){
   result.message+='\n从角色当前位置步行约 '+Math.round(route.meters)+' 米，约 '+route.minutes+' 分钟。'
   result.mapPath=[{from:'当前位置',to:p.name,points:route.points}]
   result.steps=route.steps.map(s=>s.road+' · 向'+s.heading+'走 '+Math.round(s.meters)+' 米')
   result.links.unshift(['现在带路','#walk-'+p.id])
  }else result.message+='\n已在入口或无法接入步道。'
  return result
 }
 return text=>{
  if(!nav?.available())return
  const q=text.trim().replace(/[，。！?？\s]/g,'')
  if(/营业|开放|课表|实时|几点|空位|预约|菜单|有课|关门|收费|电话|门禁/.test(q))return
  const pick=q.match(/^(?:带我去|就去|去|选|看看)?第?([一二三123])个(?:呢|吧|怎么走|在哪里|有什么)?$/)
  if(pick&&previous.length){
   const n=Number(pick[1])||'零一二三'.indexOf(pick[1])
   return previous[n-1]?describe(previous[n-1]):{message:'刚才只找到 '+previous.length+' 个可达地点。'}
  }
  if(chosen&&/^(还有多远|带我去那里|就去那里|带我去|带我过去|怎么走|那里有几层|哪几层|要走多久)$/.test(q))return describe(chosen)
  if(/^(附近|最近|我附近|这里附近|周围|离我最近|我想找|哪里能)/.test(q)){
   const kind=roomRequest(q).kind||(/安静|刷题|看书/.test(q)?'study':/代码|编程/.test(q)?'computer':null)
   if(kind){
    previous=places.filter(p=>profile(p.id)?.rooms.includes(kind)).map(p=>({p,kind,r:nav.preview(p.id)})).filter(a=>a.r).sort((a,b)=>a.r.meters-b.r.meters).slice(0,3)
    chosen=null
    if(!previous.length)return {message:'当前位置没有找到可达的'+types[kind]+'，可以先走到步道上。'}
    const rows=previous.map(({p,r},i)=>i+1+'. '+p.name+'　'+Math.round(r.meters)+' 米 · '+r.minutes+' 分钟')
    return {source:'角色位置 · 校园路网 · 模拟楼层',message:'按步行距离找到了这些'+types[kind]+'。\n'+rows.join('\n'),suggestions:previous.map((_,i)=>'带我去第'+'一二三'[i]+'个')}
   }
  }
  const m=q.match(/^(?:从(?:当前位置|这里|脚下)(?:出发)?)?(?:带我去|导航到|从这里去|从当前位置到|去|步行去|走到)(.+)$/)
  if(m){
   const list=matches(places,m[1])
   if(list.length===1)return describe({p:list[0],kind:roomRequest(m[1]).kind})
  }
 }
}
