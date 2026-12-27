(()=>{
 const core=Qingli69.core,names=core.campus.places,c=document.querySelector('#campusMap'),g=c.getContext('2d')
 let focus=null
 let data=null,roads=[],view,sel,boxes=[],drag=null
 const points=s=>s.split(/[; ]/).map(q=>q.split(',').map(Number))
 const mid=(a,b)=>[(a[0]+b[0])/2,(a[1]+b[1])/2]
 function fit(all=false){
  if(!sel)return
  const ps=all?[[0,0],[1650,1521]]:[...sel.route,...sel.p.map(p=>[p.x,p.y])]
  const x=ps.map(q=>q[0]),y=ps.map(q=>q[1])
  const a=[Math.min(...x),Math.min(...y)],b=[Math.max(...x),Math.max(...y)]
  view={center:mid(a,b),k:Math.min(2.6,940/(b[0]-a[0]+190),760/(b[1]-a[1]+190))}
  paint()
 }
 function paint(){
  if(!sel||!view)return
  const {k,center:[cx,cy]}=view
  const xy=([x,y])=>[490+(x-cx)*k,400+(y-cy)*k]
  const projected=sel.route.map(xy)
  const size=c.clientWidth<400?34:25
  const path=(pts,color,width,fill=false)=>{
   g.beginPath();pts.forEach(([x,y],i)=>i?g.lineTo(x,y):g.moveTo(x,y));g.lineJoin='round';g.lineCap='round'
   if(fill){g.closePath();g.fillStyle=fill;g.fill()}
   g.strokeStyle=color;g.lineWidth=width;g.stroke()
  }
  g.fillStyle='#e4efe6';g.fillRect(0,0,980,800)
  for(const [x,y] of [[530,360],[1457,1333]]){
   const [a,b]=xy([x,y]);g.fillStyle='#96cda4';g.strokeStyle='#c78462';g.lineWidth=14*k;g.beginPath();g.roundRect(a-73*k,b-114*k,146*k,228*k,67*k);g.fill();g.stroke()
  }
  for(const [color,w] of [['#d0dacd',20],['#fffdf9',15]])for(const r of roads)path(r,color,Math.max(2,w*k))
  for(const p of names){
   const geo=data?.[p.id]?.geometry
   if(!geo)continue
   for(const poly of geo.type==='Polygon'?[geo.coordinates]:geo.coordinates){
    const edge=poly[0].map(xy),h=sel.iso?Math.min(33,p.h*k*.8):3
    const target=sel.p[1].id===p.id
    path(edge,'#b0bbc5',1,target?'#987659':'#91a6b5')
    path(edge.map(([x,y])=>[x,y-h]),target?'#a46620':'#839bad',1.5,target?'#ffd29c':'#c1d2df')
   }
  }
  if(projected.length){
   path(projected,'#fff',20);path(projected,'#1064cf',12)
   let next=62
   for(let i=1;i<projected.length;i++){
    const [x,y]=projected[i-1],u=projected[i][0]-x,v=projected[i][1]-y,l=Math.hypot(u,v)
    for(;next<l;next+=88){
     g.save();g.translate(x+u*next/l,y+v*next/l);g.rotate(Math.atan2(v,u))
     path([[-5,-5],[1,0],[-5,5]],'white',3);g.restore()
    }
    next-=l
   }
  }
  if(focus){
   const seg=projected.slice(focus.start,focus.end+1)
   path(seg,'#fff',26);path(seg,'#cd4f15',16)
   for(const [x,y] of [seg[0],seg.at(-1)]){
    g.fillStyle='#fff';g.strokeStyle='#b53e0c';g.lineWidth=6;g.beginPath();g.arc(x,y,13,0,Math.PI*2);g.fill();g.stroke()
   }
  }
  boxes=[]
  function label(p,x,y,color,important){
   const text=p.name;g.font='600 '+size+'px Microsoft YaHei'
   const w=g.measureText(text).width+22,h=size+17
   for(const [dx,dy] of important?[[0,0],[0,-h-4],[0,h+4],[w*.7,0],[-w*.7,0]]:[[0,0],[0,-h],[0,h]]){
    const a=x+dx-w/2,b=y+dy-h/2
    if(a<3||b<3||a+w>977||b+h>797||boxes.some(q=>a<q.x+q.w+5&&a+w+5>q.x&&b<q.y+q.h+6&&b+h+6>q.y))continue
    if(!important&&projected.some(([px,py])=>px>a-8&&px<a+w+8&&py>b-8&&py<b+h+8))continue
    g.fillStyle=color;g.beginPath();g.roundRect(a,b,w,h,9);g.fill()
    g.fillStyle=important?'white':'#234358';g.textAlign='center';g.textBaseline='middle';g.fillText(text,a+w/2,b+h/2)
    boxes.push({x:a,y:b,w,h,id:p.id});break
   }
  }
  sel.p.forEach((p,i)=>{
   const [x,y]=projected.length?projected[i?projected.length-1:0]:xy([p.x,p.y])
   const color=i?'#b84c19':'#007567'
   g.fillStyle=color;g.beginPath();g.arc(x,y,13,0,Math.PI*2);g.fill();g.lineWidth=4;g.strokeStyle='white';g.stroke()
   label({...p,name:(i?'终 · ':'起 · ')+p.name},x,y+(i?-1:1)*(size+16),color,true)
  })
  const priority=['p33','p22','p29','p02','p03','p12','p23','p20','p25','p24','p27','p31','p32']
  for(const p of [...priority.map(core.place),...names.filter(p=>!priority.includes(p.id))]){
   if(sel.p.includes(p))continue
   const [x,y]=xy([p.x,p.y]);if(x<0||x>980||y<0||y>800)continue
   label(p,x,y,'#fffffff2',false)
  }
  const n=[5,10,20,50,100,200].filter(m=>m*k/.756<=155).pop()||5
  g.fillStyle='#153847';g.fillRect(16,777,n*k/.756,4);g.textAlign='left';g.font='bold 23px system-ui';g.fillText(n+' m',16,756)
  g.fillText('N ↑',898,38)
 }
 function zoom(z){if(view){view.k=Math.max(.34,Math.min(6,view.k*z));paint()}}
 document.querySelector('#closer').onclick=()=>zoom(1.35);document.querySelector('#wider').onclick=()=>zoom(.75)
 document.querySelector('#fit151').onclick=()=>fit();document.querySelector('#all151').onclick=()=>fit(true)
 c.onpointerdown=e=>{if(view){drag={x:e.clientX,y:e.clientY,origin:view.center};c.setPointerCapture(e.pointerId)}}
 c.onpointermove=e=>{if(!drag)return;const r=c.getBoundingClientRect();view.center=drag.origin.map((q,i)=>Math.max(0,Math.min(i?1521:1650,q-(i?(e.clientY-drag.y)*800/r.height:(e.clientX-drag.x)*980/r.width)/view.k)));paint()}
 c.onpointercancel=()=>drag=null
 c.onpointerup=e=>{
  if(!drag)return
  const moved=Math.hypot(e.clientX-drag.x,e.clientY-drag.y);drag=null;if(moved>6)return
  const r=c.getBoundingClientRect(),x=(e.clientX-r.left)*980/r.width,y=(e.clientY-r.top)*800/r.height
  const b=boxes.find(b=>x>b.x&&x<b.x+b.w&&y>b.y&&y<b.y+b.h)
  const dist=p=>Math.hypot((p.x-view.center[0])*view.k+490-x,(p.y-view.center[1])*view.k+400-y)
  const p=names.slice().sort((a,b)=>dist(a)-dist(b))[0],id=b?.id||(dist(p)<Math.max(48,60*view.k)?p.id:null)
  if(id)setRoute(sel.p[0].id,id,false)
 }
 window.fullMap195=()=>fit(true)
 window.focus195=step=>{
  focus=step
  if(!focus){fit();return}
  const ps=sel.route.slice(step.start,step.end+1)
  const xs=ps.map(p=>p[0]),ys=ps.map(p=>p[1])
  const x=Math.min(...xs),y=Math.min(...ys),w=Math.max(...xs)-x,h=Math.max(...ys)-y
  view={center:[x+w/2,y+h/2],k:Math.min(5,810/(w+60),630/(h+60))}
  paint()
 }
 window.route151=(a,b,r,iso)=>{
  focus=null
  sel={p:[core.place(a),core.place(b)],route:r?points(r.shape):[],iso};fit()
  document.querySelector('#walk151').href='explore.html?from='+a+'&to='+b+'&go=1'
  document.querySelector('#walk151').hidden=!r
  document.querySelector('#arrive151').href='explore.html?place='+b
 }
 Promise.all(['projections150.json','roads77.json'].map(s=>net180.load(s))).then(([geo,lines])=>{data=geo;roads=lines.map(r=>points(r[1]));paint()}).catch(()=>{c.setAttribute('aria-label','建筑底图加载失败，仍可查看路线');if(sel)paint()})
})()