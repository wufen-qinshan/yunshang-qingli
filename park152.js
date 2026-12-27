import * as T from './vendor/three.module.js'
import {unit,elevation} from './terrain.js'
// One overhead installation. All solid geometry stays above pedestrian and vehicle clearance.
export function park(scene,dome){
 const fantasy=new URLSearchParams(location.search).get('art')==='1'
 const anchor=new T.Group()
 anchor.name='星轨 · 圆形广场艺术装置'
 anchor.position.set((958-825)*unit,10.8+elevation(958,1143)*unit,(1143-760.5)*unit)
 scene.add(anchor)
 const warm=new T.MeshStandardMaterial({color:0xfdd086,metalness:.43,roughness:.25,emissive:0x9c4e0a})
 const ice=new T.MeshStandardMaterial({color:0xc1f5ff,emissive:0x159ba5})
 for(let i=0;i<3;i++){
  let ring=new T.Mesh(new T.TorusGeometry(5.1+i*.81,.079,8,96),i===1?ice:warm)
  ring.rotation.set(1.08+i*.49,i*.4,i*1.7);anchor.add(ring)
 }
 const crystal=new T.Mesh(new T.OctahedronGeometry(1.5),ice)
 crystal.scale.y=1.8;anchor.add(crystal)
 const ticks=new T.InstancedMesh(new T.BoxGeometry(.087,.08,1),warm,96)
 const o=new T.Object3D()
 for(let i=0;i<96;i++){
  let a=i*Math.PI/48
  o.position.set(7.6*Math.sin(a),0,7.6*Math.cos(a));o.rotation.y=a
  o.scale.z=i%8?.35:1.2;o.updateMatrix();ticks.setMatrixAt(i,o.matrix)
 }
 anchor.add(ticks)
 // Paired wing instances on a banked figure-eight, flying over the central lawns.
 const wing=new T.BufferGeometry()
 wing.setAttribute('position',new T.Float32BufferAttribute([0,0,0,.47,.12,-.1,1,0,.19,0,0,0,1,0,.19,.36,.06,.22],3))
 const flock=new T.InstancedMesh(wing,new T.MeshBasicMaterial({color:0x27374a,side:T.DoubleSide}),36)
 flock.frustumCulled=false;scene.add(flock)
 o.scale.setScalar(1)
 return (now,lean,x,y)=>{
  let t=now*.001
  anchor.visible=fantasy&&Math.hypot(x-958,y-1143)<295
  anchor.rotation.y=t*.12;crystal.rotation.y=t*.68;crystal.position.y=Math.sin(t*1.3)*.44
  const night=dome.material.uniforms.period.value===2
  ice.emissiveIntensity=night?1.7:.37;warm.emissiveIntensity=night?1.8:.21
  flock.visible=!lean&&!night&&Math.abs(x-960)<340&&y>600
  if(!flock.visible)return
  for(let i=0;i<18;i++){
   let a=t*.069+i*.012
   o.position.set(102+108*Math.sin(a)+i*.74,23+3*Math.sin(a*3+i),253+89*Math.sin(a*2)+Math.abs(9-i)*2.3)
   for(let j=0;j<2;j++){
    o.rotation.set(0,Math.atan2(-108*Math.cos(a),-178*Math.cos(2*a))+j*Math.PI,.5*Math.sin(t*5+i*1.8)+.15,'YXZ')
    o.updateMatrix();flock.setMatrixAt(i*2+j,o.matrix)
   }
  }
  flock.instanceMatrix.needsUpdate=true
 }
}