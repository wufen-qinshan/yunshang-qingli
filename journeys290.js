// Explicit local saves contain ordered model ids only. A separate session copy provides the text fallback.
(()=>{
 const {core}=Qingli69,key='ql.journeys290',limit=16,$=id=>document.getElementById(id)
 const label=path=>path.map(id=>core.place(id).name).join(' → ')
 function normalize(rows){
  if(!Array.isArray(rows)||rows.length>limit*2)throw Error('行程列表无效')
  const map=new Map()
  for(const ids of rows){
   if(!Array.isArray(ids)||ids.length<2||ids.length>6||!ids.every((id,i)=>typeof id==='string'&&core.place(id)&&(!i||core.route(ids[i-1],id))))throw Error('地点不在本地路网中')
   map.set(ids.join('.'),ids.slice())
  }
  if(map.size>limit)throw Error('本地最多保留 16 条行程，请先整理后再合并。')
  return [...map.values()]
 }
 function read(){return normalize(JSON.parse(localStorage.getItem(key)??'[]'))}
 function save(rows){localStorage.setItem(key,JSON.stringify(normalize(rows)));refresh()}
 const box=$('journeys290'),list=$('saved290'),count=$('count290'),status=$('status290')
 function refresh(){
  list.replaceChildren()
  let rows
  try{rows=read()}catch{status.textContent='读取本机行程失败，未覆盖原记录。';return}
  count.textContent=rows.length+' / '+limit
  if(!rows.length)list.append(el('p','在助手的路线卡片里选择「保存行程」，下次可以直接打开。','muted'))
  for(const path of rows){
   const row=el('div',undefined,'journey290')
   const plan=planner250.plan(path)
   const open=btn('',()=>{box.open=false;ask('我的行程',plan)},'open290')
   open.append(el('b',label(path)),el('span',plan.meters+' 米 · '+plan.minutes+' 分钟 · '+plan.legs.length+' 段'))
   const remove=btn('移除',()=>{
    if(!confirm('移除这条本机行程？\n'+label(path)))return
    try{save(read().filter(v=>v.join('.')!==path.join('.')));status.textContent='已移除该行程。'}
    catch{status.textContent='移除失败，未能写入本机存储。'}
   },'mini')
   remove.setAttribute('aria-label','移除 '+label(path))
   row.append(open,remove);list.append(row)
  }
 }
 function button(path,tools){
  const b=btn('保存行程',()=>{
   try{
    const rows=read()
    if(rows.some(x=>x.join('.')===path.join('.')))b.textContent='行程已保存'
    else if(rows.length>=limit)b.textContent='已满 16 条，请先整理'
    else{save([path,...rows]);b.textContent='已保存到我的行程'}
   }catch{b.textContent='保存失败，请检查本机存储'}
  },'mini')
  tools.append(b)
 }
 function capture(a){
  if(!a?.href||a.hasAttribute('download'))return
  const u=new URL(a.href),s=u.searchParams
  if(u.origin!==location.origin||!u.pathname.endsWith('/explore.html')||s.get('tour')==='film')return
  const order=s.get('stops')?.split('.')||[s.get('from'),s.get('to')]
  try{
   normalize([order])
   const legs=order.slice(1).map((to,i)=>{
    const r=core.route(order[i],to)
    return [label([order[i],to])+' · '+r.meters+' 米',...r.steps.map(step=>step.road+'，向'+step.heading+'走 '+step.meters+' 米')]
   })
   sessionStorage.setItem('ql.directions290',JSON.stringify({stops:order.join('.'),legs}))
  }catch{}
 }
 document.addEventListener('click',e=>capture(e.target.closest('a')),true)
 window.journeys290={normalize,refresh,button,key}
 box.addEventListener('toggle',()=>{if(box.open)refresh()})
 addEventListener('storage',e=>{if(e.key===key)refresh()})
 addEventListener('pageshow',refresh)
 refresh()
})()
