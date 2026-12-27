import * as T from './vendor/three.module.js'
import {mergeGeometries} from './vendor/utils/BufferGeometryUtils.js'
import {clear} from './clearance63.js'
import {unit} from './terrain.js'
// Local campus grid. Details based on the university's entrance and axis photos.
// These are decorative meshes, kept outside the 9-grid-unit central passage.
export function gardens51(scene){
 const group=new T.Group(),parts=[]
 let seed=1471
 const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
 function piece(mesh,x,y,z,color){
  let g=mesh.index?mesh.toNonIndexed():mesh
  g.translate(x-825,z,y-760.5)
  const c=new T.Color(color),v=new Float32Array(g.attributes.position.count*3)
  for(let i=0;i<v.length;i+=3)c.toArray(v,3*i)
  g.setAttribute('color',new T.BufferAttribute(v,3));parts.push(g)
 }
 const block=(x,y,z,w,d,h,c)=>piece(new T.BoxGeometry(w,h,d),x,y,z,c)
 const bush=(x,y,z,w,h,d,c)=>piece(new T.IcosahedronGeometry(1,0).scale(w,h,d).rotateY(random()*.45),x,y,z,c)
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
   for(let k=0;k<6;k++){
    const xx=x+s*random()*2.2,yy=y+random()*5
    bush(xx,yy,.48,1.18,.52+random()*.24,1.45,[0x435f2b,0x679047,0x729342][k%3])
    bush(xx-s*.68,yy,.92,.3,.28,.3,k%3?0xb82546:0xffae42)
   }
  }
  for(const [x,y] of [[945+s*13.9,1427],[945+s*14.5,1450],[959+s*30,1195],[959+s*30,1234],[961+s*33,1055],[961+s*33,1091]]){
   if(!clear(x,y,1.35))continue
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
 group.scale.setScalar(unit);scene.add(group)
}

