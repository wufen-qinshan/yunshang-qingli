// Orthographic drawing of the project footprints and path network. One static pass per resize.
const $=id=>document.getElementById(id)
const canvas=$('relief'),flow=$('flow'),stage=$('showcase'),g=canvas.getContext('2d'),f=flow.getContext('2d')
const tau=Math.PI*2,cos=Math.cos,sin=Math.sin,pi=Math.PI
let w,h,s,X,Y,small,raf=0,last=0,visible=false,ready=false,ways=[],lod=1
const quiet=matchMedia('(prefers-reduced-motion:reduce)')
// Four landmarks share one catalogue with the photo comparison and walk spawn points.
const stops300=window.stations210
const selector300=$('focus300'),destination300=$('name300'),walk300=$('route300')
const requested300=new URLSearchParams(location.search).get('station')
let spot300=stops300.findIndex(p=>p.id===(requested300||'p22'))
if(spot300<0)spot300=2
let origin300=[968,858],anchor300=[968,858,56],height300=0,assets300=null,route300=[],distance300=0
function place300(){
 const station=stops300[spot300],core=window.Qingli69?.core,point=core?.place(station.id)
 if(!point)return
 const {id,x,y}=point
 anchor300=[x,y,({p22:56,p29:25,p23:28,p33:1})[id]]
 origin300=[x,y]
 height300=small?Math.min(76,h*.09):Math.min(95,h*.119)
 const leg=core.route('p29',id)
 stage.dataset.station=id
 destination300.textContent=station.name
 destination300.setAttribute('aria-label','查看'+point.name+'实景与模型对照')
 $('ordinal300').textContent='0'+(spot300+1)+' / 04'
 const topLimit=small?document.querySelector('.welcomeActions').getBoundingClientRect().bottom-stage.getBoundingClientRect().top+18:(
  document.querySelector('.top').getBoundingClientRect().height+8)
 const panelHeight=selector300.getBoundingClientRect().height||(h<=670?80:101)
 const offset=anchor300[2]*s*.98+12
 const excess=Math.max(0,topLimit+panelHeight-(Y-offset-height300))
 if(excess>0){
  const shorten=Math.min(excess,Math.max(0,height300-23))
  height300-=shorten;Y+=excess-shorten
 }
 selector300.style.left=X+'px'
 selector300.style.top=Math.max(88,Y-(anchor300[2]*s*.98)-height300-12)+'px'
 route300=leg?leg.shape.split(';').map(pair=>P(...pair.split(',').map(Number))):[]
 distance300=0
 for(let i=1;i<route300.length;i++){
  const p=route300[i],a=route300[i-1]
  distance300+=Math.hypot(p[0]-a[0],p[1]-a[1])
  p[2]=distance300
 }
 walk300.textContent=leg?'从正南门走 · '+leg.meters+' m  →':'走到学术中心  →'
 walk300.onclick=()=>leg?window.showTrip300?.('p29',id):window.showTrip300?.(id,'p22')
}
function focus300(delta){
 if(!assets300)return
 const previous=anchor300
 spot300=(spot300+delta+stops300.length)%stops300.length
 const id=stops300[spot300].id
 const p=window.Qingli69.core.place(id)
 const [dx,dy]=P(p.x,p.y)
 const travel=Math.hypot(dx-X,dy-Y)
 const shift=(previous[0]-p.x)*.89-(previous[1]-p.y)*.456
 build(...assets300)
 if(quiet.matches||!stage.animate)return
 const ms=Math.min(580,270+travel*.46)
 for(const layer of [canvas,flow]){
  layer.getAnimations().forEach(a=>a.cancel())
  layer.animate([{transform:'translate('+(-Math.sign(shift)*Math.min(80,travel*.22))+'px,'+Math.max(-40,Math.min(40,(dy-Y)*.19))+'px) scale(1.13)',opacity:.35},{transform:'none',opacity:1}],{duration:ms,easing:'cubic-bezier(.18,.68,.24,1)'})
 }
}
$('prev300').onclick=()=>focus300(-1)
$('next300').onclick=()=>focus300(1)
selector300.addEventListener('keydown',e=>{
 if(!['ArrowRight','ArrowLeft','Home','End'].includes(e.key))return
 e.preventDefault()
 focus300(e.key==='Home'?-spot300:e.key==='End'?3-spot300:e.key==='ArrowLeft'?-1:1)
})
destination300.onclick=()=>window.compare250?.(stops300[spot300].id)
function trail300(phase){
 if(!distance300)return
 f.save();f.lineCap='round'
 const ps=route300
 f.beginPath()
 for(const [a,b] of ps)f.lineTo(a,b)
 f.lineJoin='round';f.strokeStyle='#07263ccc';f.lineWidth=5.5;f.stroke()
 f.lineWidth=2.1;f.strokeStyle='#ffc776';f.stroke()
 if(!quiet.matches){
  const at=phase*68%distance300
  const i=ps.findIndex(p=>p[2]>=at)
  if(i>0){
   const [a,b,start=0]=ps[i-1],[u,v,end]=ps[i],k=(at-start)/Math.max(.0001,end-start)
   f.fillStyle='#fff';f.shadowBlur=12;f.shadowColor='#ffb23a'
   f.beginPath();f.arc(a+(u-a)*k,b+(v-b)*k,3.3,0,tau);f.fill()
  }
 }
 f.restore()
}

