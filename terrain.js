export const unit=6237*.2/1650
// The survey is immutable. Bin padded bounds once to avoid scanning every
// wall and tree during each wheel substep, without changing clearance rules.
const terrainBins=new WeakMap()
function buildBins(t){
 const bins=new Map()
 function add(k,obj,x0,y0,x1,y1){
  for(let i=Math.floor(x0/24);i<=Math.floor(x1/24);i++)
   for(let j=Math.floor(y0/24);j<=Math.floor(y1/24);j++){
    const id=i+j*256
    if(!bins.has(id))bins.set(id,{boxes:[],ellipses:[]})
    bins.get(id)[k].push(obj)
   }
 }
 for(const r of t.boxes)add('boxes',r,r[0]-.64,r[1]-.64,r[2]+.64,r[3]+.64)
 for(const r of t.ellipses)add('ellipses',r,r[0]-r[2]-.65,r[1]-r[3]-.65,r[0]+r[2]+.65,r[1]+r[3]+.65)
 terrainBins.set(t,bins)
 return bins
}
export function canWalk(t,x,y){
 let inside=false
 for(let i=0,j=t.outline.length-1;i<t.outline.length;j=i++){
  const [a,b]=t.outline[i],[c,d]=t.outline[j]
  if((b>y)!==(d>y)&&x<a+(c-a)*(y-b)/(d-b))inside=!inside
 }
 if(!inside)return false
 const cell=(terrainBins.get(t)||buildBins(t)).get(Math.floor(x/24)+Math.floor(y/24)*256)
 if(!cell)return true
 for(const [a,b,c,d] of cell.boxes)if(x>a-.64&&y>b-.64&&x<c+.64&&y<d+.64)return false
 return !cell.ellipses.some(([a,b,w,h])=>((x-a)/(w+.65))**2+((y-b)/(h+.65))**2<1)
}
export function elevation(x,y){
 if(Math.abs(y-1011)<13.4&&x>=1361.08&&x<1370)return Math.min(3.48,(x-1361.08)*.425)
 const w=Math.max(Math.abs(x-968)-74.5,Math.abs(y-858)-65)
 if(w<0)return Math.min(3.3,.5-w*.28)
 for(const [a,b,width,length] of [[960,1013,26,26],[1285,1070,13,35],[743,788,11,24]]){
  if(Math.abs(x-a)<width/2&&Math.abs(y-b)<length/2)return 1.45
 }
 return 0
}
export function makeTrack(route){
 let meters=0
 const legs=route.points.slice(1).map(([u,v],i)=>{
  const [x,y]=route.points[i],start=meters
  meters+=Math.hypot(u-x,v-y)*unit
  return {start,end:meters,x,y,dx:u-x,dy:v-y}
 })
 return distance=>{
  const leg=legs.find(l=>distance<=l.end)||legs.at(-1)
  const f=Math.max(0,Math.min(1,(distance-leg.start)/(leg.end-leg.start)))
  return [leg.x+leg.dx*f,leg.y+leg.dy*f]
 }
}
