import {unit,canWalk,elevation} from './terrain.js'
import {bakedTrunks74} from './bakedTrunks74.js'
import {planted,lamps63} from './tree-anchors.js'
import {box52,overlap52,player52} from './traffic52.js'
// Oriented vehicle hull against terrain rectangles, ellipses and authored trunks.
// All broad phase indexing is in design-grid coordinates.
const bins=new Map(),cell=x=>Math.floor(x/12),put=(x,y,r)=>{for(let i=cell(x-r);i<=cell(x+r);i++)for(let j=cell(y-r);j<=cell(y+r);j++){const id=i+j*256;if(!bins.has(id))bins.set(id,[]);bins.get(id).push({x,y,r})}}
for(const [x,y,h,w] of planted)put(x,y,Math.max(.26,h*w*.029+.12))
for(const [x,y] of bakedTrunks74)put(x,y,.34)
for(const [x,y] of lamps63)put(x,y,.32)
// Immutable terrain broad phase. Every authored box/ellipse stays in the
// exact original narrow-phase tests below; only distant cells are omitted.
const wallBins=new WeakMap(),wallCell=x=>Math.floor(x/24)
function localWalls(t,p,reach){
 let index=wallBins.get(t)
 if(!index){
  index=new Map()
  const add=(shape,kind,x0,y0,x1,y1)=>{
   for(let i=wallCell(x0);i<=wallCell(x1);i++)for(let j=wallCell(y0);j<=wallCell(y1);j++){
    const k=i+j*256
    if(!index.has(k))index.set(k,[[],[]])
    index.get(k)[kind].push(shape)
   }
  }
  for(const r of t.boxes)add(r,0,r[0],r[1],r[2],r[3])
  for(const r of t.ellipses)add(r,1,r[0]-r[2],r[1]-r[3],r[0]+r[2],r[1]+r[3])
  wallBins.set(t,index)
 }
 const result=[new Set(),new Set()]
 for(let i=wallCell(p.x-reach);i<=wallCell(p.x+reach);i++)for(let j=wallCell(p.y-reach);j<=wallCell(p.y+reach);j++){
  const cell=index.get(i+j*256)
  if(cell)for(let k=0;k<2;k++)for(const shape of cell[k])result[k].add(shape)
 }
 return result
}
function circleHit(p,h,x,y,r){
 const dx=(x-p.x)*unit,dy=(y-p.y)*unit,c=Math.cos(p.a),s=Math.sin(p.a)
 const alongX=dx*c+dy*s,alongY=dx*s-dy*c
 return Math.hypot(Math.max(0,Math.abs(alongX)-h.w),Math.max(0,Math.abs(alongY)-h.l))<r*unit
}
function ellipseHit(p,h,x,y,rx,ry){
 // Transform four corners into ellipse-local unit circle; exact segment distance.
 const c=Math.cos(p.a),s=Math.sin(p.a),pts=[]
 for(const [r,f] of [[-h.w,-h.l],[h.w,-h.l],[h.w,h.l],[-h.w,h.l]])pts.push([(p.x+(r*c+f*s)/unit-x)/(rx+.12),(p.y+(r*s-f*c)/unit-y)/(ry+.12)])
 let inside=true,sign=0
 for(let i=0;i<4;i++){const a=pts[i],b=pts[(i+1)%4],dx=b[0]-a[0],dy=b[1]-a[1],cross=dx*-a[1]-dy*-a[0]
  if(cross){if(sign&&Math.sign(cross)!==sign)inside=false;sign=Math.sign(cross)}
  const q=Math.max(0,Math.min(1,-(a[0]*dx+a[1]*dy)/(dx*dx+dy*dy)))
  if((a[0]+q*dx)**2+(a[1]+q*dy)**2<1)return true
 }
 return inside
}
export function hullClear65(t,p,props=true,extendW=0,extendL=0){
 const h=player52(p);h.w+=extendW;h.l+=extendL;h.r=Math.hypot(h.w,h.l)
 const reach=h.r/unit+1,c=Math.cos(p.a),s=Math.sin(p.a)
 for(const r of [-h.w,0,h.w])for(const f of [-h.l,0,h.l]){
  const x=p.x+(r*c+f*s)/unit,y=p.y+(r*s-f*c)/unit
  if(!canWalk(t,x,y)||Math.abs(elevation(x,y)-elevation(p.x,p.y))>.36)return false
 }
 const [nearBoxes,nearEllipses]=localWalls(t,p,reach)
 for(const [x0,y0,x1,y1] of nearBoxes){
  if(p.x+reach<x0||p.x-reach>x1||p.y+reach<y0||p.y-reach>y1)continue
  const rect=box52(((x0+x1)/2-825)*unit,((y0+y1)/2-760.5)*unit,0,(x1-x0)*unit/2+.07,(y1-y0)*unit/2+.07)
  if(overlap52(h,rect))return false
 }
 for(const [x,y,rx,ry] of nearEllipses){
  if(Math.abs(x-p.x)>rx+reach||Math.abs(y-p.y)>ry+reach)continue
  if(ellipseHit(p,h,x,y,rx,ry))return false
 }
 if(props)for(let i=cell(p.x-reach);i<=cell(p.x+reach);i++)for(let j=cell(p.y-reach);j<=cell(p.y+reach);j++){
  for(const q of bins.get(i+j*256)||[])if(circleHit(p,h,q.x,q.y,q.r))return false
 }
 return true
}

export function blendPose74(a,b,t){return {...a,x:a.x+(b.x-a.x)*t,y:a.y+(b.y-a.y)*t,a:a.a+(b.a-a.a)*t}}
// A moving, rotating chassis is covered by a midpoint-oriented rectangle extended
// along both projected half-translation axes, plus the outer-corner angular excursion.
// Short segments keep the conservative corner envelope small, including when reversing.
export function sweepClear74(t,a,b){
 const h=player52(a),dx=(b.x-a.x)*unit,dy=(b.y-a.y)*unit,da=b.a-a.a
 const n=Math.max(1,Math.ceil((Math.hypot(dx,dy)+h.r*Math.abs(da))/.22))
 for(let i=0;i<n;i++){
  const mid=blendPose74(a,b,(i+.5)/n),c=Math.cos(mid.a),s=Math.sin(mid.a)
  const spin=2*h.r*Math.sin(Math.min(Math.PI,Math.abs(da)/(2*n))/2)
  if(!hullClear65(t,mid,true,Math.abs(dx*c+dy*s)/(2*n)+spin,Math.abs(dx*s-dy*c)/(2*n)+spin))return false
 }
 return true
}
