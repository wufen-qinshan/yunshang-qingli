// Pure trip planner. Every location, distance and step comes from the bundled route graph.
window.createTrip250=core=>{
 const {place,route}=core,places=core.campus.places
 const aliases={p02:['男生宿舍','唐古宿舍楼'],p03:['女生宿舍','西海宿舍楼'],p12:['饭堂'],p22:['图书室','自习看书'],p23:['体育中心'],p27:['看病','校医室'],p29:['正门','南大门'],p33:['广场']}
 const groups=[
  [['操场','体育场','田径场','运动场','跑步'],['p24','p25']],
  [['宿舍楼','宿舍','书院','寝室'],places.slice(0,6).map(p=>p.id)],
  [['教学楼','上课的地方'],places.slice(14,21).map(p=>p.id)],
  [['校门口','校门','学校门口'],['p29','p30','p31','p32']],
  [['拍照点','打卡点'],['p29','p33','p22','p23','p02']]
 ]
 const terms=places.flatMap(p=>[p.name,...p.aliases,...(aliases[p.id]||[])].map(word=>({word,id:p.id})))
 for(const [words,ids] of groups)for(const word of words)terms.push({word,ids})
 terms.sort((a,b)=>b.word.length-a.word.length)
 function scan(s){
  const hits=[]
  for(let i=0;i<s.length;){
   const term=terms.find(t=>s.startsWith(t.word,i))
   if(term){hits.push({...term,i,end:i+term.word.length});i+=term.word.length}
   else i++
  }
  return hits
 }
 const message=answer=>({answer,legs:[]})
 function plan(ids,budget){
  const path=ids.filter((id,i)=>!i||ids[i-1]!==id),legs=[]
  if(!path.length||path.some(id=>!place(id)))return message('地点不在校园模型里。请换一个校内地点。')
  if(path.length>6)return message('一趟最多安排 5 段。可以先去前几站，到站后继续问我。')
  let meters=0,minutes=0
  for(let i=1;i<path.length;i++){
   const from=path[i-1],to=path[i],r=route(from,to)
   if(!r||!Number.isFinite(r.meters)||!Number.isFinite(r.minutes)||!r.steps?.length)return message(place(from).name+' 到 '+place(to).name+' 暂无可用步行路线。请换一个途经点。')
   meters+=r.meters;minutes+=r.minutes;legs.push({...r,from,to})
  }
  const end=place(path.at(-1))
  if(!legs.length)return {...message('起点就是'+end.name+'，无需步行。'),end}
  const delta=budget==null?null:budget-minutes
  const answer=delta==null?'':delta<0?'预计来不及，还差约 '+(-delta)+' 分钟。':delta===0?'预计刚好，建议预留时间。':'预计能到，剩余约 '+delta+' 分钟。'
  return {path,legs,end,meters,minutes,answer,delta}
 }
 function tour(start,limit){
  const pool=['p29','p33','p22','p15','p14','p12','p23','p02'].filter(id=>id!==start)
  let best=[start],length=0
  function visit(path,m){
   if(path.length>best.length||path.length===best.length&&m<length){best=path;length=m}
   if(path.length===6)return
   for(const id of pool)if(!path.includes(id)){
    const len=m+(route(path.at(-1),id)?.minutes??Infinity)
    if(len<=limit)visit([...path,id],len)
   }
  }
  visit(best,0)
  return best.length>1?plan(best,limit):message('按地图步行时间估算，时间不够到达下一个推荐点。可以多留几分钟。')
 }
 function solve(question,state,choices=[]){
  const s=question.replace(/\s/g,'')
  const {source,target,prior}=state
  if(/更新时间|开放吗|能进吗|还开|开放了|开放没|开放么|开放嘛|实时|上课时间|费用|价格|招生|录取|电话|收费|开门|关门|开放时间|营业|今天|车位|天气|门票|预约|几点|课表|开馆|闭馆|放假|施工|是否开放/.test(s))
    return message('校园模型无法核实实时状态、校务安排和服务信息，请以学校正式通知为准。可以另外问我怎么走。')
  if(/火车站|西宁站|机场|校外|地铁站|汽车站|高铁站|青海大学|北门|校车站/.test(s))return message('路线仅覆盖模型中的 34 个校内地点。这个地点未收录，可以先规划到校门。')
  const match=s.match(/(\d{1,4})分钟/),budget=match?Number(match[1]):null
  const reverse=/反过来|返程|回去|原路返回|往回走/.test(s)
  const last=prior||[source,target]
  if(reverse&&!/去|到/.test(s.replace('回去','')))return plan([...last].reverse(),budget)
  if(/取消途经|取消经停|不要途经|去掉中间|直达终点/.test(s))return plan([last[0],last.at(-1)],budget)
  const hits=scan(s),first=hits[0],hasOrigin=/从|我在|我现在在|起点|出发/.test(s)
  const explicit=first&&(hasOrigin&&!/从那|从这|从上/.test(s)||hits.length>1&&!/先去|先到|先走|然后|再去|再到|顺路|途经|路过|经过|接着/.test(s)&&/到|去|前往|离|至/.test(s))
  const near=/附近|最近|近一点|离我近|哪个近|就近/.test(s)
  const replace=/改去|换去|换到|改到|改成|改为|换成|换终点|换目的地/.test(s)
  const insert=/途经|经停|顺路|中途|路过|经过|加一站|绕道|顺便/.test(s)
  const next=/接着|然后|再去|再到|下一站|从那/.test(s)
  let start=source
  if(!explicit&&prior&&(next||/从那|那附近/.test(s))&&hits.length<=1)start=prior.at(-1)
  if(!explicit&&(replace||insert))start=last[0]
  let n=0,prev=!explicit&&(replace||insert)?last.at(-2):start
  const resolved=[]
  for(const hit of hits){
   let id=hit.id
   if(!id){
    const isStart=hit===first&&explicit
    const rows=hit.ids.map(id=>({id,meters:prev===id?0:route(prev,id)?.meters})).filter(x=>Number.isFinite(x.meters)).sort((a,b)=>a.meters-b.meters)
    if(!rows.length)return message('当前起点没有可到达的候选地点，请更换起点。')
    if(near&&!isStart)id=rows[0].id
    else if(hit.ids.includes(choices[n]))id=choices[n++]
    else return {...message((isStart?'从哪处出发？':'你想去哪个'+hit.word+'？')+' 按从'+place(prev).name+'出发的步行距离排序。'),rows,question,state,choices}
   }
   if(hit===first&&explicit)start=id
   else resolved.push(id)
   prev=id
  }
  if(!resolved.length){
   if(budget!==null&&/逛|游|走|拍|散步|打卡/.test(s)&&!/(这条|来得及|够不够|全程)/.test(s))return tour(start,budget)
   if(/拍照|打卡|出片/.test(s)&&near){const group=groups.at(-1)[1];const id=group.filter(i=>i!==start&&route(start,i)).sort((a,b)=>route(start,a).meters-route(start,b).meters)[0];return id?plan([start,id],budget):message('没有找到可达的打卡点。')}
   if(/拍照|打卡|出片/.test(s))return plan([start,'p33','p22','p23'],budget)
   if(explicit&&/(?:到|去|前往).+/.test(s.slice(first.end)))return message('没有识别出目的地，请换一个校内地点。')
   if(explicit)return {origin:start,...message('已将起点设为'+place(start).name+'。想去哪里？')}
   if(/多久|多远|走路|里面|进去|怎么走|带我去|介绍一下|地图路线|够不够|来得及|几分钟|全程/.test(s)||budget!==null&&prior)return plan(last,budget)
   if(/^(请|我想|带我|导航|帮我|我要|想)*去/.test(s))return message('在校园地点里没找到这个名字。可以试试“唐古书院”“图书馆”或“操场”。')
   return null
  }
  if(explicit&&insert&&resolved.length===2&&/顺路|中途|顺便/.test(s.slice(hits[1].end)))resolved.reverse()
  if(!explicit&&insert)return plan([...last.slice(0,-1),...resolved,last.at(-1)],budget)
  if(!explicit&&replace)return plan([...last.slice(0,-1),...resolved],budget)
  return plan([start,...resolved],budget)
 }
 return {solve,plan}
}
