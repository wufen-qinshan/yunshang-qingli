import {insideTool,nearbyTool,roomRequest,itinerary,budget,usage} from './agent.js'
import {profile,types} from './campus.js'
import {aliases,matches,routeUrl} from './guide.js'
import {plan,affected,closures} from './walk.js'

// Character TF-IDF and a multiclass linear classifier trained by model/train_intent.py.
export function classify(model,text){
 const tf=new Map()
 for(let i=0;i<text.length;i++)for(let k=1;k<=3&&i+k<=text.length;k++){
  const v=model.terms[text.slice(i,i+k)]
  if(Array.isArray(v))tf.set(v,(tf.get(v)||0)+1)
 }
 const score=model.bias.map(()=>0)
 let length=0
 for(const [v,count] of tf){
  const w=v[0]*(1+Math.log(count));length+=w*w
  for(let i=0;i<score.length;i++)score[i]+=w*v[i+1]
 }
 if(!length)return 'other'
 const logits=score.map((s,i)=>s/Math.sqrt(length)+model.bias[i])
 const best=Math.max(...logits)
 return 1/logits.reduce((sum,x)=>sum+Math.exp(x-best),0)<.43?'other':model.labels[logits.indexOf(best)]
}
export function createAssistant(places,model){
 const words=[]
 for(const p of places)for(const word of [p.name,...(p.aliases||[]),...(aliases[p.id]||[])]){
  if(word)words.push({word,p})
 }
 words.sort((a,b)=>b.word.length-a.word.length)
 const groups=['体育场','操场','书院','教学楼','校门','宿舍','球场','大门']
 const options=q=>q==='宿舍'?places.filter(p=>p.name.endsWith('书院')):matches(places,q==='教学楼'?'教学':q==='球场'?'体育场':q)
 function extract(q){
  const slots=[]
  let text=''
  for(let i=0;i<q.length;){
   const hit=words.find(w=>q.startsWith(w.word,i))
   const group=groups.find(w=>q.startsWith(w,i))
   if(hit&&(!group||hit.word.length>=group.length)){
    slots.push({place:hit.p});text+='地';i+=hit.word.length
   }else if(group){
    slots.push({choices:options(group),group});text+='地';i+=group.length
   }else text+=q[i++]
  }
  return {slots,text}
 }
 let here=null,trip=null,pending=null,journey=null,allowance=null
 const result=(message,links=[],suggestions=[])=>({message,links,suggestions})
 const help=()=>result('可以问我怎么走、哪儿能自习，或给我起点和时间，我来排个行程。',[],['唐古到食堂再去图书馆','30分钟逛校园','去学思楼三楼机房'])
 function detail(p){
  here=p;trip=null;journey=null
  return result(p.name+' · '+p.desc,[['地图定位','map.html?place='+p.id],['在附近走走','explore.html?place='+p.id]],p.cat==='校门'?['去智慧学术中心']:['最近的校门','去体育馆'])
 }
 function show(a,b,extra=''){
  if(a.id===b.id)return result('起点和终点都是'+a.name+'，换个目的地吧。')
  const r=plan(a.id,b.id)
  if(!r)return result('两地之间暂时没有可用路线。')
  here=b;trip={a,b};journey=null
  const s=r.steps[0],url=routeUrl(a.id,b.id)
  if(affected(a.id,b.id).length)extra+='已绕开模拟封闭路段。\n'
  const reply=result(extra+a.name+' → '+b.name+'\n步行约 '+Math.round(r.meters)+' 米，预计 '+r.minutes+' 分钟。先沿'+s.road+'向'+s.heading+'走约 '+Math.round(s.meters)+' 米。',
   [['查看路线',url],['沿路线走',url.replace('map.html','explore.html')]],['反过来','帮我带路'])
  reply.mapPath=[{from:a.name,to:b.name,points:r.points}]
  reply.steps=r.steps.map(s=>s.road+' · 向'+s.heading+'走 '+Math.round(s.meters)+' 米')
  return reply
 }
 function gates(p){
  const all=places.filter(g=>['p29','p30','p31','p32'].includes(g.id)&&p!==g)
   .map(g=>({g,r:plan(g.id,p.id)})).filter(x=>x.r).sort((a,b)=>a.r.meters-b.r.meters)
  if(!all.length)return result('当前没有可以到达的校门。')
  const best=all[0].g
  if(all.length===1)return show(best,p,'仅有一条可用校门路线。')
  return show(best,p,'按步行距离，'+best.name+'最近。其次是'+all[1].g.name+'（约 '+Math.round(all[1].r.meters)+' 米）。门禁状态请现场确认。\n')
 }
 function build(points,opts={}){
  if(points.length>6)return result('一次最多规划 6 个地点，请拆成两次。')
  if(new Set(points).size!==points.length)return result('路线里有重复站点，请保留每个地点一次。')
  const answer=itinerary(points,opts)
  if(answer.path){
   journey=answer.path;allowance=opts.limit??null;here=journey.at(-1);trip=null
   const stops=journey.map(p=>p.id).join('.')
   answer.legs.forEach((leg,i)=>{leg.url+='&stops='+stops+'&leg='+i})
  }
  return answer
 }
 function handle(q){
  q=q.trim().replace(/[?？。！!，,\s]/g,'')
  if(!q)return help()
  if(/封路|封闭|路况|道路施工/.test(q))return result(closures.size?'模拟封闭路段：'+[...closures.values()].map(r=>r.road+'（'+r.reason+'）').join('、'):'当前没有模拟封闭路段，请以现场为准。')
  if(/校园活动|有什么活动|活动报名/.test(q))return result('可以查看活动场地、报名或加入候补。',[['查看活动','events.html']])
  if(/学校简介|学校介绍|介绍一下学校|学校叫什么|校址|学校地址|学校在哪里|学校在哪儿|学校官网|青海理工学院在哪里/.test(q))
   return result('青海理工学院位于青海省西宁市城北区修远街 2 号。云上青理是学生制作的三维导览，收录了 '+places.length+' 个校园地点。学校信息请以官网为准。',[['学校官网','https://www.qhit.edu.cn/'],['从南门出发','explore.html?place=p29']],['30分钟逛校园','学校怎么逛'])
  if(/开放|开门|关门|营业|几点|门禁|电话|施工|实时|预约|有没有课|有课吗|空位|上课时间|课表|空教室|天气|学费|价格|收费|校车|公交|人数|今天吃|菜单/.test(q))
   return result('我没有实时开放时间、门禁或课程数据。请查学校通知，或向现场工作人员确认。')
  const dorm=q.match(/(男|女)生(?:宿舍|寝室|书院|住哪|住在|公寓)/)
  if(dorm&&!/从|到|怎么去|带我去/.test(q)){
   const p=places.find(a=>a.id===(dorm[1]==='男'?'p02':'p03'))
   if(p){
    const answer=detail(p)
    answer.message+='\n这是漫游里的年级设定，实际分配请查看住宿通知。'
    answer.links.unshift(['参观模拟寝室','explore.html?place='+p.id+'&inside=1'])
    return answer
   }
  }
  if(dorm)q=q.replace(/(?:大三)?(男|女)生(?:宿舍|寝室|书院|公寓)/g,(_,s)=>s==='男'?'唐古书院':'西海书院')
  let {slots,text}=extract(q)
  if(pending&&slots.length===1&&slots[0].place&&text==='地'){
   const choice=slots[0].place,prev=pending
   pending=null
   if(prev.accept(choice))return prev.go(choice)
  }
  pending=null
  const pred=classify(model,text)
  const unique=slots.map(o=>o.place).filter(Boolean)
  const origin=unique[0]||here
  const {kind,floor}=roomRequest(q)
  if(/查看完整行程|剩下的行程/.test(q)&&journey)return build(journey,{limit:allowance})
  const limit=budget(q)
  if(pred==='guide'||/怎么(换装|拍照|留影|联机|挥手|聊天)|怎么玩/.test(q))return usage(q)
  if(journey&&unique.length===2&&/换成|改成|替换为/.test(q)){
   const copy=journey.slice(),i=copy.indexOf(unique[0])
   if(i<0)return result(unique[0].name+'不在这条路线上。')
   copy[i]=unique[1]
   return build(copy,{limit:allowance})
  }
  if(journey&&unique.length===1&&/^(改成|换成|改去)/.test(q))return build([...journey.slice(0,-1),unique[0]],{limit:allowance})
  if(journey&&!slots.length&&limit==null){
   if(/反过来|返程|倒过来/.test(q)||pred==='swap')return build([...journey].reverse(),{limit:allowance})
   if(/优化|少走|最短|省路/.test(q))return build(journey,{optimize:true,limit:allowance})
   if(/几分钟|多久|多远|多少米|带路|这条路/.test(q))return build(journey,{limit:allowance})
  }
  if((journey||trip)&&unique.length===1&&/加一站|加上|途经|去掉|不要去|终点改成|起点改成|删掉/.test(q)){
   let copy=journey?journey.slice():[trip.a,trip.b],p=unique[0]
   if(/去掉|不要去|删掉/.test(q)){
    if(!copy.includes(p))return result(p.name+'不在这条路线上。')
    copy=copy.filter(a=>a!==p)
   }
   else if(q.includes('终点改成'))copy[copy.length-1]=p
   else if(q.includes('起点改成'))copy[0]=p
   else copy.splice(-1,0,p)
   return copy.length<2?result('请至少保留两站。'):build(copy,{limit:allowance})
  }
  if(kind&&unique.length===1&&here&&unique[0]!==here&&/^(我)?(想|想去|要|要去|想要)(吃饭|干饭|借书|打篮球|买东西)$/.test(q))
   return show(here,unique[0])
  if(kind&&!unique.length&&!slots.some(o=>o.choices)&&/哪里|哪儿|想|去哪|在哪|能不能|怎么|推荐|找个/.test(q)&&!/这里|这栋|这个楼|这儿/.test(q)){
   if(here)return nearbyTool(places,here,q)
   const candidates=places.filter(p=>profile(p.id)?.rooms.includes(kind))
   if(candidates.length===1){here=candidates[0];return insideTool(here,q)}
   if(candidates.length){
    const choices=candidates.sort((a,b)=>Number(b.cat==='教学')-Number(a.cat==='教学')).slice(0,4)
    pending={accept:p=>candidates.includes(p),go:p=>{here=p;return insideTool(p,q)}}
    return result('校园模型里有 '+candidates.length+' 处'+types[kind]+'。可以选一处进入，或告诉我你在哪里，我帮你找最近的。',[],choices.map(p=>p.name))
   }
  }
  if(!/哪个门|校门|大门|最近的门|哪个入口/.test(q)&&(/附近|周围|就近|最近|边上|哪个.+近/.test(q)||pred==='nearby')&&!/附近走走|附近逛/.test(q)){
   const at=unique.length===1&&/^(我)?(哪个|附近|周围|最近|就近).*(吃饭|食堂|图书馆|篮球馆|超市)/.test(q)?here:origin
   if(at){here=at;return nearbyTool(places,at,q)}
   pending={accept:()=>true,go:p=>{here=p;return nearbyTool(places,p,q)}}
   return result('你在哪儿？我按路网距离找附近的地点。',[],['唐古书院','正南门','学思楼'])
  }
  if(unique.length<=1&&!slots.some(o=>o.choices)&&(pred==='tour'||/逛校园|学校怎么逛|游览校园|逛一圈|打卡路线|一日游|新生报到|参观校园/.test(q)||limit!=null&&!/去|到/.test(q))){
   const start=unique[0]||journey?.[0]||here||places.find(p=>p.id==='p29')
   const picks=['p33','p22','p19','p12','p23'].map(id=>places.find(p=>p.id===id)).filter(p=>p&&p!==start)
   const answer=build([start,...picks],{tour:true,limit:limit??30})
   answer.message='从'+start.name+'出发，优先多游览，再选短路。只计步行。\n'+answer.message
   return answer
  }
  if(/哪个门|哪个校门|哪个入口|哪座门|最近的门|最近的校门|哪个大门|最近校门/.test(q)||pred==='gate'&&/门|入口/.test(q)){
   const target=slots.find(s=>s.place&&s.place.cat!=='校门')?.place
   if(target)return gates(target)
   if(here&&(!slots.length||slots.every(s=>s.group==='校门')))return gates(here)
   pending={accept:p=>p.cat!=='校门',go:gates}
   return result('你想比较到哪个地点的步行距离？',[],['学思楼','智慧学术中心','体育运动中心'])
  }
  const uncertain=slots.find(s=>s.choices)
  if(uncertain){
   const {group,choices}=uncertain
   pending={accept:p=>choices.includes(p),go:p=>handle(q.replace(group,p.name))}
   return result('你说的“'+group+'”具体是哪一处？',[],choices.map(p=>p.name))
  }
  const points=unique.filter((p,i)=>!i||p!==unique[i-1]||text==='地到地')
  if(points.length<=1&&(floor!=null||pred==='inside'||/里面|内部|进去|进入|几层|几楼|哪些房间|上课|机房|洗衣|自习|寝室|教室|参观|超市|买东西|借书|想吃饭|想打篮球/.test(q))){
   const p=points[0]||here
   if(p){here=p;return insideTool(p,q)}
   pending={accept:()=>true,go:p=>{here=p;return insideTool(p,q)}}
   return result('想查看哪栋楼？',[],['唐古书院','学思楼','智慧学术中心','丁香园'])
  }
  if(points.length>1&&/^(先去|先到|先吃饭|从这里|从这儿|从那里|我想先去)/.test(q)){
   if(here&&here!==points[0])points.unshift(here)
   else if(!here){
    pending={accept:()=>true,go:a=>build([a,...points],{limit})}
    return result('从哪里出发？',[],['正南门','唐古书院','东门'])
   }
  }
  if(points.length>=2&&/地(?:再去|然后去|前往|到|再到|去)(?!地|那里|这里|那儿|这儿|哪里|哪儿|达)/.test(text)){
   return result('有一站没有识别出来，请补全地点名称，或先用地点目录确认。')
  }
  if(points.length>2||points.length===2&&limit!=null)return build(points,{limit,optimize:/优化|最短|少走|省路/.test(q)})
  if(points.length===2){
   const answer=show(...points)
   if(answer.steps&&kind&&profile(points[1].id)?.rooms.includes(kind)){
    const destination=insideTool(points[1],q)
    if(!destination.message.includes('没有这个楼层'))answer.links.push(['直接进'+destination.links[0][0],destination.links[0][1]])
    else answer.message+='\n该楼层或房间没有开放模拟入口。'
   }
   return answer
  }
  const p=points[0]
  if(!p&&pred==='swap')return trip?show(trip.b,trip.a):result('先告诉我起点和终点，我就能帮你切换返程。',[],['南门到体育馆'])
  if(pred==='walk'&&text!=='地'){
   if(!p&&trip)return show(trip.a,trip.b,'点击「沿路线走」，进入后按「开始带路」。\n')
   const at=p||here
   if(at){here=at;trip=null}
   return result('可以用键盘或屏幕摇杆移动，拖动画面转向。',[['进入步行漫游','explore.html'+(at?'?place='+at.id:'')]])
  }
  if(!p){
   if(trip&&pred==='route'&&/多久|多远|时间|多少米|几分钟|这条路/.test(q))return show(trip.a,trip.b)
   if(here&&pred==='find'&&/这里|那里|这个地方|看看地图|打开地图/.test(q))return detail(here)
   const list=matches(places,q)
   if(list.length===1)return detail(list[0])
   if(list.length&&list.length<places.length)return result('找到这些地点，选一个看看。',[],list.map(p=>p.name))
   return help()
  }
  if(text==='地'||/^(我在|我现在在|当前位置是)地$/.test(text))return detail(p)
  const parts=text.split(/前往|去往|走到|到|去|→|至/)
  if(parts.length===2&&parts[0].endsWith('地')&&parts[1]&&!/^(哪|哪里|哪儿|那边|那里|这儿)/.test(parts[1])){
   return result('没有找到这个目的地，请用地图里的楼名再试一次。')
  }
  if(pred==='route'||/(去|到|前往|导航|改成|换成)地|地怎么走/.test(text)){
   if(parts.length===2&&parts[1].includes('地')&&/^从.+/.test(parts[0])&&!/这里|那里|这儿|那儿|这个地方|上一站/.test(parts[0]))
    return result('没有识别出起点，请用地图里的地点名称。')
   const origin=/(换成|改去|改成)/.test(q)&&trip?trip.a:here
   if(origin)return show(origin,p)
   pending={accept:()=>true,go:a=>show(a,p)}
   return result('去'+p.name+'，从哪里出发？',[],['正南门','东门','西门','智慧学术中心'].filter(n=>n!==p.name))
  }
  return detail(p)
 }
 // A model can select a need. Only the catalogue and route tools create links or distances.
 handle.need=(intent,q)=>{
  const at=extract(q).slots.find(s=>s.place&&q.includes(s.place.name))?.place
  if(at&&/我在|从|出发|附近/.test(q))here=at
  const topics={
   吃饭:['p12','学生食堂','学生食堂'],购物:['p12','生活超市','超市'],借书:['p22','图书馆','图书馆'],
   运动:['p23','篮球馆','篮球馆'],看病:['p27','校医院','候诊大厅'],社团:['p13','社团剧场','剧场'],
   自习:['p22','自习室','自习'],编程:['p19','计算机房','机房'],上课:['p19','智慧教室','教室'],
   洗衣:['p02','洗衣房','洗衣']
  }
  if(intent==='回宿舍')return handle('去宿舍')
  if(intent==='拍照')return usage('怎么拍照')
  if(intent==='参观')return handle('30分钟逛校园')
  if(!Object.hasOwn(topics,intent))return help()
  const [id,title,topic]=topics[intent]
  const kind=roomRequest(topic).kind
  let place=places.find(p=>p.id===id)
  if(here&&kind){
   const choices=places.filter(p=>profile(p.id)?.rooms.includes(kind)).map(p=>({p,d:p===here?0:plan(here.id,p.id)?.meters??Infinity})).sort((a,b)=>a.d-b.d)
   if(choices[0]?.d<Infinity)place=choices[0].p
  }
  if(!place)return help()
  const from=here,indoor=insideTool(place,topic)
  const answer=from&&from!==place?show(from,place):result(place.desc)
  const lead=intent==='看病'?'这里只能演示去校医院的路线。紧急情况请拨打 120。\n':''
  answer.message=lead+place.name+' · '+title+'\n'+answer.message
  answer.links.unshift(['进入'+title,indoor.links[0][1]])
  answer.suggestions=from&&from!==place?['反过来','附近有什么']:['附近有什么','最近的校门']
  here=place
  return answer
 }
 handle.simpleNeed=q=>{
  const rules=[['吃饭',/饿|想吃|吃点|午饭|晚饭|早饭|热饭|牛肉面/],['购物',/买|日用品|文具/],['借书',/借本|借一本|还书|看看书/],['自习',/安静|备考|刷题|写作业|复习/],['运动',/锻炼|跑步|打球|出一身汗/],['编程',/代码|编程|算法/],['社团',/社团/],['回宿舍',/回寝室|回宿舍/],['洗衣',/洗衣/],['拍照',/拍照|合影/],['参观',/参观校园|逛逛校园/],['看病',/校医|看病|去医院/]]
  return rules.find(([,re])=>re.test(q))?.[0]
 }


 handle.resume=(ids,current)=>{
  const path=ids.map(id=>places.find(p=>p.id===id))
  if(path.length<2||path.length>6||!path.every(Boolean))return null
  const answer=build(path)
  here=current||here
  return answer
 }
 return handle
}
