(()=>{'use strict'

const G=window.QingliGIS76,D=window.Qingli69.core.campus,$=id=>document.getElementById(id),S='http://www.w3.org/2000/svg'

const atlas=$('atlas'),W=G.REF.grid[0],H=G.REF.grid[1],places=new Map(D.places.map(p=>[p.id,p]))

let current=null,mode='query',vertices=[],route=null,view=[0,0,W,H],pointer=null

function make(tag,attrs={},label){const e=document.createElementNS(S,tag);Object.entries(attrs).forEach(([k,v])=>e.setAttribute(k,String(v)));if(label!==undefined)e.textContent=label;return e}

const pathFor=points=>points.map((p,i)=>(i?'L':'M')+p[0]+','+p[1]).join(' ')

const fmt=(v,d=2)=>Number(v).toLocaleString('zh-CN',{minimumFractionDigits:d,maximumFractionDigits:d,useGrouping:false})

const label=(p)=>p.name+' · '+p.cat

for(const id of ['poi','from','to'])for(const p of D.places){const o=new Option(label(p),p.id);$(id).add(o)}

const params=new URLSearchParams(location.search)

$('from').value=places.has(params.get('from'))?params.get('from'):'p29'

$('to').value=places.has(params.get('to'))?params.get('to'):'p22'

$('poi').value=$('from').value

const segments=new Map()

for(const r of Object.values(D.routes)){

 const pts=G.parseShape(r.shape)

 for(let i=1;i<pts.length;i++){const a=pts[i-1],b=pts[i],k=[a.join(','),b.join(',')].sort().join('|');if(!segments.has(k))segments.set(k,[a,b])}

}

$('networkLayer').append(make('path',{d:[...segments.values()].map(pathFor).join(' '),fill:'none',stroke:'#eaf2f4','stroke-opacity':.86,'stroke-width':3.2,'stroke-linecap':'round','stroke-linejoin':'round','vector-effect':'non-scaling-stroke'}))

for(const p of D.places){

 const c=make('circle',{cx:p.x,cy:p.y,r:11,class:'poi','data-poi':p.id,tabindex:'0',role:'button','aria-label':p.name})

 c.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();selectPOI(p.id)}})

 $('poiLayer').append(c,make('text',{x:p.x+16,y:p.y-14,class:'poiText quiet'},p.name))

}

function pointSelect(x,y,name='图上查询点'){

 current=G.point(x,y);$('pointName').textContent=name

 $('easting').textContent=fmt(current.easting,3);$('northing').textContent=fmt(current.northing,3)

 $('lon').textContent=fmt(current.lon,7);$('lat').textContent=fmt(current.lat,7)

 $('coordNote').textContent='模型图幅内 · 坐标源为原始航片地理参考（非测量控制点）'

 const r=make('circle',{cx:x,cy:y,r:16,fill:'none',stroke:'#f1a62e','stroke-width':3,'vector-effect':'non-scaling-stroke'})

 const d=make('circle',{cx:x,cy:y,r:4,fill:'#f1a62e'})

 $('markerLayer').replaceChildren(r,d)

 syncFields()

}

function selectPOI(id){const p=places.get(id);if(!p)return;$('poi').value=id;pointSelect(p.x,p.y,p.name)}

function syncFields(){

 if(!current)return

 const projected=$('format').value==='projected'

 $('coordA').value=projected?current.easting.toFixed(3):current.lon.toFixed(7)

 $('coordB').value=projected?current.northing.toFixed(3):current.lat.toFixed(7)

}

$('poi').onchange=()=>selectPOI($('poi').value);$('format').onchange=syncFields

$('convert').onclick=()=>{try{

 const sa=$('coordA').value.trim(),sb=$('coordB').value.trim();if(!sa||!sb)throw Error('请输入两个坐标')

 const a=Number(sa),b=Number(sb);if(!Number.isFinite(a)||!Number.isFinite(b))throw Error('坐标必须为有效数字')

 const e=$('format').value==='projected'?[a,b]:G.fromGeographic(a,b)

 const xy=G.projectedToGrid(...e);pointSelect(...xy,'坐标反查点');centerAt(...xy,Math.max(1.8,W/view[2]))

 }catch(e){$('coordNote').textContent=e.message}}

