// Distance-driven gait in model metres. Local front is -Z; "forward" below is positive.
const mix=(a,b,t)=>a+(b-a)*t
const clamp=(x,lo=0,hi=1)=>Math.min(hi,Math.max(lo,x))
const smooth=x=>(x=clamp(x),x*x*(3-2*x))
export const moving74=(meters,dt)=>Number.isFinite(meters)&&dt>0&&meters>0.0001&&meters<Math.max(.9,dt*14)
export function gaitParams74(speed,fast){
  // One cycle covers two steps. Ease into a short flight interval at a jog.
  const walk=mix(.91,1.55,smooth((speed-.38)/1.76))
  const run=mix(1.86,2.48,smooth((speed-2.18)/2.04))
  const length=mix(walk,run,fast)
  return {length,support:Math.min(.742/length,mix(.569,.304,fast))}
}
export function foot74(phase,support,length,fast){
  const u=((phase%1)+1)%1,stance=u<support
  const h=.5*support*length
  let forward,lift,roll
  if(stance){
    const t=u/support
    forward=h-length*u;lift=0
    // Heel strike, foot flat, toe-off. Pitch is positive for a toe lifted in -Z.
    roll=.17*(1-smooth(t/.24))-.392*smooth((t-.64)/.36)
  }else{
    const t=(u-support)/(1-support)
    // Match the support derivative at both ends, no velocity snap at contact.
    forward=mix(-h,h,smooth(t))-length*(1-support)*t*(1-t)*(1-2*t)
    lift=mix(.074,.223,fast)*Math.sin(Math.PI*t)**1.55*(1.24-.48*t)
    roll=mix(-.392,.17,smooth(t))-.21*Math.sin(Math.PI*t)**2
  }
  const footY=.102*Math.cos(roll)+Math.max(.089*Math.sin(roll),-.177*Math.sin(roll))
  return {forward,ankle:footY+lift,roll,stance}
}
export function leg74(forward,down,side){
  const l=.376,r=.339,h=Math.hypot(down,side),d=clamp(Math.hypot(forward,h),.12,l+r-.00005)
  return {hip:Math.atan2(forward,h)+Math.acos(clamp((l*l+d*d-r*r)/(2*l*d),-1,1)),
    knee:-Math.acos(clamp((d*d-l*l-r*r)/(2*l*r),-1,1)),roll:Math.atan2(side,down)}
}
export function gaitState74(){return {cycles:0,fast:0,weight:0,speed:0}}
export function advanceGait74(g,dt,meters,scale=1){
  const k=clamp(dt,0,.15),m=moving74(meters,dt)?meters/Math.max(.6,scale):0
  const v=k>0?m/k:0
  // Integrate actual travelled distance rather than camera velocity or wall time.
  g.speed=mix(g.speed,v,1-Math.exp(-k*12))
  g.fast=mix(g.fast,smooth((g.speed-1.85)/1.5),1-Math.exp(-k*8))
  g.weight=mix(g.weight,m?1:0,1-Math.exp(-k*(m?15:13)))
  const p=gaitParams74(g.speed,g.fast)
  // A standing start must not spend its first frames taking tiny steps.
  const initial=gaitParams74(v,g.fast)
  g.cycles+=m/mix(initial.length,p.length,g.weight*g.weight)
  return p
}