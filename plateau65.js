import * as T from './vendor/three.module.js'
import {unit,makeTrack,canWalk} from './terrain.js'
import {plan} from './walk.js'
import {ring63} from './clearance63.js'

// Positions follow the six 15-bay façades in campus_v21.py. Only the
// south-facing upper storeys receive balcony details. Leave entrances open.
export function exterior65(scene){
 const sites=[[883,270],[996,304],[1431,648],[1537,652],[1425,786],[1530,791]]
 const geo=new T.BoxGeometry(),mat=new T.MeshStandardMaterial({roughness:.76})
 const parts=[],obj=new T.Object3D(),color=new T.Color()
 const metal=0x47565b,stone=0xdaccb8
 function section(x,z,build){
  const pieces=[]
  function bar(u,v,h,w,d,t,c){pieces.push([u,v,h,w,d,t,c])}
  build(bar)
  const m=new T.InstancedMesh(geo,mat,pieces.length)
  m.name='立面细部 · '+x
  m.position.set((x-825)*unit,0,(z-760.5)*unit)
  m.scale.setScalar(unit)
  pieces.forEach(([u,v,h,w,d,t,c],i)=>{
   const level74=q=>q<4.5?q*(3.9/unit)/4.5:q<27?3.9/unit+(q-4.5)*(3.6/unit)/4.5:21.9/unit+q-27;const isDorm=sites.some(([a,b])=>x===a&&Math.abs(z-b-44.65)<.001);const bot=isDorm?level74(h-t/2):h-t/2,top=isDorm?level74(h+t/2):h+t/2;obj.position.set(u,(top+bot)/2,v);obj.scale.set(w,top-bot,d);obj.updateMatrix()
   m.setMatrixAt(i,obj.matrix);m.setColorAt(i,color.setHex(c))
  })
  m.computeBoundingSphere();m.receiveShadow=true
  scene.add(m);parts.push(m)
 }
 sites.forEach(([x,z],k)=>section(x,z+44.65,bar=>{
  for(const i of [-6,-4,-2,2,4,6]){
   const u=i*4.41
   for(let row=1;row<6;row++){
    if(row===1&&Math.abs(i)<=2)continue
    const h=1.46+row*4.5
    bar(u,.51,h,3.71,1.32,.17,stone)
    for(const side of [-1,1]){
     bar(u+side*1.72,.59,h+.55,.09,1.16,1.1,metal)
     bar(u+side*1.72,1.13,h+.53,.08,.08,1.04,metal)
    }
    bar(u,1.13,h+1.08,3.56,.095,.105,metal)
    bar(u,1.13,h+.29,3.56,.085,.065,metal)
    for(let a=-3;a<=3;a++)bar(u+a*.43,1.14,h+.67,.045,.06,.76,metal)
    const seed=(k*37+row*7+i*11+101)%11
    if(seed<4){
     bar(u-.68,1.22,h+.87,1.05,.069,.84,[0xab6650,0x4b8094,0xe3cf9c,0x859796][seed])
     bar(u-.68,1.265,h+.65,1.06,.025,.09,0xf1e5d4)
    }else if(seed<8){
     bar(u+.89,.69,h+.31,.93,.57,.43,0x996752)
     bar(u+.89,.68,h+.62,.84,.51,.31,0x4d7245)
    }
   }
  }
  for(const s of [-1,1]){
   bar(s*33.19,.13,14,.18,.22,26.5,metal)
   for(let j=0;j<6;j++){
    const h=2.17+j*4.5
    bar(s*31.03,.6,h,1.6,.86,.86,0xb6b9b2)
    for(let a=0;a<4;a++)bar(s*31.03,1.045,h-.24+a*.155,1.26,.035,.066,0x5b6767)
   }
  }
 }))
 // Narrow-window reveals on the real east elevation of the Wangyuan model.
 section(869,1133,bar=>{
  for(let j=-12;j<=12;j++)for(const h of [2,6.2,13.4,18.6]){
   if(h<10&&Math.abs(j)<3)continue
   const H=h<10?2:4.05
   for(const s of [-1,1])bar(.03,j*3.8+s*.91,h+H/2,.54,.12,H+.1,0xb99676)
   bar(.02,j*3.8,h-.08,.61,2.06,.17,stone)
   bar(.12,j*3.8,h+H+.12,.84,2.15,.17,metal)
  }
 })
 for(const [x,z] of [[1081,1192],[825,1185],[676,1180],[1216,1211]]){
  section(x,z,bar=>{
   bar(0,4.08,8.97,22.4,3.52,.26,metal)
   for(let k=-14;k<=14;k++)bar(k*.756,4.09,9.19,.19,3.53,.18,0xbf975e)
   for(const s of [-1,1]){
    bar(s*9.35,4.88,4.49,.45,.45,8.98,0xbaac98)
    bar(s*9.35,5.14,4.43,.21,.09,7.29,0x6d635c)
   }
  })
 }
 return (x,z,level)=>{
  const max=[64,120,215][level]
  for(const m of parts){
   const d=Math.hypot((x-825)*unit-m.position.x,(z-760.5)*unit-m.position.z)
   m.visible=d<max+(m.visible?9:0)
  }
 }
}

