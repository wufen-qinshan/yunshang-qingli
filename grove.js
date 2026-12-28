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
// The same branching pattern supplies all distances. Local Y is a fraction of tree height.
const V=(...a)=>new T.Vector3(...a),up=V(0,1,0),tau=Math.PI*2
function surface(size,draw){
 const canvas=document.createElement('canvas')
 canvas.width=canvas.height=size
 draw(canvas.getContext('2d'))
 const tex=new T.CanvasTexture(canvas)
 tex.colorSpace=T.SRGBColorSpace
 return tex
}
// A spray has a woody centre, branchlets and loose leaves at the tips.
function spray(needle,winter=false){
 const rand=random(needle?453:883)
 return surface(384,g=>{
  g.lineCap='round'
  function twig(x,y,u,v,lw,col){
   g.beginPath();g.moveTo(x,y);g.lineTo(u,v)
   g.strokeStyle=col;g.lineWidth=lw;g.stroke()
  }
  function leaf(x,y,angle,d,w,b){
   g.fillStyle='rgb('+b+','+b+','+(b*.93)+')'
   if(needle){g.beginPath();g.ellipse(x,y,d,w,angle,0,tau);g.fill();return}
   const dx=Math.cos(angle)*d,dy=Math.sin(angle)*d,rx=Math.sin(angle)*w,ry=-Math.cos(angle)*w
   g.beginPath();g.moveTo(x-dx,y-dy)
   g.bezierCurveTo(x-.62*dx+rx*1.7,y-.62*dy+ry*1.7,x+.39*dx+rx,y+.39*dy+ry,x+dx,y+dy)
   g.bezierCurveTo(x+.14*dx-rx,y+.14*dy-ry,x-.6*dx-1.81*rx,y-.6*dy-1.81*ry,x-dx,y-dy);g.fill()
   if(d>6)twig(x-dx,y-dy,x+dx*.62,y+dy*.62,.81,'#fffce659')
  }
  for(let j=0;j<(needle?13:10);j++){
   const a=-1.57+(j-(needle?6:4.5))*(needle?.218:.277)+rand()*.1
   const len=needle?145+164*(-Math.sin(a)):Math.min(295,Math.max(125,245-63*Math.sin(a)-Math.abs(j-4.5)*31))*(.8+.24*rand())
   const x0=192,y0=335,x1=x0+Math.cos(a)*Math.min(len,139),y1=y0+Math.sin(a)*len
   twig(x0,y0,x1,y1,winter?4:2.4,winter?'#93867a':'#786952')
   for(let q=0;q<13;q++){
    const t=.16+q*.067,side=q%2?1:-1,k=a+side*(.6+.5*rand())
    const x=x0+(x1-x0)*t,y=y0+(y1-y0)*t
    const l=(18+rand()*53)*(1.26-.6*t)
    const u=x+l*Math.cos(k),v=y+l*Math.sin(k)
    twig(x,y,u,v,winter?2.45:1.3,winter?'#b4aea0':'#978975')
    if(winter){
     if(q%3===0)twig(x,y-2,u,v-2,3.8,'#fafafa')
     continue
    }
    const shade=110+rand()*91+36*t
    for(let i=0;i<(needle?17:8);i++){
     const s=rand(),angle=k+(i%2?1:-1)*(.35+rand()*.87)
     const d=needle?6+rand()*10:3.7+rand()*6.6
     const spread=(needle?4:11)*Math.sqrt(rand())
     const ax=x+(u-x)*s+Math.cos(angle)*(spread+d*.58)
     const ay=y+(v-y)*s+Math.sin(angle)*(spread+d*.58)
     const edge=Math.min(ax,ay,384-ax,384-ay)
     const width=needle?1.42+rand()*1.28:2.6+rand()*3.28
     const light=Math.min(255,shade+83*rand()-4)
     if(edge>d)leaf(ax,ay,angle,d,width,light)
    }
   }
  }
 })
}
let branchMap
export function broadleaf(){return branchMap??=spray(false)}
function bark(){
 const rand=random(801)
 const tex=surface(128,g=>{
  g.fillStyle='#b8aa9b';g.fillRect(0,0,128,128)
  for(let i=0;i<720;i++){
   const x=rand()*128,y=rand()*128,h=rand()*48
   g.strokeStyle=rand()<.44?'#33281f50':'#fff8dd44';g.lineWidth=.5+rand()*2.2
   g.beginPath();g.moveTo(x,y);g.lineTo(x+rand()*3-1.5,y+h);g.stroke()
  }
 })
 tex.wrapT=T.RepeatWrapping
 return tex
}
function shade(geo,fn){
 const pos=geo.attributes.position,arr=new Float32Array(pos.count*3)
 for(let i=0;i<pos.count;i++){
  const c=fn(pos.getY(i),i)
  arr.set([c,c,c],3*i)
 }
 geo.setAttribute('color',new T.BufferAttribute(arr,3))
 return geo
}
function form(near,kind){
 const spruce=kind===1,slender=kind===2
 const rand=random(936+kind*632)
 const limbs=[],sprays=[]
 const tilt=(a,r,h)=>V(Math.cos(a)*r,h,Math.sin(a)*r)
 function branch(p,q,r,s,sides=5){
  const axis=q.clone().sub(p),length=axis.length(),mid=p.clone().lerp(q,.5)
  const geo=new T.CylinderGeometry(s,r,length,sides,1,true)
  geo.applyQuaternion(new T.Quaternion().setFromUnitVectors(up,axis.normalize())).translate(mid.x,mid.y,mid.z)
  const uv=geo.attributes.uv
  for(let i=0;i<uv.count;i++)uv.setY(i,uv.getY(i)*Math.max(1,length*6))
  limbs.push(shade(geo,y=>.54+Math.min(.43,y*2.7)+rand()*.18))
 }
 // A bent sheet aligned from the branch fork towards the tip, with soft radial normals.
 function bunch(base,dir,width,length,slope,weight){
  const geo=new T.PlaneGeometry(1,1,near?2:1,near?2:1)
  const {position:p,normal:n}=geo.attributes
  const side=tilt(dir+Math.PI/2,1,0),out=tilt(dir,1,0)
  const roll=Math.sin(dir*17+slope*19)*.36
  for(let j=0;j<p.count;j++){
   const u=p.getX(j),v=p.getY(j)+.5
   const pt=base.clone().addScaledVector(side,u*width*(.72+.28*Math.sin(Math.PI*v)))
   pt.addScaledVector(out,(v-.14)*length*Math.cos(slope))
   const arch=spruce?-.14*Math.sin(Math.PI*v)-.32*u*u:.096*Math.sin(Math.PI*v)-.21*u*u
   pt.y+=length*((v-.14)*Math.sin(slope)+roll*u+(near?arch:0))
   p.setXYZ(j,pt.x,pt.y,pt.z)
   const normal=V(pt.x*1.6,.47+v*.5,pt.z*1.6).normalize()
   n.setXYZ(j,normal.x,normal.y,normal.z)
  }
  sprays.push(shade(geo,y=>weight*(.58+.59*y)))
 }
 const base=V(),foot=V(.002,.09,-.003),fork=V(-.009,.31,.009),middle=V(.013,.58,.002),tip=V(-.005,.92,.013)
 const radius=spruce?.017:slender?.014:.021
 if(near){
  branch(base,foot,radius*1.5,radius,8);branch(foot,fork,radius,radius*.81,7)
  branch(fork,middle,radius*.81,.009,6);branch(middle,tip,.009,.002)
  for(let j=0;j<5;j++)branch(foot,tilt(j*1.26,.05,-.005),radius*.7,radius*.27)
 }else branch(base,tip,radius,.003,4)
 if(spruce){
  const count=near?37:16
  for(let i=0;i<count;i++){
   const t=i/count,angle=i*2.399+rand()*.27
   const h=.174+t*.80+.021*Math.sin(i*1.61),len=(.30-.245*t)*(.77+.34*rand()),origin=V(0,h,0)
   if(near)branch(origin,tilt(angle,len*.68,h-.023),.006,.001,4)
   bunch(origin,angle,len*(near?1.07:1.77),len*1.32,.024+.77*t+rand()*.28,.69+.54*rand())
   if(near&&i<30){
    const fork=tilt(angle,len*.3,h-.012)
    bunch(fork,angle+.57,len*.78,len*.89,.11+rand()*.61,.86+rand()*.41)
    if(i%2===0)bunch(fork,angle-.6,len*.76,len*.84,.22+rand()*.44,.79+rand()*.54)
   }
  }
 }else{
  const count=near?16:7
  for(let i=0;i<count;i++){
   const t=i/count,a=i*2.4+rand()*.54,r=(slender?.119:.21)*(.75+.4*rand())*Math.sqrt(1-t*.87)
   const start=fork.clone().lerp(middle,t)
   const elbow=tilt(a-.28,r*.54,.39+.32*t+rand()*.065)
   const end=tilt(a,r,.47+.356*t+rand()*.085)
   if(near){
    branch(start,elbow,.011*(1-.5*t),.006)
    branch(elbow,end,.006,.0028,4)
   }
   const size=(slender?.228:.294)*(.78+.42*rand())
   for(let j=0;j<(near?3:2);j++){
    const dir=a+(j===0?0:j===1?1.22:-1.31)
    const slope=j===0?.19+rand()*.55:.87+rand()*.76
    const top=end.clone().add(tilt(dir,size*.34*Math.cos(slope),size*.29*Math.sin(slope)))
    if(near)branch(end,top,.003,.0008,3)
    bunch(near?end:elbow,dir,size*(near?1:1.84),size*(near?1:1.62),slope,.69+rand()*.48)
   }
  }
 }
 return [mergeGeometries(limbs),mergeGeometries(sprays)]
}
export function grove(scene,model,terrain,renderer,overview=false){
 trim(model)
 const trunk=bark(),breeze={value:0},calm=matchMedia('(prefers-reduced-motion:reduce)')
 const greens=[broadleaf(),spray(true)]
 let twigs
 const leaves=greens.map(map=>{
  const mat=new T.MeshLambertMaterial({map,alphaTest:.32,side:T.DoubleSide,vertexColors:true})
  // Let filtered leaf edges cover only part of an MSAA pixel on supported views.
  mat.alphaToCoverage=!!renderer.getContext?.().getContextAttributes()?.antialias
  mat.onBeforeCompile=s=>{
   s.uniforms.summerWind=breeze
   s.vertexShader='uniform float summerWind;\n'+s.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
    vec2 root=instanceMatrix[3].xz;
    float t=summerWind+dot(root,vec2(.31,.17));
    float flex=position.y*position.y*smoothstep(.12,.92,uv.y);
    float seed=fract(dot(root,vec2(.8167,.4559)));
    float angle=6.283*seed;
    float asymmetry=sin(angle+dot(position.xz,vec2(8.,5.)));
    transformed.xz+=flex*.058*vec2(cos(angle),sin(angle));
    transformed.y+=position.y*.041*asymmetry;
    float flicker=sin(t*3.8+dot(position.xz,vec2(38.,-24.)));
    transformed.y+=.006*flicker*flex*uv.y;
    transformed.x+=.009*flex*(sin(t)+.38*sin(2.6*t+position.x*9.));
    transformed.z+=.004*flex*sin(1.55*t+position.z*11.);`)
   s.fragmentShader=s.fragmentShader.replace('#include <normal_fragment_begin>',`#include <normal_fragment_begin>
    if (!gl_FrontFacing) normal=-normal;
    diffuseColor.rgb*=mix(.92,1.14,vMapUv.y);`)
  }
  return mat
 })
 const wood=[0x826550,0x765844,0xb7ad94].map(color=>new T.MeshLambertMaterial({color,map:trunk,vertexColors:true}))
 const meshList=[]
 function batch(geo,mat,max,name,shadow){
  const m=new T.InstancedMesh(geo,mat,max)
  m.count=0;m.name=name;m.receiveShadow=true;m.castShadow=shadow
  m.instanceMatrix.setUsage(T.DynamicDrawUsage)
  meshList.push(m);scene.add(m);return m
 }
 const trees=(near)=>[0,1,2].map(kind=>form(near,kind).map((geo,i)=>
  batch(geo,i?leaves[kind===1?1:0]:wood[kind],overview?planted.length:near?100:1350,
    ['阔叶行道树','云杉','白杨'][kind]+(near?'近景':'远景')+(i?'枝叶':'枝干'),near||overview)))
 const near=overview?null:trees(true),far=trees(false)
 const shadowTex=surface(96,g=>{
  const fade=g.createRadialGradient(48,48,0,48,48,48)
  fade.addColorStop(0,'rgba(9,17,14,.77)');fade.addColorStop(.24,'rgba(9,17,14,.37)')
  fade.addColorStop(.63,'rgba(9,17,14,.18)');fade.addColorStop(1,'rgba(9,17,14,0)')
  g.fillStyle=fade;g.fillRect(0,0,96,96)
 })
 const foot=batch(new T.PlaneGeometry(.72,.72).rotateX(-Math.PI/2).translate(0,.004,0),
  new T.MeshBasicMaterial({map:shadowTex,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1}),
  overview?planted.length:1350,'树下漫影',false)
 // A small porous bed on the paved axis prevents trunks from emerging out of tile.
 const bed=overview?null:batch(new T.CylinderGeometry(.76,.8,.065,16),
  new T.MeshLambertMaterial({color:0x685440}),128,'中轴树池',false)
 const rim=overview?null:batch(new T.TorusGeometry(.8,.061,5,20).rotateX(-Math.PI/2),
  new T.MeshLambertMaterial({color:0xc2b6a2}),128,'树池压边',false)
 const anchors=planted.map(([x,y,h,w],n)=>{
  const rand=random((n+17)*31457)
  const gate=Math.abs(x-945)<18&&y>1420
  const kind=gate?(y<1430?1:0):n%11<2?1:n%11<5?2:0
  return {x,y,h:h*unit*(.92+.155*rand()),w:w*(.89+.22*rand()),n,d:0,kind,gate,angle:rand()*tau,tone:rand()}
 })
 const bins=new Map(),cell=x=>Math.floor(x/96)
 if(!overview)for(const a of anchors){
  const k=cell(a.x)+cell(a.y)*256
  if(!bins.has(k))bins.set(k,[])
  bins.get(k).push(a)
 }
 const colors=[
  [0x93a044,0xb8a747,0xd7ae4c,0xbd8136,0xc99638,0x889145,0xa0a24d,0x7d994d],
  [0x62854c,0x759854,0x518455,0x577a3f,0x83a148],
  [0xb6b8bf,0xc9ccd2,0xa0abb2,0xb7c5c6],
  [0x97b965,0x6da356,0x82b45c,0xabc668,0x659746]]
 const m=new T.Object3D(),col=new T.Color()
 let px=-999,py=0,last=''
 return (x,y,level,season,clock)=>{
  if(level>0&&!calm.matches)breeze.value=clock
  const cfg=level+':'+season
  if(last===cfg&&Math.hypot(x-px,y-py)<11)return
  last=cfg;px=x;py=y
  leaves[0].map=season===2?(twigs??=spray(false,true)):greens[0]
  leaves[0].alphaTest=season===2?.14:.26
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
  for(const mesh of meshList)mesh.count=0
  let detailed=0
  for(const a of temp){
   if(foot.count>=foot.instanceMatrix.count)break
   const high=!overview&&a.d<[46,68,98][level]**2&&detailed<[18,48,92][level]
   if(high)detailed++
   const {kind,h}=a,pair=(high?near:far)[kind]
   m.position.set((a.x-825)*unit,0,(a.y-760.5)*unit)
   m.rotation.y=a.angle
   const w=h*a.w*(kind===1?1.02:kind===2?.87:1)
   m.scale.set(w,h,w);m.updateMatrix()
   const palette=colors[season]||colors[0]
   const plum=a.gate&&kind===0&&a.y<1450&&season!==2
   const tone=kind===1?(season===2?0x89b2ac:0x42765a):plum?0x814359:palette[Math.floor(a.tone*palette.length)]
   col.setHex(tone).multiplyScalar((kind===1?1.27:1.13)*(.93+.15*a.tone))
   pair[1].setColorAt(pair[1].count,col)
   for(const mesh of pair)mesh.setMatrixAt(mesh.count++,m.matrix)
   foot.setMatrixAt(foot.count++,m.matrix)
   if(bed&&Math.abs(a.x-958)<24&&a.y>=1034&&a.y<1270&&bed.count<128){
    m.scale.setScalar(1);m.position.y=.052;m.updateMatrix()
    bed.setMatrixAt(bed.count++,m.matrix)
    m.position.y=.083;m.updateMatrix();rim.setMatrixAt(rim.count++,m.matrix)
   }
  }
  for(const obj of meshList){
   obj.visible=obj.count>0
   if(!obj.visible)continue
   obj.instanceMatrix.needsUpdate=true
   obj.computeBoundingSphere()
   if(obj.instanceColor)obj.instanceColor.needsUpdate=true
  }
  renderer.shadowMap.needsUpdate=true
 }
}
