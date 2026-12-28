import * as T from './vendor/three.module.js'
import {hoop,ballR} from './shot307.js'
import {glazing} from './room-light306.js'
import {practice} from './practice307.js'
const tau=Math.PI*2,ink=0x102c3e,teal=0x176964,gold=0xd49545,white=0xf6f4dc

function painted(w,h,paint){
 const c=document.createElement('canvas');c.width=w;c.height=h
 paint(c.getContext('2d'),w,h)
 const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace;map.anisotropy=4
 return map
}
function parquet(g,w,h){
 let seed=307
 const rnd=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
 g.fillStyle='#ac7543';g.fillRect(0,0,w,h)
 for(let i=0;i<w;i+=18){
  for(let j=-rnd()*210;j<h;){
   const len=136+rnd()*124
   g.fillStyle='hsl('+(30+7*rnd())+' 59% '+(61+14*rnd())+'%)';g.fillRect(i,j,17.4,len-.65)
   for(let k=0;k<13;k++){
    const x=i+rnd()*17,y=j+rnd()*len
    g.fillStyle=k%3?'#fdf3bd32':'#64371523';g.fillRect(x,y,.72,Math.min(j+len-y,96*rnd()))
   }
   j+=len
  }
 }
 g.save()
 g.setTransform(w/21,0,0,h/18,w*.5,h*.5)
 const line=(x,z,u,v)=>{g.beginPath();g.moveTo(x,z);g.lineTo(u,v);g.stroke()}
 const arc=(x,z,r,start=0,end=tau)=>{g.beginPath();g.arc(x,z,r,start,end);g.stroke()}
 g.fillStyle='#0a4b54ed'
 g.fillRect(-10.5,-9,21,1.25);g.fillRect(-10.5,6.25,21,2.75)
 for(const s of [-1,1])g.fillRect(7.5*s,-7.75,s*3,14)
 g.fillStyle='#155866e8';g.fillRect(-2.45,-7.75,4.9,5.8)
 g.lineWidth=.052;g.strokeStyle='#fff9e7'
 g.strokeRect(-7.5,-7.75,15,14);g.strokeRect(-2.45,-7.75,4.9,5.8)
 arc(0,-1.95,1.8,0,Math.PI);g.setLineDash([.31,.25]);arc(0,-1.95,1.8,Math.PI,tau);g.setLineDash([])
 const theta=Math.acos(6.6/6.75),corner=hoop.z+6.75*Math.sin(theta)
 arc(0,hoop.z,6.75,theta,Math.PI-theta)
 for(const s of [-1,1]){
  line(s*6.6,corner,s*6.6,-7.75)
  for(let i=0;i<4;i++)line(s*2.45,-5.99+i*.91,s*2.62,-5.99+i*.91)
 }
 arc(0,hoop.z,1.25,0,Math.PI)
 arc(0,6.25,1.8,Math.PI,tau)
 g.fillStyle='#f9e9c5';g.textAlign='center';g.scale(.01,.01);g.font='bold 52px Arial'
 g.fillText('Q I N G L I    /    B A S K E T B A L L',0,790)
 g.restore()
 for(let i=0;i<7;i++){
  const x=70+i*138
  const grd=g.createLinearGradient(x,0,x+86,0)
  grd.addColorStop(0,'#ffffed00');grd.addColorStop(.5,'#fffcea32');grd.addColorStop(1,'#ffffed00')
  g.fillStyle=grd;g.fillRect(x,0,86,h)
 }
 const ao=g.createLinearGradient(0,0,0,h)
 ao.addColorStop(0,'#082a3888');ao.addColorStop(.145,'#082a3800');ao.addColorStop(.9,'#082a3800');ao.addColorStop(1,'#082a3866')
 g.fillStyle=ao;g.fillRect(0,0,w,h)
}
function leather(g,w,h){
 g.fillStyle='#dc5c20';g.fillRect(0,0,w,h)
 g.fillStyle='#8632157a'
 for(let i=0;i<w;i+=7)for(let j=0;j<h;j+=7){g.beginPath();g.arc(i+(j%2)*3,j,1.55,0,tau);g.fill()}
 g.strokeStyle='#321f20';g.lineWidth=7
 for(let i=0;i<=4;i++){g.beginPath();g.moveTo(i*w/4,0);g.lineTo(i*w/4,h);g.stroke()}
 for(const side of [-1,0,1]){
  g.beginPath()
  for(let x=0;x<=w;x+=2)g.lineTo(x,h*(.5+side*(.25+.13*Math.cos(tau*2*x/w))))
  g.stroke()
 }
 g.font='italic 900 46px Arial';g.textAlign='center';g.fillStyle='#281c1d';g.fillText('QL',w*.375,h*.376)
}
export function gym(period,renderer,cam,done){
 const scene=new T.Scene(),night=period==='night',warm=period==='sunset'||period==='dawn'
 const things=[],spots=[],panes=[]
 const hemi=new T.HemisphereLight(night?0xb3d6ff:0xfff9f0,0xffdfa9,night?1.13:1.62)
 const sun=new T.DirectionalLight(warm?0xffc38b:0xf4fbff,night?.62:1.63)
 sun.position.set(-4,8,4);scene.add(hemi,sun)
 function mesh(geo,mat,x,y,z){
  const m=new T.Mesh(geo,mat);m.position.set(x,y,z);scene.add(m);return m
 }
 function panel(w,h,x,y,z,map,rot=0){
  const m=mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({map}),x,y,z)
  m.rotation.y=rot;return m
 }
 function box(c,x,y,z,w,h,d,az=0,roll=0){things.push([c,x,y,z,w,h,d,az,roll])}
 const floor=mesh(new T.PlaneGeometry(21,18),new T.MeshStandardMaterial({map:painted(innerWidth<620?1024:2048,innerWidth<620?1024:2048,parquet),roughness:.45}),0,0,0)
 floor.rotation.x=-Math.PI/2
 for(const s of [-1,1]){
  box(0xcbd4d6,0,5,8.99*s,21,10,.16)
  box(ink,0,1,8.86*s,21,2,.12)
  box(teal,0,2.02,8.86*s,21,.13,.16)
  box(0xd9dfdf,10.42*s,5,0,.16,10,18)
  for(let j=-8;j<=8;j+=2){
   panes.push([10.31*s,5.85,j,1.91,3.92,-s*Math.PI/2])
   box(ink,10.25*s,5.85,j,.12,4,.046)
   for(const y of [3.88,5.32,6.76,7.81])box(ink,10.25*s,y,j,.12,.073,2.01)
  }
  // Fixed bleachers outside the playable area.
  for(let row=0;row<4;row++){
   const x=s*(8.01+row*.62),y=.25+.43*row
   box(0x627887,x,y/2,0,.65,y,17.62)
   for(let i=-14;i<=14;i++){
    if(i%8===0)continue
    const shade=(i+row)%6===0?0xebb060:row%2?0x258082:0x195160
    box(shade,x,y+.066,i*.594,.42,.12,.52)
    box(shade,x+s*.204,y+.275,i*.594,.079,.378,.52)
   }
  }
  for(let j=-15;j<=15;j++)box(0x9d6847,5.78*s+j*.192,3.86,-8.84,.09,3.5,.16)
  for(let j=-8;j<=8;j+=4)box(ink,10.05*s,5,j,.23,10,.21)
  for(const z of [-8.69,8.69])for(let j=0;j<12;j++)box(j%2?0x153446:0x183d4c,s*(.49+.865*j),.98,z,.844,1.92,.11)
 }
 glazing(scene,panes,1,period)
 box(0x324653,0,10,0,21,.2,18)
 for(let j=-8;j<=8;j+=4){
  for(const y of [8.16,9.36])box(0xbac5c6,0,y,j,20.55,.134,.133)
  for(let k=-8;k<8;k++)box(0xbac5c6,(k+.5)*1.28,8.76,j,1.78,.082,.084,0,(k%2?1:-1)*.754)
  for(let x=-8;x<=8;x+=4){
   box(ink,x,8.02,j,.85,.14,.47)
   box(0xffffff,x,7.93,j,.79,.052,.41)
  }
 }
 box(ink,0,1.32,8.53,2.57,2.64,.14)
 for(const s of [-1,1]){
  box(teal,.605*s,1.26,8.44,1.18,2.5,.09)
  box(0x9cc2c1,.605*s,1.81,8.38,.9,.77,.054)
  box(gold,.135*s,1.03,8.34,.041,.46,.041)
 }
 panel(1.4,.35,0,2.97,8.42,painted(512,128,(g,w,h)=>{
  g.fillStyle='#1a704e';g.fillRect(0,0,w,h);g.fillStyle='white';g.font='bold 74px Microsoft YaHei';g.textAlign='center';g.fillText('出口  EXIT',256,92)
 }),Math.PI)
 spots.push({box:[0,1.4,8.42,2.6,2.9,.26],to:'exit',label:'离开球馆'})
 const mural=painted(2048,384,(g,w,h)=>{
  g.fillStyle='#0e3648';g.fillRect(0,0,w,h)
  for(let j=0;j<4;j++){
   g.beginPath();g.moveTo(0,h)
   for(let i=0;i<=w;i+=4)g.lineTo(i,142+j*52+63*Math.sin(i*.008+3*j)+17*Math.sin(i*.04+j)+9*Math.sin(i*.09)+4*Math.cos(i*.23))
   g.lineTo(w,h);g.fillStyle=['#366577','#285d71','#174760','#103548'][j];g.fill()
  }
  g.textAlign='center';g.fillStyle='#fff3db';g.font='bold 98px Microsoft YaHei'
  g.fillText('青 海 理 工 学 院',w/2,183,innerWidth<620?539:w)
  g.font='bold 32px Arial';g.fillStyle='#f4c380';g.fillText('Q I N G H A I    I N S T I T U T E    O F    T E C H N O L O G Y',w/2,252,innerWidth<620?555:w)
 })
 panel(20.75,3.89,0,7.07,-8.68,mural)
 const board=painted(768,300,()=>{})
 panel(3.88,1.51,5,3.69,-8.54,board)
 function update({made,attempts,streak}){
  const g=board.image.getContext('2d')
  g.fillStyle='#0b1e2b';g.fillRect(0,0,768,300)
  for(const [i,title,num] of [[0,'命中',made],[1,'出手',attempts],[2,'连中',streak]]){
   g.fillStyle='#e3f4ef';g.textAlign='center';g.font='bold 47px Microsoft YaHei';g.fillText(title,128+256*i,77)
   g.font='bold 119px Consolas';g.fillStyle=i===0?'#83efc1':'#ffc35f';g.fillText(String(num).padStart(2,'0'),128+256*i,229)
  }
  board.needsUpdate=true
 }
 update({made:0,attempts:0,streak:0})
 for(let i=0;i<3;i++){
  const x=-6.77+i*1.73
  const map=painted(256,512,(g,w,h)=>{
   g.fillStyle=['#23645f','#ad5330','#164366'][i];g.fillRect(0,0,w,h)
   g.strokeStyle='#ffe2ac';g.lineWidth=4;g.strokeRect(12,12,232,488)
   g.fillStyle='#ffebc5';g.textAlign='center';g.font='bold 96px Microsoft YaHei'
   g.fillText(['青','理','球'][i],128,216);g.fillText(['海','工','馆'][i],128,347)
  })
  panel(1.48,2.93,x,3.59,-8.57,map)
 }
 // Padded stanchion, glass board and hoop. Dimensions match the solver.
 const z=hoop.board
 box(ink,0,1.61,-8.04,.46,3.22,.48)
 box(teal,0,1.03,-7.98,.82,2.06,.72)
 box(ink,0,3.12,-7.36,.26,.24,1.59)
 for(const s of [-1,1]){
  box(white,s*.878,3.425,z-.03,.044,1.05,.065)
  box(white,s*.294,3.283,z+.005,.042,.456,.024)
 }
 for(const y of [2.917,3.928])box(white,0,y,z-.03,1.8,.045,.066)
 for(const y of [3.073,3.497])box(white,0,y,z+.01,.63,.043,.023)
 box(0xeb521e,0,3.036,z+.092,.153,.076,.176)
 mesh(new T.BoxGeometry(1.8,1.05,.064),new T.MeshStandardMaterial({color:0x95c5d9,transparent:true,opacity:.44,roughness:.14,depthWrite:false}),0,3.425,z-.034)
 const ring=mesh(new T.TorusGeometry(hoop.inner+hoop.wire,hoop.wire,8,64),new T.MeshBasicMaterial({color:0xff5119}),0,hoop.y,hoop.z)
 ring.rotation.x=Math.PI/2
 const strands=[]
 for(let i=0;i<12;i++)for(const dir of [-1,1])for(let j=0;j<6;j++)for(let k=j;k<=j+1;k++){
  const a=tau*(i+dir*k*.5)/12,r=.225-.104*Math.sin(k*.31)
  strands.push(r*Math.cos(a),-.076*k,r*Math.sin(a))
 }
 const lines=new T.BufferGeometry()
 lines.setAttribute('position',new T.Float32BufferAttribute(strands,3))
 const net=new T.LineSegments(lines,new T.LineBasicMaterial({color:0xffffff}))
 net.position.set(0,hoop.y,hoop.z);scene.add(net)
 spots.push({box:[0,3.08,-6.36,2,1.9,.83],to:'practice',label:'自由投篮'})
 const obj=new T.Object3D(),color=new T.Color()
 const stands=new T.InstancedMesh(new T.BoxGeometry(),new T.MeshStandardMaterial({roughness:.76}),things.length)
 things.forEach(([c,x,y,z,w,h,d,a,r],i)=>{
  obj.position.set(x,y,z);obj.scale.set(w,h,d);obj.rotation.set(0,a,r);obj.updateMatrix()
  stands.setMatrixAt(i,obj.matrix);stands.setColorAt(i,color.setHex(c))
 })
 stands.material.onBeforeCompile=s=>{
  s.fragmentShader=s.fragmentShader.replace('#include <emissivemap_fragment>',`#include <emissivemap_fragment>
   if(vColor.g>.96&&vColor.b>.96)totalEmissiveRadiance+=vec3(.96,.96,.91);`)
 }
 scene.add(stands)
 const ball=mesh(new T.SphereGeometry(ballR,40,28),new T.MeshStandardMaterial({map:painted(1024,512,leather),roughness:.76}),0,0,0)
 const shadow=mesh(new T.PlaneGeometry(.61,.61),new T.MeshBasicMaterial({transparent:true,depthWrite:false,map:painted(96,96,g=>{
  const c=g.createRadialGradient(48,48,0,48,48,48)
  c.addColorStop(0,'#20100ed8');c.addColorStop(1,'#20100e00');g.fillStyle=c;g.fillRect(0,0,96,96)
 })}),0,.008,0)
 shadow.rotation.x=-Math.PI/2
 const dots=new T.InstancedMesh(new T.SphereGeometry(.031,9,6),new T.MeshBasicMaterial(),19)
 dots.frustumCulled=false;scene.add(dots)
 const game=practice({ball,shadow,net,dots,cam,renderer,scene,update,done})
 return {scene,spots,game,end:8.65,can(x,z,r=.24){
  return Math.abs(x)<7.77-r&&Math.abs(z)<8.35-r&&!(Math.abs(x)<.5+r&&z< -7.5+r)
 },dispose(){
  game.stop()
  scene.traverse(o=>{
   if(!o.geometry)return
   o.geometry.dispose();o.material.map?.dispose();o.material.dispose()
   if(o.isInstancedMesh)o.dispose()
  })
 }}
}
