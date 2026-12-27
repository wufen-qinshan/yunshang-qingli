import * as T from './vendor/three.module.js'
import {unit,elevation} from './terrain.js'
export const models65=[
 {name:'追风',type:'运动轿跑',speed:33,thrust:10.8,handling:1},
 {name:'昆仑',type:'轻越野',speed:27,thrust:9.6,handling:.91},
 {name:'青湖',type:'城市轿车',speed:24,thrust:8.1,handling:1.08},
 {name:'星电',type:'城市电动',speed:21,thrust:11.9,handling:1.13},
 {name:'逐日',type:'双排皮卡',speed:27,thrust:10.1,handling:.89},
 {name:'雪峰',type:'旅行厢式车',speed:23,thrust:8.8,handling:.83}
]
export function selected65(){
 const query=new URLSearchParams(location.search).get('car')
 let id=0
 try{id=Number(query??localStorage.getItem('ql.car65'))}catch{}
 return Number.isInteger(id)&&models65[id]?id:0
}
// Recycle a fixed set of particles. Depth-testing keeps the cloud behind the car.
export function spray65(scene){
 const count=84,items=Array.from({length:count},()=>({life:0}))
 const geom=new T.BufferGeometry(),raw=new Float32Array(count*3),alpha=new Float32Array(count)
 const pos=new T.BufferAttribute(raw,3).setUsage(T.DynamicDrawUsage)
 const density=new T.BufferAttribute(alpha,1).setUsage(T.DynamicDrawUsage)
 geom.setAttribute('position',pos);geom.setAttribute('density',density)
 const mat=new T.ShaderMaterial({transparent:true,depthWrite:false,
  uniforms:{size:{value:1},tone:{value:new T.Color()}},
  vertexShader:`attribute float density;uniform float size;varying float a;
   void main(){a=density;vec4 p=modelViewMatrix*vec4(position,1.);
    gl_PointSize=clamp(size*(.28+.82*(1.-a))/max(.4,-p.z),1.,92.);
    gl_Position=projectionMatrix*p;}`,
  fragmentShader:`uniform vec3 tone;varying float a;void main(){
   float r=length(gl_PointCoord-.5);gl_FragColor=vec4(tone,.36*a*(1.-smoothstep(.05,.5,r)));
   #include <colorspace_fragment>
  }`})
 const mist=new T.Points(geom,mat);mist.name='轮胎烟尘与水雾';mist.frustumCulled=false;scene.add(mist)
 let next=0,acc=0
 function reset(){for(const q of items)q.life=0;mist.visible=false;acc=0}
 reset()
 return {reset,step(p,dt,slide,brake,weather){
  const dom=document.documentElement,wet=weather==='rain',snow=weather==='snow'
  if(dom.classList.contains('quiet27')||dom.dataset.quality==='0'){if(mist.visible)reset();return}
  if(dt<=0)return
  const emit=slide||brake&&Math.abs(p.v)>12||(wet||snow)&&Math.abs(p.v)>9
  if(!emit&&!mist.visible)return
  const s=Math.sin(p.a),c=Math.cos(p.a)
  acc=emit?Math.min(4,acc+dt*(slide?31:17)):0
  while(acc>=1){
   acc--
   for(const side of [-1,1]){
    const q=items[next];next=(next+1)%count
    q.x=(p.x-825)*unit+.89*side*c-1.37*s
    q.z=(p.y-760.5)*unit+.89*side*s+1.37*c
    q.y=.15+elevation(p.x,p.y)*unit
    q.vx=side*c*(.5+Math.random())-s*1.3
    q.vz=side*s*(.5+Math.random())+c*1.3
    q.rise=(wet?.6:1.25)*(.58+Math.random()*.66)
    q.span=q.life=(wet?.48:.85)*(.75+Math.random()*.46)
   }
  }
  let k=0
  for(const q of items){
   if(q.life<=0||(q.life-=dt)<=0)continue
   q.x+=dt*q.vx;q.y+=dt*q.rise;q.z+=dt*q.vz
   pos.setXYZ(k,q.x,q.y,q.z);alpha[k++]=q.life/q.span
  }
  mist.visible=k>0;geom.setDrawRange(0,k);pos.needsUpdate=density.needsUpdate=true
  mat.uniforms.size.value=innerHeight*(wet?.55:.95)
  mat.uniforms.tone.value.setHex(dom.dataset.light==='night'?0x7f91a3:wet?0xc3dbeb:snow?0xf4fbff:0xd7d0c5)
 }}
}
