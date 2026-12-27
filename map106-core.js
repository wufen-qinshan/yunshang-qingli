/* Exact shortest route on graph split at projected road positions. No GPS. */
(function(root,factory){if(typeof module==='object'&&module.exports)module.exports=factory(require('./gis76-core.js'),require('./network77.js'));else root.QingliMap106=factory(root.QingliGIS76,root.QingliNetwork77)})(typeof globalThis==='object'?globalThis:this,function(G,N){
'use strict';
const EPS=1e-8,lerp=(a,b,t)=>[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t],clamp=(v,a,b)=>Math.min(b,Math.max(a,v)),len=(a,b)=>G.projectedLength([a,b]);
function snap(graph,point,blocked=[]){
 if(!Array.isArray(point)||point.length!==2||!G.inside(...point))throw Error('选点不在模型图幅内');
 const q=G.gridToProjected(...point),off=new Set(blocked);let best=null;
 for(const [i,e] of graph.edges.entries()){
  if(off.has(i))continue;
  const a=G.gridToProjected(...e.points[0]),b=G.gridToProjected(...e.points[1]),u=b.map((x,j)=>x-a[j]),d=u[0]**2+u[1]**2;
  const t=clamp(((q[0]-a[0])*u[0]+(q[1]-a[1])*u[1])/d,0,1),p=lerp(...e.points,t),gap=len(point,p);
  if(!best||gap<best.gap-EPS)best={edge:i,t,point:p,raw:[...point],gap};
 }
 if(!best)throw Error('没有可用路段');
 return best;
}
function route(graph,rawA,rawB,options={}){
 const blocked=new Set(options.blocked||[]),speed=options.speed??72,maxGap=options.maxGap??120;
 if(!Number.isFinite(speed)||speed<=0||!Number.isFinite(maxGap)||maxGap<0||[...blocked].some(i=>!Number.isInteger(i)||i<0||i>=graph.edges.length))throw Error('路线参数无效');
 const a=snap(graph,rawA,[...blocked]),b=snap(graph,rawB,[...blocked]);if(a.gap>maxGap+EPS||b.gap>maxGap+EPS)throw Error('选点距可用路网超过 '+maxGap+' 米，请靠近道路重新选择。');
 const nodes=graph.nodes.map(p=>p.slice()),adj=nodes.map(()=>[]),idxA=nodes.length,idxB=idxA+1;nodes.push(a.point,b.point);adj.push([],[]);
 function add(u,v,lengthM){if(u===v)return;adj[u].push({to:v,lengthM});adj[v].push({to:u,lengthM});}
 for(const [i,e] of graph.edges.entries()){
  if(blocked.has(i))continue;
  const split=[[0,e.a],[1,e.b]];if(a.edge===i)split.push([a.t,idxA]);if(b.edge===i)split.push([b.t,idxB]);split.sort((p,q)=>p[0]-q[0]||p[1]-q[1]);
  for(let j=1;j<split.length;j++)add(split[j-1][1],split[j][1],e.lengthM*(split[j][0]-split[j-1][0]));
 }
 const tree=N.shortestPaths({nodes,adj},idxA),distanceM=tree.dist[idxB];if(!Number.isFinite(distanceM))throw Error('当前路网中两点不连通，请取消部分模拟封路或改选两点。');
 const path=N.pathTo({nodes},tree,idxB).filter((p,i,all)=>!i||len(p,all[i-1])>EPS);
 const directM=len(a.point,b.point),rawDirectM=len(rawA,rawB);
 return {from:a,to:b,path,distanceM,directM,rawDirectM,detour:directM>EPS?distanceM/directM:null,minutes:distanceM/speed,blocked:[...blocked],speed};
}
function progress(path,fraction){
 if(!path.length||!Number.isFinite(fraction))throw Error('无效路线进度');const total=G.projectedLength(path),distance=clamp(fraction,0,1)*total;
 let remaining=distance;for(let i=1;i<path.length;i++){const d=len(path[i-1],path[i]);if(remaining<=d+EPS)return {point:lerp(path[i-1],path[i],d>EPS?clamp(remaining/d,0,1):0),distance,total};remaining-=d;}
 return {point:path.at(-1),distance,total};
}
function projectedCSV(result){
 let rows=[['role','index','easting_EPSG4543_m','northing_EPSG4543_m','distance_from_route_start_m']];
 function row(role,i,p,m){const [e,n]=G.gridToProjected(...p);rows.push([role,i,e.toFixed(3),n.toFixed(3),m===null?'':m.toFixed(3)]);}
 row('raw_from',0,result.from.raw,null);row('raw_to',0,result.to.raw,null);let d=0;
 result.path.forEach((p,i)=>{if(i)d+=len(result.path[i-1],p);row('route',i+1,p,d);});return rows.map(r=>r.join(',')).join('\r\n')+'\r\n';
}
return {snap,route,progress,projectedCSV};
});