function renderRoute(){

 const from=$('from').value,to=$('to').value
 $('accessLink').href='access77.html?from='+encodeURIComponent(from)

 try{

 route=G.routeInfo(D,from,to);const p=route.points

 const layer=$('routeLayer');layer.replaceChildren(make('path',{d:pathFor(p),fill:'none',stroke:'#fff','stroke-width':8,'stroke-linejoin':'round','stroke-linecap':'round','vector-effect':'non-scaling-stroke'}),make('path',{d:pathFor(p),fill:'none',stroke:'#1765c1','stroke-width':4.4,'stroke-linejoin':'round','stroke-linecap':'round','vector-effect':'non-scaling-stroke'}))

 for(const [label,xy,color] of [['A',p[0],'#174f95'],['B',p.at(-1),'#b66b1e']]){layer.append(make('circle',{cx:xy[0],cy:xy[1],r:18,fill:color,stroke:'#fff','stroke-width':3}),make('text',{x:xy[0],y:xy[1]+7,'text-anchor':'middle',fill:'#fff','font-size':22,'font-weight':700},label))}

 $('routeLength').textContent=fmt(route.length,2)+' m'

 $('routeDetails').textContent='原路线 '+route.r.meters+' m · 端点直距 '+fmt(route.straight,2)+' m · '+p.length+' 个节点'

 $('routeNote').textContent='蓝色线为模型道路；A/B 是路径实际端点，不必与建筑中心完全重合。平面长度不含坡度。'

 }catch(e){route=null;$('routeLayer').replaceChildren();$('routeLength').textContent='—';$('routeDetails').textContent='';$('routeNote').textContent=e.message}

 for(const id of ['exportRoute','csvRoute','zoomRoute'])$(id).disabled=!route

}

$('from').onchange=$('to').onchange=renderRoute

$('swap').onclick=()=>{const a=$('from').value;$('from').value=$('to').value;$('to').value=a;renderRoute()}

function renderMeasure(){

 const m=G.measure(vertices,mode==='area'?'area':'line'),g=$('measureLayer');g.replaceChildren()

 const area=mode==='area'&&vertices.length>=3

 if(area)g.append(make('polygon',{points:vertices.map(p=>p.join(',')).join(' '),fill:m.valid?'#f5ae3a':'#df5454','fill-opacity':.22,stroke:m.valid?'#b66b1e':'#c33','stroke-width':2.5,'vector-effect':'non-scaling-stroke'}))

 if(vertices.length>=2)g.append(make('path',{d:pathFor(vertices),fill:'none',stroke:'#d17a12','stroke-width':3,'stroke-dasharray':'6 3','vector-effect':'non-scaling-stroke'}))

 vertices.forEach((p,i)=>{g.append(make('circle',{cx:p[0],cy:p[1],r:9,fill:'#de861c',stroke:'#fff','stroke-width':2}),make('text',{x:p[0]+12,y:p[1]-10,'font-size':18,fill:'#a15a11','paint-order':'stroke',stroke:'#fff','stroke-width':3},String(i+1)))})

 $('measureHint').textContent=mode==='query'?'点击选取坐标，或切换测距/测面。':mode==='line'?'依次点击地图添加折线顶点（最多256个）':'依次点击地图圈定区域（至少3个，不可自交）'

 $('measureValue').textContent=mode==='query'?'尚未测量':mode==='line'?vertices.length+' 点 · '+fmt(m.length)+' m':vertices.length<3?vertices.length+' 点 · 等待闭合':m.valid?fmt(m.area)+' m² · 周长 '+fmt(m.perimeter)+' m':'区域自交、重复或面积为零'

 $('undo').disabled=!vertices.length

 $('exportMeasure').disabled=!(mode==='line'&&vertices.length>=2&&m.length>.001||mode==='area'&&m.valid)

}

function setMode(next){if(next!==mode){mode=next;vertices=[]}$('poiLayer').style.pointerEvents=mode==='query'?'auto':'none';document.querySelectorAll('[data-mode]').forEach(b=>{b.classList.toggle('selected',b.dataset.mode===mode);b.setAttribute('aria-pressed',String(b.dataset.mode===mode))});renderMeasure()}

document.querySelectorAll('[data-mode]').forEach(b=>b.onclick=()=>setMode(b.dataset.mode))

$('clear').onclick=()=>{vertices=[];renderMeasure()};$('undo').onclick=()=>{vertices.pop();renderMeasure()}

function addPoint(x,y,id){

 if(!G.inside(x,y))return

 if(mode==='query'){id?selectPOI(id):pointSelect(x,y);return}

 if(vertices.length>=256)return

 if(id){const p=places.get(id);x=p.x;y=p.y}

 const q=vertices.at(-1);if(q&&Math.hypot(q[0]-x,q[1]-y)<.02)return

 vertices.push([x,y]);renderMeasure()

}

function xy(e){const p=new DOMPoint(e.clientX,e.clientY);return p.matrixTransform(atlas.getScreenCTM().inverse())}