function mode(real){
 if(real&&!$('photograph').getAttribute('src')){const img=$('photograph');img.referrerPolicy='no-referrer';img.onerror=()=>{img.onerror=null;img.src='scenes/hall.webp';document.querySelector('.locator').lastChild.textContent='官网照片加载失败 · 校园概念画'};img.src='https://www.qhit.edu.cn/xyjs/jbyj.jpg'}
 stage.classList.toggle('photo',real)
 $('digital').setAttribute('aria-pressed',String(!real));$('real').setAttribute('aria-pressed',String(real))
 update()
}
$('real').onclick=()=>mode(true);$('digital').onclick=()=>mode(false)
const P=(x,y,z=0)=>[X+((x-origin300[0])*.89-(y-origin300[1])*.456)*s,Y+((x-origin300[0])*.456+(y-origin300[1])*.89)*s*.485-z*s*.98]
function stroke(ctx,points,color,l=1,area=null){
 ctx.beginPath()
 for(let i=0;i<points.length;i++)ctx.lineTo(...points[i])
 if(area){ctx.closePath();ctx.fillStyle=area;ctx.fill()}
 if(l>0){ctx.strokeStyle=color;ctx.lineWidth=l;ctx.stroke()}
}
const ln=(points,col,t=1,area=null)=>stroke(g,points,col,t,area)
function glow(ctx,x,y,r,col,opacity=1,sy=1){
 ctx.save();ctx.translate(x,y);ctx.scale(1,sy)
 const q=ctx.createRadialGradient(0,0,0,0,0,r)
 q.addColorStop(0,col);q.addColorStop(1,'transparent')
 ctx.globalAlpha=opacity;ctx.fillStyle=q;ctx.fillRect(-r,-r,2*r,2*r);ctx.restore()
}
function ring(ctx,x,y,r,col,t=1,ratio=.485){
 ctx.strokeStyle=col;ctx.lineWidth=t
 ctx.beginPath();ctx.ellipse(x,y,r,r*ratio,0,0,tau);ctx.stroke()
}
let seed=74
function rand(){seed=(Math.imul(1664525,seed)+1013904223)>>>0;return seed/4294967296}
function terrain(){
 const base=Y-(small?.20*h:.30*h),scale=Math.min(w/1450,h/780)
 const grad=g.createLinearGradient(0,0,0,h)
 grad.addColorStop(0,'#020816');grad.addColorStop(.38,'#0a2440');grad.addColorStop(.7,'#041934');grad.addColorStop(1,'#020e1e')
 g.fillStyle=grad;g.fillRect(0,0,w,h)
 glow(g,X,base+42,w*.53,'#2466a1',.88,.41)
 for(let i=0;i<530;i++){
  let x=rand()*w,y=rand()*h*.69
  g.fillStyle='rgba(167,218,255,'+(.1+rand()*.46)+')';g.fillRect(x,y,rand()*1.45,1.1)
 }
 // Successive highland contour sections.
 for(let i=0;i<46;i++){
  let points=[]
  for(let x=-4;x<w+4;x+=3){
   const u=x/(w*.89)+i*.0009
   const peak=96*Math.exp(-Math.abs(u-.89)*26)+42*Math.exp(-Math.abs(u-.75)*31)+47*Math.exp(-Math.abs(u-.56)*49)
   const ridge=peak+13*sin(u*37)+8*sin(u*93+sin(u*80))+4*sin(u*283)+2*cos(751*u)
   const y=base+scale*(66+i*4.1-ridge*(1-i*.018)+sin(u*20+i*.085)*i*.41)
   points.push([x,y])
  }
  if(i===0)ln([...points,[w,h],[0,h]],null,0,'#08203a')
  ln(points,i===0?'#73d4f0aa':'rgba(86,185,230,'+(.32-i*.0065)+')',i===0?1:.58)
 }
}
function prism(ring,z,hero=false){
 const base=ring.map(a=>P(...a)),roof=ring.map(a=>P(...a,z))
 let faces=[]
 for(let i=1;i<ring.length;i++)faces.push(i)
 faces.sort((i,j)=>(base[i][1]+base[i-1][1])-(base[j][1]+base[j-1][1]))
 for(const i of faces){
  let [x,y]=base[i-1],[a,b]=base[i],dx=a-x,dy=b-y
  let len=Math.hypot(dx,dy),rise=z*s*.98
  const light=Math.abs(dy)<Math.abs(dx)*.37
  ln([base[i-1],base[i],roof[i],roof[i-1]],hero?'#94f6ff':'#3888c1',.74,light?'#124367':'#081f3f')
  if(len<7)continue
  const floors=Math.max(2,Math.floor(z/6)),bays=Math.min(55,Math.ceil(len/Math.max(2.4,4*s)))
  for(let k=0;k<floors;k++){
   const off=(k+.48)*rise/floors
   ln([[x,y-off],[a,b-off]],'#348bdc88',.65)
   for(let m=0;m<bays;m++){
    const u=(m+.2)/bays,vv=(m+.76)/bays
    const pick=rand()
    if(pick>.66&&!hero)continue
    ln([[x+dx*u,y+dy*u-off],[x+dx*vv,y+dy*vv-off]],pick<.055?'#ffe7a3':pick<.4?'#a0f5ff':'#409ddb',Math.max(.6,rise/floors*.36))
   }
  }
  if(hero)for(let j=1;j<bays;j++){let m=x+dx*j/bays,n=y+dy*j/bays;ln([[m,n],[m,n-rise]],'#b6e8ffaf',.75)}
 }
 ln(roof,hero?'#b6faff':'#69c5ef',hero?1.45:1,hero?'#29659a':'#17406a')
 const cx=roof.reduce((a,p)=>a+p[0],0)/roof.length,cy=roof.reduce((a,p)=>a+p[1],0)/roof.length
 ln(roof.map(([x,y])=>[x*.93+cx*.07,y*.93+cy*.07]),'#63c5ed90',.55)
}
function block(x,y,a,b,z){prism([[x-a,y-b],[x+a,y-b],[x+a,y+b],[x-a,y+b],[x-a,y-b]],z)}
function cylinder(x,y,z,a,b=1){
 for(let k=0;k<6;k++){
  const [u,v]=P(x,y,z+k*1.2)
  g.beginPath();g.ellipse(u,v,a*s,a*s*.485*b,0,0,tau);g.fillStyle='#0e3c62';g.fill();g.lineWidth=k===5?1.5:.7;g.strokeStyle=k===5?'#a4fcff':'#4786b6';g.stroke()
 }
 const [u,v]=P(x,y,z+6)
 for(let j=1;j<5;j++)ring(g,u,v,a*s*j*.2,'#67def988',.68,.485*b)
 for(let i=0;i<16;i++)ln([[u,v],[u+a*s*cos(i*tau/16),v+a*s*.485*b*sin(i*tau/16)]],'#75defb94',.63)
}
// Project landmarks in the same model grid as the walking routes.
function qhitGate300(x,y){
 const stone='#a4dbff',dark='#14395c',glint='#ffd490'
 function wall(u,v,w,h,base=0,col=stone){
  const Q=(a,b,c)=>P(x+a,y+b,c)
  const face=[Q(u,v,base),Q(u+w,v,base),Q(u+w,v,h),Q(u,v,h)]
  ln(face,col,.79,dark);ln([Q(u,v,h),Q(u+w,v,h),Q(u+w,v-6,h),Q(u,v-6,h)],col,.8,'#39759a')
  ln([Q(u+w,v-6,h),Q(u+w,v,h),Q(u+w,v,base),Q(u+w,v-6,base)],col,.55,'#12314f')
 }
 for(const sign of [-1,1]){
  const base=sign*63
  wall(base-12,3,24,10)
  wall(base-12,4,24,1.3,0,'#85cded')
  for(let j=-9;j<=9;j+=3)ln([P(x+base+j,y+3,1),P(x+base+j,y+3,7)],'#b2eafd',.74)
  for(const j of [-11,11])wall(base+j-1.3,4,2.6,11)
  wall(sign*20-7,2,14,12)
  for(let j=0;j<3;j++)wall(sign*(15-2*j)-1.5,3+j,3,17+j*2.4)
 }
 wall(-12,5,24,25,21,glint)
 for(let j=-3;j<=3;j++)ln([P(x+j*2.4,y+5,22.2),P(x+j*2.4,y+5,23.9)],glint,1)
 const arch=[P(x-5,y+3,0)]
 for(let j=0;j<=22;j++)arch.push(P(x-5*cos(j*pi/22),y+3,11+5*sin(j*pi/22)))
 arch.push(P(x+5,y+3,0));ln(arch,'#c7fcff',Math.max(1.4,s*1.55))
 for(const dir of [-1,1]){
  const a=x+dir*16
  ln([P(a-7,y+12),P(a+7,y+12)],glint,1.4)
  for(let j=0;j<5;j++)ring(g,...P(x+dir*(12+j*2.4),y+10),1.2*s,'#80dece',1)
 }
}
function skylight300(x,y,z){
 for(const dir of [-1,1]){
  for(let i=-7;i<=7;i++)for(const side of [-1,1]){
   const u=dir*39,v=i*4.6
   const q=(a,b)=>side>0?P(x+u+a,y+v+b,z+.4):P(x+v+b,y+u+a,z+.4)
   ln([q(-3,-2),q(3,-2),q(3,2),q(-3,2)],'#67b7ec',.4,'#0e3668')
  }
 }
 const [a,b]=P(x,y,z+6)
 g.save();g.beginPath();g.ellipse(a,b,s*30,s*14.55,0,0,tau);g.clip()
 const glass=g.createLinearGradient(a-30*s,b-10*s,a+30*s,b+12*s)
 glass.addColorStop(0,'#76c5e3');glass.addColorStop(.48,'#19496e');glass.addColorStop(1,'#0b2947')
 g.fillStyle=glass;g.fillRect(a-32*s,b-17*s,64*s,34*s)
 for(let i=-7;i<=7;i++){
  const tone=i%3?'#63a8d3':'#b2f2ff'
  for(const sign of [0,1]){
   const p=k=>P(x+(sign?k:i*4),y+(sign?i*4:k),z+6)
   ln([p(-40),p(40)],tone,i%3?.44:1)
  }
 }
 g.restore()
 ring(g,a,b,s*31,'#d4f1fd',1.5);ring(g,a,b,s*29,'#89cce3',.75)
}
function plaza300(x,y){
 for(let j=0;j<4;j++){
  for(const radius of [26,29,32]){
   const ps=[]
   for(let i=0;i<=30;i++){
    const a=(j+.13+i*.74/30)*pi/2
    ps.push(P(x+radius*cos(a),y+radius*sin(a),1.3))
   }
   ln(ps,radius===29?'#7be9c5':'#4cbaac',Math.max(1,s*1.4))
  }
 }
}

