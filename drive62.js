import * as T from './vendor/three.module.js'
import {unit,elevation} from './terrain.js'
const {damp,clamp,smoothstep}=T.MathUtils

// Speed is in m/s. The chassis can yaw faster than the direction of travel.
// Only a deliberate brake + turn or Shift + turn initiates a slide.
export function steering62(p,speed,lock,brake,request,weather,dt){
 const wet=weather==='snow'?1:weather==='rain'?.6:0
 const enter=request&&!p.bus&&p.v>0?smoothstep(speed,7.5,12)*smoothstep(Math.abs(p.steer),.18,.7):0
 p.drift=damp(p.drift||0,enter,enter?8:5.7-wet,dt)
 const base=smoothstep(speed,9,30)*(.133+(brake?.14:0))
 const skid=p.drift*(.34+wet*.103)
 const slide=!p.bus&&p.v>6?(base*(1-p.drift)+skid)*p.steer:0
 p.slip=damp(p.slip,slide,enter?9:10-wet*2,dt)
 p.wheel=clamp(p.steer*lock*(1+.73*p.drift)-p.slip*.055,-.64,.64)
}

// A bounded damped spring for each axis. Wheels remain on the contact plane.
export function suspension62(){
 const pitch=[0,0],roll=[0,0],lift=[0,0]
 let last,travel=0
 function spring(axis,goal,k,dt){
  axis[1]+=((goal-axis[0])*k-1.42*Math.sqrt(k)*axis[1])*dt
  axis[0]+=axis[1]*dt
 }
 function reset(){last=undefined;travel=0;for(const a of [pitch,roll,lift])a.fill(0)}
 return {reset,step(p,dt,hit=0){
  if(dt<=0)return {pitch:pitch[0],roll:roll[0],lift:lift[0]}
  const v=p.v||0,acc=clamp((v-(last??v))/dt,-19,12)
  last=v
  const side=clamp(v*v*Math.tan(p.wheel||0)/2.54,-14,14)
  if(hit>1.5){
   pitch[1]-=Math.min(.64,hit*.034)
   lift[1]+=Math.min(.38,hit*.02)
  }
  for(let left=Math.min(.12,dt);left>1e-6;left-=1/120){
   const h=Math.min(left,1/120)
   travel+=v*h
   spring(pitch,acc*.0027,186,h)
   spring(roll,side*.0054,149,h)
   spring(lift,.009*Math.sin(travel*1.41)*smoothstep(Math.abs(v),1,11),280,h)
  }
  return {pitch:pitch[0],roll:roll[0],lift:lift[0]}
 }}
}

// Two rubber strips in one draw. Old segments expire on simulation time.
export function trails62(scene){
 const max=240,geometry=new T.BufferGeometry(),pos=new T.BufferAttribute(new Float32Array(max*36),3)
 const born=new T.BufferAttribute(new Float32Array(max*12),1)
 pos.setUsage(T.DynamicDrawUsage);born.setUsage(T.DynamicDrawUsage)
 geometry.setAttribute('position',pos);geometry.setAttribute('stamp',born)
 const mat=new T.ShaderMaterial({transparent:true,depthWrite:false,side:T.DoubleSide,
  uniforms:{clock:{value:0}},vertexShader:`attribute float stamp;uniform float clock;varying float strength;
  void main(){strength=1.-smoothstep(3.,7.,clock-stamp);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
  fragmentShader:`varying float strength;void main(){gl_FragColor=vec4(.036,.039,.046,.64*strength);}`})
 mat.forceSinglePass=true
 const mesh=new T.Mesh(geometry,mat);mesh.frustumCulled=false;scene.add(mesh)
 let n,index,prev,last
 function reset(){n=index=0;prev=null;last=-10;mesh.visible=false;geometry.setDrawRange(0,0)}
 reset()
 function point(p,r){
  const c=Math.cos(p.a),s=Math.sin(p.a)
  return [(p.x-825)*unit+r*c-1.269*s,elevation(p.x,p.y)*unit+.052,(p.y-760.5)*unit+r*s+1.269*c]
 }
 return {reset,step(p,t,active){
  mat.uniforms.clock.value=t
  if(!active){prev=null;if(t-last>7)reset();return}
  if(!prev){prev={...p};return}
  const moved=Math.hypot(p.x-prev.x,p.y-prev.y)*unit
  if(moved<.24)return
  if(moved>4){prev=null;return}
  let j=index*12
  for(const s of [-1,1]){
   const l=s*.892-.108,r=s*.892+.108
   const a=point(prev,l),b=point(prev,r),c=point(p,l),d=point(p,r)
   for(const v of [a,b,c,c,b,d]){pos.setXYZ(j,...v);born.setX(j++,t)}
  }
  prev={...p};last=t;index=(index+1)%max;n=Math.min(n+1,max)
  pos.needsUpdate=born.needsUpdate=true
  geometry.setDrawRange(0,n*12);mesh.visible=true
 }}
}
