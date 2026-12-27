import {loadCatalog,state,claim} from './progress67.js'
let items=[],busy=false
const q=new URLSearchParams(location.search),panel=document.createElement('aside')
panel.id='mission67Hud'
const title=document.createElement('a');title.textContent='任务中心';title.href='coach67.html#missions'
const check=document.createElement('button');check.type='button';check.textContent='模拟签到'
const note=document.createElement('span');note.setAttribute('role','status')
panel.append(title,check,note);document.body.append(panel)
function updateLink(){const id=window.campusLocation?.();title.href='coach67.html'+(id?'?current='+encodeURIComponent(id):'')+'#missions'}
function report(text){note.textContent=text;clearTimeout(report.timer);report.timer=setTimeout(()=>note.textContent='',5500)}
async function earn(m){
 if(busy||!m)return
 busy=true
 try{
  const before=await state(),after=await claim(m.id,m.kind)
  report(before.completed[m.id]!=null?'该任务已完成':'+'+m.points+' 积分 · '+m.name)
  panel.dataset.points=after.points;window.dispatchEvent(new CustomEvent('ql-mission67',{detail:after.points}))
 }catch(e){report(e.message)}finally{busy=false}
}
check.onclick=async()=>{
 updateLink();const id=window.campusLocation?.(),m=items.find(x=>x.kind==='visit'&&x.place===id)
 if(!m){report('当前附近没有签到任务');return}
 const near=window.campusNavigator?.preview?.(id),radius=m.radius||36
 if(!document.body.classList.contains('indoors')&&!(near&&near.meters<=radius)){
  const view=document.getElementById('view'),p=window.campusNavigator?.places?.find(x=>x.id===id),xy=view?.dataset.pos?.split(',').map(Number)
  if(!p||!xy||Math.hypot(xy[0]-p.x,xy[1]-p.y)*6237*.2/1650>radius){report('靠近任务地点后再签到');return}
 }
 await earn(m)
}
addEventListener('campus-task',e=>{
 if(document.body.classList.contains('indoors'))earn(items.find(x=>x.kind===e.detail))
})
loadCatalog().then(v=>{items=v;updateLink();return state()}).then(s=>panel.dataset.points=s.points).catch(()=>report('任务目录加载失败'))
addEventListener('game-ready',updateLink)