function build(geo,roads,places){
 seed=213
 const rect=stage.getBoundingClientRect()
 w=Math.round(rect.width);h=Math.round(rect.height);if(!w||!h)return
 small=h>=w||w<=550||w<=760&&h>540
 X=w*(small?.5:.724);Y=h*(small?.69:.537)
 s=(small?Math.min(w/612,h/1120):Math.min(w/1215,h/647))*[1.45,1.16,1,1.05][spot300]
 if(h<575&&!small)Y=h*.645
 if(!small&&h>=575&&h<710)Y=h*.588
 place300()
 lod=Math.min(devicePixelRatio,1.65,2200/w)
 for(const ctx of [g,f]){
  ctx.canvas.width=Math.round(w*lod);ctx.canvas.height=Math.round(h*lod)
  ctx.scale(lod,lod);ctx.lineJoin='round';ctx.lineCap='round'
 }
 terrain()
 // Fade distant geometry into the ridge instead of drawing it over the skyline.
 const sky=g.getImageData(0,0,canvas.width,Math.ceil(h*lod*(small?.64:.42)))
 const [mx,my]=P(...origin300)
 glow(g,mx,my,500*s,'#144c89',.68,.58)
 for(let i=-17;i<22;i++){
  const x=968+i*70,y=858+i*70
  ln([P(x,-20),P(x,1820)],'#24619764',.75)
  ln([P(-30,y),P(1990,y)],'#24619764',.75)
 }
 for(let j=0;j<3200;j++){
  let x=rand()*1770,y=rand()*1630
  const [a,b]=P(x,y);g.fillStyle='rgba(99,189,255,'+rand()*.42+')';g.fillRect(a,b,s*1.3,s*1.1)
 }
 for(const r of [173,275,420,538,545,680])ring(g,mx,my,r*s,'#4698d84a',.8)
 ways=roads.map(([,str])=>str.split(' ').map(pair=>P(...pair.split(',').map(Number))))
 for(let i=0;i<ways.length;i++){
  const path=ways[i]
  ln(path,'#0767aa6b',s*8)
  ln(path,i%5===0?'#8bdced':'#4892ca',s*1.65)
  ln(path.map(([x,y])=>[x,y+2.2*s]),'#69affc85',.66)
 }
 for(const [x,y] of [[530,360],[1457,1333]]){
  for(let i=0;i<6;i++){
   const pts=[]
   for(let j=0;j<=80;j++){let a=tau*j/80;pts.push(P(x+(72-i*2)*cos(a),y+(65-i*2)*sin(a)+(j<40?58:-58)))}
   ln(pts,'#549fda',.9)
  }
  ln([[x-40,y-78],[x+40,y-78],[x+40,y+78],[x-40,y+78],[x-40,y-78]].map(p=>P(...p)),'#4eadc7',1,'#0c3650')
 }
 const [ax,ay]=P(958,1143)
 for(let i=0;i<9;i++)ring(g,ax,ay,(i*5+6)*s,i%2?'#3c94c6':'#79d5ed',1.2)
 for(let j=0;j<18;j++)ln([[ax+11*s*cos(j*tau/18),ay+5*s*sin(j*tau/18)],[ax+45*s*cos(j*tau/18),ay+22*s*sin(j*tau/18)]],'#53afddaa',1)
 for(const p of places.slice().sort((a,b)=>P(a.x,a.y)[1]-P(b.x,b.y)[1])){
  const {x,y,h:z,id}=p
  if(id==='p29'){
   qhitGate300(x,y);continue
  }
  if(id==='p33'){plaza300(x,y);continue}
  const shape=geo[id]?.geometry
  if(!shape)continue
  if(id==='p23'){
   for(let i=0;i<4;i++)cylinder(x,y,i*6,66-i*1.5,1.13)
   for(let i=0;i<=38;i++){
    const a=pi*i/38,u=62*s*cos(a),v=34*s*sin(a)
    const [cx,cy]=P(x,y,0)
    ln([[cx+u,cy+v],[cx+u,cy+v-17*s]],'#9be9ff88',.69)
   }
   const [cx,cy]=P(x,y,19)
   ring(g,cx,cy,62*s,'#ffc77e',1,.55)
   for(let i=0;i<7;i++){
    const u=x-66-i*1.5
    ln([P(u,y-14,3-i*.42),P(u,y+14,3-i*.42)],'#93d9ff',.95)
   }
   continue
  }
  const arr=shape.type==='Polygon'?[shape.coordinates]:shape.coordinates
  for(const poly of arr)prism(poly[0],z,id===stage.dataset.station)
  if(id==='p22'){cylinder(x,y,z,32);skylight300(x,y,z)}
 }
 const horizon=document.createElement('canvas')
 horizon.width=sky.width;horizon.height=sky.height
 const c=horizon.getContext('2d');c.putImageData(sky,0,0)
 const horizonFade=c.createLinearGradient(0,0,0,sky.height)
 horizonFade.addColorStop(0,'#000');horizonFade.addColorStop(small?.74:.44,'#000');horizonFade.addColorStop(1,'transparent')
 c.globalCompositeOperation='destination-in';c.fillStyle=horizonFade;c.fillRect(0,0,sky.width,sky.height)
 g.drawImage(horizon,0,0,sky.width/lod,sky.height/lod)
 const fade=g.createLinearGradient(0,0,0,h)
 fade.addColorStop(0,'#01071899');fade.addColorStop(.4,'#00081400');fade.addColorStop(.74,'#00081400');fade.addColorStop(1,'#020818ea')
 g.fillStyle=fade;g.fillRect(0,0,w,h)
 ready=true;update()
}
function tick(t){
 raf=0
 if(!quiet.matches)raf=requestAnimationFrame(tick)
 if(t&&t-last<48)return
 last=t
 const phase=t*.001
 f.clearRect(0,0,w,h)
 const [x,y]=P(...anchor300)
 trail300(phase)
 f.globalCompositeOperation='lighter'
 for(let i=0;i<ways.length;i+=3){
  const path=ways[i]
  const j=((phase*.43+i*.79)%(path.length-1)),a=path[Math.floor(j)],b=path[Math.ceil(j)]
  if(!a||!b)continue
  if(a[1]<(small?.60:.32)*h||b[1]<(small?.6:.32)*h)continue
  const u=j%1,v=Math.max(u-.12,0)
  const pos=t=>[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t]
  stroke(f,[pos(v),pos(u)],'#93f8ff',1.55)
  glow(f,...pos(u),7,'#5aefff',.84)
 }
 for(let i=0;i<2;i++){
  let u=(i*.5+phase*.28)%1
  ring(f,x,y,s*(15+u*126),'rgba(96,226,255,'+(.76*(1-u))+')',1.3)
 }
 const z=height300
 glow(f,x,y-z*.41,20*s,'#49e5ff',.5,3.5)
 stroke(f,[[x,y],[x,y-z]],'#8debffbb',1)
 const r=6+1.4*sin(phase*2)
 glow(f,x,y-z,17,'#52eafa')
 ring(f,x,y-z,r,'#b0ffff',1.15,1)
 f.fillStyle='#c4fdff';f.beginPath();f.arc(x,y-z,2.4,0,tau);f.fill()
 f.globalCompositeOperation='source-over'
}
function update(){
 cancelAnimationFrame(raf);raf=0
 if(!visible||!ready||document.hidden||stage.classList.contains('orbit')||stage.classList.contains('photo')||document.querySelector('dialog[open]'))return
 tick(0)
}
document.addEventListener('visibilitychange',update)
quiet.addEventListener('change',update)
new MutationObserver(update).observe(document.body,{subtree:true,attributes:true,attributeFilter:['open']})
new IntersectionObserver(entries=>{visible=entries[0].isIntersecting;update()}).observe(stage)
Promise.all(['projections150.json','roads77.json','places.json'].map(file=>net180.load(file))).then(data=>{
 let timer
 assets300=data;build(...data)
 new ResizeObserver(()=>{clearTimeout(timer);timer=setTimeout(()=>build(...data),100)}).observe(stage)
}).catch(()=>{choose('orbit');$('digital').disabled=true})

