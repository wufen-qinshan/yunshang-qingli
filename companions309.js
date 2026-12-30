import {canWalk,elevation,unit} from './terrain.js'
import {pose} from './mobility.js'

// Side by side on an open section, one behind the other at a bend or pinch.
// Both people sample the same route by arc length so their speed stays in sync.
export function partner309(a,meters,terrain,x,y,dt,rain=false){
 const d=a.offset+meters,p=pose(a.loop,d),side=a.side309
 const dx=Math.sin(p.heading),dy=Math.cos(p.heading)
 // Leave clearance for both canopies when passing or filing through gaps.
 const spread=rain?.49:0
 const width=.97+spread+.046*Math.sin(d*.53)
 function beside(q,k){
  return {x:q.x+dy*side*width*k/unit,y:q.y-dx*side*width*k/unit,heading:q.heading}
 }
 function safe(q){
  const r=beside(q,1)
  return Math.cos(q.heading-p.heading)>.87&&canWalk(terrain,r.x,r.y)
    &&Math.abs(elevation(q.x,q.y)-elevation(r.x,r.y))<.18
    &&Math.hypot(r.x-x,r.y-y)*unit>1.6
 }
 const open=safe(p)&&safe(pose(a.loop,d+1.45))&&safe(pose(a.loop,d-.91))
 const k=a.lane309=dt===0||a.lane309==null?Number(open):
   a.lane309+(Number(open)-a.lane309)*(1-Math.exp(-dt*(open?1.25:2.35)))
 const trailing=pose(a.loop,d-1.12-spread+(.94+spread)*k)
 const r=beside(trailing,k)
 if(!canWalk(terrain,r.x,r.y)||Math.abs(elevation(trailing.x,trailing.y)-elevation(r.x,r.y))>.18){
  a.lane309=0
  return pose(a.loop,d-1.12-spread)
 }
 return r
}

// Stagger speaking and listening beats, without a speech bubble or recorded audio.
export function exchange309(t,index,second){
 const phase=(t+index*1.737+(second?3.15:0))%8.2
 const attend=Math.max(0,Math.sin((phase-.38)*1.07))**2
 return [attend,.64*attend*Math.sin(phase*6.7)]
}
