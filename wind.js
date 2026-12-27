import {stories,record,link} from './story.js'
const $=id=>document.getElementById(id)
$('squad').onclick=()=>$('team').showModal()
$('manual').onclick=()=>$('guide').showModal()
function progress(){
 const done=stories.filter((_,i)=>record(i)).length
 $('chapters').textContent=done+' / '+stories.length+' 章'
 const stars=stories.reduce((sum,_,i)=>sum+(record(i)?.stars||0),0)
 if(stars)$('rank').textContent='★ '+stars+' / '+stories.length*3+'　'+(done>=3?'日轮金已解锁':'再完成 '+(3-done)+' 章解锁日轮金')
 $('episodes').innerHTML=stories.map((s,i)=>{
  const best=record(i)
  let endings=''
  if(s.fork)try{endings=' · '+['west','east'].filter(k=>localStorage.getItem('wind-ending-'+k)==='1').length+'/2 结局'}catch{}
  return '<a href="'+link(i)+'"><b>'+String(i+1).padStart(2,'0')+'　'+s.name+'</b><small>'+s.area+endings+'</small><em>'+(best?'★'.repeat(best.stars)+'　'+best.time.toFixed(1)+' s':'未完成')+'</em></a>'
 }).join('')
 let runs={}
 try{runs=JSON.parse(localStorage.getItem('ql-runs-27'))||{}}catch{}
 $('score').textContent=[0,1,2,3,4].filter(i=>Number.isFinite(runs[i]?.seconds)).length+' / 5 已签收'
}
$('story').onclick=()=>$('book').showModal()
addEventListener('pageshow',progress)
let ticket=0
$('studio').addEventListener('close',()=>ticket++)
$('garage').onclick=async()=>{
 const id=++ticket,dialog=$('studio'),body=dialog.querySelector('section')
 body.textContent='正在准备骑手和车辆…';dialog.showModal()
 try{
  const {studio}=await import('./studio.js')
  if(id===ticket&&dialog.open)studio(dialog)
 }catch(e){if(id===ticket)body.textContent='车库加载失败，请检查网络和 WebGL 支持后重试。';console.warn(e)}
}