const sky=document.querySelector('#observatory canvas'),ctx=sky.getContext('2d'),dial=$('dial')
let active=true,clock=0,frame=0
function choose(name){
 stage.classList.toggle('orbit',name==='orbit')
 if(name==='orbit'){const img=document.querySelector('#dial img');if(img.dataset.photo){img.referrerPolicy='no-referrer';img.onerror=()=>{img.onerror=null;img.src='view210-p22.jpg'};img.src=img.dataset.photo;delete img.dataset.photo}}
 $('nightSky').setAttribute('aria-pressed',String(name==='orbit'))
 document.querySelector('.locator').lastChild.textContent={orbit:'智慧学术中心',real:'校园暮色',digital:'四站实景'}[name]
 mode(name==='real')
 if(name==='digital'&&assets300)build(...assets300)
 if(name==='orbit')$('digital').setAttribute('aria-pressed','false')
 refresh()
}
$('nightSky').onclick=()=>choose('orbit')
$('real').onclick=()=>choose('real')
$('digital').onclick=()=>choose('digital')
function paint(t=0){
 if(!quiet.matches)frame=requestAnimationFrame(paint)
 if(t&&t-clock<40)return
 clock=t
 const box=dial.getBoundingClientRect(),area=stage.getBoundingClientRect(),k=Math.min(devicePixelRatio,1.65)
 const W=area.width,H=area.height,R=box.width/2
 if(!R)return
 if(sky.width!==Math.round(W*k)||sky.height!==Math.round(H*k)){sky.width=Math.round(W*k);sky.height=Math.round(H*k)}
 ctx.setTransform(k,0,0,k,0,0);ctx.clearRect(0,0,W,H)
 for(let i=1;i<=680;i++){
  const fract=n=>Math.abs(Math.sin(n*41.34)*4357)%1
  let r=.4+fract(i*87)*1.36
  ctx.fillStyle='rgba(185,224,255,'+(.46+.28*sin(t*.001+i))+')'
  ctx.fillRect(fract(i)*W,fract(i+76)*H,r,r)
 }
 ctx.translate(box.left-area.left+R,box.top-area.top+R)
 for(let i=0;i<4;i++){
  const radius=R*[1.04,1.13,1.26,1.55][i]
  ctx.save();ctx.rotate(i%2?-.39:.27);ctx.scale(1,i===3?.48:1)
  ctx.beginPath();ctx.arc(0,0,radius,0,tau);ctx.strokeStyle=i===3?'#ffde99cb':'#b8eafc4d';ctx.lineWidth=.9;ctx.stroke()
  ctx.rotate(t*.00013*(i%2?1:-1)+i*1.39)
  if(!i)for(let j=0;j<144;j++){
   ctx.rotate(tau/144);ctx.fillStyle=j%12?'#94d9f286':'#ffcf81';ctx.fillRect(radius,0,j%12?4:12,1)
  }
  ctx.shadowBlur=14;ctx.shadowColor='#ffa840';ctx.fillStyle=i%2?'#ffdb8d':'white'
  ctx.beginPath();ctx.arc(radius,0,i===3?6:3,0,tau);ctx.fill();ctx.restore()
 }
}
function refresh(){
 cancelAnimationFrame(frame)
 if(active&&stage.classList.contains('orbit')&&!document.hidden&&!document.querySelector('dialog[open]'))paint()
}
new IntersectionObserver(e=>{active=e[0].isIntersecting;refresh()}).observe(stage)
new ResizeObserver(refresh).observe(stage)
new MutationObserver(refresh).observe(document.body,{attributes:true,attributeFilter:['open'],subtree:true})
quiet.addEventListener('change',refresh);document.addEventListener('visibilitychange',refresh)
choose('digital')

stage.addEventListener('pointermove',e=>{
 if(quiet.matches||e.pointerType!=='mouse'||!stage.classList.contains('orbit'))return
 dial.style.setProperty('--px',(e.clientX/innerWidth-.5)*16+'px')
 dial.style.setProperty('--py',(e.clientY/innerHeight-.5)*16+'px')
})
stage.addEventListener('pointerleave',()=>{dial.style.removeProperty('--px');dial.style.removeProperty('--py')})
