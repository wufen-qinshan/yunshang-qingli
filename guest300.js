import {state} from './progress67.js'
const list=document.getElementById('items'),status=document.getElementById('status')
const add=(parent,tag,text)=>{const e=document.createElement(tag);e.textContent=text;parent.append(e);return e}
const link=(p,text,url)=>{add(p,'a',text).href=url}
const action=(p,text,fn)=>{const b=add(p,'button',text);b.onclick=fn}
const page=document.body.dataset.page
async function openGuest(){
 if(page==='mobile68'){
  const box=add(list,'section',''),url=new URL('visit.html',location.href).href
  const field=add(box,'input','');field.readOnly=true;field.value=url;field.setAttribute('aria-label','校园链接')
  action(box,'复制链接',async()=>{try{await navigator.clipboard.writeText(url);status.textContent='链接已复制'}catch{field.select();status.textContent='请复制选中的链接'}})
  if(navigator.share)action(box,'分享',async()=>{try{await navigator.share({title:'云上青理',url})}catch{}})
  link(box,'打开校园',url);return
 }
 const places=await fetch('places.json').then(r=>r.json()),find=id=>places.find(p=>p.id===id)
 if(page==='events'){
  const s=await state()
  status.textContent=Object.keys(s.completed).length+' / '+s.catalog.length+' 已完成 · '+s.points+' 积分'
  for(const m of s.catalog){
   const row=add(list,'section',''),locked=m.before.filter(id=>s.completed[id]==null)
   add(row,'strong',m.name+' · '+m.points+' 分')
   add(row,'p',m.description+' · '+find(m.place).name)
   if(s.completed[m.id]!=null)add(row,'span','已完成')
   else if(locked.length)add(row,'p','先完成 '+locked.map(id=>s.catalog.find(q=>q.id===id).name).join('、'))
   else link(row,'前往任务 →','explore.html?place='+m.place+(m.kind==='visit'?'':'&inside=1')+'&quest='+m.id)
  }
  return
 }
 const key='qingli.v300.places',query=new URLSearchParams(location.search)
 let saved=[]
 try{saved=JSON.parse(localStorage.getItem(key)||'[]').filter(id=>find(id))}catch{}
 function store(next){
  try{localStorage.setItem(key,JSON.stringify(next));saved=next;render()}
  catch{status.textContent='保存失败，请检查浏览器存储权限。'}
 }
 function render(){
  list.replaceChildren()
  const selection=find(query.get('place'))
  if(selection&&!saved.includes(selection.id)){
   const row=add(list,'section','')
   add(row,'strong',selection.name+'　')
   action(row,'加入收藏',()=>store([selection.id,...saved]))
  }
  status.textContent='已收藏 '+saved.length+' 个地点'
  for(const id of saved){
   const p=find(id),row=add(list,'section','')
   add(row,'strong',p.name);add(row,'p',p.desc)
   link(row,'查看地图','map.html?place='+id);link(row,'进入漫游','explore.html?place='+id)
   action(row,'移除',()=>store(saved.filter(x=>x!==id)))
  }
  if(!saved.length)link(list,'去地图选择地点 →','map.html')
 }
 render()
}
openGuest().catch(()=>{status.textContent='数据暂时无法读取，请刷新重试。'})
