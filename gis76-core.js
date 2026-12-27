/* Campus coordinates and measurements; no location service or external API. */
(function(root,factory){if(typeof module==='object'&&module.exports)module.exports=factory();else root.QingliGIS76=factory()})(typeof globalThis==='object'?globalThis:this,function(){
'use strict';
const REF=Object.freeze({"epsg":4543,"raster":[6237,5748],"grid":[1650,1521],"e0":475707.04144567606,"n0":4069202.323485743,"pixelX":0.20000000000000373,"pixelY":0.2000000000000162,"unitsX":0.7560000000000141,"unitsY":0.7558185404339863})
const A=6378137,F=1/298.257222101,E2=F*(2-F),EP2=E2/(1-E2),RAD=Math.PI/180,DEG=1/RAD,CM=102*RAD
const isNum=x=>typeof x==='number'&&Number.isFinite(x)
const check=(v,msg)=>{if(!v)throw new Error(msg)}
function meridian(p){return A*((1-E2/4-3*E2**2/64-5*E2**3/256)*p-(3*E2/8+3*E2**2/32+45*E2**3/1024)*Math.sin(2*p)+(15*E2**2/256+45*E2**3/1024)*Math.sin(4*p)-35*E2**3/3072*Math.sin(6*p))}
function gridToProjected(x,y){check(isNum(x)&&isNum(y),'无效模型坐标');return [REF.e0+x*REF.unitsX,REF.n0-y*REF.unitsY]}
function projectedToGrid(e,n){check(isNum(e)&&isNum(n),'无效投影坐标');return [(e-REF.e0)/REF.unitsX,(REF.n0-n)/REF.unitsY]}
function inside(x,y){return isNum(x)&&isNum(y)&&x>=0&&x<=REF.grid[0]&&y>=0&&y<=REF.grid[1]}
function toGeographic(e,n){
 check(isNum(e)&&isNum(n)&&e>=300000&&e<=700000&&n>=2000000&&n<=5000000,'坐标超出中央经线102°投影适用范围')
 const mu=n/(A*(1-E2/4-3*E2**2/64-5*E2**3/256)),f=(1-Math.sqrt(1-E2))/(1+Math.sqrt(1-E2))
 const p=mu+(3*f/2-27*f**3/32)*Math.sin(2*mu)+(21*f**2/16-55*f**4/32)*Math.sin(4*mu)+151*f**3/96*Math.sin(6*mu)+1097*f**4/512*Math.sin(8*mu)
 const N=A/Math.sqrt(1-E2*Math.sin(p)**2),R=A*(1-E2)/(1-E2*Math.sin(p)**2)**1.5,T=Math.tan(p)**2,C=EP2*Math.cos(p)**2,D=(e-500000)/N
 const lat=p-(N*Math.tan(p)/R)*(D**2/2-(5+3*T+10*C-4*C*C-9*EP2)*D**4/24+(61+90*T+298*C+45*T*T-252*EP2-3*C*C)*D**6/720)
 const lon=CM+(D-(1+2*T+C)*D**3/6+(5-2*C+28*T-3*C*C+8*EP2+24*T*T)*D**5/120)/Math.cos(p)
 return [lon*DEG,lat*DEG]
}
function fromGeographic(lon,lat){
 check(isNum(lon)&&isNum(lat)&&lon>=100.5&&lon<=103.5&&lat>=21&&lat<=43,'经纬度超出中央经线102°适用范围')
 const p=lat*RAD,l=lon*RAD,N=A/Math.sqrt(1-E2*Math.sin(p)**2),T=Math.tan(p)**2,C=EP2*Math.cos(p)**2,d=(l-CM)*Math.cos(p)
 return [500000+N*(d+(1-T+C)*d**3/6+(5-18*T+T*T+72*C-58*EP2)*d**5/120),meridian(p)+N*Math.tan(p)*(d*d/2+(5-T+9*C+4*C*C)*d**4/24+(61-58*T+T*T+600*C-330*EP2)*d**6/720)]
}
function point(x,y){check(inside(x,y),'坐标不在校园图幅内');const [easting,northing]=gridToProjected(x,y),[lon,lat]=toGeographic(easting,northing);return {x,y,easting,northing,lon,lat}}
function parseShape(shape){check(typeof shape==='string'&&shape.length>0,'无路线几何');const points=shape.split(';').map(s=>{const a=s.split(',');check(a.length===2&&a.every(x=>x.trim()!==''),'线路节点无效');return a.map(Number)});check(points.length>=2&&points.every(p=>inside(...p)),'线路节点超出图幅');return points}
function projectedLength(points){let sum=0;for(let i=1;i<points.length;i++){const a=gridToProjected(...points[i-1]),b=gridToProjected(...points[i]);sum+=Math.hypot(b[0]-a[0],b[1]-a[1])}return sum}
function signedArea(points){if(points.length<3)return 0;const first=gridToProjected(...points[0]),a=points.map(p=>gridToProjected(...p).map((n,i)=>n-first[i]));return a.reduce((s,p,i)=>{const q=a[(i+1)%a.length];return s+p[0]*q[1]-q[0]*p[1]},0)/2}
const orient=(a,b,c)=>(b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0])
function on(a,b,p){return Math.abs(orient(a,b,p))<1e-7&&p[0]>=Math.min(a[0],b[0])-1e-7&&p[0]<=Math.max(a[0],b[0])+1e-7&&p[1]>=Math.min(a[1],b[1])-1e-7&&p[1]<=Math.max(a[1],b[1])+1e-7}
function intersect(a,b,c,d){const v=orient(a,b,c),w=orient(a,b,d),r=orient(c,d,a),s=orient(c,d,b);return (v*w<0&&r*s<0)||on(a,b,c)||on(a,b,d)||on(c,d,a)||on(c,d,b)}
function validPolygon(points){
 if(points.length<3||points.length>256||!points.every(p=>inside(...p))||Math.abs(signedArea(points))<.001)return false
 const n=points.length
 for(let i=0;i<n;i++){const a=points[(i+n-1)%n],b=points[i],c=points[(i+1)%n];if(Math.abs(orient(a,b,c))<1e-7&&(a[0]-b[0])*(c[0]-b[0])+(a[1]-b[1])*(c[1]-b[1])>0)return false}
 for(let i=0;i<n;i++)for(let j=i+1;j<n;j++)if(Math.hypot(points[i][0]-points[j][0],points[i][1]-points[j][1])<1e-6)return false
 for(let i=0;i<n;i++)for(let j=i+1;j<n;j++){if(j===i+1||(i===0&&j===n-1))continue;if(intersect(points[i],points[(i+1)%n],points[j],points[(j+1)%n]))return false}
 return true
}
function measure(points,kind='line'){check(Array.isArray(points)&&points.length<=256&&points.every(p=>inside(...p)),'测量节点无效');const length=projectedLength(points),valid=kind!=='area'||validPolygon(points);return {count:points.length,length,valid,area:kind==='area'&&valid?Math.abs(signedArea(points)):null,perimeter:kind==='area'&&valid?projectedLength([...points,points[0]]):null}}
const round=(x,d=2)=>Number(x.toFixed(d))
const position=p=>{const q=point(...p);return [round(q.lon,7),round(q.lat,7)]}
function props(extra={}){return {...extra,source_crs:'EPSG:4543',source:'campus-model georeferenced raster',geo_datum:'WGS84 approximate from CGCS2000; no local datum shift',accuracy:'model estimate; not survey control'}}
function collection(features){return {type:'FeatureCollection',features}}
function routeInfo(data,from,to){check(from!==to,'起点和终点不能相同');const a=data.places.find(p=>p.id===from),b=data.places.find(p=>p.id===to),r=data.routes[from+'-'+to];check(a&&b&&r,'路线不存在');const points=parseShape(r.shape),length=projectedLength(points);return {a,b,r,points,length,straight:projectedLength([points[0],points.at(-1)]),poiStraight:projectedLength([[a.x,a.y],[b.x,b.y]])}}
function routeFeature(data,from,to){const q=routeInfo(data,from,to);return {type:'Feature',id:from+'-'+to,geometry:{type:'LineString',coordinates:q.points.map(position)},properties:props({from,to,from_name:q.a.name,to_name:q.b.name,model_m:q.r.meters,measured_m:round(q.length),straight_m:round(q.straight),vertices:q.points.length})}}
function pois(data){return collection(data.places.map(p=>{const q=point(p.x,p.y);return {type:'Feature',id:p.id,geometry:{type:'Point',coordinates:position([p.x,p.y])},properties:props({id:p.id,name:p.name,category:p.cat,easting_m:round(q.easting,3),northing_m:round(q.northing,3)})}}))}
function routes(data){return collection(Object.keys(data.routes).sort().map(key=>{const [a,b]=key.split('-');return routeFeature(data,a,b)}))}
function measurementFeature(points,kind){const m=measure(points,kind);check(kind==='line'?points.length>=2&&m.length>.001:m.valid,'至少两点测距，面积须由三个以上不自交的不同点组成');let geometry
 if(kind==='area'){const p=signedArea(points)>0?[...points]:[...points].reverse(),pos=p.map(position);geometry={type:'Polygon',coordinates:[[...pos,pos[0]]]}}else geometry={type:'LineString',coordinates:points.map(position)}
 return {type:'Feature',geometry,properties:props({kind,length_m:round(kind==='area'?m.perimeter:m.length),area_m2:m.area===null?null:round(m.area),vertex_count:m.count})}}
function csv(rows){return '\uFEFF'+rows.map(r=>r.map(x=>{let s=String(x??'');return '"'+s.replaceAll('"','""')+'"'}).join(',')).join('\r\n')+'\r\n'}
function pointsCSV(data){return csv([['id','name','category','easting_EPSG4543_m','northing_EPSG4543_m','lon_CGCS2000_deg','lat_CGCS2000_deg'],...data.places.map(p=>{const q=point(p.x,p.y);return [p.id,p.name,p.cat,q.easting.toFixed(3),q.northing.toFixed(3),q.lon.toFixed(7),q.lat.toFixed(7)]})])}
function routeCSV(data,a,b){const q=routeInfo(data,a,b);return csv([['route','vertex','easting_EPSG4543_m','northing_EPSG4543_m','lon_CGCS2000_deg','lat_CGCS2000_deg'],...q.points.map((p,i)=>{const z=point(...p);return [a+'-'+b,i+1,z.easting.toFixed(3),z.northing.toFixed(3),z.lon.toFixed(7),z.lat.toFixed(7)]})])}
return {REF,gridToProjected,projectedToGrid,toGeographic,fromGeographic,inside,point,parseShape,projectedLength,signedArea,validPolygon,measure,collection,routeInfo,routeFeature,pois,routes,measurementFeature,pointsCSV,routeCSV}
});
