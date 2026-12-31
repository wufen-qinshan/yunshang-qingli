// All distances in metres. The same cross-section is used in both play modes.
import * as T from './vendor/three.module.js'
import {halfWidth,verge} from './clearance63.js'
const random64=seed=>()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
function texture(w,h,draw,repeat=false){
 const c=document.createElement('canvas');c.width=w;c.height=h
 draw(c.getContext('2d'))
 const tex=new T.CanvasTexture(c);tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=4
 if(repeat)tex.wrapT=T.RepeatWrapping
 return tex
}
// Keep road paint off the asphalt. No double yellow lines inside junctions.
export function asphalt64(){
 const rand=random64(7021)
 return texture(1024,1024,g=>{
  const data=g.createImageData(1024,1024),pixels=data.data
  for(let x=0;x<1024;x++){
   const off=Math.abs((x%256)-128),track=Math.exp(-((off-56)**2)/470)
   const edge=Math.min(x,1023-x)
   const base=83-11*track+2*Math.cos(x*.17)-13*Math.exp(-edge/22)
   for(let y=0;y<1024;y++){
    const k=4*(y*1024+x)
    const v=base+54*(rand()-.5)+3*Math.sin(x*.042+Math.cos(y*Math.PI/128))+2*Math.sin(.013*x+y*Math.PI/256)
    pixels[k]=v;pixels[k+1]=v+5;pixels[k+2]=v+9;pixels[k+3]=255
   }
  }
  g.putImageData(data,0,0)
  for(let n=0;n<65;n++){
   const x=rand()*1024,y=rand()*1024
   g.fillStyle=n%4?'#252a331c':'#d7cbb515';g.fillRect(x,y,1+rand()*2,14+rand()*90)
  }
  for(const x of [0,1008]){
   g.fillStyle='#272e34';g.fillRect(x,0,16,1024)
   g.fillStyle='#717777';g.fillRect(x+1,0,13,1024)
   for(let y=0;y<1024;y+=64){g.fillStyle='#393c40';g.fillRect(x,y,16,2)}
  }
 },true)
}
function paving(){
 const rand=random64(2044)
 return texture(256,512,g=>{
  g.fillStyle='#777b7b';g.fillRect(0,0,256,512)
  for(let j=0;j<12;j++)for(let i=0;i<6;i++){
   const x=i*43,y=j*512/12,v=158+Math.floor(rand()*21)
   g.fillStyle='rgb('+v+','+(v+1)+','+(v-4)+')';g.fillRect(x+1,y+1,42,41.6)
   g.fillStyle='#fff9ea5c';g.fillRect(x+1,y+1,41,1.3)
  }
  g.fillStyle='#788386';g.fillRect(0,0,16,512);g.fillRect(243,0,13,512)
  g.fillStyle='#cd9b4a';g.fillRect(115,0,34,512)
  for(let y=0;y<512;y+=32)for(let k=0;k<4;k++){
   g.fillStyle='#855e2f';g.fillRect(119+k*8,y+1,4,30)
   g.fillStyle='#efd084';g.fillRect(118+k*8,y+1,3,29)
  }
  for(let k=0;k<14000;k++){
   g.fillStyle=k%2?'#ffffff1c':'#2523281a'
   g.fillRect(rand()*256,rand()*512,1.4,1.4)
  }
 },true)
}
// A single atlas for manholes, storm drains, lane paint and crossing cues.
function paint(){
 const rand=random64(983)
 return texture(1024,512,g=>{
  const rect=(x,y,w,h,c)=>{g.fillStyle=c;g.fillRect(x,y,w,h)}
  const disc=(r,c)=>{g.beginPath();g.arc(128,128,r,0,Math.PI*2);g.fillStyle=c;g.fill()}
  for(const [r,c] of [[125,'#393e40'],[119,'#8e9089'],[114,'#272c30'],[108,'#5e6263'],[98,'#3a3f40'],[94,'#70716e']])disc(r,c)
  g.save();g.translate(128,128);g.rotate(.75)
  for(let i=-6;i<=6;i++)for(let j=-6;j<=6;j++)if(i*i+j*j<37){
   rect(i*14-4,j*14-4,9,10,'#343c42');rect(i*14-5,j*14-5,8,8,'#898b87')
  }
  g.restore()
  disc(41,'#41494b');disc(36,'#707876')
  g.textAlign='center';g.fillStyle='#303638';g.font='bold 30px sans-serif';g.fillText('雨',128,139)
  rect(260,5,248,246,'#292f34');rect(264,9,239,237,'#858983')
  for(let j=0;j<10;j++)for(let i=0;i<2;i++){
   rect(273+i*113,16+j*23,108,17,'#32393d');rect(274+i*113,17+j*23,106,12,'#191e22')
  }
  const ivory='#f3efdf',yellow='#f9c044'
  rect(513,1,254,254,ivory);rect(769,1,254,254,yellow)
  g.fillStyle=ivory;g.font='900 219px Microsoft YaHei,sans-serif';g.fillText('慢',128,464,232)
  g.beginPath();g.moveTo(384,265);g.lineTo(495,388);g.lineTo(415,360);g.lineTo(415,498);g.lineTo(353,498);g.lineTo(353,360);g.lineTo(273,388);g.closePath();g.fill()
  g.strokeStyle=ivory;g.lineWidth=17;g.beginPath();g.moveTo(640,271);g.lineTo(745,384);g.lineTo(640,497);g.lineTo(535,384);g.closePath();g.stroke()
  rect(772,260,248,248,'#cc9f50')
  for(let i=0;i<13;i++)for(let j=0;j<7;j++){
   rect(780+i*18,272+j*34,12,22,'#946931');rect(777+i*18,269+j*34,12,22,'#f1cd77')
  }
  // Patchy paint wear, shared by every marking. No per-frame canvas redraw.
  for(let i=0;i<9600;i++){
   const x=rand()*1024,y=rand()*512
   if(x>512||y>256)g.clearRect(x,y,1+rand()*3,1+rand()*2)
  }
 })
}
function batch(scene,name,map,cutout){
 const xyz=[],uv=[],index=[]
 function quad(a,b,c,d,u,v,r,s){
  const k=xyz.length/3
  for(const p of [a,b,c,d])xyz.push(p.x,p.y,p.z)
  uv.push(u,v,r,v,u,s,r,s);index.push(k,k+1,k+2,k+2,k+1,k+3)
 }
 function finish(){
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(xyz,3))
  g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
  g.setIndex(index);g.computeVertexNormals()
  const m=new T.MeshLambertMaterial({map,alphaTest:cutout?.39:0,side:T.DoubleSide})
  const mesh=new T.Mesh(g,m);mesh.name=name;mesh.receiveShadow=true;scene.add(mesh)
  return mesh
 }
 return {quad,finish}
}
export const crossings64=(i,length,axis=false)=>[
 [22,199,axis?289:278,432,length-18],[22,71,204,338,432,length-18],
 [22,48,116,197,291,444,length-18],[22,106,297,410,length-18]
][i]
export function streets64(scene,spans,sample,service,scenic,axis=false){
 const pavingBatch=batch(scene,'环线 · 石板步道与盲道',paving(),false)
 const ink=batch(scene,'环线 · 标线和排水设施',paint(),true)
 const white=2,yellow=3
 for(const [i,length] of spans.entries()){
  const crossings=crossings64(i,length,axis)
  const platform=(d,s)=>service&&i===0&&s===1&&[107,254,484].some(k=>Math.abs(k-d)<10)
  function mark(d,x,w,l,tile,flip=false,h=.043){
   const t=sample(i,d),u=(tile%4)*.25,v=tile>=4?0:.5
   const a=tile===2||tile===3?.008:.002
   const left=x-w/2,right=x+w/2
   ink.quad(t.at(left,h,-l/2),t.at(right,h,-l/2),t.at(left,h,l/2),t.at(right,h,l/2),
    flip?u+.25-a:u+a,flip?v+.5-a:v+a,flip?u+a:u+.25-a,flip?v+a:v+.5-a)
  }
  for(const s of [-1,1]){
   const end=length-11
   for(let d=11;d<end;d+=2){
    const e=Math.min(d+2,end),a=sample(i,d),b=sample(i,e)
    const l=s<0?-10.27:7.69,r=s<0?-7.69:10.27
    if(!platform((d+e)/2,s)&&verge(sample(i,(d+e)/2).at(s*8.98),.65,i)){
     pavingBatch.quad(a.at(l,.039),a.at(r,.039),b.at(l,.039),b.at(r,.039),
      s<0?1:0,d/5.16,s<0?0:1,e/5.16)
    }
    const mid=(d+e)/2
    if(crossings.some(x=>Math.abs(mid-x)<2.65))continue
    mark(mid,s*.125,.105,e-d, yellow)
    if(verge(a.at(s*halfWidth),.8,i))mark(mid,s*6.97,.145,e-d,white)
   }
   for(let d=14;d<end-2;d+=7.8){
    if(crossings.every(k=>Math.abs(d-k)>3.6))mark(d,s*3.64,.15,3.1,white)
   }
   for(let d=32;d<end;d+=24){
    if(!platform(d,s)&&verge(sample(i,d).at(s*7.2),.9,i)&&crossings.every(k=>Math.abs(d-k)>3))
     mark(d,s*7.165,.35,.84,1,false,.047)
   }
   for(let d=39+(s+1)*16;d<end;d+=83){
    if(!platform(d,s)&&crossings.every(k=>Math.abs(d-k)>6))mark(d,s*3.06,.87,.87,0,false,.048)
   }
   for(const d of crossings){
    if(platform(d,s))continue
    const before=d-s*3.12
    mark(before,s*3.64,6.42,.29,white,false,.048)
    if(verge(sample(i,d).at(s*8.95),.2,i))mark(d,s*8.95,2.38,.75,7,false,.049)
    const warn=d-s*12
    if(warn<12||warn>length-12||platform(warn,s)||crossings.some(x=>Math.abs(warn-x)<5))continue
    if(i===0&&Math.abs(warn-166)<5&&!scenic)continue
    mark(warn,s*1.82,1.38,3.0,6,s<0)
    mark(warn,s*5.25,1.6,2.95,4,s<0)
   }
   for(let d=51;d<end;d+=78){
    if(!platform(d,s)&&crossings.every(k=>Math.abs(d-k)>19)&&!(i===0&&Math.abs(d-166)<7))mark(d,s*1.82,1.12,3.55,5,s<0)
   }
  }
  for(const d of crossings)for(let n=-8;n<=8;n++)mark(d,n*.8,.415,3.15,white,false,.046)
 }
 const tiles=pavingBatch.finish(),details=ink.finish()
 let last
 return sky=>{
  const light=document.documentElement.dataset.light,key=sky+':'+light
  if(last===key)return
  last=key
  details.material.emissiveMap=details.material.map
  details.material.emissive.setScalar(light==='night'?.24:light==='sunset'?.07:0)
  tiles.material.color.setHex(sky==='after'?0xc8d5db:sky==='rain'?0xb0bec7:sky==='snow'?0xeff4ff:0xffffff)
  details.material.color.setHex(sky==='rain'?0xd1d8dd:0xffffff)
 }
}
