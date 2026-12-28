import * as T from './vendor/three.module.js'
import {clear} from './clearance63.js'
import {unit,elevation} from './terrain.js'

// A single atlas contains three hand-built sprays. Rooted at the centre of
// the bottom edge, each fan is bent in 3D and crossed at three angles.
function herbAtlas(){
 const canvas=document.createElement('canvas')
 canvas.width=1152;canvas.height=384
 const g=canvas.getContext('2d')
 let seed=8762
 const r=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
 for(let kind=0;kind<3;kind++){
  g.save();g.translate(kind*384+192,380)
  for(let i=0;i<148;i++){
   const side=2*r()-1,x=side*116+r()*37-19,b=side*62
   const h=-(62+r()*148)*(1-.48*side*side)
   const w=2+r()*7
   const grad=g.createLinearGradient(b,0,x,h)
   grad.addColorStop(0,'#2c391e')
   grad.addColorStop(.59,r()<.45?'#8c9c4c':'#728a45')
   grad.addColorStop(1,r()<.31?'#ece38e':'#bdd16f')
   g.fillStyle=grad;g.beginPath();g.moveTo(b*1.55,5)
   g.quadraticCurveTo(b*.84,h*1.25,x,h)
   g.quadraticCurveTo(b*.84+w,h*1.22,b*1.55+w,5);g.fill()
  }
  for(let i=0;i<(kind===0?21:11);i++){
   const x=r()*296-148,h=-(145+142*r())*(1-.16*Math.abs(x)/148)
   g.lineWidth=2.6;g.strokeStyle='#839049';g.beginPath()
   g.moveTo(x*.36,0);g.quadraticCurveTo(x*.51,h*.73,x,h);g.stroke()
   g.save();g.translate(x,h);g.rotate(x*.0033)
   if(kind===2){
    for(let j=0;j<11;j++){
     g.rotate(Math.PI*2/11)
     g.fillStyle=j%3?'#ffdf58':'#fff2a1'
     g.beginPath();g.ellipse(0,-10,4.8,10,0,0,Math.PI*2);g.fill()
    }
    g.fillStyle='#c96b1b';g.beginPath();g.arc(0,0,6.8,0,Math.PI*2);g.fill()
   }else{
    for(let j=0;j<20;j++){
     const side=j%2?1:-1,sz=1-j*.031
     g.fillStyle=kind?(j<9?'#766ac6':j<15?'#ac99f1':'#ded3ff'):(j<10?'#bba462':'#fbe9b3')
     g.beginPath();g.ellipse(side*sz*6,-j*3.05,sz*(kind?8:3.8),sz*12,side*.49,0,Math.PI*2);g.fill()
    }
   }
   g.restore()
  }
  g.restore()
 }
 const map=new T.CanvasTexture(canvas)
 map.colorSpace=T.SRGBColorSpace;map.anisotropy=2
 return map
}
function fan(){
 const p=[],uv=[],indices=[],normals=[]
 for(let i=0;i<3;i++){
  const a=i*2.094,c=Math.cos(a),s=Math.sin(a)
  for(let j=0;j<3;j++)for(const sign of [-1,1]){
   const y=j*.5,x=sign*.53,lean=y*y*.12
   p.push(c*x+s*lean,y,-s*x+c*lean)
   normals.push(c*x,.78+y*.15,-s*x)
   uv.push(sign>0?.995:.005,y)
  }
  for(let j=i*6;j<i*6+4;j+=2)indices.push(j,j+1,j+2,j+1,j+3,j+2)
 }
 const geo=new T.BufferGeometry()
 geo.setAttribute('position',new T.Float32BufferAttribute(p,3))
 geo.setAttribute('normal',new T.Float32BufferAttribute(normals,3))
 geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
 geo.setIndex(indices);return geo
}
// Narrow mixed borders on either side of paths. Dimensions in survey units.
// End and junction gaps are checked against the same index as the trees.
const beds=[
 [921,1304,921,1381,8.38],[971,1304,971,1381,6.66],
 [958,1176,958,1261,8.15],[959,1038,959,1111,8.15],
 [825,1200,825,1209,5.72],[676,1196,676,1204,5.72],
 [1081,1207,1081,1216,7.13],[1213,1079,1213,1110,7.92],
 [1430,704,1430,712,6.7],[1534,709,1534,716,6.7],
 [1460,547,1605,550,14.33],[185,506,442,512,15.34],
 [940,939,940,1020,6.5],[986,939,986,1020,6.5]
]
// Share the same edge coordinates with the blue channel of the light atlas
// and the turf sampler. Keep the wider east/west road centre lines separate.
export function maskPromenades(ctx,color='#fff'){
 ctx.save()
 ctx.lineCap='butt';ctx.strokeStyle=color
 for(const [x,y,u,v,w] of beds){
  if(x!==u)continue
  ctx.lineWidth=(w+.6)*2
  ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(u,v);ctx.stroke()
 }
 ctx.restore()
}
export function planBeds(){
 const plants=[],bedsides=[]
 let seed=4119
 const r=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
 for(const [x,y,u,v,w] of beds){
  const length=Math.hypot(u-x,v-y),dx=(u-x)/length,dy=(v-y)/length
  for(const side of [-1,1]){
   const px=x-dy*(w+.68)*side,py=y+dx*(w+.68)*side
   let start=null
   for(let j=0;j<=Math.ceil(length);j++){
    const a=px+(j+.5)*dx,b=py+(j+.5)*dy
    if(j+1<=length&&clear(a,b,1.24)&&elevation(a,b)<.02){
     start??=j
     continue
    }
    if(start===null)continue
    if(j-start>=4){
     bedsides.push({x:px+dx*(j+start)/2,y:py+dy*(j+start)/2,dx,dy,len:j-start})
     for(let t=start+.32;t<j-.35;t+=.33){
      const wave=Math.sin(.47*t+side*1.6)+.6*Math.sin(1.07*t)
      const d=(r()-.5)*.93,z=t+.21*r()
      const a=px+z*dx-dy*d,b=py+z*dy+dx*d
      const h=(.32+.21*r())*(1+.23*wave)
      plants.push({x:a,y:b,h,angle:r()*6.28,shade:.64+.44*r(),kind:wave<.21?0:Math.sin(t*.32)>0?1:2})
     }
    }
    start=null
   }
  }
 }
 return {plants,bedsides}
}
export function understory(scene,wind,focus){
 const {plants,bedsides}=planBeds()
 const stone=new T.InstancedMesh(new T.BoxGeometry(),new T.MeshLambertMaterial(),bedsides.length*5)
 stone.name='花境压边与基质';stone.frustumCulled=false;stone.count=0;stone.receiveShadow=true;scene.add(stone)
 function edge(x,y,dx,dy,width,len,h,color){
  obj.position.set((x-825)*unit,h*.5,(y-760.5)*unit)
  obj.rotation.y=Math.atan2(dx,dy);obj.scale.set(width,h,len);obj.updateMatrix()
  stone.setMatrixAt(stone.count,obj.matrix);stone.setColorAt(stone.count++,col.setHex(color))
 }
 const mat=new T.MeshLambertMaterial({map:herbAtlas(),side:T.DoubleSide,alphaTest:.34})
 const geo=fan(),tile=new T.InstancedBufferAttribute(new Float32Array(1024),1)
 geo.setAttribute('tile308',tile)
 mat.onBeforeCompile=s=>{
  s.uniforms.grassWind=wind;s.uniforms.grassFocus=focus
  s.vertexShader='attribute float tile308; uniform float grassWind; uniform vec2 grassFocus;\n'+s.vertexShader
   .replace('#include <uv_vertex>','#include <uv_vertex>\n vMapUv.x=(vMapUv.x+tile308)/3.;')
   .replace('#include <begin_vertex>',`#include <begin_vertex>
    vec2 root=instanceMatrix[3].xz;
    float size=1.-smoothstep(28.,36.,distance(root,grassFocus));
    float wind308=sin(grassWind+dot(root,vec2(.58,.36)))+.33*sin(grassWind*1.52-root.y*.84);
    transformed.x+=.132*wind308*position.y*position.y;
    transformed*=size;`)
  s.fragmentShader=s.fragmentShader.replace('#include <normal_fragment_begin>',
   '#include <normal_fragment_begin>\n if(!gl_FrontFacing)normal=-normal;')
 }
 const m=new T.InstancedMesh(geo,mat,tile.count),obj=new T.Object3D(),col=new T.Color()
 m.name='高原花境';m.count=0;m.frustumCulled=false;m.receiveShadow=true
 scene.add(m)
 let px=Infinity,py=0,last=-1
 return (x,y,low,season)=>{
  m.visible=season!==2
  const cfg=season+(low?4:0)
  if(cfg===last&&Math.hypot(px-x,py-y)<5)return
  px=x;py=y;last=cfg;m.count=stone.count=0
  for(const p of bedsides){
   if(Math.hypot(p.x-x,p.y-y)>68+p.len*.5)continue
   const {dx,dy,len}=p
   edge(p.x,p.y,dx,dy,1.00,len*unit,.085,season===2?0xe4edf3:season===0?0x5c5131:0x434927)
   for(const s of [-1,1]){
    edge(p.x-dy*s*.704,p.y+dx*s*.704,dx,dy,.079,len*unit,.12,0xad9e85)
    edge(p.x+dx*s*(len*.5+.05),p.y+dy*s*(len*.5+.05),dx,dy,1.145,.076,.12,0xad9e85)
   }
  }
  stone.instanceMatrix.needsUpdate=true
  if(stone.instanceColor)stone.instanceColor.needsUpdate=true
  if(!m.visible)return
  for(const [i,p] of plants.entries()){
   if(low&&i%2||Math.abs(p.x-x)>54||Math.abs(p.y-y)>54)continue
   if((p.x-x)**2+(p.y-y)**2>54*54||m.count>=tile.count)continue
   obj.position.set((p.x-825)*unit,.08,(p.y-760.5)*unit)
   obj.scale.set(p.h*1.69,p.h,p.h*1.69);obj.rotation.y=p.angle;obj.updateMatrix()
   tile.setX(m.count,season===0&&p.kind===1?0:p.kind)
   m.setColorAt(m.count,col.setHex(season===0?0xf5e2a7:season===3?0xffffea:0xecffdb).multiplyScalar(p.shade))
   m.setMatrixAt(m.count++,obj.matrix)
  }
  tile.needsUpdate=true;m.instanceMatrix.needsUpdate=true
  if(m.instanceColor)m.instanceColor.needsUpdate=true
 }
}
