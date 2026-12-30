// Local design-grid coordinates. Rounded corners are sampled by arc length in metres.
import {unit,canWalk,elevation} from './terrain.js'

function circuit(corners,radius){
 const points=[]
 for(let i=0;i<corners.length;i++){
  const [x,y]=corners[i]
  function trim([u,v]){
   const f=Math.min(.33,radius/Math.hypot(u-x,v-y))
   return [x+f*(u-x),y+f*(v-y)]
  }
  const a=trim(corners.at(i-1)),b=trim(corners[(i+1)%corners.length])
  for(let j=0;j<=6;j++){
   const t=j/6,k=1-t
   points.push([k*k*a[0]+2*t*k*x+t*t*b[0],k*k*a[1]+2*t*k*y+t*t*b[1]])
  }
 }
 const lengths=[0]
 points.push(points[0])
 for(let i=1;i<points.length;i++){
  const [x,y]=points[i-1],[u,v]=points[i]
  lengths.push(lengths.at(-1)+Math.hypot(x-u,y-v)*unit)
 }
 const length=lengths.at(-1)
 function sample(m){
  const d=(m%length+length)%length
  let l=0,r=lengths.length-1
  while(r-l>1){
   const i=(l+r)>>1
   if(lengths[i]>d)r=i
   else l=i
  }
  const s=(d-lengths[l])/(lengths[r]-lengths[l])
  const [x,y]=points[l],[u,v]=points[r]
  return [x+(u-x)*s,y+(v-y)*s]
 }
 return {length,sample}
}

export const shuttle=circuit([[624,518],[974,529],[1207,536],[1373,545],[1360,713],[1338,1012],[1315,1294],[959,1278],[577,1265],[595,920],[611,666]],12)
const walks=[
 [[940,930],[986,930],[986,1023],[940,1023]],
 [[956,1033],[956,1119],[944,1131],[939,1143],[944,1157],[956,1168],[956,1273],[962,1273],[962,1168],[973,1157],[977,1143],[972,1130],[962,1119],[962,1033]],
 [[942,1401],[920,1382],[920,1304],[930,1277],[959,1278],[971,1304],[971,1382],[948,1401]],
 [[1152,708],[1280,708],[1280,713],[1152,713]],
 [[1343,960],[1343,1069],[1347,1069],[1347,960]],
 [[1098,710],[1093,927],[1090,972],[986,973],[986,930],[1090,925],[1094,710]],
 [[1370,711],[1534,719],[1534,722],[1370,715]],
 [[620,1264],[918,1276],[918,1272],[620,1260]]
].map(c=>circuit(c,3))

export function population(){
 const people=[]
 for(const [j,loop] of walks.entries()){
  const count=[12,12,10,9,8,9,7,7][j]
  for(let i=0;i<count;i++){
   const mode=[1,2,5,7].includes(j)?(i===1?1:i===4?2:0):0
   people.push({loop,mode,offset:(i+.13+.16*Math.sin(i*2))*loop.length/count,
    speed:mode?3.2+.95*mode:1.13+((i*7+j*3)%11)*.034,scale:.935+((i+2*j)%7)*.018})
  }
 }
 return people
}
export function pose(loop,meters){
 const [x,y]=loop.sample(meters),[u,v]=loop.sample(meters+.23)
 return {x,y,heading:Math.atan2(u-x,v-y)}
}

// Resolve a close pass in the local tangent frame of the sampled path.
// Keep the scheduled distance intact and ease back onto the same path.
export function yieldToWalker(a,p,x,y,dt,terrain,rain=false){
 const dx=Math.sin(p.heading),dy=Math.cos(p.heading)
 const u=(x-p.x)*unit,v=(y-p.y)*unit
 const forward=u*dx+v*dy,lateral=u*dy-v*dx
 const radius=a.mode?1.24:rain?1.49:1.02,look=a.mode?6.5:rain?5.2:4.1
 let previous=a.avoid||0
 const smooth=t=>{t=Math.min(1,Math.max(0,t));return t*t*(3-2*t)}
 if(forward>look||forward< -2.5||Math.abs(lateral)>radius+1)a.side=0
 const offset=(d,along=0)=>({x:p.x+(dy*d+along*dx)/unit,y:p.y+(dy*along-dx*d)/unit})
 function allowed(d,along){
  if(!terrain)return true
  const q=offset(d,along)
  return canWalk(terrain,q.x,q.y)&&Math.abs(elevation(q.x,q.y)-elevation(p.x,p.y))<.25
 }
 if(!a.side&&forward<=look&&forward>(rain?-1.06:-.48)&&Math.abs(lateral)<radius){
  const side=lateral>0?-1:1
  if(allowed(side*radius,.76))a.side=side
  else if(Math.abs(lateral)<.19&&allowed(-side*radius,.76))a.side=-side
 }
 if(!a.side&&!previous)return
 const ramp=smooth((look-forward)/(look-.85))*smooth((forward+2.5)/1.85)
 const target=(a.side||0)*ramp*Math.min(radius+.22,Math.max(0,radius+(a.side||0)*lateral))
 const dtSafe=Math.max(0,Math.min(dt,.12))
 const limit=dtSafe*(a.mode?2.56:1.53)
 let shift=dt===0?target:previous+Math.max(-limit,Math.min(limit,(target-previous)*(1-Math.exp(-9*dtSafe))))
 if(Math.abs(shift)<.002||!allowed(shift,0))shift=0
 a.avoid=shift
 const q=offset(shift)
 p.x=q.x;p.y=q.y
 if(dtSafe>0)p.heading+=Math.atan2(Math.max(-limit,Math.min(limit,shift-previous)),dtSafe*a.speed)*.72
}
