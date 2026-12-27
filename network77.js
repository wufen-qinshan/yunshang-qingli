/* Modelled campus pedestrian network; estimated accessibility only, no new survey or traffic data. */
(function(root,factory){
  if(typeof module==='object'&&module.exports){let gis;try{gis=require('./gis76-core.js')}catch(e){if(e.code!=='MODULE_NOT_FOUND')throw e;gis=require('../v76/gis76-core.js')}module.exports=factory(gis)}
  else root.QingliNetwork77=factory(root.QingliGIS76);
})(typeof globalThis==='object'?globalThis:this,function(G){
'use strict';
if(!G)throw Error('GIS76 coordinate module required');
const EPS=1e-9,check=(ok,msg)=>{if(!ok)throw Error(msg)},key=p=>p.join(','),same=(a,b)=>a[0]===b[0]&&a[1]===b[1];
const xy=(s)=>{const p=s.split(',').map(Number);check(p.length===2&&G.inside(...p),'Invalid model road point');return p};
function build(roadsData,campusData){
  check(Array.isArray(roadsData)&&roadsData.length&&Array.isArray(campusData.places)&&campusData.routes,'Invalid model road data');
  const nodes=[],edges=[],adj=[],ids=new Map(),edgeIds=new Set(),anchors=Object.create(null),placeIds=new Set();
  function node(p){if(!ids.has(key(p))){ids.set(key(p),nodes.length);nodes.push(p);adj.push([])}return ids.get(key(p))}
  for(const road of roadsData){
    check(Array.isArray(road)&&road.length===2&&typeof road[1]==='string','Invalid road geometry');
    const ps=road[1].trim().split(/\s+/).map(xy);check(ps.length>=2,'Invalid road vertices');
    for(let i=1;i<ps.length;i++){
      const p=ps[i-1],q=ps[i],a=node(p),b=node(q);if(a===b)continue;
      const k=Math.min(a,b)+'|'+Math.max(a,b);if(edgeIds.has(k))continue;
      const lengthM=G.projectedLength([p,q]);check(Number.isFinite(lengthM)&&lengthM>0,'Invalid road weight');
      edgeIds.add(k);edges.push({a,b,lengthM,points:[p,q]});adj[a].push({to:b,lengthM});adj[b].push({to:a,lengthM});
    }
  }
  for(const p of campusData.places){check(typeof p.id==='string'&&!placeIds.has(p.id),'Invalid POI ID');placeIds.add(p.id)}
  function anchor(id,p){
    check(placeIds.has(id)&&ids.has(key(p)),'POI entrance must be a road vertex');
    check(!anchors[id]||same(anchors[id],p),'Inconsistent POI entrance');anchors[id]=p;
  }
  for(const [k,r] of Object.entries(campusData.routes)){
    const idsPair=k.split('-'),ps=G.parseShape(r.shape);check(idsPair.length===2,'Invalid route key');
    anchor(idsPair[0],ps[0]);anchor(idsPair[1],ps.at(-1));
    for(let i=1;i<ps.length;i++){
      const a=ids.get(key(ps[i-1])),b=ids.get(key(ps[i]));
      check(a!==undefined&&b!==undefined&&(a===b||edgeIds.has(Math.min(a,b)+'|'+Math.max(a,b))),'Stored route is outside model network');
    }
  }
  for(const p of campusData.places){if(p.anchor!==undefined)anchor(p.id,p.anchor);check(anchors[p.id],'Missing route entrance for POI '+p.id)}
  return {nodes,edges,adj,anchors,anchorNodes:Object.fromEntries(Object.entries(anchors).map(([id,p])=>[id,ids.get(key(p))]))};
}
function shortestPaths(graph,start){
  check(Number.isInteger(start)&&start>=0&&start<graph.nodes.length,'Invalid start node');
  const n=graph.nodes.length,dist=Array(n).fill(Infinity),prev=Array(n).fill(-1),used=Array(n).fill(false);dist[start]=0;
  // Dense implementation is deterministic and comfortably fits the 194-node campus model.
  for(let k=0;k<n;k++){
    let v=-1;for(let i=0;i<n;i++)if(!used[i]&&(v<0||dist[i]<dist[v]))v=i;
    if(v<0||!Number.isFinite(dist[v]))break;used[v]=true;
    for(const edge of graph.adj[v]){const d=dist[v]+edge.lengthM;if(d<dist[edge.to]-EPS){dist[edge.to]=d;prev[edge.to]=v}}
  }
  return {dist,prev};
}
function pathTo(graph,tree,node){if(!Number.isFinite(tree.dist[node]))return [];const p=[];for(let i=node;i!==-1;i=tree.prev[i])p.push(graph.nodes[i]);return p.reverse()}
const clamp=(x,lo,hi)=>Math.min(hi,Math.max(lo,x));
function reachableIntervals(lengthM,dA,dB,budget){
  const a=clamp(budget-dA,0,lengthM),b=lengthM-clamp(budget-dB,0,lengthM);
  if(a<=EPS&&b>=lengthM-EPS)return [];
  if(a>=b-EPS)return [[0,lengthM]];
  const out=[];if(a>EPS)out.push([0,a]);if(b<lengthM-EPS)out.push([b,lengthM]);return out;
}
function subtract(full,prior){
  let pieces=full;for(const [c,d] of prior){const next=[];for(const [a,b] of pieces){if(c>=b-EPS||d<=a+EPS){next.push([a,b]);continue}if(c>a+EPS)next.push([a,Math.min(b,c)]);if(d<b-EPS)next.push([Math.max(a,d),b])}pieces=next}return pieces;
}
const mix=(a,b,t)=>[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t];
function analyze(graph,campusData,options={}){
  const start=options.start,category=options.category??'',speed=options.speedMetresPerMinute??72,thresholds=options.thresholds??[5,10,15];
  check(Object.hasOwn(graph.anchorNodes,start),'Unknown origin POI');
  check(typeof speed==='number'&&Number.isFinite(speed)&&speed>0,'Invalid walking speed');
  check(Array.isArray(thresholds)&&thresholds.length>0&&thresholds.length<=20&&thresholds.every((t,i)=>Number.isFinite(t)&&t>0&&(i===0||thresholds[i-1]<t)&&Number.isFinite(t*speed)),'Invalid time bands');
  const tree=shortestPaths(graph,graph.anchorNodes[start]);
  const accepts=p=>category===''||category==='all'||category==='*'||category==='全部'||p.cat===category;
  const facilities=campusData.places.filter(p=>p.id!==start&&accepts(p)).map(p=>{
    const anchor=graph.anchors[p.id],n=graph.anchorNodes[p.id],distance=tree.dist[n];
    const distanceM=Number.isFinite(distance)?distance:null;
    return {id:p.id,name:p.name,category:p.cat,distanceM,minutes:distanceM===null?null:distanceM/speed,anchor,path:pathTo(graph,tree,n)};
  }).sort((a,b)=>(a.distanceM??Infinity)-(b.distanceM??Infinity)||String(a.id).localeCompare(String(b.id)));
  let previous=0,cumulativeLengthM=0;
  const bands=thresholds.map(minutes=>{
    const segments=[];let lengthM=0;
    for(const edge of graph.edges){
      const {a,b,lengthM:L,points:[p,q]}=edge;
      const full=reachableIntervals(L,tree.dist[a],tree.dist[b],minutes*speed),prior=reachableIntervals(L,tree.dist[a],tree.dist[b],previous*speed);
      for(const [s,t] of subtract(full,prior)){if(t-s<=EPS)continue;segments.push([mix(p,q,s/L),mix(p,q,t/L)]);lengthM+=t-s}
    }
    cumulativeLengthM+=lengthM;
    const band={fromMinutes:previous,minutes,lengthM,cumulativeLengthM,segments,count:segments.length};previous=minutes;return band;
  });
  return {start,origin:graph.anchors[start],speedMetresPerMinute:speed,thresholds:[...thresholds],category,facilities,bands,source:'campus model pedestrian network; estimated, not surveyed',nodeCount:graph.nodes.length,edgeCount:graph.edges.length};
}
function toGeoJSON(result){
  const features=[];const round=x=>Number(x.toFixed(7));
  for(const band of result.bands)for(let i=0;i<band.segments.length;i++){
    const seg=band.segments[i],coordinates=seg.map(p=>{const q=G.point(...p);return [round(q.lon),round(q.lat)]});
    if(same(...coordinates))continue; // avoid degenerate tiny lines after output quantization
    features.push({type:'Feature',id:band.minutes+'-'+i,geometry:{type:'LineString',coordinates},properties:{origin_id:result.start,from_minutes:band.fromMinutes,to_minutes:band.minutes,length_m:Number(G.projectedLength(seg).toFixed(3)),walking_m_per_min:result.speedMetresPerMinute,source_crs:'EPSG:4543',geo_datum:'WGS84 approximate from CGCS2000; no local datum shift',source:'campus model pedestrian network',accuracy:'simulated speed and road access; not survey control or real-time accessibility',coverage:'line intervals only; no area or polygon coverage'}});
  }
  return {type:'FeatureCollection',features};
}
return {build,shortestPaths,pathTo,reachableIntervals,analyze,toGeoJSON};
});
