// Oriented rectangles in world metres. Local right = (cos a,sin a),
// forward = (sin a,-cos a). The flat campus makes four SAT axes sufficient.
import {unit} from './terrain.js'
export function box52(x,z,a,w,l){
 return {x,z,c:Math.cos(a),s:Math.sin(a),w,l,r:Math.hypot(w,l)}
}
export function player52(p,foot=false){
 const half=foot?[.29,.29]:p.bus?[1.24,3.06]:[1.03,2.18]
 return box52((p.x-825)*unit,(p.y-760.5)*unit,p.a,...half)
}
export function overlap52(a,b){
 const x=a.x-b.x,z=a.z-b.z
 if(x*x+z*z>(a.r+b.r)**2)return false
 const dot=Math.abs(a.c*b.c+a.s*b.s),cross=Math.abs(a.c*b.s-a.s*b.c)
 return Math.abs(x*a.c+z*a.s)<a.w+b.w*dot+b.l*cross&&
        Math.abs(x*a.s-z*a.c)<a.l+b.l*dot+b.w*cross&&
        Math.abs(x*b.c+z*b.s)<b.w+a.w*dot+a.l*cross&&
        Math.abs(x*b.s-z*b.c)<b.l+a.l*dot+a.w*cross
}
// A small camera probe lets the chase camera rise before it clips a bus.
export function traffic52(fleet){
 return {
  blocks(p,foot=false){
   const b=player52(p,foot)
   return fleet.some(o=>overlap52(b,o.body))
  },
  probe(x,z){return fleet.some(o=>overlap52(box52(x,z,0,.16,.16),o.body))},
  move(o,dt,player,car,foot){
   if(dt<=0)return
   const {pilot,body}=o
   pilot.step(dt,player)
   const {position:p,velocity:v}=pilot
   const angle=v.lengthSq()>.02?Math.atan2(v.x,-v.z):o.angle
   const next=box52(p.x,p.z,angle,1.24,3.06)
   if(overlap52(next,car)||foot&&overlap52(next,foot)||fleet.some(b=>b!==o&&overlap52(next,b.body))){
    p.x=body.x;p.z=body.z;v.set(0,0,0)
    return
   }
   o.angle=angle;o.body=next
  }
 }
}

