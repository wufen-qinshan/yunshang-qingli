import {plan} from './walk.js'
import {routeUrl,aliases} from './guide.js'
import {profile} from './campus.js'
import {itinerary} from './agent.js'
import {answerLocal} from './knowledge67.js'
import {state,syncGuest} from './progress67.js'
const $=id=>document.getElementById(id),node=(tag,text='',className='')=>{const n=document.createElement(tag);n.textContent=text;n.className=className;return n}
const read=async n=>{const r=await fetch(n+'.json');if(!r.ok)throw Error('无法载入 '+n);return r.json()}
let places=[],records=[],busy=false,lastRoute=null,history=[]
const current=$('current'),log=$('messages')
function record(role,text){history.push({role,text});history=history.slice(-12)}
function bubble(text,mine=false){const n=node('div',text,'message'+(mine?' mine':''));log.append(n);log.scrollTop=log.scrollHeight;return n}
function addLink(parent,label,url){if(!/^https:\/\/www\.qhit\.edu\.cn\/$/.test(url)&&! /^(?:map|explore|coach67|member)\.html(?:[?#].*)?$/.test(url))return;const a=node('a',label);a.href=url;parent.append(a)}
function find(id){return places.find(p=>p.id===id)}
function addRoute(box,a,b){
 if(!a||!b||a.id===b.id){box.append(node('p','请选择不同的起点和终点。'));return}
 const r=plan(a.id,b.id)
 if(!r){box.append(node('p','当前步道图没有可用路线。'));return}
 box.append(node('strong',a.name+' → '+b.name+' · '+Math.round(r.meters)+' 米 / '+r.minutes+' 分钟'))
 const desc=node('details'),summary=node('summary','分段导航 '+r.steps.length+' 段'),list=node('ol')
 for(const s of r.steps){list.append(node('li',s.road+' · '+s.heading+' · '+Math.round(s.meters)+' 米'))}
 desc.append(summary,list);box.append(desc)
 const url=routeUrl(a.id,b.id);addLink(box,'查看地图',url);addLink(box,'开始模拟导航',url.replace('map.html','explore.html'))
 lastRoute={kind:'route',from:a.id,to:b.id}
}
function perform(action,b){
 if(!action)return
 const box=node('div','','routeBox'),start=find(action.from)||find(current.value)
 if(action.kind==='route'){
  const stops=(action.stops||[]).map(find).filter(Boolean)
  if(stops.length>=3){
   const r=itinerary(stops,{optimize:false})
   if(r.legs?.length){box.append(node('strong','多站路线 · '+r.meters+' 米 / '+r.minutes+' 分钟'));r.legs.forEach(leg=>addLink(box,leg.from+' → '+leg.to,leg.url));lastRoute=action}
   else box.append(node('p','未找到完整路线。'))
  }else addRoute(box,start,find(action.to))
 }else if(action.kind==='nearby'){
  let list=action.facility?places.filter(p=>profile(p.id)?.rooms.includes(action.facility)):(action.candidates||[]).map(find).filter(Boolean)
  if(!list.length){box.append(node('p','没有匹配的设施，请说具体类别，如图书馆、食堂、自习室。'))}
  else{
   const ranks=list.filter(p=>p!==start).map(p=>({p,r:start&&plan(start.id,p.id)})).filter(x=>x.r).sort((a,b)=>a.r.meters-b.r.meters).slice(0,3)
   if(!ranks.length)box.append(node('p','当前起点附近没有可计算的候选路线。'))
   for(const {p,r} of ranks){box.append(node('p',p.name+' · '+Math.round(r.meters)+' 米 / '+r.minutes+' 分钟'));addLink(box,'去'+p.name,routeUrl(start.id,p.id).replace('map.html','explore.html'))}
  }
 }
 b.append(box);log.scrollTop=log.scrollHeight
}
function render(result,mode){
 const b=bubble(result.answer)
 if(result.citations?.length){const refs=node('div','','refs');for(const r of result.citations)addLink(refs,r.title+' · '+r.source,r.href);b.append(refs)}
 const trace=node('p',mode+' · 工具调用：'+(result.tools||[]).join(' → '),'toolTrace');b.append(trace)
 perform(result.action,b);record('agent',result.answer)
}
async function missionPlan(q){
 const s=await state(),start=find(current.value),pending=s.catalog.filter(m=>s.completed[m.id]==null)
 const available=new Set(Object.keys(s.completed)),chosen=[],placesUsed=new Set([start.id])
 let cursor=start,walk=0,work=0
 const raw=q.match(/(\d+)\s*分钟/),limit=raw?Math.min(180,Number(raw[1])):90
 const est={visit:3,class:10,book:5,meal:8}
 for(let i=0;i<6;i++){
  const choices=pending.filter(m=>!available.has(m.id)&&m.before.every(id=>available.has(id))).map(m=>{const place=find(m.place);return {m,place,r:place?.id===cursor.id?{meters:0,minutes:0}:place?plan(cursor.id,place.id):null}}).filter(x=>x.r).sort((a,b)=>a.r.meters-b.r.meters)
  const next=choices.find(x=>walk+work+x.r.minutes+(est[x.m.kind]||5)<=limit)
  if(!next)break
  chosen.push(next);available.add(next.m.id);walk+=next.r.minutes;work+=est[next.m.kind]||5;cursor=next.place
 }
 if(!chosen.length){render({answer:'当前没有可在 '+limit+' 分钟内安排的未完成任务，或步道不可达。',citations:[{title:'任务目录',source:'模拟任务规则',href:'coach67.html#missions'}],tools:['mission.state','route.plan']},'任务计划');return}
 const text='建议从 '+start.name+' 出发，按前置条件和步道距离安排 '+chosen.length+' 项模拟任务。步行约 '+walk+' 分钟，模拟互动估计 '+work+' 分钟；不包含真实课程、排队或营业时间。'
 const b=bubble(text);record('agent',text)
 const box=node('div','','routeBox')
 for(const [idx,{m,place,r}] of chosen.entries()){box.append(node('p',(idx+1)+'. '+m.name+' / '+place.name+' · 步行 '+r.minutes+' 分钟'));addLink(box,'查看任务','explore.html?place='+place.id+(m.kind==='visit'?'':'&inside=1')+'&quest='+m.id)}
 b.append(box,node('p','工具调用：mission.state → prerequisite.filter → route.plan → budget.check','toolTrace'))
}
async function ask(q){
 q=q.trim();if(!q||busy||!places.length)return
 busy=true;$('ask').disabled=true;$('question').value='';bubble(q,true);record('user',q)
 try{
  if(/安排|任务计划|今天.*任务|下午.*活动|规划.*任务/.test(q)){await missionPlan(q);return}
  if(/我的任务|我的积分|成长进度|任务进度/.test(q)){
   const x=await state();render({answer:'当前完成 '+Object.keys(x.completed).length+'/'+x.catalog.length+' 项任务，积分 '+x.points+'，等级 '+x.level+'。',citations:[{title:'任务规则',source:'本地存档',href:'coach67.html#missions'}],tools:['mission.state']},x.mode==='account'?'账号存档':'本地存档');return
  }
  if(lastRoute&&/^(还有多远|有多远|再算一次|查看路线|多远|怎么走)$/.test(q.replace(/[？?]/g,''))){
   render({answer:'按刚才的模拟路线重新计算。',tools:['context.resolve','route.plan'],action:lastRoute},'多轮会话');return
  }
  let result,mode='本地检索'
  try{const response=await fetch('/api/coach67',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({question:q,current:current.value,useModel:$('useModel').checked})});if(response.ok&&response.headers.get('Content-Type')?.includes('application/json')){result=await response.json();mode='服务端知识检索'}}catch{}
  if(!result)result=answerLocal(records,q,current.value)
  if(result.tools?.includes('model.rerank'))mode='已配置模型辅助检索';else if(result.tools?.includes('model.fallback'))mode='模型不可用 · 本地回退'
  if(result.action?.kind==='nearby'){const rules=[[/自习|复习|学习/,'study'],[/机房|计算机|上机/,'computer'],[/食堂|吃饭|餐厅/,'dining'],[/图书馆|借书/,'library'],[/篮球|羽毛球|体育馆/,'court'],[/医院|医务/,'clinic'],[/超市|买东西/,'market']];result.action.facility=rules.find(([re])=>re.test(q))?.[1]}
  if(result.action?.kind==='route'&&/先去|先到|再去|然后/.test(q)&&result.action.stops?.length>1){result.action.stops=[current.value,...result.action.stops.filter(id=>id!==current.value)];result.action.from=current.value}
  $('engine').textContent=mode
  render(result,mode)
 }catch(e){bubble('暂时无法完成查询：'+e.message)}
 finally{busy=false;$('ask').disabled=false;log.scrollTop=log.scrollHeight}
}
async function drawTasks(){
 try{
  const s=await state(),cat=s.catalog,list=$('taskList'),n=Object.keys(s.completed).length
  $('points').textContent=s.points;$('level').textContent=s.level;$('completed').textContent=n+'/'+cat.length;$('progress').max=cat.length;$('progress').value=n;$('saveMode').textContent=s.mode==='account'?'账号持久存档':'本机存档';$('sync').hidden=s.mode!=='account'
  list.replaceChildren()
  for(const [i,m] of cat.entries()){
   const done=s.completed[m.id]!=null,locked=!m.before.every(x=>s.completed[x]!=null),row=node('article','','task'+(done?' done':locked?' locked':''))
   row.append(node('span',done?'✓':String(i+1).padStart(2,'0'),'taskBadge'))
   const copy=node('div'),h=node('h3',m.name),p=node('p',m.description),reward=node('span','+'+m.points+' 积分','reward');copy.append(h,p,reward)
   if(locked&&!done)copy.append(node('p','前置：'+m.before.map(x=>cat.find(r=>r.id===x)?.name).join('、')))
   row.append(copy)
   if(done)row.append(node('span','已完成'));else if(!locked){const to=node('a','去完成');to.href='explore.html?place='+m.place+(m.kind==='visit'?'':'&inside=1')+'&quest='+m.id;row.append(to)}else row.append(node('span','未解锁'))
   list.append(row)
  }
 }catch(e){$('taskNote').textContent='任务读取失败：'+e.message}
}
$('sync').onclick=async()=>{try{await syncGuest();$('taskNote').textContent='本机任务已同步到当前账号';await drawTasks()}catch(e){$('taskNote').textContent=e.message}}
$('questionForm').onsubmit=e=>{e.preventDefault();ask($('question').value)}
$('examples').querySelectorAll('button').forEach(b=>b.onclick=()=>ask(b.textContent))
$('reset').onclick=()=>{history=[];lastRoute=null;log.replaceChildren(node('p','新对话已开启。请问校园路线或任务。','intro'))}
addEventListener('storage',e=>{if(e.key?.startsWith('qingli.mission67'))drawTasks()})
Promise.all([read('places'),read('knowledge67')]).then(([p,k])=>{places=p;records=k;for(const place of p){const option=node('option',place.name);option.value=place.id;current.append(option)}const id=new URLSearchParams(location.search).get('current');current.value=find(id)?id:'p29';$('engine').textContent='检索与工具已就绪';drawTasks()}).catch(e=>{$('engine').textContent='数据未载入';bubble(e.message)})

fetch('/api/coach67-status').then(r=>r.ok?r.json():null).then(x=>{if(x?.modelAvailable)$('modelOpt').hidden=false}).catch(()=>{})
