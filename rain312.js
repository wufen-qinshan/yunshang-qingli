import * as T from './vendor/three.module.js'
import {mergeGeometries} from './vendor/utils/BufferGeometryUtils.js'

// All walkers share the same two shapes. life.js can instance them by geometry.
const silks=[0x277f92,0xc35543,0xe6a441,0x426398,0x9072af,0x438679]
let silk,frame
const paints=new Map()
function patterns(){
 const pos=[],colors=[],ribs=[]
 function panel(a,b,c,v){
  pos.push(...a,...b,...c,...a,...c,...b)
  for(const f of [v,v,v,v*.62,v*.62,v*.62])colors.push(f,f,f)
 }
 function rod(a,b,r){
  const delta=b.clone().sub(a)
  ribs.push(new T.CylinderGeometry(r,r,delta.length(),5).applyQuaternion(
   new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),delta.normalize())
  ).translate(...a.clone().lerp(b,.5).toArray()))
 }
 const Y=y=>new T.Vector3(0,y,0)
 rod(Y(-.13),Y(1.015),.009);rod(Y(-.13),Y(.06),.021);rod(Y(.97),Y(1.017),.024)
 for(let i=0;i<8;i++){
  function point(r,u){
   const t=(i+u)*Math.PI/4,arc=Math.sin(Math.PI*u),d=.633*r*(1-.051*arc)
   return [d*Math.sin(t),.977-.235*r*r-.052*r+.037*arc*r*r,d*Math.cos(t)]
  }
  rod(Y(.716),new T.Vector3(...point(.64,0)),.005)
  for(let j=0;j<4;j++){
   const r=[0,.38,.73,.946,1][j],s=[.38,.73,.946,1][j]
   rod(new T.Vector3(...point(r,0)),new T.Vector3(...point(s,0)),.006)
   for(let k=0;k<4;k++){
    const a=point(r,k/4),b=point(s,k/4),c=point(s,(k+1)/4),d=point(r,(k+1)/4)
    const tint=j===3?1.65:i%2?.81:1
    panel(a,b,c,tint)
    if(j)panel(a,c,d,tint)
   }
  }
 }
 silk=new T.BufferGeometry()
 silk.setAttribute('position',new T.Float32BufferAttribute(pos,3))
 silk.setAttribute('color',new T.Float32BufferAttribute(colors,3))
 silk.computeVertexNormals()
 frame=mergeGeometries(ribs)
 ribs.forEach(g=>g.dispose())
}
function paint(color,vertexColors=false){
 if(!paints.has(color))paints.set(color,new T.MeshStandardMaterial({color,vertexColors,roughness:.51}))
 return paints.get(color)
}
export function umbrella(root,limb,index){
 if(!silk)patterns()
 const group=new T.Group(),{arm,elbow,hand}=limb
 group.name='高原雨季 · 八骨伞'
 group.add(new T.Mesh(silk,paint(silks[index%silks.length],true)),new T.Mesh(frame,paint(0x354454)))
 root.add(group)
 return function hold(show,t){
  group.visible=show
  if(!show)return
  arm.rotation.set(.24,0,.055)
  elbow.rotation.set(1.83,.33,0)
  hand.rotation.set(-.47,.36,-.2)
  // Follow the animated wrist in root space, without inheriting its rotation.
  group.position.set(0,0,-.026)
  for(let bone=hand;bone!==root;bone=bone.parent){
   bone.updateMatrix()
   group.position.applyMatrix4(bone.matrix)
  }
  group.rotation.set(.225+.018*Math.cos(2*t),.07*Math.sin(t),.134+.016*Math.sin(t*2.7))
 }
}
