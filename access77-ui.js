(async()=>{'use strict'
const G=window.QingliGIS76,N=window.QingliNetwork77,D=window.Qingli69.core.campus,$=id=>document.getElementById(id),S='http://www.w3.org/2000/svg'
const svg=$('accessMap'),W=G.REF.grid[0],H=G.REF.grid[1],poi=new Map(D.places.map(p=>[p.id,p]))
let graph,result,view=[0,0,W,H],drag=null
const colors=['#1555ad','#168a87','#d08c2e']
const node=(tag,attrs={},label)=>{const e=document.createElementNS(S,tag);for(const [k,v] of Object.entries(attrs))e.setAttribute(k,String(v));if(label!==undefined)e.textContent=label;return e}
const text=(tag,v,cls)=>{const e=document.createElement(tag);e.textContent=v;if(cls)e.className=cls;return e}
const path=p=>p.map((x,i)=>(i?'L':'M')+x[0]+','+x[1]).join(' ')
const fmt=(v,d=1)=>Number(v).toLocaleString('zh-CN',{minimumFractionDigits:d,maximumFractionDigits:d})
for(const p of D.places)$('origin').add(new Option(p.name+' · '+p.cat,p.id))
for(const c of ['全部',...new Set(D.places.map(p=>p.cat))])$('category').add(new Option(c,c))
const params=new URLSearchParams(location.search),initial=params.get('from')||params.get('place')
$('origin').value=poi.has(initial)?initial:'p29'
function setView(x,y,w,h){view=[Math.max(0,Math.min(W-w,x)),Math.max(0,Math.min(H-h,y)),w,h];svg.setAttribute('viewBox',view.join(' '))}
function recenter(x,y,k=2){k=Math.max(1,Math.min(5,k));setView(x-W/(2*k),y-H/(2*k),W/k,H/k)}
$('resetMap').onclick=()=>setView(0,0,W,H)
$('zoomOrigin').onclick=()=>{if(result)recenter(...result.origin,2.2)}
svg.addEventListener('wheel',e=>{if(!e.ctrlKey)return;e.preventDefault();const p=new DOMPoint(e.clientX,e.clientY).matrixTransform(svg.getScreenCTM().inverse());recenter(p.x,p.y,W/view[2]*(e.deltaY<0?1.3:.77))},{passive:false})
svg.style.touchAction='none'
svg.addEventListener('pointerdown',e=>{if(e.target.dataset.id||e.button!==0)return;drag={id:e.pointerId,x:e.clientX,y:e.clientY,v:[...view]};svg.setPointerCapture(e.pointerId)})
svg.addEventListener('pointermove',e=>{if(!drag||drag.id!==e.pointerId)return;const c=svg.getScreenCTM();setView(drag.v[0]-(e.clientX-drag.x)/Math.abs(c.a),drag.v[1]-(e.clientY-drag.y)/Math.abs(c.d),drag.v[2],drag.v[3])})
svg.addEventListener('pointerup',()=>drag=null);svg.addEventListener('pointercancel',()=>drag=null)
function facilityCard(f,start){
 const p=poi.get(f.id);if(!p)return null
 const line=document.createElement('div');line.className='facility77';const l=document.createElement('div')
 l.append(text('strong',p.name),text('small',p.cat+' · '+(f.distanceM===null?'模型路网不可达':fmt(f.distanceM)+' m · '+fmt(f.minutes)+' 分钟')))
 if(f.distanceM!==null){const straight=G.projectedLength([result.origin,f.anchor]);l.append(text('small','端点直线 '+fmt(straight)+' m'+(straight>1?' · 绕行 '+fmt(f.distanceM/straight,2)+'×':'')));const e=text('em',f.minutes<=5?'5分钟内':f.minutes<=10?'10分钟内':f.minutes<=15?'15分钟内':'超过15分钟');l.append(e)}
 line.append(l)
 if(f.distanceM!==null){const a=text('a','查看路线 ↗');a.href='gis76.html?from='+encodeURIComponent(start)+'&to='+encodeURIComponent(f.id);line.append(a)}
 return line
}
function draw(){
 const start=$('origin').value,speed=Number($('speed').value),category=$('category').value
 result=N.analyze(graph,D,{start,speedMetresPerMinute:speed,thresholds:[5,10,15],category})
 const all=N.analyze(graph,D,{start,speedMetresPerMinute:speed,thresholds:[5,10,15],category:'全部'})
 const layer=$('bands');layer.replaceChildren()
 result.bands.forEach((b,i)=>{if(b.segments.length)layer.append(node('path',{d:b.segments.map(path).join(' '),fill:'none',stroke:'#fff','stroke-width':7,'stroke-linecap':'round','vector-effect':'non-scaling-stroke'}),node('path',{d:b.segments.map(path).join(' '),fill:'none',stroke:colors[i],'stroke-width':4.3,'stroke-linecap':'round','stroke-linejoin':'round','vector-effect':'non-scaling-stroke'}))})
 const cards=$('bandCards');cards.replaceChildren()
 result.bands.forEach((b,i)=>{const f=result.facilities.filter(f=>f.id!==start&&f.minutes!==null&&f.minutes<=b.minutes),c=document.createElement('article');c.append(text('small',b.minutes+'分钟可达'),text('b',f.length+' 处'),text('span','累计路段 '+fmt(b.cumulativeLengthM/1000,2)+' km'));c.style.borderTop='3px solid '+colors[i];cards.append(c)})
 const enabled=new Map(all.facilities.map(f=>[f.id,f])),pLayer=$('points');pLayer.replaceChildren()
 for(const p of D.places){const f=enabled.get(p.id),reachable=f&&f.minutes!==null&&f.minutes<=15;const a=graph.anchors[p.id]||[p.x,p.y]
 const c=node('circle',{cx:a[0],cy:a[1],r:10,class:'mapPoi77'+(reachable?' reachable':''),tabindex:0,role:'button','data-id':p.id,'aria-label':p.name+'设为起点'})
 const select=()=>{$('origin').value=p.id;draw()}
 c.addEventListener('click',select);c.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();select()}})
 pLayer.append(c,node('text',{x:a[0]+14,y:a[1]-12,class:'mapLabel77'},p.name))}
 const [x,y]=result.origin;$('originMark').replaceChildren(node('circle',{cx:x,cy:y,r:19,fill:'#e1a03d',stroke:'#fff','stroke-width':3}),node('text',{x,y:y+7,'text-anchor':'middle','font-size':23,fill:'#fff','font-weight':700},'起'))
 const fList=$('facilities');fList.replaceChildren()
 const candidates=result.facilities.filter(f=>f.id!==start)
 if(!candidates.length)fList.append(text('p','该类别没有其他校园设施。','micro'))
 for(const f of candidates.slice(0,10)){const c=facilityCard(f,start);if(c)fList.append(c)}
 if(candidates.length>10)fList.append(text('p','展示前10处；改变设施类别可进一步筛选。','micro'))
 $('status').textContent=poi.get(start).name+' · '+speed+' m/min · '+category+' · 路径按原模型道路连接计算'
 $('gotoGIS').href='gis76.html?from='+encodeURIComponent(start)+'&x='+x+'&y='+y+'&source=access77'
 $('export').disabled=false
}
$('origin').onchange=$('speed').onchange=$('category').onchange=()=>{try{draw()}catch(e){$('status').textContent=e.message}}
$('export').onclick=()=>{if(!result)return;const geo=N.toGeoJSON(result),blob=new Blob([JSON.stringify(geo,null,2)],{type:'application/geo+json'}),u=URL.createObjectURL(blob),a=document.createElement('a');a.href=u;a.download='qingli-access-'+$('origin').value+'-'+$('speed').value+'.geojson';document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(u),3000);$('exportNote').textContent='已生成 '+a.download+' · '+Math.round(blob.size/1024)+' KB'}
try{
 const r=await fetch('roads77.json');if(!r.ok)throw Error('路网读取失败')
 const raw=await r.json();graph=N.build(raw,D)
 const edges=graph.edges;const d=edges.map(e=>path(e.points)).join(' ')
 $('edgeBase').append(node('path',{d,fill:'none',stroke:'#f1f4f5','stroke-opacity':.8,'stroke-width':2.6,'vector-effect':'non-scaling-stroke'}))
 $('graphMeta').textContent=raw.length+' 条模型道路 · '+edges.length+' 条拓扑边 · 34 个设施锚点'
 draw()
}catch(e){$('status').textContent='分析未完成：'+e.message;$('graphMeta').textContent='路网加载失败';$('export').disabled=true;console.error(e)}
})();