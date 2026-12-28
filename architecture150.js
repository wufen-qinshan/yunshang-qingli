import * as T from './vendor/three.module.js'
import {broadleaf} from './grove.js'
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
 // Door hardware and transoms follow the exterior plane of each existing mesh.
 // Keep the entire batch behind the first tread, outside the footpath graph.
 const bronze=0x9b8057,trim=0x31434b,brass=0xc6ac7d
 const courts=[[883,270],[996,304],[1431,648],[1537,652],[1425,786],[1530,791]]
 function entrance(x,z,w,bottom,top,pairs,dorm=false){
  batch(x,z,bar=>{
   const h=top-bottom,transom=dorm?5.01:bottom+3.88
   const jamb=i=>i===0?-w*.5:i===pairs*2?w*.5:(i-pairs)*(dorm?2.335:2.38)
   for(let i=0;i<=pairs*2;i++){
    const u=jamb(i)
    bar(u,.06,bottom+h*.5,i%2?.055:.114,.119,h,trim)
    if(i%2===0)bar(u-.035,.13,bottom+h*.5,.029,.03,h,brass)
    if(i===pairs*2)break
    const next=jamb(i+1)
    const center=(u+next)*.5,span=next-u
    bar(center,.096,bottom+.16,span-.055,.047,.29,trim)
    bar(center,.105,bottom+1.54,span-.07,.031,.067,0xb0c4c5)
    for(let k=-2;k<=2;k++)bar(center+k*.16,.115,bottom+1.69,.072,.022,.045,0xe0d4b8)
    if(!dorm&&(i===1||i===2||i===pairs*2-2||i===pairs*2-3)){
     const pull=center+(i%2?1:-1)*(.5*span-.19)
     bar(pull,.21,bottom+1.48,.065,.07,1.35,brass)
     for(const dy of [-.54,.54])bar(pull,.155,bottom+1.48+dy,.078,.14,.074,bronze)
    }
   }
   for(const y of [bottom,transom,top-.12])bar(0,.086,y,w,.16,.13,trim)
   bar(0,.17,transom-.066,w,.033,.026,brass)
   if(!dorm){
    for(const s of [-1,1]){
     bar(s*9.72,4.297,8.9,.038,.057,2.1,bronze)
     for(let k=0;k<4;k++)bar(s*(8.18+.36*k),4.297,8.9,.058,.052,.25+.3*k,brass)
    }
    for(const y of [7.71,10.11])bar(0,4.287,y,19.82,.063,.045,bronze)
   }
  })
 }
 for(const [x,z] of [[1081,1195],[825,1188],[676,1183],[1216,1214]])entrance(x,z+.223,18,1.18,7.77,4)
 for(const [x,z] of courts)entrance(x,z+47.74,9.24,1.15,8.01,2,true)
 batch(968,913.62,bar=>{
  for(const height of [3.48,7.18,7.31,12.12])bar(0,.085,height,42.96,.14,.082,trim)
  for(let i=-6;i<=6;i++){
   const u=3.19*i
   bar(u,.11,4.98,3.05,.043,.075,brass)
   bar(u,.08,3.61,3.05,.07,.27,trim)
   for(let k=-3;k<=3;k++)bar(u+k*.26,.13,5.13,.089,.028,.052,0xe6d7bd)
  }
  for(const y of [12.42,14.4])bar(0,2.245,y,34.8,.083,.045,bronze)
 })
 // Shade fins cast a narrow reveal on the upper window bays.
 batch(968,905.41,bar=>{
  for(let col=-15;col<=15;col++){
   const u=col*3.2
   bar(u,0,25.32,.089,.28,20.36,0x806047)
   bar(u,.15,25.32,.047,.022,20.36,0xd3bc94)
  }
  for(let row=0;row<=6;row++){
   bar(0,.047,15.05+row*3.4,96.06,.36,.15,0x796450)
   bar(0,.24,15.09+row*3.4,96.06,.054,.047,0xe0c7a6)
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
 // A single instanced planter border per court. Snow covers the leaf layer.
 const plant=new T.PlaneGeometry(1.48,.87)
 const foliage=new T.MeshLambertMaterial({map:broadleaf(),side:T.DoubleSide,alphaTest:.32})
 const matrix=new T.Object3D(),tone=new T.Color(),borders=[]
 for(const [x,z] of courts){
  const m=new T.InstancedMesh(plant,foliage,168)
  m.position.set((x-825)*unit,0,(z+50.05-760.5)*unit)
  m.scale.setScalar(unit)
  let k=0
  for(const side of [-1,1])for(let i=0;i<42;i++)for(let j=0;j<2;j++){
   const a=2.4*i+1.9*j
   matrix.position.set(side*(10.98+i*.514),1.81+.078*Math.sin(a),.3+.38*Math.cos(a))
   matrix.rotation.set(.33+Math.cos(a)*.26,Math.sin(a)*1.21,.38*Math.cos(a),'YXZ')
   matrix.updateMatrix();m.setMatrixAt(k,matrix.matrix)
   m.setColorAt(k++,tone.setHex([0x557a39,0x7d9940,0x60823a,0x87a846][(i+j)%4]))
  }
  m.receiveShadow=true;m.computeBoundingSphere();group.add(m);borders.push([m,x,z])
 }
 return (x,z,level)=>{
  const snow=document.documentElement.dataset.season==='snow'
  for(const [mesh,u,v] of batches)mesh.visible=Math.hypot(x-u,z-v)<[150,260,430][level]
  for(const [mesh,u,v] of borders)mesh.visible=!snow&&Math.hypot(x-u,z-v)<[86,116,146][level]
 }
}