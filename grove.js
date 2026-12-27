import * as T from './vendor/three.module.js'
import {mergeGeometries} from './vendor/utils/BufferGeometryUtils.js'
import {unit} from './terrain.js'
import {planted} from './tree-anchors.js'

// Replace only the redundant crown solids in the two combined landmark meshes.
// The forecourt's metal rails, stone piers and circular paving stay in place.
function trim(model){
 model.traverse(o=>{
  if(!o.isMesh)return
  const gate=o.name.includes('秋景前庭'),ring=o.name.startsWith('p33_')
  if(!gate&&!ring)return
  const g=o.geometry,idx=g.index?.array,p=g.attributes.position
  if(!idx)return
  const next=[]
  for(let i=0;i<idx.length;i+=3){
   const a=idx[i],b=idx[i+1],c=idx[i+2]
   const top=Math.max(p.getY(a),p.getY(b),p.getY(c))/unit
   const x=p.getX(a)/unit+825,z=p.getZ(a)/unit+760.5
   if(gate?Math.abs(x-945)>33&&top>5:Math.hypot(x-958,z-1143)>43&&top>2.7)continue
   next.push(a,b,c)
  }
  g.setIndex(next)
 })
}
function random(seed){
 return ()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
}
// A reusable cut-out branch cluster. Each canopy contains multiple independent
// tiers of leaf bunches, each facing out along its own branch normal.
function foliage(){
 const cvs=document.createElement('canvas'),rand=random(392)
 cvs.width=cvs.height=256
 const g=cvs.getContext('2d')
 for(let j=0;j<17;j++){
  const a=j*2.39996,r=18+rand()*74,x=128+Math.cos(a)*r,y=128+Math.sin(a)*r
  g.strokeStyle='#766956';g.lineWidth=1.6
  g.beginPath();g.moveTo(128,147);g.quadraticCurveTo(x,149,x,y);g.stroke()
  for(let i=0;i<54;i++){
   const k=rand()*6.28,d=Math.sqrt(rand())*36
   const t=Math.floor(138+rand()*116)
   g.fillStyle='rgb('+t+','+t+','+(t*.91)+')'
   g.beginPath();g.ellipse(x+d*Math.cos(k),y+d*Math.sin(k),1.65+rand()*3.5,4+rand()*5,k+rand()-.5,0,6.284);g.fill()
  }
 }
 const tex=new T.CanvasTexture(cvs);tex.colorSpace=T.SRGBColorSpace
 return tex
}
const V=(...a)=>new T.Vector3(...a),up=V(0,1,0)
function shape(detail,species=0){
 const rand=random(663)
 const limbs=[],tufts=[]
 function branch(a,b,r,s){
  const u=b.clone().sub(a)
  const g=new T.CylinderGeometry(s,r,u.length(),detail?6:4,1,true)
  const m=a.clone().add(b).multiplyScalar(.5)
  limbs.push(g.applyQuaternion(new T.Quaternion().setFromUnitVectors(up,u.normalize())).translate(m.x,m.y,m.z))
 }
 branch(V(0,0,0),V(.004,species===1?.92:species===2?.81:.685,.017),species===2?.023:.029,.012)
 for(let i=0;i<(species===1?(detail?26:10):(detail?16:6));i++){
  const a=i*2.4,h=species===1?.34+.62*(i/(detail?25:9)):.49+.46*rand(),r=species===1?(.27+.08*rand())*(1.14-h):(.128+.217*rand())*(1.39-h)
  const top=V(Math.cos(a)*r,h,Math.sin(a)*r)
  if(detail)branch(V(0,h*.59,0),top,.015,.0037)
  const size=species===1?(.39+.17*rand())*(1.55-h):detail?.35+rand()*.15:.62
  const tuft=new T.PlaneGeometry(size,size,detail?2:1,detail?2:1)
  const p=tuft.attributes.position
  for(let j=0;j<p.count;j++)p.setZ(j,-1.7*(p.getX(j)**2+p.getY(j)**2)+rand()*.05)
  tuft.rotateX(-.21-rand()*.7).rotateY(1.57-a).rotateZ(.27*(rand()-.5)).translate(...top.toArray())
  // Point normals mostly upward so the underside reads as transmitted foliage.
  const n=tuft.attributes.normal
  for(let j=0;j<n.count;j++){
   const m=V(.44*Math.cos(a)+p.getX(j),.84,.44*Math.sin(a)+p.getZ(j)).normalize()
   n.setXYZ(j,m.x,m.y,m.z)
  }
  tufts.push(tuft)
 }
 return [mergeGeometries(limbs),mergeGeometries(tufts)]
}
export function grove(scene,model,terrain,renderer,overview=false){
 trim(model)
 const wood=new T.MeshLambertMaterial({color:0x725441}),birch=new T.MeshLambertMaterial({color:0xb8b2a0}),pine=new T.MeshLambertMaterial({color:0x6b5340})
 const leaf=new T.MeshLambertMaterial({map:foliage(),alphaTest:.44,side:T.DoubleSide})
 const breeze={value:0}
 leaf.onBeforeCompile=s=>{
  s.uniforms.summerWind=breeze
  s.vertexShader='uniform float summerWind;\n'+s.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
   vec2 root41=instanceMatrix[3].xz;
   float t41=summerWind+dot(root41,vec2(.72,.16));
   transformed.x+=.008*position.y*position.y*(sin(t41)+.55*sin(t41*1.3+position.x*5.));
   transformed.z+=.003*sin(t41*1.55+position.z*7.)*position.y;`)
 }
 const tree=(detail,max,species=0)=>shape(detail,species).map((geo,i)=>{
  const mesh=new T.InstancedMesh(geo,i?leaf:species===2?birch:species===1?pine:wood,max)
  mesh.count=0;mesh.receiveShadow=true;mesh.castShadow=detail||overview
  mesh.frustumCulled=true;mesh.name=detail?'行道树近景':'远处林带'
  scene.add(mesh);return mesh
 })
 const near=tree(true,overview?1:120),far=tree(false,overview?planted.length:1350)
 const groups=overview?[near]:[near,tree(true,120,1),tree(true,120,2)]
 const anchors=planted.map(([x,y,h,w],n)=>({x,y,h,w,n,d:0}))
 const bins=new Map(),cell=x=>Math.floor(x/96)
 if(!overview)for(const a of anchors){
  const k=cell(a.x)+cell(a.y)*256
  if(!bins.has(k))bins.set(k,[])
  bins.get(k).push(a)
 }
 const palettes=[[0x9ca745,0xcca32a,0xd3872c,0xdeb234,0x977738,0xdcab41,0x447251,0x739133],[0x639643,0x527d3b,0x48804a,0x396b38,0x6da948],[0xd3dccf,0x889c9c,0xb7c9c1,0xd4dedb],[0x93b94e,0x559751,0x76ab48,0xaac56c,0x5a8b37]]
 const m=new T.Object3D(),col=new T.Color()
 let px=-999,py=0,last=''
 return (x,y,level,season,clock)=>{
  if(level>0)breeze.value=clock
  const cfg=level+':'+season
  if(last===cfg&&Math.hypot(x-px,y-py)<13)return
  last=cfg;px=x;py=y
  const temp=overview?anchors:[],radius=[158,235,304][level],limit=radius*radius
  if(!overview){
   for(let j=cell(y-radius);j<=cell(y+radius);j++)for(let i=cell(x-radius);i<=cell(x+radius);i++){
    const bucket=bins.get(i+j*256)
    if(!bucket)continue
    for(const a of bucket){
     a.d=(x-a.x)**2+(y-a.y)**2
     if(a.d<limit)temp.push(a)
    }
   }
   temp.sort((a,b)=>a.d-b.d||a.n-b.n)
  }
  for(const mesh of [...groups.flat(),...far])mesh.count=0
  for(const a of temp){
   const detailed=!overview&&a.d<[38,71,100][level]**2&&groups.reduce((s,q)=>s+q[0].count,0)<[24,72,120][level]
   const species=a.n%11<2?1:a.n%11<4?2:0
   const pair=detailed?groups[species]:far
   if(pair[0].count>=pair[0].instanceMatrix.count)break
   const h=a.h*unit
   m.position.set((a.x-825)*unit,0,(a.y-760.5)*unit)
   m.rotation.y=(a.n*1.713)%6.28
   const w=h*a.w*(.78+.074*(a.n%5))*(species===1?.82:species===2?.91:1)
   m.scale.set(w,h,w);m.updateMatrix()
   const colors=palettes[season]
   col.setHex(species===1?(season===2?0x93b3ad:0x34674c):colors[(a.n*23+Math.floor(a.x/50))%colors.length]).multiplyScalar(1.28)
   pair[1].setColorAt(pair[1].count,col)
   for(const mesh of pair)mesh.setMatrixAt(mesh.count++,m.matrix)
  }
  for(const obj of [...groups.flat(),...far]){
   obj.instanceMatrix.needsUpdate=true
   obj.computeBoundingSphere()
   if(obj.instanceColor)obj.instanceColor.needsUpdate=true
  }
  renderer.shadowMap.needsUpdate=true
 }
}
