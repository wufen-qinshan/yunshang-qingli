(()=>{
 const $=id=>document.getElementById(id)
 const keys={journeys:'ql.journeys290',stamps:'qlStamps151',routes:'qingli69.web.routes',look:'qingli.look',trail:'ql.trail170',slots:'qingli.lookSlots65'}
 const names=['p29','p33','p22','p23']
 const sizes={role:2,face:4,mood:3,tone:5,hair:4,top:8,coat:14,pants:4,bag:7,hat:5,specs:3}
 const place=s=>typeof s==='string'&&/^p(0[0-9]|[12][0-9]|3[0-3])$/.test(s)
 const obj=x=>x!==null&&typeof x==='object'&&!Array.isArray(x)
 function assert(test){if(!test)throw Error('文件内容不符合青理存档格式，未写入。')}
 function look(x){
  if(x==null)return null
  assert(obj(x))
  const y={}
  for(const [key,size] of Object.entries(sizes)){
   const val=x[key]??0
   assert(Number.isInteger(val)&&val>=0&&val<size)
   y[key]=val
  }
  return y
 }
 function clean(x){
  assert(obj(x)&&x.format==='qingli-portable-1'&&obj(x.stamps)&&Array.isArray(x.routes)&&x.routes.length<=240)
  const stamps={},routes=[],seen=new Set()
  for(const [id,t] of Object.entries(x.stamps)){
   assert(place(id)&&Number.isSafeInteger(t)&&t>0&&t<=8640000000000000)
   stamps[id]=t
  }
  for(const row of x.routes){
   assert(obj(row)&&place(row.origin)&&place(row.destination)&&row.origin!==row.destination)
   const {origin,destination}=row,k=origin+destination
   if(!seen.has(k)){routes.push({origin,destination});seen.add(k)}
  }
  assert(routes.length<=120)
  const slots=x.slots??[null,null,null]
  assert(Array.isArray(slots)&&slots.length===3)
  const data={format:'qingli-portable-1',stamps,routes,journeys:window.journeys290.normalize(x.journeys??[]),look:look(x.look),slots:slots.map(look)}
  if(x.trail!=null){
   const {order,done,lite,at,via}=x.trail
   assert(Array.isArray(order)&&order.length===4&&order.every(id=>names.includes(id))&&new Set(order).size===4&&Number.isInteger(done)&&done>=0&&done<=3)
   data.trail={order,done,lite:!!lite}
   if(at>0&&Number.isFinite(at)&&at<1500&&done<3){
    data.trail.at=at
    if(typeof via==='string'&&/^[a-zA-Z0-9_-]{1,48}$/.test(via))data.trail.via=via
   }
  }
  return data
 }
 function local(){
  const data={format:'qingli-portable-1',stamps:{},routes:[]}
  for(const [k,id] of Object.entries(keys)){
   const value=localStorage.getItem(id)
   if(value)data[k]=JSON.parse(value)
  }
  return clean(data)
 }
 const note=$('archiveStatus')
 function summary(x){return Object.keys(x.stamps).length+' 枚印章，'+x.routes.length+' 条收藏，'+x.journeys.length+' 条行程，'+x.slots.filter(Boolean).length+' 套已保存穿搭'}
 $('archiveSave').onclick=()=>{
  try{
   const data=local(),link=document.createElement('a')
   link.href=URL.createObjectURL(new Blob([JSON.stringify(data,null,2)],{type:'application/json'}))
   link.download='青理存档-'+location.port+'-'+new Date().toISOString().slice(0,10)+'.json'
   link.click();setTimeout(()=>URL.revokeObjectURL(link.href),30000)
   note.textContent='已生成文件，包含 '+summary(data)
  }catch{note.textContent='当前浏览器存档不可读，原记录已保留。'}
 }
 if(!$('archiveLoad'))return
 let incoming=null,sequence=0
 const apply=$('archiveMerge')
 $('archivePick').onclick=()=>$('archiveLoad').click()
 $('archiveLoad').onchange=async e=>{
  const file=e.target.files[0],ticket=++sequence
  e.target.value='';incoming=null;apply.hidden=true
  if(!file)return
  try{
   assert(file.size<=80000)
   const data=clean(JSON.parse(await file.text()))
   if(ticket!==sequence)return
   incoming=data;note.textContent='待合并 '+summary(data)+'。保留本机已有角色、穿搭槽和路线进度。'
   apply.hidden=false
  }catch{if(ticket===sequence)note.textContent='文件无效，未修改任何本机记录。'}
 }
 apply.onclick=()=>{
  if(!incoming)return
  const saved=[]
  try{
   const current=local()
   const next=clean({...current,stamps:{...incoming.stamps,...current.stamps},
    routes:[...current.routes,...incoming.routes],journeys:[...current.journeys,...incoming.journeys],slots:current.slots.map((x,i)=>x||incoming.slots[i]),
    look:current.look||incoming.look,trail:current.trail||incoming.trail})
   for(const [name,id] of Object.entries(keys)){
    if(next[name]==null)continue
    const old=localStorage.getItem(id),encoded=JSON.stringify(next[name])
    if(old===encoded)continue
    localStorage.setItem(id,encoded)
    saved.push([id,old])
   }
   window.journeys290.refresh()
   incoming=null;apply.hidden=true
   note.textContent='已合并 '+summary(next)+'，刷新页面查看。'
   $('archiveRefresh').hidden=false
  }catch{
   let ok=true
   for(const [id,old] of saved.reverse())try{old===null?localStorage.removeItem(id):localStorage.setItem(id,old)}catch{ok=false}
   note.textContent=ok?'合并未完成，已保留原记录。':'存储异常，部分记录可能未能恢复。'
  }
 }
 $('archiveRefresh').onclick=()=>location.reload()
})()