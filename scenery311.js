import * as T from './vendor/three.module.js'
import {poolMirror311} from './poolMirror311.js'
import {sky} from './sky.js'
import {landscape210} from './landscape210.js'
import {architecture150} from './architecture150.js'
import {unit} from './terrain.js'
import {sample311} from './path311.js'

// One small shared mesh. Each bird folds its wingtips around its body axis.
function highSwifts(){
 const vertices=[],wings=[],phase=[]
 for(let i=0;i<16;i++){
  const side=i%2?1:-1,idx=Math.floor(i/2)
  const x=side*(idx*2.9+Math.sin(i*18)),y=2.6*Math.sin(i*9),z=idx*2.1
  for(const d of [-1,1]){
   for(const [a,b,c] of [[0,0,-.33],[.45,.09,0],[0,0,.34],[0,0,.30],[.45,.09,0],[.91,0,.36]]){
    vertices.push(x+a*d,y+b,z+c);wings.push(a);phase.push(i*2.73)
   }
  }
 }
 const geo=new T.BufferGeometry()
 for(const [key,v,n] of [['position',vertices,3],['wing',wings,1],['phase',phase,1]])geo.setAttribute(key,new T.Float32BufferAttribute(v,n))
 const mat=new T.ShaderMaterial({
  uniforms:{clock:{value:0}},side:T.DoubleSide,
  vertexShader:`attribute float wing,phase;uniform float clock;
   void main(){vec3 p=position;float t=clock+phase;
    p.y+=sin(.76*t)*1.25+wing*wing*(.16+.57*sin(13.*clock+phase)*smoothstep(-.7,.7,sin(1.8*t)));
    gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);}`,
  fragmentShader:'void main(){gl_FragColor=vec4(.095,.158,.216,1.);}'
 })
 const flock=new T.Mesh(geo,mat)
 flock.rotation.y=-1.28
 return flock
}
const modes=['day','sunset','night','dawn']
const tint=[0xc2dcf3,0xf3b8a0,0x172d55,0xfadbc3]
export function scenery311(scene){
 const camera=new T.PerspectiveCamera(50,1,.46,6400)
 const layer=new T.Group(),dome=sky(),birds=highSwifts()
 dome.renderOrder=1000
 dome.scale.setScalar(3.45)
 layer.add(dome,birds);scene.add(layer)
 let pool,mirror
 const architecture=architecture150(layer),landscape=landscape210(layer,m=>{pool=m})
 const fog=new T.FogExp2(0xc2dcf3,.00145),prior=scene.fog
 const values=new Float64Array(6),look=new T.Vector3(),vec=new T.Vector3()
 const offset=[[157,150,82],[-193,65,68],[-90,151,-183],[193,55,-78]]
 let visible=false
 return {
  camera,
  draw(t,orbit,ratio,low,plate){
   if(!visible){visible=true;layer.visible=true;scene.fog=fog}
   const portrait=ratio<1
   const m=Math.max(0,modes.indexOf(document.documentElement.dataset.light))
   let distance
   // Approximate photo viewpoints. These are not a camera calibration.
   const viewpoints={
    p29:[91,14,563,91,14,483,49],p33:[95,7,371,104,4,100,47],
    p22:[102,1.4,180,107,2.4,108,29],p23:[395,6,245,444,16,198,49]
   }
   const ref=viewpoints[plate]
   if(ref){
    camera.position.fromArray(ref);look.fromArray(ref,3)
   }else if(orbit){
    const {place,radius}=orbit
    look.set((place.x-825)*unit,place.h*unit*.42,(place.y-760.5)*unit)
    const a=2*Math.PI*t/30+(place.id==='p23'?-.98:.20)
    const r=radius*(portrait?1.5:1)
    camera.position.set(look.x+r*Math.sin(a),look.y+r*(.54+.15*Math.sin(a*2)),look.z+r*Math.cos(a))
   }else{
    sample311(t,values)
    camera.position.fromArray(values);look.fromArray(values,3)
    if(portrait){
     vec.subVectors(camera.position,look)
     camera.position.addScaledVector(vec,Math.min(.38,Math.max(0,1-ratio)*.8)*T.MathUtils.smoothstep(values[1],4,15))
     camera.position.y=Math.max(camera.position.y,values[1])
    }
   }
   distance=camera.position.distanceTo(look)
   camera.aspect=ratio
   camera.fov=ref?ref[6]:T.MathUtils.clamp(52+Math.max(0,1.28-ratio)*25,48,79)
   camera.updateProjectionMatrix();camera.lookAt(look)
   dome.position.copy(camera.position)
   const u=dome.material.uniforms
   u.drift.value=t*.0018;u.period.value=m;u.sunDirection75.value.fromArray(offset[m]).normalize()
   fog.color.setHex(tint[m]);fog.density=.00167/(1+distance*.0045)
   const x=look.x/unit+825,z=look.z/unit+760.5,level=low?1:2
   architecture(x,z,level);landscape(x,z,level,t*1000)
   birds.visible=m!==2&&!plate
   birds.material.uniforms.clock.value=t
   birds.position.set(6+t*7.1,38+Math.sin(t*.32)*5,405-t*16)
  },
  reflect(renderer,low){
   if(low)return
   mirror??=poolMirror311(pool)
   mirror.update(renderer,scene,camera,look)
   renderer.domElement.dataset.pool311=pool.material.uniforms.gain311.value>0?'live':'analytic'
  },
  hide(){mirror?.release();layer.visible=false;scene.fog=prior;visible=false}
 }
}
