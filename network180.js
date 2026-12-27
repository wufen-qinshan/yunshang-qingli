/* A URL override never changes the preference stored for this browser. */
(()=>{
 const key='ql.bandwidth180'
 const mode=()=>{
  try{const m=localStorage.getItem(key);if(['auto','lite','full'].includes(m))return m}catch{}
  return 'auto'
 }
 const mobile=()=>matchMedia('(max-width:720px)').matches||!!navigator.userAgentData?.mobile;
 const automatic=()=>{const c=navigator.connection;return !!(c?.saveData||/^(?:slow-2g|2g|3g)$/.test(c?.effectiveType||''))}
 function low(){
  const choice=mode()
  return choice==='lite'||(choice==='auto'&&automatic())
 }
 function set(m){
  try{localStorage.setItem(key,m);return true}catch{return false}
 }
 const url=new URL(location.href),params=url.searchParams
 if(/\/(explore|map)(?:\.html)?$/.test(url.pathname)&&!params.has('save')&&!params.has('hd')&&low()){
  params.set('save','1')
  try{history.replaceState(history.state,'',url)}catch{}
 }
 const cache=new Map()
 function load(file){
  if(!cache.has(file))cache.set(file,fetch(file).then(r=>{if(!r.ok)throw Error(r.status);return r.json()}).catch(e=>{cache.delete(file);throw e}))
  return cache.get(file)
 }
 function chosen(){try{return localStorage.getItem(key)!=null}catch{return false}}
 function filmQuality(){
  if(mode()==='full')return '720'
  const c=navigator.connection
  if(low())return c?.saveData||/2g$/.test(c?.effectiveType||'')?'144':'240'
  return (c?.downlink>=6 || (!mobile()&&!c?.downlink))?'720':'360'
 }
 window.net180={mode,low,set,load,chosen,mobile,filmQuality}
 addEventListener('DOMContentLoaded',()=>{
  const select=document.querySelector('#bandwidth180')
  if(!select)return
  const enter=document.querySelector('.welcomeActions .enter')
  function sync(){
   select.value=mode()
   const active=low()
   const overview=mobile()
   enter.href=(overview?'map.html':'explore.html')+'?place=p29'+(active?'&save=1':'')
   if(enter.firstChild?.nodeType===3)enter.firstChild.nodeValue=overview?'三维校园总览 ':'进入校园 '
   document.querySelector('#netHint180').textContent=(active?'省流 · 基础纹理':'完整 · 高清地表与建筑')+'，短片点击后加载'
  }
  select.onchange=()=>{
   if(set(select.value))sync()
   else document.querySelector('#netHint180').textContent='无法保存偏好，可用菜单直接进入省流漫游。'
  }
  sync();addEventListener('pageshow',sync);addEventListener('storage',sync)
  navigator.connection?.addEventListener?.('change',sync)
  matchMedia('(max-width:720px)').addEventListener?.('change',sync)
 })
})()
