import './gis76-core.js'
const GIS=globalThis.QingliGIS76
export const MINIMAP_GRID_SPAN=245
const deg=x=>(x%360+360)%360
export function modelReading77(x,y,heading,places=[]){
 if(!GIS.inside(x,y)||!Number.isFinite(heading))return null
 const p=GIS.point(x,y)
 const bearing=deg(Math.atan2(GIS.REF.unitsX*Math.sin(heading),GIS.REF.unitsY*Math.cos(heading))*180/Math.PI)
 const nearby=places.reduce((best,q)=>{
  if(!GIS.inside(q.x,q.y))return best
  const [e,n]=GIS.gridToProjected(q.x,q.y),meters=Math.hypot(p.easting-e,p.northing-n)
  return !best||meters<best.meters?{id:q.id,name:q.name,meters}:best
 },null)
 return {...p,bearing,nearby,extent:MINIMAP_GRID_SPAN*GIS.REF.unitsX}
}
export function gisLink77(reading){
 return 'gis76.html?'+new URLSearchParams({x:reading.x.toFixed(4),y:reading.y.toFixed(4),source:'roam77'})
}
export function coordinateText77(q){
 return '模型坐标（非 GPS / 非实测）\nEPSG:4543 E '+q.easting.toFixed(1)+' m, N '+q.northing.toFixed(1)+' m\nCGCS2000 经度 '+q.lon.toFixed(6)+'°, 纬度 '+q.lat.toFixed(6)+'°'
}
export function installGeo77(places){
 const $=id=>document.getElementById(id)
 const style=document.createElement('link');style.rel='stylesheet';style.href=new URL('./geo77.css',import.meta.url).href;document.head.append(style)
 const panel=document.createElement('section');panel.id='geo77';panel.hidden=true;panel.setAttribute('aria-label','三维模型坐标')
 panel.innerHTML='<div class="geo77-head"><b><i></i> 模型坐标</b><button type="button" id="geo77Close" title="隐藏坐标条" aria-label="隐藏坐标条">×</button></div><p class="geo77-meta" id="geo77Mode">EPSG:4543 / CGCS2000</p><div class="geo77-numbers" id="geo77Numbers"><span>E <b id="geo77E">—</b> m</span><span>N <b id="geo77N">—</b> m</span><span>经度 <b id="geo77Lon">—</b>°</span><span>纬度 <b id="geo77Lat">—</b>°</span></div><div class="geo77-bearing"><span id="geo77Heading">格网北</span><span class="geo77-span">小地图横幅 ≈185 m</span></div><p id="geo77Near"></p><p id="geo77Route" hidden></p><div class="geo77-actions"><button id="geo77Copy" type="button">复制坐标</button><a id="geo77GIS" target="_blank" rel="noopener" href="gis76.html">GIS 定位 ↗</a></div><p id="geo77Note">模拟模型位置，并非真实 GPS 或测绘精度。</p><p id="geo77CopyStatus" role="status" hidden></p><textarea id="geo77Manual" rows="4" readonly hidden aria-label="手动复制的模型坐标"></textarea>'
 document.body.append(panel)
 const toggle=document.createElement('button');toggle.type='button';toggle.id='geo77Toggle';toggle.textContent='坐标';toggle.title='三维模型坐标与 GIS 定位';toggle.setAttribute('aria-controls','geo77');toggle.setAttribute('aria-pressed','false')
 $('hud27')?.insertBefore(toggle,$('settings27'))
 const settings=$('prefs27')?.querySelector('.prefList'),settingRow=document.createElement('div');settingRow.className='yardOnly';settingRow.innerHTML='<span>GIS 坐标条</span><button type="button" id="geo77Settings" aria-controls="geo77" aria-pressed="false">显示</button>'
 const last=settings?.querySelector(':scope > p');if(settings)settings.insertBefore(settingRow,last||null)
 const menu=$('menu27')?.querySelector('.qGrid'),menuBtn=document.createElement('button')
 menuBtn.type='button';menuBtn.id='geo77Menu';menuBtn.innerHTML='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true"><circle cx="12" cy="12" r="7"/><path d="M12 2v5m0 10v5M2 12h5m10 0h5"/></svg><span>GIS 坐标</span>';menu?.append(menuBtn)
 let shown=false,latest=null,displayLast=-Infinity,modeLast='',cachedAt=-Infinity,reading=null
 try{shown=localStorage.getItem('qingli.geo77')==='1'}catch{}
 const status=(msg,manual=null)=>{const hint=$('geo77CopyStatus'),field=$('geo77Manual');hint.hidden=false;hint.textContent=msg;field.hidden=manual===null;if(manual!==null){field.value=manual;field.focus();field.select()}}
 function switchPanel(value){
  shown=value;cachedAt=-Infinity;toggle.setAttribute('aria-pressed',String(shown));const s=$('geo77Settings');if(s){s.setAttribute('aria-pressed',String(shown));s.textContent=shown?'隐藏':'显示'}
  panel.hidden=!shown||!latest||document.body.classList.contains('indoors')
  try{localStorage.setItem('qingli.geo77',shown?'1':'0')}catch{}
  if(shown)render(true)
 }
 toggle.onclick=()=>switchPanel(!shown)
 $('geo77Settings')?.addEventListener('click',()=>{$('prefs27').close();switchPanel(!shown)})
 menuBtn.onclick=()=>{$('menu27')?.close();switchPanel(true)}
 $('geo77Close').onclick=()=>switchPanel(false)
 $('geo77Copy').onclick=async()=>{
  if(!latest?.reading)return
  const text=coordinateText77(latest.reading)
  try{if(!navigator.clipboard?.writeText)throw Error('clipboard unavailable');await navigator.clipboard.writeText(text);status('已复制模型坐标')}
  catch{status('请选择并复制下面的坐标。',text)}
 }
 $('geo77GIS').addEventListener('click',e=>{if(!latest?.reading){e.preventDefault();return}e.currentTarget.href=gisLink77(latest.reading)})
 function set(id,value){const node=$(id);if(node.textContent!==value)node.textContent=value}
 function render(force=false){
  if(!shown||!latest||latest.inside||!latest.reading){panel.hidden=true;return}
  const q=latest.reading
  panel.hidden=false
  if(force||latest.now-displayLast>=200||latest.mode!==modeLast){
   displayLast=latest.now;modeLast=latest.mode
   const heading=Math.round(q.bearing)%360,dir=['北','东北','东','东南','南','西南','西','西北'][Math.round(heading/45)%8]
   set('geo77Mode',latest.mode+' · EPSG:4543 / CGCS2000')
   set('geo77E',q.easting.toFixed(1));set('geo77N',q.northing.toFixed(1))
   set('geo77Lon',q.lon.toFixed(6));set('geo77Lat',q.lat.toFixed(6))
   set('geo77Heading','格网朝向 '+dir+' '+heading+'°')
   set('geo77Near',q.nearby?'最近模型点：'+q.nearby.name+' · 直线 '+Math.round(q.nearby.meters)+' m':'附近模型点：—')
   const r=$('geo77Route');r.hidden=!latest.route
   if(latest.route)set('geo77Route','路线目标：'+latest.route.name+' · 计划剩余 '+Math.round(latest.route.remaining)+' m')
   $('geo77GIS').href=gisLink77(q)
   Object.assign(panel.dataset,{gridX:String(q.x),gridY:String(q.y),heading:q.bearing.toFixed(4),mode:latest.mode})
  }
 }
 switchPanel(shown)
 return {update({x,y,heading,mode,inside=false,route=null,now=performance.now()}){
  // Indoors use synthetic local coordinates; deliberately make no GIS claim.
  if(inside){latest=null;reading=null;cachedAt=-Infinity;panel.hidden=true;return}
  if(!shown){ // A first click computes from the most recent real frame.
   latest={x,y,heading,mode,inside,route,now,get reading(){return modelReading77(x,y,heading,places)}}
   return
  }
  // Convert at 5Hz rather than each render; keep the UI responsive on phones.
  if(!reading||now-cachedAt>=200||latest?.mode!==mode){
   reading=modelReading77(x,y,heading,places);cachedAt=now
  }
  latest={now,mode,inside,route,reading}
  render()
 }}
}