function setView(x,y,w,h){view=[Math.max(0,Math.min(W-w,x)),Math.max(0,Math.min(H-h,y)),w,h];atlas.setAttribute('viewBox',view.join(' '));scale()}

function centerAt(x,y,zoom){zoom=Math.max(1,Math.min(5,zoom));const w=W/zoom,h=H/zoom;setView(x-w/2,y-h/2,w,h)}

function scale(){const m=atlas.getScreenCTM();if(!m)return;const metres=[100,50,25,10].find(v=>v/G.REF.unitsX*Math.abs(m.a)<=140)||10;$('scaleBar').style.width=(metres/G.REF.unitsX*Math.abs(m.a))+'px';$('scaleLabel').textContent=metres+' m'}

$('zoomIn').onclick=()=>centerAt(view[0]+view[2]/2,view[1]+view[3]/2,W/view[2]*1.5)

$('zoomOut').onclick=()=>centerAt(view[0]+view[2]/2,view[1]+view[3]/2,W/view[2]/1.5)

$('zoomReset').onclick=()=>setView(0,0,W,H)

$('zoomRoute').onclick=()=>{if(!route)return;const xs=route.points.map(p=>p[0]),ys=route.points.map(p=>p[1]),x0=Math.min(...xs),x1=Math.max(...xs),y0=Math.min(...ys),y1=Math.max(...ys);centerAt((x0+x1)/2,(y0+y1)/2,Math.min(W/(x1-x0+130),H/(y1-y0+130)))}

atlas.addEventListener('pointerdown',e=>{if(e.button!==0)return;const p=xy(e);pointer={id:e.pointerId,startX:e.clientX,startY:e.clientY,start:p,v:[...view],moved:false,poi:e.target.dataset.poi};atlas.setPointerCapture(e.pointerId)})

atlas.addEventListener('pointermove',e=>{if(!pointer||pointer.id!==e.pointerId)return;const dx=e.clientX-pointer.startX,dy=e.clientY-pointer.startY;if(Math.hypot(dx,dy)>5)pointer.moved=true;if(pointer.moved&&mode==='query'){const m=atlas.getScreenCTM();setView(pointer.v[0]-dx/Math.abs(m.a),pointer.v[1]-dy/Math.abs(m.d),pointer.v[2],pointer.v[3])}})

atlas.addEventListener('pointerup',e=>{if(!pointer||pointer.id!==e.pointerId)return;const old=pointer;pointer=null;if(!old.moved)addPoint(old.start.x,old.start.y,old.poi)})

atlas.addEventListener('pointercancel',()=>{pointer=null})

for(const [toggle,layer] of [['roadToggle','networkLayer'],['poiToggle','poiLayer'],['gridToggle','gridLayer']])$(toggle).onchange=()=>{$(layer).style.display=$(toggle).checked?'':'none'}

window.addEventListener('resize',scale)

function download(name,value,mime){const data=new Blob([typeof value==='string'?value:JSON.stringify(value,null,2)],{type:mime}),u=URL.createObjectURL(data),a=document.createElement('a');a.href=u;a.download=name;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(u),3000);$('exportNote').textContent='已生成 '+name+' · '+Math.round(data.size/1024)+' KB'}

const geo=(n,d)=>download(n+'.geojson',d,'application/geo+json')

$('exportRoute').onclick=()=>{if(route)geo('qingli-route-'+route.a.id+'-'+route.b.id,G.collection([G.routeFeature(D,route.a.id,route.b.id)]))}

$('exportPoi').onclick=()=>geo('qingli-34-poi',G.pois(D))

$('exportNetwork').onclick=()=>geo('qingli-1122-directed-routes',G.routes(D))

$('exportMeasure').onclick=()=>{try{geo('qingli-'+mode+'-measurement',G.collection([G.measurementFeature(vertices,mode)]))}catch(e){$('exportNote').textContent=e.message}}

$('csvPoi').onclick=()=>download('qingli-poi-epsg4543.csv',G.pointsCSV(D),'text/csv;charset=utf-8')

$('csvRoute').onclick=()=>{if(route)download('qingli-route-'+route.a.id+'-'+route.b.id+'-epsg4543.csv',G.routeCSV(D,route.a.id,route.b.id),'text/csv;charset=utf-8')}

selectPOI($('poi').value);renderRoute();renderMeasure();scale();const gx=params.get('x'),gy=params.get('y');if(gx!==null&&gy!==null&&gx.trim()&&gy.trim()&&G.inside(Number(gx),Number(gy))){pointSelect(Number(gx),Number(gy),params.get('source')==='roam77'?'三维漫游模拟坐标':params.get('source')==='access77'?'路网分析起点':'格网坐标查询点');centerAt(Number(gx),Number(gy),2)}

})();