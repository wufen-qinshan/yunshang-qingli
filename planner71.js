/* V71: deterministic, directed, exact small-N campus itinerary selection. */
(function(root,factory){
  if(typeof module==='object'&&module.exports)module.exports=factory();
  else root.QingliPlanner71=factory();
})(typeof globalThis==='object'?globalThis:this,function(){
'use strict';
const MAX_STOPS=8, WALK_METERS_PER_MIN=72;
function solve(data,options){
 const {start,stops,budget=60,dwell=4,roundTrip=false,mode='optimal'}=options;
 const ids=new Set(data.places.map(p=>p.id));
 if(!ids.has(start)||!Array.isArray(stops)||stops.length>MAX_STOPS||
    stops.some(id=>!ids.has(id)||id===start)||new Set(stops).size!==stops.length)throw Error('站点无效、重复或超过 8 站');
 if(!['optimal','ordered','budget'].includes(mode)||!Number.isInteger(dwell)||dwell<0||dwell>120||
 !Number.isInteger(budget)||budget<0||budget>1440)throw Error('预算或模式无效');
 const n=stops.length,full=(1<<n)-1,edge=(a,b)=>data.routes[a+'-'+b],cost=(a,b)=>{
  const r=edge(a,b);return r&&Number.isFinite(r.meters)&&r.meters>=0?r.meters:Infinity;
 };
 const cmp=(a,b)=>!b||a.meters<b.meters||(a.meters===b.meters&&a.key<b.key);
 // Key uses single-digit indices (n<=8), preserving user's pick order on equal distances.
 const dp=Array.from({length:1<<n},()=>Array(n).fill(null));
 for(let j=0;j<n;j++){const m=cost(start,stops[j]);if(isFinite(m))dp[1<<j][j]={meters:m,key:String(j)};}
 for(let mask=1;mask<=full;mask++)for(let j=0;j<n;j++){
  const s=dp[mask][j];if(!s)continue;
  for(let k=0;k<n;k++)if(!(mask&(1<<k))){
   const m=s.meters+cost(stops[j],stops[k]);if(!isFinite(m))continue;
   const cand={meters:m,key:s.key+k},bucket=dp[mask|(1<<k)];if(cmp(cand,bucket[k]))bucket[k]=cand;
  }
 }
 const duration=(meters,count)=>Math.ceil(meters/WALK_METERS_PER_MIN)+dwell*count;
 let best=mode==='budget'||!n?{meters:0,key:''}:null;
 if(mode==='ordered'){
  const list=[start].concat(stops);if(roundTrip&&n)list.push(start);
  const m=list.slice(1).reduce((v,id,i)=>v+cost(list[i],id),0);
  if(isFinite(m))best={meters:m,key:stops.map((_,i)=>i).join('')};
 }else for(let mask=1;mask<=full;mask++){
  if(mode==='optimal'&&mask!==full)continue;
  for(let j=0;j<n;j++){
   const s=dp[mask][j];if(!s)continue;
   const cand={key:s.key,meters:s.meters+(roundTrip?cost(stops[j],start):0)};
   if(!isFinite(cand.meters)||(mode==='budget'&&duration(cand.meters,cand.key.length)>budget))continue;
   if(!best||cand.key.length>best.key.length||(cand.key.length===best.key.length&&cmp(cand,best)))best=cand;
  }
 }
 if(!best)throw Error('所选站点缺少可通行的步行路径');
 const ordered=best.key.split('').map(i=>stops[+i]),sequence=[start].concat(ordered);
 if(roundTrip&&ordered.length)sequence.push(start);
 const legs=sequence.slice(1).map((to,i)=>Object.assign({from:sequence[i],to},edge(sequence[i],to)));
 const total=duration(best.meters,ordered.length);
 return {start,ordered,sequence,legs,meters:best.meters,walk:Math.ceil(best.meters/WALK_METERS_PER_MIN),stay:dwell*ordered.length,total,
  over:Math.max(0,total-budget),remaining:Math.max(0,budget-total),deferred:stops.filter(id=>!ordered.includes(id))};
}
return {solve,MAX_STOPS,WALK_METERS_PER_MIN};
});