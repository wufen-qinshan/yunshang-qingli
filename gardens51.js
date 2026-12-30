import * as T from './vendor/three.module.js'
import {mergeGeometries} from './vendor/utils/BufferGeometryUtils.js'
import {clear} from './clearance63.js'
import {unit} from './terrain.js'
import {broadleaf} from './grove.js'
// Local campus grid. Details based on the university's entrance and axis photos.
// These are decorative meshes, kept outside the 9-grid-unit central passage.
export function gardens51(scene,arrival=false){
 const group=new T.Group(),parts=[],shrubs=[],sprigs=[]
 let seed=1471
 const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
 function piece(mesh,x,y,z,color,out=parts){
  let g=mesh.index?mesh.toNonIndexed():mesh
  g.translate(x-825,z,y-760.5)
  const c=new T.Color(color),v=new Float32Array(g.attributes.position.count*3)
  for(let i=0;i<v.length;i+=3)c.toArray(v,i)
  g.setAttribute('color',new T.BufferAttribute(v,3));out.push(g)
 }
 const block=(x,y,z,w,d,h,c)=>piece(new T.BoxGeometry(w,h,d),x,y,z,c)
 const bush=(x,y,z,w,h,d,c)=>{
  const geometry=new T.IcosahedronGeometry(1,w>.6?1:0)
  const p=geometry.attributes.position
  for(let i=0;i<p.count;i++){
   const u=p.getX(i),v=p.getY(i),t=p.getZ(i)
   const k=1+.13*Math.sin(u*19+v*7+t*23)
   p.setXYZ(i,u*k,v*k,t*k)
  }
  geometry.computeVertexNormals()
  const angle=random()*.45
  if(w>.6){
   // A shadow core and a crown of small outward-facing branches.
   piece(geometry.scale(.83*w,.76*h,.83*d).rotateY(angle),x,y,z,0x354e2d,shrubs)
   for(let j=0;j<10;j++){
    const a=angle*11+j*2.4,r=j<6?.65:.33
    sprigs.push([x+r*w*Math.sin(a),z+(j<6?.11:.64)*h,y+r*d*Math.cos(a),a,w,h,c])
   }
  }else piece(geometry.scale(w,h,d).rotateY(angle),x,y,z,c,shrubs)
 }
 const rod=(x,y,z,h,r,c)=>piece(new T.CylinderGeometry(r*.83,r,h,8),x,y,z+h/2,c)
 const gray=0x46525b,stone=0xd4c4ae
 for(const s of [-1,1]){
  // Slate return fence and stepped forecourt piers.
  for(let j=0;j<=4;j++){
   const x=945+s*(34+j*4.85)
   block(x,1406,2.12,.33,.31,4.24,gray)
   block(x,1406,4.24,.39,.39,.125,stone)
   if(j===4)break
   for(let k=1;k<11;k++)block(x+s*k*.44,1406,1.93,.117,.15,3.8,gray)
   for(const z of [.32,3.67,4])block(x+s*2.425,1406,z,4.86,.19,.14,gray)
  }
  for(const a of [12,19,26,33]){
   for(let j=0;j<28;j++){
    const t=j*2.4,r=Math.sqrt(j/28)*1.58
    bush(945+s*a+r*Math.cos(t),1413+r*Math.sin(t),3.29-.22*r,.265,.235,.265,j%4?0xb42546:0xf4807a)
   }
  }
  // Tree braces and banner pairs frame the central grass axis.
  for(let j=0;j<7;j++){
   const x=945+s*17.6,y=1424+j*5.7
   if(arrival&&y<1441)continue
   for(let k=0;k<6;k++){
    const xx=x+s*random()*2.2,yy=y+random()*5
    bush(xx,yy,.48,1.18,.52+random()*.24,1.45,[0x435f2b,0x679047,0x729342][k%3])
    bush(xx-s*.68,yy,.92,.3,.28,.3,k%3?0xb82546:0xffae42)
   }
  }
  // Three light timber legs and green ties on the young gate specimens.
  for(const v of [1441,1455]){
   const u=945+s*13.85
   for(let j=0;j<3;j++){
    const a=2*Math.PI*j/3+s*.39
    piece(new T.CylinderGeometry(.035,.05,2.23,5).rotateZ(.41).rotateY(-a),u+.53*Math.cos(a),v+.53*Math.sin(a),1.01,0x90745a)
   }
   rod(u,v,1.93,.19,.177,0x2d594d)
  }
  for(const [x,y] of [[945+s*13.9,1427],[945+s*14.5,1450],[959+s*30,1195],[959+s*30,1234],[961+s*33,1055],[961+s*33,1091]]){
   if(arrival&&y===1427||!clear(x,y,1.35))continue
   rod(x,y,0,6.65,.075,gray)
   for(const z of [2.41,6.5])block(x+s*.78,y,z,1.68,.09,.08,gray)
   block(x+s*.78,y,4.45,1.46,.06,4.05,s<0?0x127da7:0xcb3661)
   for(let k=0;k<3;k++)block(x+s*.78,y,3.45+k*.33,1.03-.17*k,.073,.074,0xfdf4d4)
  }
  for(let j=0;j<13;j++){
   const x=959+s*(23+random()*3),y=1175+j*5.2
   for(let k=0;k<3;k++){
    const u=x+s*random()*2,v=y+k*1.7
    if(clear(u,v,1.35))bush(u,v,.58,1.2,.83,1.55,k?0x487635:0x5e922f)
   }
  }
  // Welcome lettering on a low stone plinth beside the open vehicle lane.
  const x=945+s*16.8
  block(x,1417,.38,15,.91,.7,stone)
  block(x,1417,.79,14.4,.73,.14,0xe9e1d6)
 }
 const merged=new T.Mesh(mergeGeometries(parts),new T.MeshStandardMaterial({vertexColors:true,roughness:.83}))
 merged.castShadow=merged.receiveShadow=true;group.add(merged)
 const core=new T.Mesh(mergeGeometries(shrubs),new T.MeshLambertMaterial({vertexColors:true}))
 core.receiveShadow=true;group.add(core)
 const g=new T.PlaneGeometry(1,1),n=g.attributes.normal
 for(let i=0;i<n.count;i++)n.setXYZ(i,0,.98,.2)
 const mat=new T.MeshLambertMaterial({map:broadleaf(),alphaTest:.32,side:T.DoubleSide})
 mat.onBeforeCompile=s=>{s.fragmentShader=s.fragmentShader.replace('#include <normal_fragment_begin>','#include <normal_fragment_begin>\nif (!gl_FrontFacing) normal=-normal;')}
 const border=new T.InstancedMesh(g,mat,sprigs.length)
 const tmp=new T.Object3D(),col=new T.Color()
 sprigs.forEach(([x,h,z,a,w,r,c],i)=>{
  tmp.position.set(x-825,h,z-760.5);tmp.rotation.set(.57,a,.24*Math.cos(a),'YXZ')
  tmp.scale.set(1.37*w,1.58*r,1);tmp.updateMatrix()
  border.setMatrixAt(i,tmp.matrix);border.setColorAt(i,col.setHex(c).multiplyScalar(1.4))
 })
 border.receiveShadow=true;group.add(border)
 group.scale.setScalar(unit);scene.add(group)
 let winter
 return (x,y,season)=>{
  group.visible=x>772&&x<1148&&y>930
  if(winter===(season===2))return
  winter=season===2
  core.material.vertexColors=!winter
  core.material.color.setHex(winter?0xadb9b9:0xffffff)
  core.material.needsUpdate=true
  border.visible=!winter
 }
}

