// The day rolls over at midnight in Qinghai, including on a device abroad.
export function daily58({visit,venues,ping}){
 const $=s=>document.getElementById(s)
 const tasks=[['class','望远楼','进入智慧教室，完成 3 道随堂题','p15'],['book','智慧学术中心','在图书馆借一本书','p22'],['meal','丁香园','在学生食堂点餐并取餐','p12']]
 const tab=$('daily58'),panel=$('log58'),prize=$('gold58')
 const day=()=>new Date(Date.now()+28800000).toISOString().slice(0,10)
 let saved,local=true
 try{saved=JSON.parse(localStorage.getItem('campus-daily58'))}catch{}
 let unlocked=saved?.earned===true
 let stamps=new Set(saved?.date===day()&&Array.isArray(saved.log)?saved.log.filter(k=>tasks.some(t=>t[0]===k)):[])
 let today=day()
 function refresh(){
  if(today!==day()){stamps.clear();today=day()}
  prize.hidden=!unlocked
  tab.textContent='今日校园 · '+stamps.size+'/3'
  const note=panel.querySelector('p')
  note.textContent=today+'　'+(unlocked?'已解锁「祁连金」车漆':'完成三项，解锁「祁连金」车漆')+(local?'':' · 仅本次有效')
  panel.querySelector('section').replaceChildren()
  for(const [key,name,hint,id] of tasks){
   const b=document.createElement('button'),small=document.createElement('small')
   b.dataset.task=key;b.disabled=stamps.has(key)
   b.textContent=(b.disabled?'✓  ':'↗  ')+name
   small.textContent=b.disabled?'已完成':hint;b.append(small)
   b.onclick=()=>{panel.close();visit(venues.find(v=>v.id===id),true)}
   panel.querySelector('section').append(b)
  }
 }
 tab.onclick=()=>{refresh();panel.showModal()}
 addEventListener('campus-task',e=>{
  if(!document.body.classList.contains('indoors')||!tasks.some(t=>t[0]===e.detail))return
  refresh()
  if(stamps.has(e.detail))return
  stamps.add(e.detail)
  const earned=!unlocked&&stamps.size===3
  unlocked||=earned
  try{localStorage.setItem('campus-daily58',JSON.stringify({date:today,log:[...stamps],earned:unlocked}))}catch{local=false}
  refresh();ping(earned?'win':'tick')
  const s=$('stamp58')
  s.textContent=earned?'已解锁祁连金车漆 · 暂停换色':'今日校园 · 完成 '+stamps.size+' / 3'
  s.hidden=false;clearTimeout(s.timer);s.timer=setTimeout(()=>s.hidden=true,3200)
 })
 refresh()
 return refresh
}