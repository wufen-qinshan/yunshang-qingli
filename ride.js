import * as T from './vendor/three.module.js'
import {mergeGeometries} from './vendor/utils/BufferGeometryUtils.js'

// One shared geometry per moving section. Coordinates are metres, forward = -Z.
const library=new Map(),paint=new T.MeshStandardMaterial({roughness:.52,vertexColors:true})
const V=(...a)=>new T.Vector3(...a),up=V(0,1,0)
const tire=0x202838,metal=0xaac6ce,black=0x273b4d,cream=0xfff0ce,red=0xe14c2b
function build(electric,style){
 const radius=electric?.235:.33,accent=[null,0xff653b,0x71eedd,0xd4a0ff,0xffce42][style]??(electric?0xffab42:0x26cdc0)
 let pieces=[]
 function add(g,color){
  const geo=g.index?g.toNonIndexed():g
  geo.deleteAttribute('uv')
  const c=new T.Color(color),n=geo.attributes.position.count,a=new Float32Array(n*3)
  for(let i=0;i<n;i++)c.toArray(a,i*3)
  geo.setAttribute('color',new T.BufferAttribute(a,3))
  pieces.push(geo)
 }
 function done(){
  const m=new T.Mesh(mergeGeometries(pieces),paint)
  pieces=[];return m
 }
 function rod(a,b,r,c){
  const d=V(...b).sub(V(...a))
  add(new T.CylinderGeometry(r,r,d.length(),9).applyQuaternion(new T.Quaternion().setFromUnitVectors(up,d.normalize())).translate(...a.map((v,i)=>(v+b[i])/2)),c)
 }
 function oval(x,y,z,w,h,d,c){add(new T.SphereGeometry(1,16,10).scale(w,h,d).translate(x,y,z),c)}
 function box(x,y,z,w,h,d,c){add(new T.BoxGeometry(w,h,d).translate(x,y,z),c)}
 function ring(r,t,c){add(new T.TorusGeometry(r,t,8,36).rotateY(Math.PI/2),c)}
 const hub=(w,r,c)=>rod([-w,0,0],[w,0,0],r,c)
 ring(radius-(electric?.048:.026),electric?.048:.026,tire)
 ring(radius-(electric?.097:.054),.013,metal)
 for(let i=0;i<(electric?5:12);i++){
  const t=2*Math.PI*i/(electric?5:12)
  rod([0,0,0],[0,(radius-.05)*Math.cos(t),(radius-.05)*Math.sin(t)],electric?.017:.004,electric?black:metal)
 }
 hub(.052,electric?.085:.034,black);hub(.061,.022,accent)
 if(style){
  ring(radius-(electric?.082:.045),.009,accent)
  for(const s of [-1,1])box(s*.045,radius*.61,0,.033,.062,.025,cream)
 }
 const front=done(),rear=front.clone()
 // The remote batcher has 30 slots per geometry, including the two wheels.
 rear.geometry=rear.geometry.clone()
 front.position.set(0,radius,-.73);rear.position.set(0,radius,.368)
 const crank=new T.Group()
 if(!electric){
  ring(.086,.012,black);hub(.118,.019,metal)
  for(const s of [-1,1])rod([s*.081,0,0],[s*.081,0,s*.153],.014,black)
  for(const s of [-1,1])box(s*.112,0,s*.153,.07,.022,.066,metal)
  crank.add(done());crank.position.set(0,.327,-.143)
  rod([0,.327,-.143],[0,.826,0],.025,black)
  rod([0,.327,-.143],[0,.769,-.571],.032,accent)
  rod([0,.68,-.042],[0,.793,-.583],.024,accent)
  for(const s of [-1,1]){
   rod([s*.047,radius,.368],[s*.02,.68,-.042],.016,accent)
   rod([s*.047,radius,.368],[s*.02,.327,-.143],.016,black)
   rod([.069,.33+s*.036,.368],[.069,.327+s*.085,-.143],.005,tire)
  }
  rod([0,.64,-.623],[0,.991,-.547],.025,black)
  rod([0,.7,-.603],[0,.82,-.576],.034,accent)
  if(!style){
   rod([0,.94,-.564],[0,.94,-.653],.046,black)
   rod([0,.94,-.65],[0,.94,-.677],.042,0xffefbf)
  }
  oval(0,.82,0,.115,.035,.155,tire)
  oval(0,.81,.114,.05,.021,.022,red)
 }else{
  oval(0,.315,.35,.105,.12,.32,accent)
  box(0,.268,-.225,.265,.085,.686,black)
  box(0,.317,-.225,.27,.019,.677,metal)
  oval(0,.531,.078,.147,.243,.237,accent)
  oval(0,.704,.097,.155,.104,.289,cream)
  oval(0,.771,.09,.16,.069,.282,tire)
  rod([0,.259,-.488],[0,.949,-.554],.061,black)
  oval(0,.549,-.547,.174,.322,.111,accent)
  oval(0,.885,-.585,.137,.105,.104,black)
  oval(0,.885,-.658,.105,.077,.055,0xfff8d2)
  oval(0,.572,.356,.112,.05,.045,red)
  box(0,.49,.371,.181,.078,.01,cream)
  for(const s of [-1,1]){
   rod([s*.194,.971,-.55],[s*.309,1.141,-.596],.009,metal)
   oval(s*.309,1.141,-.596,.058,.035,.019,black)
   oval(s*.309,1.141,-.583,.05,.028,.012,metal)
   rod([s*.075,.241,.368],[s*.086,.498,.174],.026,metal)
  }
 }
 for(const s of [-1,1]){
  rod([s*.054,radius,-.73],[s*.026,.704,-.603],electric?.027:.017,metal)
  rod([0,.968,-.552],[s*.295,1,-.53],.016,black)
  rod([s*.204,.991,-.537],[s*.315,1,-.53],.023,electric?cream:tire)
  rod([s*.215,.993,-.552],[s*.293,.965,-.58],.008,metal)
 }
 if(style){
  // Head unit, brake hoods, bottle cage and rear reflector, baked into the frame.
  box(0,1.015,-.56,.116,.035,.15,black)
  box(0,1.037,-.56,.089,.009,.106,0x9ffff6)
  for(const s of [-1,1]){
   rod([s*.174,.985,-.562],[s*.276,.924,-.625],.012,metal)
   rod([s*.228,.981,-.566],[s*.273,.989,-.563],.026,accent)
  }
  if(!electric){
   rod([0,.447,-.119],[0,.611,-.119],.041,cream)
   rod([0,.526,-.119],[0,.57,-.119],.043,accent)
   rod([0,.597,-.119],[0,.638,-.119],.026,black)
   box(0,.943,-.632,.12,.064,.076,black)
   box(0,.943,-.673,.094,.048,.01,0xfffad4)
   box(0,.731,.092,.114,.05,.024,red)
  }else{
   box(0,.69,.452,.32,.21,.25,accent);box(0,.79,.452,.33,.041,.262,black)
   box(0,.728,.582,.27,.031,.01,cream)
  }
 }
 const frame=done(),group=new T.Group()
 group.add(frame,front,rear,crank)
 return group
}
export function bikeStyle(){
 try{const id=Number(localStorage.getItem('wind-paint'));if([1,2,3,4].includes(id))return id}catch{}
 return 0
}
export function vehicle(mode,style=0){
 const key=mode+'-'+style
 if(!library.has(key))library.set(key,build(mode===2,style))
 const group=library.get(key).clone(),[,front,rear,crank]=group.children
 let spin=0,phase=0
 function roll(meters){
  spin=(spin-meters/front.position.y)%(2*Math.PI)
  front.rotation.x=rear.rotation.x=spin
  phase=(phase-meters*3.35)%(2*Math.PI)
  crank.rotation.x=phase
  return phase
 }
 return {group,roll}
}
// Two links in the sagittal plane, with opposite bend directions for knees and elbows.
function reach(u,v,forward,down,a,b,sign){
 const c=T.MathUtils.clamp((forward*forward+down*down-a*a-b*b)/(2*a*b),-1,1)
 const bend=sign*Math.acos(c)
 u.rotation.x=Math.atan2(forward,down)-Math.atan2(b*Math.sin(bend),a+b*c)
 v.rotation.x=bend
}
export function ridingPose(body,head,limbs,mode,phase){
 const lean=mode===1?-.26:-.122,scale=body.scale.y
 body.rotation.set(lean,0,0);body.position.y=.909
 head.rotation.set(-lean+.026,0,0)
 for(const {s,arm,elbow,hand,leg,knee,foot} of limbs){
  arm.rotation.set(0,0,0);elbow.rotation.set(0,0,0);hand.rotation.set(0,0,0)
  const py=mode===1?.327-s*.153*Math.sin(phase):.327
  const pz=mode===1?-.143+s*.153*Math.cos(phase):-.381
  reach(leg,knee,-pz-.044-.02*Math.sin(lean),(.909-py)/scale-.125,.376,.339,-1)
  foot.rotation.x=-leg.rotation.x-knee.rotation.x
  leg.rotation.x-=lean
  reach(arm,elbow,.53+.406*Math.sin(lean),.406*Math.cos(lean)-.091/scale,.25,.341,1)
  arm.rotation.x-=lean
  hand.rotation.y=s*.62
 }
}
export function transit(){
 let mode=0,speed=0,lift=0,vertical=0
 return {
  get mode(){return mode},get speed(){return speed},get lift(){return lift},
  reset(){mode=speed=lift=vertical=0},
  switchTo(next){
   if(lift||vertical)return false
   mode=next;speed=0;return true
  },
  jump(){
   if(mode||vertical||lift)return false
   vertical=4.8;return true
  },
  brake(){speed=0},
  step(dt,throttle,braking,boost=false){
   if(vertical||lift){
    lift+=vertical*dt-7.5*dt*dt;vertical-=15*dt
    if(lift<=0)lift=vertical=0
   }
   if(!mode)return 0
   const target=braking?0:Math.max(0,Math.min(1,throttle))*(mode===1?6.6:9)*(boost?1.52:1)
   const change=dt*(braking||throttle<-.08?12:target<speed?3:boost?8.6:mode===1?3.7:5.5)
   speed+=T.MathUtils.clamp(target-speed,-change,change)
   return speed*dt
  }
 }
}