// Each flight is one deforming mesh. Wing roots never move away from the body.
export function flights65(scene){
 const positions=new Float32Array(12*3*3*2),g=new T.BufferGeometry()
 const xyz=new T.BufferAttribute(positions,3).setUsage(T.DynamicDrawUsage)
 g.setAttribute('position',xyz)
 const birds=new T.Mesh(g,new T.MeshBasicMaterial({color:0x394351,side:T.DoubleSide}))
 birds.frustumCulled=false;birds.name='高原 · 飞鸟';scene.add(birds)
 return (camera,t,level)=>{
  const doc=document.documentElement
  birds.visible=level>0&&doc.dataset.light!=='night'&&doc.dataset.weather!=='rain'&&!doc.classList.contains('quiet27')
  if(!birds.visible)return
  birds.position.copy(camera.position)
  const angle=t*.084+.64
  birds.rotation.y=angle
  for(let i=0;i<12;i++){
   const side=i%2?-1:1,n=Math.floor(i/2)
   const x=side*(n*2.63+1.04)+Math.sin(t*.51+i)*.7
   const y=14.5+Math.cos(i*18)*1.6+Math.sin(t*.43+i)*.33
   const z=-80+n*3.1+Math.sin(t*.35+i)*2
   const rise=.34*Math.sin(5.2*t+i*2.34)*(.6+.4*Math.sin(i+t*.56))
   for(let j=0;j<2;j++){
    const k=i*6+j*3
    xyz.setXYZ(k,x-.31,y,z);xyz.setXYZ(k+1,x+.28,y,z)
    xyz.setXYZ(k+2,x+.11,y+rise,z+(j?1:-1)*.83)
   }
  }
  xyz.needsUpdate=true
 }
}

// Follow the existing campus pedestrian graph. Do not let background
// residents cross the racing lanes or walk through a building shortcut.
export function trips65(terrain){
 const ids=[[2,3,5,4],[2,4],[3,5],[0,1,7],[0,6],[1,6],[6,7],[4,5],[15,33,22],[15,14,17],[16,15,22],[19,20,21],[19,22],[21,17],[14,17],[14,18],[14,20],[18,19],[16,21],[17,22],[20,22],[21,22],[19,33],[22,33],[16,14],[13,12,6],[23,25]]
 const legs=[]
 function safe(x,y){
  if(!canWalk(terrain,x,y))return false
  for(const line of ring63)for(let i=1;i<line.length;i++){
   const [a,b]=line[i-1],dx=line[i][0]-a,dy=line[i][1]-b
   const u=Math.min(1,Math.max(0,((x-a)*dx+(y-b)*dy)/(dx*dx+dy*dy)))
   if(((x-a-u*dx)**2+(y-b-u*dy)**2)*unit*unit<8.15**2)return false
  }
  return true
 }
 for(const stops of ids){
  const points=[]
  for(let i=1;i<stops.length;i++){
   const route=plan('p'+String(stops[i-1]).padStart(2,'0'),'p'+String(stops[i]).padStart(2,'0'))
   if(!route){points.length=0;break}
   points.push(...route.points.slice(i===1?0:1))
  }
  if(!points.length)continue
  const at=makeTrack({points}),meters=points.slice(1).reduce((sum,[x,y],i)=>sum+Math.hypot(points[i][0]-x,points[i][1]-y)*unit,0)
  let allowed=true
  for(let d=0;d<meters;d+=.6)if(!safe(...at(d))){allowed=false;break}
  if(!allowed||!safe(...at(meters)))continue
  const speed=1.31+.11*(legs.length%4)
  const dorm=stops.every(n=>n<=11),library=stops.includes(22),plaza=stops.includes(33),sport=stops.some(n=>n>=23&&n<=25)
  const phases=dorm?[0,3,7]:sport?[5]:library?[1,2,4,6]:plaza?[2,3,5,6]:[1,2,4,5]
  legs.push({stops,at,meters,speed,phases})
 }
 return legs
}
