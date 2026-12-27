// Camera-matched vector overlays, in 1672 × 941 scene coordinates.
const canvas=document.getElementById('field'),ctx=canvas.getContext('2d'),scan=document.getElementById('scan')
const ring=document.querySelector('#motion circle'),reduce=matchMedia('(prefers-reduced-motion:reduce)')
const scenes=[
 {roof:[[831,458],[1048,378],[1450,431],[1308,551]],base:[[855,567],[1048,497],[1435,541],[1301,662]],c:[1160,436,132,41,0.06],n:17,
 road:'M434 794 Q271 692 496 638 M536 824 C847 990 1443 920 1520 811 Q1560 752 1685 579'},
 {roof:[],base:[],c:[1250,532,298,99,.22],n:54,road:'M367 254Q666 499 1102 986 M1541 581Q1643 689 1573 776Q1479 845 1343 785'},
 {roof:[[762,466],[1044,371],[1569,481],[1364,616]],base:[[779,627],[1044,559],[1552,638],[1358,775]],c:[1165,496,196,53,.07],n:17,road:'M1065 966Q1156 795 1432 786T1746 681 M557 520Q645 663 866 785'}
]
for(const s of scenes)s.lane=new Path2D(s.road)
const stars=Array.from({length:115},(_,i)=>[(i*.6180339)%1,Math.random(),Math.random()*6,i%5])
let index=0,left=0,top=0,scale=1,w=0,h=0,dpi=1,age=0,t=0,last=0,active=false,raf=0
const duration=18
export const motion={
 play:!reduce.matches&&!navigator.connection?.saveData,
 wake(){last=0;start()},next:null,reset(){age=0;draw()},
 toggle(){this.play=!this.play;last=0;start();draw()}
}
export function setScene(i,x,y,iw,ih){
 index=i;left=x;top=y;scale=iw/1672
 if(w!==canvas.clientWidth||h!==canvas.clientHeight){
  w=canvas.clientWidth;h=canvas.clientHeight;dpi=Math.min(devicePixelRatio,1.5,Math.sqrt(2400000/(w*h)))
  canvas.width=w*dpi;canvas.height=h*dpi
 }
 draw();start()
}
scan.onclick=()=>{
 active=!active;scan.setAttribute('aria-pressed',String(active));scan.title=active?'退出全息扫描':'查看建筑线框'
 scan.querySelector('span').textContent=active?'退出扫描':'全息扫描';draw()
}
function line(points,color,width=1){
 ctx.beginPath()
 for(const [x,y] of points)ctx.lineTo(x,y)
 ctx.strokeStyle=color;ctx.lineWidth=width;ctx.stroke()
}
function glow(x,y,r,color){
 const g=ctx.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,color);g.addColorStop(1,'rgba(12,130,255,0)')
 ctx.fillStyle=g;ctx.fillRect(x-r,y-r,r*2,r*2)
}
function wire(s){
 const [cx,cy,rx,ry,angle]=s.c
 if(s.roof.length){
  const {roof:r,base:b}=s
  line([...r,r[0]],'#abffff',2.4)
  line([b[0],b[3],b[2]],'#62faff',2)
  const mix=(a,b,u)=>a.map((v,k)=>v+(b[k]-v)*u)
  for(const j of [0,2]){
   for(let i=0;i<=s.n;i++)line([mix(r[j],r[3],i/s.n),mix(b[j],b[3],i/s.n)],'#68e9ffac',1.5)
   for(let i=1;i<6;i++)line([mix(r[j],b[j],i/6),mix(r[3],b[3],i/6)],'#37deff6b')
  }
  for(let j=0;j<4;j++)for(let u=.2;u<1;u+=.2)line([mix(r[j],r[(j+1)%4],u),mix(r[(j+3)%4],r[(j+2)%4],u)],'#69ffff5e')
 }else{
  for(let i=0;i<s.n;i++){
   const f=i/s.n*Math.PI,x=cx+rx*Math.cos(f)*Math.cos(angle)-ry*Math.sin(f)*Math.sin(angle),y=cy+rx*Math.cos(f)*Math.sin(angle)+ry*Math.sin(f)*Math.cos(angle)
   line([[x,y],[x,y+99]],'#79fbffbf',1.8)
  }
 }
 ctx.save();ctx.translate(cx,cy);ctx.rotate(angle)
 ctx.strokeStyle='#94ffff';ctx.lineWidth=1.6
 for(let u=.2;u<1.04;u+=.2){ctx.beginPath();ctx.ellipse(0,0,rx*u,ry*u,0,0,Math.PI*2);ctx.stroke()}
 ctx.restore()
}
function draw(){
 if(!w||!h||!scale)return
 ring.style.strokeDashoffset=100-100*age/duration
 ctx.setTransform(dpi,0,0,dpi,0,0);ctx.clearRect(0,0,w,h)
 if(active){ctx.fillStyle='#00183391';ctx.fillRect(0,0,w,h)}
 ctx.globalCompositeOperation='lighter'
 for(const [x,y,p,z] of stars){
  const a=x*w,b=((y+1-t*.006)%1)*h
  ctx.globalAlpha=(.42+.29*Math.sin(p+t*1.45))*(b<h*.26?1:.58)
  ctx.fillStyle='#8adcff';ctx.fillRect(a,b,z*.35+.4,z*.35+.4)
  if(z===4)glow(a,b,6,'#00ceff75')
 }
 ctx.globalAlpha=1
 ctx.save();ctx.translate(left,top);ctx.scale(scale,scale)
 const s=scenes[index],[cx,cy,rx,ry,angle]=s.c
 // Luminous links follow quadratic arcs between landmarks.
 const points=[[[790,300],[1423,270],[1648,340]],[[790,366],[1429,320],[1600,389]],[[850,365],[1340,321],[1520,370]]][index]
 for(const [i,[u,v]] of points.entries()){
  const ox=cx+(u-cx)*.18,oy=cy-ry*.68,mx=(u+ox)/2,my=Math.min(v,oy)-112-i*19
  ctx.beginPath();ctx.moveTo(ox,oy);ctx.quadraticCurveTo(mx,my,u,v)
  ctx.strokeStyle=active?'#63ebffb0':'#69deff60';ctx.lineWidth=1.3;ctx.stroke()
  const k=(t*.16+i*.34)%1,j=1-k
  const a=ox*j*j+2*k*j*mx+k*k*u,b=oy*j*j+2*k*j*my+k*k*v
  glow(a,b,13,'#00dcffb0');glow(u,v,23,'#00baffac')
  ctx.fillStyle='#b1ffff';ctx.beginPath();ctx.arc(a,b,2.5,0,Math.PI*2);ctx.fill()
  ctx.beginPath();ctx.ellipse(u,v,10,3.5,0,0,2*Math.PI);ctx.strokeStyle='#86fafa';ctx.stroke()
  line([[u,v],[u,v-24]],'#61eafe8a',1.5)
  ctx.fillRect(u-1.7,v-25,3.4,3.4)
 }
 // Architectural edge scan. Keep the photo stationary to avoid parallax drift.
 const x=cx-515+(t*176%1030)
 if(active||age>1&&age<6.8){
  ctx.save()
  if(!active){ctx.beginPath();ctx.rect(x-182,0,210,941);ctx.clip();ctx.globalAlpha=.34}
  else {ctx.globalAlpha=.86;glow(cx,cy,410,'#007acc77')}
  wire(s);ctx.restore()
  if(active){
   for(let j=0;j<3;j++)line([[x+j*2,cy-120],[x+j*2,cy+229]],'#53fcff66',1)
   glow(x,cy,110,'#09e9ff77')
  }
 }
 ctx.save();ctx.translate(cx,cy);ctx.rotate(angle);ctx.scale(1,.31)
 const rad=rx+32
 for(let n=0;n<3;n++){
  ctx.beginPath();ctx.arc(0,0,rad+n*9,0,2*Math.PI);ctx.lineWidth=n===1?3:1.6
  ctx.strokeStyle=['#88faff8a','#60edffc4','#50eaff75'][n]
  ctx.setLineDash(n===1?[52,95,19,74]:n===2?[2,9]:[]);ctx.lineDashOffset=t*(n===1?-38:15);ctx.stroke()
 }
 ctx.restore()
 for(const a of [t*.58,t*.58+Math.PI]){
  const dx=Math.cos(a)*(rad+9),dy=Math.sin(a)*(rad+9)*.31
  const u=cx+Math.cos(angle)*dx-Math.sin(angle)*dy,v=cy+Math.sin(angle)*dx+Math.cos(angle)*dy
  glow(u,v,21,'#39efff');ctx.fillStyle='white';ctx.fillRect(u-2,v-2,4,4)
 }
 ctx.lineCap='round'
 for(let i=0;i<3;i++){
  ctx.lineWidth=[9,3,1.7][i];ctx.strokeStyle=['#0099ff29','#00cfff88','#aaffff'][i]
  ctx.setLineDash([130-i*47,337+i*47]);ctx.lineDashOffset=-t*138;ctx.stroke(s.lane)
 }
 ctx.restore();ctx.globalCompositeOperation='source-over'
}
function tick(now){
 raf=0
 if(!motion.play||document.hidden||document.body.classList.contains('arrival'))return
 if(!last||now-last>=1000/(w<700?20:30)){
  const dt=last?Math.min((now-last)/1000,.1):0;last=now
  if(!document.querySelector('dialog[open],nav.open')&&!document.querySelector('#helperHost')?.shadowRoot?.querySelector('dialog[open]')){
   t+=dt
   if(!active&&!document.querySelector('.frames:hover,.pin:hover,.arrows:focus-visible'))age+=dt
   if(age>duration){age=0;motion.next?.()}
   draw()
  }
 }
 start()
}
function start(){if(!raf&&motion.play&&!document.hidden)raf=requestAnimationFrame(tick)}
document.addEventListener('visibilitychange',()=>{last=0;start()})

