// All coordinates in metres, Y up. The visible ring and simulation share this geometry.
export const hoop={x:0,y:3.05,z:-6.17,inner:.225,wire:.009,board:-6.55}
export const ballR=.119, step=1/180, g=9.81
export const spots=[['左侧',-3.85,-2.28],['罚球线',0,-1.95],['右侧',3.85,-2.28],['弧顶',0,.7]]
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x))
export function launch(index,across,depth){
 const [,x,z]=spots[index],dx=-x,dz=hoop.z-z,d=Math.hypot(dx,dz)
 const y=1.36,t=1.29+(d-4.22)*.093
 // Aim errors are measured in a horizontal plane perpendicular to the player's heading.
 const vx=(dx+(dx*depth-dz*across)/d)/t
 const vz=(dz+(dz*depth+dx*across)/d)/t
 return {x,y,z,vx,vy:(hoop.y-y)/t+g*t/2,vz,t,elapsed:0,scored:false,bounces:0,bank:false,rim:false}
}
export function predict(b,u){
 const t=b.t*u
 return [b.x+b.vx*t,b.y+b.vy*t-.5*g*t*t,b.z+b.vz*t]
}
function rebound(b,x,y,z,r,elasticity){
 const dx=b.x-x,dy=b.y-y,dz=b.z-z,len=Math.hypot(dx,dy,dz)
 if(len>=r||len<1e-8)return false
 const nx=dx/len,ny=dy/len,nz=dz/len
 const hit=nx*b.vx+ny*b.vy+nz*b.vz
 b.x+=nx*(r-len);b.y+=ny*(r-len);b.z+=nz*(r-len)
 if(hit>=0)return false
 b.vx-=(1+elasticity)*hit*nx;b.vy-=(1+elasticity)*hit*ny;b.vz-=(1+elasticity)*hit*nz
 return true
}
export function advance(b){
 let event=''
 const prev=b.y
 b.elapsed+=step
 b.x+=b.vx*step;b.y+=b.vy*step-.5*g*step*step;b.z+=b.vz*step;b.vy-=g*step
 if(rebound(b,clamp(b.x,-.9,.9),clamp(b.y,2.9,3.95),clamp(b.z,hoop.board-.064,hoop.board),ballR,.72)){
  b.bank=true;event='board'
 }
 const radial=Math.hypot(b.x,b.z-hoop.z)
 if(radial>.00001){
  const ratio=(hoop.inner+hoop.wire)/radial
  if(rebound(b,b.x*ratio,hoop.y,hoop.z+(b.z-hoop.z)*ratio,ballR+hoop.wire,.68)){
   b.rim=true;event='rim'
  }
 }
 if(!b.scored&&!b.bounces&&prev>=hoop.y&&b.y<hoop.y&&b.vy<0&&Math.hypot(b.x,b.z-hoop.z)<=hoop.inner-ballR+.0001){
  b.scored=true;b.vx*=.28;b.vz*=.28;b.vy*=.76;event='basket'
 }
 if(b.z< -8.83+ballR){b.z=-8.83+ballR;b.vz=Math.abs(b.vz)*.6}
 if(b.y<ballR){
  b.y=ballR;b.vy=Math.abs(b.vy)*.73;b.vx*=.78;b.vz*=.78;b.bounces++;event='floor'
 }
 return event
}
