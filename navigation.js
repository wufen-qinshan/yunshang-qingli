import {unit} from './terrain.js'

// Keep turns on bends even if the street name stays the same.
export function instructions(route){
 const legs=[]
 let start=0,step=0
 for(let i=1;i<route.points.length;i++){
  const [x,y]=route.points[i-1],[u,v]=route.points[i]
  const dx=u-x,dy=v-y,length=Math.hypot(dx,dy)*unit
  const street=route.steps[step]
  legs.push({x,y,dx,dy,start,end:start+length,angle:Math.atan2(dx,-dy),road:street.road})
  start+=length
  if(street.end===u+','+v)step++
 }
 const turns=[]
 for(let i=1;i<legs.length;i++){
  const prev=legs[i-1],leg=legs[i]
  const a=leg.angle-prev.angle
  const delta=Math.atan2(Math.sin(a),Math.cos(a))*180/Math.PI
  if(Math.abs(delta)<27&&prev.road===leg.road)continue
  const side=delta>0?'右':'左'
  const text=Math.abs(delta)<22?'直行':Math.abs(delta)<53?'稍向'+side:side+'转'
  turns.push({meters:leg.start,text,icon:text==='直行'?'↑':delta>0?'↱':'↰',next:leg.road})
 }
 turns.push({meters:route.meters,text:'到达终点',icon:'◎',next:''})
 return {
  next(d){return turns.find(t=>t.meters>d+.05)||turns.at(-1)},
  road(d){return (legs.find(l=>l.end>d+.001)||legs.at(-1)).road},
  // Match manual walking to the closest point on the path, in metres.
  project(x,y){
   let best={offset:Infinity}
   for(const l of legs){
    const f=Math.max(0,Math.min(1,((x-l.x)*l.dx+(y-l.y)*l.dy)/(l.dx*l.dx+l.dy*l.dy)))
    const offset=unit*Math.hypot(x-l.x-l.dx*f,y-l.y-l.dy*f)
    if(offset<best.offset)best={offset,distance:l.start+f*(l.end-l.start)}
   }
   return best
  }
 }
}

