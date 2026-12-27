/* A URL override never changes the preference stored for this browser. */
(()=>{
 const key='ql.bandwidth180'
 const mode=()=>{
  try{const m=localStorage.getItem(key);if(['auto','lite','full'].includes(m))return m}catch{}
  return 'auto'
 }
 const automatic=()=>!!navigator.connection?.saveData||['slow-2g','2g','3g'].includes(navigator.connection?.effectiveType)
 function low(){
  const choice=mode()
  return choice==='lite'||(choice==='auto'&&automatic())
 }
 function set(m){
  try{localStorage.setItem(key,m);return true}catch{return false}
 }
 const url=new URL(location.href),params=url.searchParams
 if(/\/(explore|map)\.html$/.test(url.pathname)&&!params.has('save')&&!params.has('hd')&&low()){
  params.set('save','1')
  try{history.replaceState(history.state,'',url)}catch{}
 }
 const cache=new Map()
 function load(file){
  if(!cache.has(file))cache.set(file,fetch(file).then(r=>{if(!r.ok)throw Error(r.status);return r.json()}).catch(e=>{cache.delete(file);throw e}))
  return cache.get(file)
 }
 function chosen(){try{return localStorage.getItem(key)!=null}catch{return false}}
 window.net180={mode,low,set,load,chosen}
 addEventListener('DOMContentLoaded',()=>{
  const select=document.querySelector('#bandwidth180')
  if(!select)return
  const enter=document.querySelector('.welcomeActions .enter')
  function sync(){
   select.value=mode()
   const active=low()
   enter.href='explore.html?place=p29'+(active?'&save=1':'')
   document.querySelector('#netHint180').textContent=(active?'省流 · 首次漫游约 1.8 MB':'完整 · 首次漫游约 4.5 MB')+'，不含短片'
  }
  select.onchange=()=>{
   if(set(select.value))sync()
   else document.querySelector('#netHint180').textContent='无法保存偏好，可用菜单直接进入省流漫游。'
  }
  sync();addEventListener('pageshow',sync);addEventListener('storage',sync)
  navigator.connection?.addEventListener?.('change',sync)
 })
})()
