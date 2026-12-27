import {edges,closures,plan,entrances} from './walk.js'
import {canWalk,unit} from './terrain.js'

// Snap to the closest accessible part of the footway network. Keep both
// directions available to the route solver, without mutating the shared graph.
const xy=s=>s.split(',').map(Number)
const roads=[...edges.values()].map(e=>({...e,start:xy(e.a),end:xy(e.b)}))
function clear(terrain,x,y,u,v){
 const n=Math.max(1,Math.ceil(Math.hypot(u-x,v-y)/.55))
 for(let i=1;i<=n;i++)if(!canWalk(terrain,x+(u-x)*i/n,y+(v-y)*i/n))return false
 return true
}
export function approach(terrain,x,y){
 if(!Number.isFinite(x)||!Number.isFinite(y)||!canWalk(terrain,x,y))return null
 const choices=[]
 for(const e of roads){
  if(closures.has(e.key))continue
  const [a,b]=e.start,[c,d]=e.end,dx=c-a,dy=d-b
  const f=Math.min(1,Math.max(0,((x-a)*dx+(y-b)*dy)/(dx*dx+dy*dy)))
  const u=a+dx*f,v=b+dy*f
  const distance=Math.hypot(x-u,y-v)*unit
  if(distance<=125)choices.push({e,u,v,distance})
 }
 for(const {e,u,v,distance} of choices.sort((a,b)=>a.distance-b.distance)){
  if(!clear(terrain,x,y,u,v))continue
  const a=x+','+y
  const snap=distance<.00001?a:u+','+v
  const route=new Map()
  if(a!==snap)route.set(a,[{a,b:snap,meters:distance,road:'接入步道',key:'approach'}])
  const legs=[e.a,e.b].map(b=>{
   const [px,py]=xy(b)
   return {a:snap,b,meters:Math.hypot(u-px,v-py)*unit,road:e.road,key:e.key}
  })
  const exact=legs.find(l=>l.meters<.00001)
  if(exact){
   if(a===snap)return {start:exact.b,route,origin:[x,y]}
   route.get(a)[0].b=exact.b
  }else route.set(snap,legs)
  return {start:a,route,origin:[x,y]}
 }
 return null
}
export function fromPosition(terrain,x,y,to,from){
 const link=approach(terrain,x,y)
 if(!link||!entrances[Number(to?.slice(1))])return null
 if(!from){
  const at=entrances.map(k=>{const [u,v]=xy(k);return Math.hypot(x-u,y-v)})
  from='p'+String(at.indexOf(Math.min(...at))).padStart(2,'0')
 }
 const r=plan(from,to,closures,null,link)
 if(!r||r.meters<.1)return null
 r.origin=link.origin
 r.keys=r.keys.filter(k=>k!=='approach')
 return r
}
