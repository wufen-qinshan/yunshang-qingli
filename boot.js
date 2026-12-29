// Start the scenery transfer alongside the ES module graph. Do not fetch it for direct room links.
const saving=new URLSearchParams(location.search).get('save')==='1'
const map=document.getElementById('map')
const panel=document.getElementById(map?'status':'loading')
const caption=panel.querySelector('strong'),bar=panel.querySelector('progress'),hint=panel.querySelector('small')
const retry=panel.querySelector('button')
const other=document.createElement('a'),alt=new URL(location.href)
alt.searchParams.set('save',saving?'0':'1')
other.href=alt.href;other.textContent=saving?'换完整资源':'省流重试'
other.hidden=true;retry.before(other)
function showRecovery(){
 other.hidden=false
 if(!map&&window.directions290?.())hint.textContent='可以换画质重试，或先按下面的文字路线走。'
 if(!map&&new URLSearchParams(location.search).get('tour')==='film'){
  const back=panel.querySelector('a')
  back.href='trail170.html';back.textContent='回路书'
 }
}
let started=0,lastActive=0,stopped=false,watch
function update(label,value){
 if(panel.hidden||stopped)return
 caption.textContent=label
 if(value!=null)bar.value=Math.max(bar.value,value)
}
function fallback(error){
 stopped=true;clearInterval(watch)
 if(panel.hidden)panel.hidden=false
 caption.textContent=error?.type==='webglcontextlost'?'三维画面已中断':navigator.onLine===false?'网络已断开':'暂时无法打开三维校园'
 hint.textContent=error?.message?.includes('HTTP ')?'场景文件暂不可用，可重试或返回地图。':navigator.onLine===false?'联网后再试，或先返回地图。':'可以重新加载，或先查看轻量地图。'
 if(panel.querySelector('#leg180')||new URLSearchParams(location.search).get('tour')==='film')hint.textContent='可以换画质再试，或先按路书步行。'
 bar.hidden=true
 retry.hidden=false;showRecovery()
}
function monitor(){
 clearInterval(watch)
 if(panel.hidden||stopped)return
 started=lastActive=Date.now();stopped=false;bar.value=.04;bar.hidden=false
 hint.textContent=saving?'省流模式 · 使用轻量地面，保留建筑和路线':'先显示道路和建筑，树木和高清地面随后补齐'
 retry.hidden=true;other.hidden=true;panel.querySelector('#leg180')?.remove()
 watch=setInterval(()=>{
  if(panel.hidden){clearInterval(watch);return}
  const elapsed=Math.round((Date.now()-started)/1000)
  if(elapsed>=4&&navigator.onLine!==false){
   hint.textContent='已等待 '+elapsed+' 秒，可继续等待、换画质或先看轻量地图。'
   retry.hidden=false;showRecovery()
  }
  if(Date.now()-lastActive>=30000)fallback()
 },500)
}
window.campusLoading={update,active(){lastActive=Date.now()}}
panel.querySelector('button').onclick=()=>location.reload()
addEventListener('offline',()=>{
 if(panel.hidden)return
 hint.textContent='网络已断开，恢复后可重新加载。'
 retry.hidden=false;showRecovery()
})
addEventListener('online',()=>{
 if(panel.hidden)return
 retry.hidden=false;showRecovery()
 hint.textContent='网络已恢复，若画面没有出现，请点重新加载。'
})
if(saving)panel.querySelector('a').href='pocket.html'+location.search
else panel.querySelector('a').href='lite.html'+location.search
new MutationObserver(monitor).observe(panel,{attributes:true,attributeFilter:['hidden']})
monitor()
// Start independent route data while the renderer modules and the rig arrive.
if(!map){
 const early=new Map(['places.json','terrain.json'].map(file=>[file,fetch(file).then(r=>r.ok?r.json():null).catch(()=>null)]))
 window.campusLoading.take=file=>{const task=early.get(file);early.delete(file);return task}
}
const direct=!map&&new URLSearchParams(location.search).get('inside')==='1'
if(direct)update('正在准备房间',.18)
else import('./model.js').then(m=>m.preloadOutdoor()).catch(()=>{})
;(map||document.getElementById('view')).addEventListener('webglcontextlost',fallback)
import(map?'./app.js':'./explore.js?v=300d').then(m=>m.ready).catch(fallback)
