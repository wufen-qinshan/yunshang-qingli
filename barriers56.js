import * as T from './vendor/three.module.js'
import {mergeGeometries} from './vendor/utils/BufferGeometryUtils.js'
import {player52,box52,overlap52} from './traffic52.js'
import {sample,spans} from './circuit49.js'
import {unit} from './terrain.js'

// Only these movable props report damage. A wall, person or road never does.
export function barriers(scene){
 const parts=[]
 function box(x,y,z,w,h,d,c,rot=0){
  const g=new T.BoxGeometry(w,h,d).rotateZ(rot).translate(x,y,z).toNonIndexed()
  const rgb=new Float32Array(g.attributes.position.count*3),color=new T.Color(c)
  for(let i=0;i<rgb.length;i+=3)color.toArray(rgb,i)
  g.setAttribute('color',new T.BufferAttribute(rgb,3));parts.push(g)
 }
 for(const s of [-1,1]){
  box(s*.56,.08,0,.26,.12,.52,0x243442)
  box(s*.56,.53,0,.115,1,.12,0xff842a)
  box(s*.56,1.08,0,.15,.13,.15,0xffdb60)
 }
 box(0,.71,0,1.61,.39,.148,0xff6a23)
 for(let j=-3;j<=3;j++)box(j*.207,.71,0,.104,.365,.162,0xfff7dc,-.46)
 box(0,.32,0,1.26,.084,.11,0xf17c24)
 const nodes=[]
 for(const [i,len] of spans.entries()){
  for(const d of [60,182,318,len-68]){
   const t=sample(i,d),v=t.at(6.13,.052)
   nodes.push({v,rot:t.rot,bounds:box52(v.x,v.z,-t.rot,.81,.24),age:-1})
  }
 }
 const mesh=new T.InstancedMesh(mergeGeometries(parts),new T.MeshStandardMaterial({vertexColors:true}),nodes.length)
 mesh.frustumCulled=false;mesh.receiveShadow=true;scene.add(mesh)
 const obj=new T.Object3D()
 let count=0
 function paint(o,i){
  const t=Math.max(0,o.age),u=Math.min(1,t/.68)
  obj.position.copy(o.v).addScaledVector(o.dir||o.v,1-(1-u)**3)
  obj.position.y=.052+.27*u+.57*(4*u*(1-u))
  obj.rotation.set(-1.54*u,o.rot+.43*u,.18*Math.sin(Math.PI*u),'YXZ')
  obj.updateMatrix();mesh.setMatrixAt(i,obj.matrix);mesh.instanceMatrix.needsUpdate=true
 }
 function reset(){count=0;nodes.forEach((o,i)=>{o.age=-1;paint(o,i)})}
 reset()
 function topple(o,a,speed){
  if(o.age>=0)return null
  o.age=0;count++
  o.dir=new T.Vector3(Math.cos(o.rot),0,-Math.sin(o.rot)).multiplyScalar(2.65)
  return '撞倒施工护栏'
 }
 function hit(p){
  const player=player52(p)
  for(const o of nodes)if((o.age<0||o.age<.68)&&overlap52(o.bounds,player))return o
 }
 function update(dt){
  nodes.forEach((o,i)=>{
   if(o.age<0||o.age>=.68)return
   o.age+=dt;paint(o,i)
  })
 }
 function radar(g){
  for(const o of nodes)if(o.age<0){
   const x=o.v.x/unit+825,y=o.v.z/unit+760.5
   g.fillStyle='#ff892a';g.fillRect(x-3,y-3,6,6);g.strokeStyle='#642707';g.lineWidth=1.25;g.strokeRect(x-3,y-3,6,6)
  }
 }
 return {reset,topple,hit,update,radar,get count(){return count}}
}