import {crossings64,streets64} from './street64.js'
// A closed drive along four outdoor edges of the campus walking graph.
import * as T from './vendor/three.module.js'
import {unit} from './terrain.js'
import {mergeGeometries} from './vendor/utils/BufferGeometryUtils.js'
const V=(x,y)=>new T.Vector3((x-825)*unit,0,(y-760.5)*unit)
import {ring63 as edges,halfWidth,verge} from './clearance63.js'
const names=['南环大道','书院西路','北区主路','西侧主路']
const lines=edges.map(line=>line.map(v=>V(...v)))
export const spans=lines.map(ps=>ps.slice(1).reduce((s,p,i)=>s+p.distanceTo(ps[i]),0))
const up=new T.Vector3(0,1,0)
export function sample(i,d){
 const ps=lines[i]
 for(let j=1;j<ps.length;j++){
  const a=ps[j-1],b=ps[j],len=a.distanceTo(b)
  if(d<=len||j===ps.length-1){
   const f=b.clone().sub(a).normalize(),r=f.clone().cross(up)
   return {at:(w=0,h=0,along=0)=>a.clone().addScaledVector(f,d+along).addScaledVector(r,w).setY(h),rot:Math.atan2(-f.x,-f.z)}
  }
  d-=len
 }
}
function canvas(w,h,paint){
 const c=document.createElement('canvas');c.width=w;c.height=h
 paint(c.getContext('2d'),w,h)
 const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=4;return t
}
const marks=[[0,166],[0,spans[0]-46],[1,78],[1,spans[1]-45],[2,76],[2,spans[2]-45],[3,80],[3,spans[3]-42],[0,69],[0,166]]
const gates=marks.map(([i,d])=>sample(i,d).at())
const trackLength=Math.round(spans.reduce((a,b)=>a+b))
export function lap49(signal){
 let index=0,clock=0,best=0
 try{best=Number(localStorage.getItem('ring49'))||0}catch{}
 return {
  reset(){clock=index=0},
  get index(){return index},
  get target(){return gates[index]},
  step(p,dt,active){
   if(index)clock+=dt
   if(!active||!dt)return
   const c=V(p.x,p.y),goal=gates[index],dist=c.distanceTo(goal)
   const [side,d]=marks[index],forward=sample(side,d).at(0,0,1).sub(goal)
   const facing=forward.x*Math.sin(p.a)-forward.z*Math.cos(p.a)
   if(dist<10.1&&Math.abs(goal.clone().sub(c).dot(forward))<2.1&&p.v>0&&facing>.25){
    index++
    if(index===marks.length){
     if(!best||clock<best){best=clock;try{localStorage.setItem('ring49',String(best))}catch{}}
     signal('win')
     const message='完赛 '+clock.toFixed(1)+' 秒 · 最佳 '+best.toFixed(1)+' 秒'
     clock=0;index=1
     return {message}
    }
    signal('tick')
   }
   const [road]=marks[index],next=gates[index].clone().sub(c)
   const angle=Math.atan2(next.x,-next.z)-p.a
   const turn=Math.cos(angle)<-.25?'掉头':Math.abs(Math.sin(angle))>.42?(Math.sin(angle)>0?'右转':'左转'):'直行'
   const corner=index>0&&index%2===0?lines[road][0].clone().sub(c):null
   const entering=corner&&corner.length()<59&&Math.cos(p.a+sample(road,6).rot)<.8
   const approaching=index%2===1&&index<9&&next.length()<80
   return {bend:entering||approaching,title:index?names[road]+'  '+index+'/9 · '+clock.toFixed(1)+' s':'高原环线 · '+(trackLength/1000).toFixed(2)+' km',
    sub:entering?'↰ 左转进入'+names[road]:approaching?'↰ 前方左弯 · 建议减速':!index?'穿过起点拱门开始计时':turn+' '+Math.round(next.length())+' m'}
  }
 }
}
export function circuit(scene,road,lap,service=false,scenic=false,axis=false){
 // Use vertex colors, a shared lamp material and one atlas for the entire loop.
 const sets={solid:[],light:[],sign:[],flora:[],pools:[]}
 let seed=174
 const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
 function add(g,k,color){
  if(g.index)g=g.toNonIndexed()
  if(color!=null){
   const raw=new Float32Array(3*g.attributes.position.count),rgb=new T.Color(color)
   for(let j=0;j<raw.length;j+=3)rgb.toArray(raw,j)
   g.setAttribute('color',new T.BufferAttribute(raw,3))
  }
  sets[k].push(g)
 }
 function box(t,x,y,z,w,h,d,c,k='solid'){
  const pos=t.at(x,y,z)
  add(new T.BoxGeometry(w,h,d).rotateY(t.rot).translate(pos.x,pos.y,pos.z),k,c)
 }
 const tex=canvas(1536,1024,(g,w,h)=>{
  const labels=['高原环线   /   START','书院西路','北区主路','西侧主路','南环大道','青理   /   QL','体育中心','教学区']
  labels.forEach((v,i)=>{
   const y=i*128
   if(i===5){
    // Blue pedestrian-crossing panel with reflective trim and a walking figure.
    g.save();g.translate(0,y);g.scale(12,1)
    g.fillStyle='#175198';g.fillRect(0,0,128,128)
    g.strokeStyle='#e8f4ff';g.lineWidth=3;g.strokeRect(4,4,120,120)
    g.fillStyle='#fffbea';g.beginPath();g.moveTo(64,12);g.lineTo(117,106);g.lineTo(11,106);g.closePath();g.fill()
    g.fillStyle='#152438';g.beginPath();g.arc(68,44,6,0,6.29);g.fill()
    g.strokeStyle='#152438';g.lineCap='round';g.lineJoin='round';g.lineWidth=5
    for(const pts of [[[49,66],[55,55],[65,54],[73,66],[81,67]],[[65,54],[61,72],[50,89]],[[62,70],[74,78],[76,90]]]){
     g.beginPath();for(const [x,y] of pts)g.lineTo(x,y);g.stroke()
    }
    for(let n=0;n<6;n++)g.fillRect(29+n*12,95,8,5)
    g.restore();return
   }
   g.fillStyle=i===0?'#142d37':i===5?'#e76a32':'#0a514c';g.fillRect(0,y,w,128)
   g.fillStyle=i===0?'#c5ff57':'#faf8df';g.fillRect(0,y+1,w,5);g.fillRect(0,y+122,w,5)
   g.font='900 92px "Microsoft YaHei",sans-serif';g.textAlign='center'
   g.save();g.translate(w/2,y+97);g.scale(i?2.45:1.41,1);g.fillText(v,0,0,i?405:760);g.restore()
   for(const side of [0,1])for(let n=0;n<3;n++){
    const x=(side?1350:25)+53*n
    g.fillStyle=i?'#fffbd9':'#c5ff57'
    if(!i){for(let j=0;j<4;j++)g.fillRect(x+25*((j+n)%2),y+14+j*25,25,25)}
    else{g.beginPath();g.moveTo(x+40,y+28);g.lineTo(x+8,y+64);g.lineTo(x+40,y+100);g.strokeStyle=g.fillStyle;g.lineWidth=15;g.stroke()}
   }
  })
 })
 function sign(t,w,y,z,width,height,index,back=false){
  const pos=t.at(w,y,z),g=new T.PlaneGeometry(width,height)
  const uv=g.attributes.uv
  for(let j=0;j<uv.count;j++)uv.setY(j,1-(index+.03+.94*(1-uv.getY(j)))/8)
  add(g.rotateY(t.rot+(back?Math.PI:0)).translate(pos.x,pos.y,pos.z),'sign')
 }
 const pool=canvas(96,96,g=>{
  const r=g.createRadialGradient(48,48,0,48,48,48)
  r.addColorStop(0,'#ffd9a1');r.addColorStop(.4,'#ffb76580');r.addColorStop(1,'#ffbf6b00')
  g.fillStyle=r;g.fillRect(0,0,96,96)
 })
 const streetWeather=streets64(scene,spans,sample,service,scenic,axis)
 const asphalt=[]
 for(const [i,length] of spans.entries()){
  // Continuous UVs follow the actual campus bends.
  const positions=[],uv=[],idx=[]
  for(let d=-halfWidth,n=0;;d=Math.min(length+halfWidth,d+3),n++){
   const t=sample(i,d)
   for(const x of [-halfWidth,halfWidth]){
    positions.push(...t.at(x,.026+i*.001).toArray());uv.push(x<0?0:1,d/14.72)
   }
   if(n){const k=n*2;idx.push(k-2,k-1,k,k,k-1,k+1)}
   if(d===length+halfWidth)break
  }
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.Float32BufferAttribute(positions,3));geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
  geo.setIndex(idx);geo.computeVertexNormals();asphalt.push(geo)
  const crossings=crossings64(i,length,axis)
  for(let d=14;d<length-14;d+=3){
   if(crossings.some(x=>Math.abs(x-d)<3.6))continue

   const t=sample(i,d)
   for(const s of [-1,1]){
    if(service&&i===0&&s===1&&[107,254,484].some(k=>Math.abs(k-d)<9))continue
    // Allow each side to open independently at a T junction.
    if(!verge(t.at(s*7.55),1.85,i))continue
    box(t,s*7.55,.077,0,.32,.13,3,d%6<3?0xdfdfd2:0x889294)
    if((d-14)%27===0&&verge(t.at(s*8.15),1.15,i)){
     box(t,s*8.15,3.55,0,.13,7.1,.13,0x293d45)
     box(t,s*8.15,.59,0,.29,1.18,.29,0x42545b)
     box(t,s*7.2,7.04,0,2.1,.14,.15,0x273c45)
     box(t,s*6.53,6.94,0,1.03,.095,.34,0xfff2d0,'light')
     box(t,s*8.53,4.52,0,.68,2.3,.055,s===1?0xf66b32:0x077979)
     for(const a of [-.32,0,.32])box(t,s*8.53,4.18+a,0,.48,.082,.068,0xffffff)
     const p=t.at(s*5.45,.058)
     add(new T.PlaneGeometry(10.2,17).rotateX(-Math.PI/2).rotateY(t.rot).translate(p.x,p.y,p.z),'pools')
    }
    if(i===0&&d>65&&d<430||d%12===2){
     const x=s*(11.22+rand()*.45),size=.42+rand()*.34
     const p=t.at(x,.23)
     if(!verge(p,2.1,i))continue
     add(new T.IcosahedronGeometry(1,1).scale(.84,size,1.61).rotateY(t.rot+rand()*.16).translate(p.x,p.y,p.z),'flora',[0x6a9143,0x85a743,0x496a3f,0x658237][Math.floor(rand()*4)])
     if(i===0)for(let k=0;k<8;k++){
      const dz=rand()*2.36-1.18
      const v=t.at(x-s*.59,.23+size*Math.sqrt(Math.max(.04,.57-(dz/1.61)**2)),dz)
      const tint=[0xffd567,0xffebae,0xea783d,0xfcb543][k%4]
      add(new T.OctahedronGeometry(.108).scale(1,.64,1).rotateY(k*1.14).translate(v.x,v.y+.007,v.z),'flora',tint)
     }
    }
   }
  }
  for(const d of crossings)for(const side of [-1,1]){
   const at=d-side*2.35,t=sample(i,at),x=side*8.04
   if(!verge(t.at(x),1.2,i)||service&&i===0&&side===1&&[107,254,484].some(k=>Math.abs(k-at)<10))continue
   box(t,x,1.3,0,.088,2.6,.088,0x69787c)
   box(t,x,.28,0,.17,.56,.17,0x3e5257)
   box(t,x,2.73,0,.98,.98,.09,0x334651)
   sign(t,x,2.73,-side*.055,.95,.95,5,side<0)
   box(t,x,3.32,0,.88,.15,.13,0x263840)
   for(const a of [-.24,.24])box(t,x+a,3.32,-side*.075,.32,.073,.03,0xffbd38,'light')
  }
  if(scenic)continue
  const t=[47,54,39,62,33,69].map(d=>sample(i,length-d)).find(t=>verge(t.at(7.96),1.25,i))
  if(!t)continue
  box(t,7.96,3.25,0,.26,6.5,.26,0x445861)
  box(t,4.53,6,0,7,.2,.17,0x374957)
  sign(t,4.55,5.84,-.16,6.6,1.53,i+1)
 }
 const strip=new T.Mesh(mergeGeometries(asphalt),road);strip.receiveShadow=true;scene.add(strip)
 // Painted chevrons turn through each bend. Leave cross streets unobstructed.
 if(!scenic)for(let i=0;i<4;i++){
  const t=sample(i,spans[i]),out=sample((i+1)%4,0)
  const a=t.at(1.9,0,-28),b=t.at(1.9,0,1.9),c=out.at(1.9,0,28)
  const curve=new T.QuadraticBezierCurve3(a,b,c)
  for(let n=0;n<9;n++){
   const p=curve.getPointAt(n/8),f=curve.getTangentAt(n/8)
   const angle=Math.atan2(-f.x,-f.z)
   for(const s of [-1,1])add(new T.BoxGeometry(.37,.01,1.93).rotateY(s*.89).translate(.69*s,.055,0).rotateY(angle).translate(p.x,0,p.z),'light',0xccff77)
  }
 }
 if(!service&&!scenic){
 const start=sample(0,166)
 for(const s of [-1,1]){
  box(start,s*7.98,3.55,0,.68,7.1,.88,0x10333d)
  box(start,s*7.98,1,0,.95,2,1.14,0x19424c)
  box(start,s*7.98,3.7,-.46,.21,5.8,.06,0xc0fe61,'light')
  for(let j=0;j<6;j++)box(start,s*7.98,.33+j*.28,-.59,.66,.08,.04,0xa9d844)
 }
 box(start,0,6.9,0,16.55,1.96,.68,0x16333d)
 sign(start,0,6.9,-.35,16.5,1.9,0);sign(start,0,6.9,.35,16.5,1.9,0,true)
 for(let j=-14;j<=14;j++)for(let row=0;row<3;row++)box(start,j*.5,.04,.5*row,.5,.006,.5,(j+row)%2?0xfafbe6:0x222934)
 }
 const lamps=new T.MeshBasicMaterial({vertexColors:true})
 const glow=new T.MeshBasicMaterial({map:pool,transparent:true,opacity:.35,depthWrite:false,blending:T.AdditiveBlending})
 const mats={solid:new T.MeshStandardMaterial({vertexColors:true}),light:lamps,sign:new T.MeshBasicMaterial({map:tex}),flora:new T.MeshLambertMaterial({vertexColors:true}),pools:glow}
 for(const [key,gs] of Object.entries(sets)){
  if(!gs.length)continue
  const mesh=new T.Mesh(mergeGeometries(gs),mats[key])
  if(key==='solid'||key==='flora'){mesh.castShadow=true;mesh.receiveShadow=true}
  scene.add(mesh)
 }
 const marker=new T.Group(),mint=new T.MeshBasicMaterial({color:0xbeff66})
 for(const s of [-1,1]){
  const m=new T.Mesh(new T.BoxGeometry(.13,2.4,.15),mint)
  m.position.set(s*6.95,1.2,0);marker.add(m)
 }
 const stripe=new T.Mesh(new T.BoxGeometry(14,.012,.33),mint);stripe.position.y=.054
 marker.add(stripe);if(!scenic)scene.add(marker)
 let period,last=-1
 return exam=>{
  streetWeather(document.documentElement.dataset.weather)
  marker.visible=!exam&&lap.index>0&&lap.index<9
  if(last!==lap.index){
   last=lap.index
   marker.position.copy(lap.target)
   marker.rotation.y=sample(...marks[last]).rot
  }
  const now=document.documentElement.dataset.light
  if(period===now)return
  period=now;glow.visible=now!=='day';glow.opacity=now==='night'?.52:.16
  lamps.color.setScalar(now==='night'?2.4:1)
 }
}

