import * as T from './vendor/three.module.js'
import {unit} from './terrain.js'
// Artistic detail from the QHIT roof and stadium photographs, in existing model units.
export function architecture150(scene){
 const group=new T.Group(),geo=new T.BoxGeometry(),mat=new T.MeshStandardMaterial({roughness:.54,metalness:.19})
 scene.add(group)
 const batches=[]
 function batch(x,z,build){
  const records=[]
  build((...q)=>records.push(q))
  const mesh=new T.InstancedMesh(geo,mat,records.length)
  mesh.position.set((x-825)*unit,0,(z-760.5)*unit)
  mesh.scale.setScalar(unit)
  const o=new T.Object3D(),color=new T.Color()
  records.forEach(([u,v,h,w,d,t,c,angle=0],i)=>{
   o.position.set(u,h,v);o.rotation.y=angle;o.scale.set(w,t,d);o.updateMatrix()
   mesh.setMatrixAt(i,o.matrix);mesh.setColorAt(i,color.setHex(c))
  })
  mesh.computeBoundingSphere();mesh.receiveShadow=true
  group.add(mesh);batches.push([mesh,x,z])
 }
 batch(968,858,bar=>{
  // Glazed roof panes, continuous circular steel truss and perimeter shading.
  const steel=0xe6dcc6
  for(let i=-8;i<=8;i++)for(let j=-8;j<=8;j++){
   const x=i*3.4,z=j*3.4
   if(Math.hypot(x,z)>29)continue
   bar(x,z,48,3.29,3.29,.19,[0x325264,0x627c89,0x466678,0x375667][Math.abs(i*7+j*13)%4])
  }
  for(let i=-8;i<=8;i++){
   const l=2*Math.sqrt(30**2-(i*3.4)**2)
   bar(i*3.4,0,48.15,.18,l,.21,steel);bar(0,i*3.4,48.16,l,.18,.21,steel)
  }
  for(let i=0;i<88;i++){
   const a=i*Math.PI/44,x=Math.cos(a)*31,z=Math.sin(a)*31
   for(const h of [47,50.5])bar(x,z,h,.72,2.32,.42,steel,-a)
   if(i%2===0)bar(x,z,48.5,.48,.46,4.15,steel,-a)
  }
  for(let i=-12;i<=12;i++)for(const sign of [-1,1]){
   bar(i*4.07,sign*38,42.4,3.92,6.5,.27,0x354951)
   bar(i*4.07,sign*38,42.56,.13,6.5,.13,steel)
  }
 })
 batch(1435,1011,bar=>{
  for(let i=0;i<128;i++){
   const a=i*Math.PI/64,c=Math.cos(a),s=Math.sin(a)
   const rot=Math.atan2(-74*c,-61*s)
   bar(c*61.18,s*74.18,21.58,3.82,.34,.53,0xaf412f,rot)
   if(i%2===0)bar(c*61.32,s*74.32,22.9,.15,.15,1.97,0xabbac0,rot)
  }
 })
 return (x,z,level)=>{for(const [mesh,u,v] of batches)mesh.visible=Math.hypot(x-u,z-v)<[150,260,430][level]}
}