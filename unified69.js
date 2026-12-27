const {core,map}=window.Qingli69,$=id=>document.getElementById(id),names=core.campus.places,ids=['home','nav','assistant','mine'];let tab=0,source='p29',target='p22',category='全部',ranked=false,iso=false,account=null,state=null,busy=false;const localKey='qingli69.web.routes';
const el=(tag,text,cls)=>{const e=document.createElement(tag);if(text!==undefined)e.textContent=text;if(cls)e.className=cls;return e};
const btn=(text,cb,cls='mini')=>{const b=el('button',text,cls);b.type='button';b.onclick=cb;return b};
const safeLocal=()=>{try{return JSON.parse(localStorage.getItem(localKey)||'[]').filter(x=>core.place(x.origin)&&core.place(x.destination))}catch{return []}};
async function request(action,data){if(action==="me"||action==="coach67-status")return {};throw Error("公网访客模式：服务暂未部署");const r=await fetch('/api/'+action,{method:data===undefined?'GET':'POST',headers:data===undefined?{}:{'Content-Type':'application/json'},body:data===undefined?undefined:JSON.stringify(data),cache:'no-store'});if(!r.ok)throw Error('服务请求失败 '+r.status);return r.json()}
function show(i){tab=i;ids.forEach((x,n)=>$(x).hidden=n!==i);document.querySelectorAll('[data-tab]').forEach(b=>{b.classList.toggle('active',Number(b.dataset.tab)===i);if(b.closest('nav'))b.setAttribute('aria-current',Number(b.dataset.tab)===i?'page':'false')});window.scrollTo({top:0,behavior:'instant'});if(i===1)renderRoute();if(i===3)refresh()}
document.querySelectorAll('[data-tab]').forEach(b=>b.onclick=()=>show(Number(b.dataset.tab)));
function optionList(node){names.forEach(p=>{const o=el('option',p.name);o.value=p.id;node.append(o)})}
['source','target','current'].forEach(x=>optionList($(x)));
function setRoute(a,b,open=true,keep=false){if(!core.place(a)||!core.place(b))return;if(!keep)reset250();source=a;target=b;$('map250').textContent='地图 · '+core.place(a).name+' → '+core.place(b).name;$('map250').disabled=a===b;$('source').value=source;$('target').value=target;$('current').value=source;renderPlaces();if(open)show(1);else renderRoute()}
$('source').onchange=e=>setRoute(e.target.value,target,false);$('target').onchange=e=>setRoute(source,e.target.value,false);$('current').onchange=e=>{setRoute(e.target.value,target,false)};
$('swap').onclick=()=>setRoute(target,source,false);$('iso').onclick=()=>{iso=!iso;renderRoute()};$('search').oninput=renderPlaces;$('rank').onclick=()=>{ranked=!ranked;$('rank').textContent=ranked?'恢复默认':'距离优先';renderPlaces()};
['全部','教学','生活','运动','服务','校门'].forEach(c=>$('categories').append(btn(c,()=>{category=c;renderPlaces()},'chip')));
function renderPlaces(){[...$('categories').children].forEach(b=>b.classList.toggle('active',b.textContent===category));let rows=core.search($('search').value).filter(p=>category==='全部'||p.cat===category).map(p=>({...p,distance:core.route(source,p.id)?.meters??null}));if(ranked)rows.sort((a,b)=>(a.distance??0)-(b.distance??0));$('count').textContent=rows.length+' 个地点';$('places').replaceChildren();if(!rows.length)$('places').append(el('p','没有匹配的地点，试试其他关键词。','empty'));rows.forEach(p=>{const row=el('button',undefined,'row'),label=el('span');label.append(el('b',p.name),el('small',p.distance===null?'当前起点':p.distance+' m · 模型步行'));row.append(el('span',p.cat,'placeIcon'),label,el('span','›','arrow'));row.onclick=()=>setRoute(source,p.id);$('places').append(row)})}
function renderRoute(){let r=core.route(source,target);$('mapTitle').textContent=iso?'立体建筑':'步行路线';$('iso').textContent=iso?'切换二维':'切换立体';const canvas=$('campusMap');window.route151(source,target,r,iso);const t=$('routeDetails');t.replaceChildren();t.append(el('h2',core.place(source).name+' → '+core.place(target).name,'routeTitle'));$('save').disabled=!r;$('accessRouteLink').href='access77.html?from='+source;$('gisRouteLink').href='gis76.html?from='+source+'&to='+target;$('worldLink').href='map106.html?from='+encodeURIComponent(source)+'&to='+encodeURIComponent(target);if(!r){$('fit151').onclick=()=>window.focus195(null);$('all151').onclick=()=>window.fullMap195();t.append(el('p','请选择两个不同的校园地点。'));return}t.append(el('p',r.meters+' m · 约 '+r.minutes+' 分钟','metric'));const hint=el('p','选择一步，在图上查看这段路。','muted')
 hint.setAttribute('role','status');t.append(hint)
 const link=$('walk151'),base=link.href
 let selected=-1
 function clearStep(){
  selected=-1;link.href=base;link.textContent='三维带路 →'
  hint.textContent='选择一步，在图上查看这段路。'
  t.querySelectorAll('.step195').forEach(x=>x.setAttribute('aria-pressed','false'))
  window.focus195(null)
 }
 link.textContent='三维带路 →'
 for(const [i,step] of r.steps.entries()){
  const row=el('button',undefined,'row step195')
  row.type='button';row.setAttribute('aria-pressed','false')
  row.append(el('span',(i+1)+' · '+step.road),el('small','向'+step.heading+' '+step.meters+' 米'))
  row.onclick=()=>{
   if(selected===i){clearStep();return}
   selected=i
   t.querySelectorAll('.step195').forEach(x=>x.setAttribute('aria-pressed',String(x===row)))
   window.focus195(step)
   const u=new URL(base)
   u.searchParams.set('at',step.offset);u.searchParams.set('section',step.start+'-'+step.end)
   u.searchParams.set('edge',r.shape.split(';').slice(step.start,step.end+1).join(';'))
   link.href=u.href;link.textContent='从第 '+(i+1)+' 步带路 →'
   hint.textContent=step.road+'，向'+step.heading+'走约 '+step.meters+' 米。橙色线段为当前所选路线。'
   if(matchMedia('(max-width:760px)').matches)canvas.scrollIntoView({block:'start',behavior:matchMedia('(prefers-reduced-motion:reduce)').matches?'instant':'smooth'})
  }
  t.append(row)
 }
 $('fit151').onclick=clearStep
 $('all151').onclick=()=>{clearStep();window.fullMap195()}
}
$('save').onclick=async()=>{if(!core.route(source,target))return;try{if(account?.email){await request('save',{origin:source,destination:target});$('routeNote').textContent='已同步到账号收藏';return}}catch{}let list=safeLocal().filter(x=>x.origin!==source||x.destination!==target);list.unshift({origin:source,destination:target});if(list.length>120){$('routeNote').textContent='收藏已满，请先移除其他路线。';return}try{localStorage.setItem(localKey,JSON.stringify(list))}catch{$('routeNote').textContent='本机存储不可用，未保存这条路线。';return}$('routeNote').textContent='已保存本地收藏'};
const planner250=window.createTrip250(core)
let context151=null,cycle151=0,pending250=null,undo250=[]
const snapshot250=()=>({source,target,prior:context151?.path.slice()})
function remember250(path){
 if(context151&&context151.path.join('.')!==path.join('.')){
  undo250.push(snapshot250());if(undo250.length>10)undo250.shift()
 }
 context151={path:path.slice()}
 $('current').value=path[0]
 $('undo250').hidden=!undo250.length
 $('active250').textContent=path.map(x=>core.place(x).name).join(' → ')
}
function reset250(){
 context151=null;pending250=null;undo250=[]
 cycle151++;busy=false
 $('active250').textContent='';$('undo250').hidden=true
 $('messages').querySelectorAll('[data-loading]').forEach(x=>x.remove())
}
function setAnswer250(card,q,result,mode){
 card.removeAttribute('data-loading')
 card.replaceChildren(el('div',mode,'kicker'),el('h2',q))
 if(result.origin)setRoute(result.origin,target,false)
 if(result.rows){
  pending250=result
  card.append(el('p',result.answer))
  const list=el('div',undefined,'choices250')
  result.rows.forEach(({id,meters},i)=>list.append(btn((i+1)+' · '+core.place(id).name+'　'+meters+' 米',()=>choose250(result,i),'outline')))
  card.append(list)
  return
 }
 if(result.path){
  remember250(result.path)
  window.tripView250({card,trip:result,core,el,btn,
   map:(leg,n)=>{
    cycle151++;busy=false;pending250=null
    $('messages').querySelectorAll('[data-loading]').forEach(x=>x.remove())
    remember250(result.path);setRoute(leg.from,leg.to,true,true);$('current').value=result.path[0]
    if(n!=null)$('routeDetails').querySelectorAll('.step195')[n]?.click()
   },
   reverse:path=>ask('返程怎么走',planner250.plan(path))
  })
  return
 }
 card.append(el('p',result.answer))
 for(const c of (result.citations||[]).filter(Boolean))card.append(el('div',c.title+' · '+(c.source||''),'citation'))
 if(result.end&&result.end.id!=='p33'){
  const a=el('a','进入'+result.end.name,'outline');a.href='explore.html?place='+result.end.id+'&inside=1';card.append(a)
 }
 const leg=core.resolveAction(result.action,source)
 if(leg&&core.route(leg.from,leg.to))card.append(btn('查看路线',()=>ask('查看路线',planner250.plan([leg.from,leg.to])),'primary'))
}
function choose250(p,i){
 const row=p.rows[i]
 if(!row)return
 const label=core.place(row.id).name
 return ask(p.question+' · '+label,planner250.solve(p.question,p.state,[...p.choices,row.id]))
}
async function ask(q,forced){
 q=q.trim();if(!q||busy)return
 $('question').value=''
 if(!forced&&/^(撤销|撤回|恢复上次|上一步)$/.test(q)&&undo250.length){$('undo250').click();return}
 if(!forced&&pending250){
  const match=q.match(/^(?:选|就选)?第?([1-9一二三四五六七八九])(?:个|处|项)?$/)
  const i=match?(Number(match[1])||'零一二三四五六七八九'.indexOf(match[1]))-1:pending250.rows.findIndex(r=>[core.place(r.id).name,...core.place(r.id).aliases].includes(q))
  if(i>=0&&i<pending250.rows.length)return choose250(pending250,i)
  if(match)forced=pending250
 }
 pending250=null
 const cycle=++cycle151;busy=true
 const card=el('article',undefined,'card');card.dataset.loading='1'
 card.append(el('h2',q),el('p','正在查找地点和路线…'));$('messages').prepend(card)
 if(matchMedia('(max-width:660px)').matches){$('question').blur();$('ask').scrollIntoView({block:'start'})}
 while($('messages').childElementCount>12)$('messages').lastElementChild.remove()
 try{
  if(!forced&&/短片|宣传片|沿着镜头|同款路线/.test(q)&&/走|路线|游|逛|打卡|带路/.test(q)){
   let state
   try{state=JSON.parse(localStorage.getItem('ql.trail170')||'{}')}catch{}
   const ids=['p29','p33','p22','p23']
   const path=Array.isArray(state?.order)&&state.order.length===4&&new Set(state.order).size===4&&state.order.every(x=>ids.includes(x))?state.order:ids
   forced=planner250.plan(path)
   setAnswer250(card,'沿着镜头走',forced,'短片同款路线')
   const link=el('a','查看路线与进度 →','outline');link.href='trail170.html';card.append(link)
   return
  }
  const state=snapshot250()
  if(state.prior)state.source=state.prior[0]
  let result=forced||planner250.solve(q,state),mode='校园路线'
  if(!result){
   try{result=await request('coach67',{question:q,current:state.source,useModel:$('model151')?.checked===true});mode='校园知识库'}
   catch{result=core.offline(q,state.source);mode='离线知识库'}
  }
  if(cycle!==cycle151)return
  setAnswer250(card,q,result,mode)
 }catch(error){card.removeAttribute('data-loading');card.replaceChildren(el('p','暂时查不到，试着输入起点和终点的完整名称。'));console.error(error)}
 finally{if(cycle===cycle151)busy=false}
}
$('undo250').onclick=()=>{
 if(!undo250.length||busy)return
 const prev=undo250.pop(),older=undo250.slice()
 setRoute(prev.source,prev.target,false)
 if(prev.prior)ask('已恢复上一条行程',planner250.plan(prev.prior))
 undo250=older;$('undo250').hidden=!older.length
}
$('map250').onclick=()=>ask('地图所选路线',planner250.plan([source,target]))
$('clear151').onclick=()=>{reset250();$('current').value=source;$('messages').replaceChildren()}
request('coach67-status').then(d=>{if(d.modelAvailable){
 const label=el('label','启用已配置的模型辅助回答知识问题 '),input=el('input');input.type='checkbox';input.id='model151';label.append(input);$('assistantStatus').after(label)
}}).catch(()=>{})
$('ask').onsubmit=e=>{e.preventDefault();ask($('question').value)};$('examples').onclick=e=>{if(e.target.dataset.question)ask(e.target.dataset.question)};
async function refresh(){try{account=await request('me');if(account.email){state=await request('mission67');$('status').textContent='在线 · 账号已连接';$('mineStatus').textContent='在线 · 账号已连接';$('email').textContent=account.email}else{state=await import('./progress67.js').then(m=>m.state()).catch(()=>null);$('status').textContent='本机存档';$('mineStatus').textContent='离线导览';$('email').textContent='本机进度保存在浏览器。可在青理同行单独登录、收藏路线和约伴。'}}catch{account=null;state=null;$('status').textContent='离线导览';$('mineStatus').textContent='离线导览';$('email').textContent='服务器暂不可用，离线路线仍可使用'}renderMine()}
function renderMine(){const done=Object.keys(state?.completed||{}).length;$('points').textContent=state?.points||0;$('level').textContent='Lv.'+(state?.level||1);$('done').textContent=done+' / 6';$('progress').value=done;$('missions').replaceChildren();for(const m of core.missionRows(state)){let row=el('button',undefined,'row'),label=el('span');label.append(el('b',m.name+' · '+m.points+'分'),el('small',m.placeName+' · '+(m.done?'已完成':m.locked?'待解锁':'可探索')));row.append(label,el('span','›','arrow'));row.onclick=()=>setRoute(source,m.place);$('missions').append(row)}renderSaved('saved',account?.saved||[],true);renderSaved('localSaved',safeLocal(),false)}
function renderSaved(id,items,online){const node=$(id);node.replaceChildren();if(!items.length)node.append(el('p','暂无收藏路线','empty'));for(const x of items){const a=core.place(x.origin),b=core.place(x.destination);if(!a||!b)continue;const row=el('div',undefined,'row');row.append(btn(a.name+' → '+b.name,()=>setRoute(a.id,b.id),'outline'),btn('移除',async()=>{try{if(online)await request('remove',{origin:a.id,destination:b.id});else localStorage.setItem(localKey,JSON.stringify(safeLocal().filter(v=>v.origin!==a.id||v.destination!==b.id)));refresh()}catch{$('accountNote').textContent='操作失败，请稍后重试'}},'mini danger'));node.append(row)}}
$('refresh').onclick=refresh;const query151=new URLSearchParams(location.search)
setRoute(core.place(query151.get('from'))?.id||source,core.place(query151.get('to'))?.id||target,false)
show(query151.has('mine')?3:query151.has('to')?1:query151.has('ask')?2:0);refresh()


window.showTrip300=(a,b)=>{
 if(!core.route(a,b))return
 setRoute(a,b,false)
 show(2);ask('从'+core.place(a).name+'走到'+core.place(b).name,planner250.plan([a,b]))
 $('messages').firstElementChild?.scrollIntoView({block:'nearest'})
}
