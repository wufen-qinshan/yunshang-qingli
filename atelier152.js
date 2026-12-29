import {observer309} from './observer309.js'
import * as T from './vendor/three.module.js'
import {mergeGeometries} from './vendor/utils/BufferGeometryUtils.js'
export const kits152=[
 ['雪岭 · 银角',0xe6ddff,0xe2dbff,0x9585cb,0xa579df,5],
 ['暮钟 · 双尾',0xffcf8e,0x251e36,0xb4234b,0x438cef,8],
 ['星野 · 猫耳',0x8575fc,0x37347b,0xd383ff,0xf597ce,4],
 ['墨卷 · 书院',0x302b43,0x262539,0xe6e8ff,0x9981ab,8],
 ['湟水 · 蓝鲸',0x465cbe,0x293b7d,0xa7dbff,0x3da7ff,1],
 ['曦光 · 金盏',0xdb663b,0xffefd2,0xbc482a,0xd69041,12],
 ['逐日 · 观测员',0x224365,0x102941,0x35dddc,0x2cccd4,13]]
export function theme(l){
 if(l.top!==6||l.bag!==3)return -1
 return l.role?(l.tone===0&&l.hair===3?0:[3,5,1,4,2][l.tone]??3):6
}
const material=new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,roughness:.66})
const cache=new Map()
function build(id){
 if(cache.has(id))return cache.get(id)
 const [,hair,cloth,edge]=kits152[id],male=id===6,tau=2*Math.PI,{sin,cos}=Math
 const gold=0xffcc73,white=0xfff4e6,ink=0x211c39
 let pieces=[]
 function add(geo,color,fade){
  let p=geo.attributes.position,col=new T.Color(color),c=[]
  for(let i=0;i<p.count;i++){
   let f=fade?fade(p.getY(i),p.getX(i)):1
   c.push(col.r*f,col.g*f,col.b*f)
  }
  geo.setAttribute('color',new T.Float32BufferAttribute(c,3));pieces.push(geo.index?geo.toNonIndexed():geo)
 }
 function part(){let result=mergeGeometries(pieces);pieces=[];return result}
 function orb(x,y,z,a,b,c,color,angle=0){add(new T.SphereGeometry(1,12,9).scale(a,b,c).rotateZ(angle).translate(x,y,z),color)}
 function jewel(x,y,z,r,color){add(new T.OctahedronGeometry(r).scale(.8,1.48,.65).translate(x,y,z),color)}
 function strand(points,w,col,thin=true){
  const curve=new T.CatmullRomCurve3(points.map(p=>new T.Vector3(...p)))
  const geo=new T.TubeGeometry(curve,20,1,7,false),p=geo.attributes.position
  for(let i=0;i<=20;i++){
   let a=i/20,o=curve.getPointAt(a),k=w*(thin?(.45+.65*sin(a*Math.PI))*(1-a**4)+.012:1)
   for(let j=i*8;j<i*8+8;j++)p.setXYZ(j,o.x+(p.getX(j)-o.x)*k,o.y+(p.getY(j)-o.y)*k,o.z+(p.getZ(j)-o.z)*k*.76)
  }
  geo.computeVertexNormals();add(geo,col,(y,x)=>.85+.24*sin(9*y+x*5)+.23*Math.max(0,-y))
 }
 function bow(x,y,z,r,col){
  for(let s of [-1,1]){
   orb(x+s*r*.57,y,z,r*.65,r*.36,r*.23,col,s*.36)
   strand([[x,y,z],[x+s*r*.6,y-r,z],[x+s*r*.9,y-r*1.9,z+r*.27]],r*.27,col)
  }
  jewel(x,y,z,r*.29,gold)
 }
 for(let s of [-1,1]){
  if(id===0){
   strand([[s*.1,.277,0],[s*.157,.343,.027],[s*.138,.41,.044],[s*.119,.445,.02]],.032,white)
   for(let j=0;j<3;j++)orb(s*.146,.32+j*.018,.02,.031,.004,.026,gold)
  }
  if(id===2){
   for(let j=0;j<2;j++)add(new T.ConeGeometry(j?.047:.071,j?.091:.126,4).scale(1,1,.6).rotateZ(-s*.35).translate(s*.116,.351,-.021-j*.024),j?0xffb5cf:hair)
  }
  if(!male){
   let r=id===1?.195:.136
   if(id!==0)bow(s*r,.221,.003,id===1?.075:.046,id===5?ink:edge)
   for(let j=0;j<7;j++)orb(s*.152,.217+.023*cos(j*tau/7),-.072+.023*sin(j*tau/7),.012,.014,.014,id===5?gold:white)
   jewel(s*.164,.217,-.072,.014,edge)
   strand([[s*.145,.18,-.031],[s*.159,.13,-.038],[s*.153,.081,-.058]],.0028,gold,false)
   jewel(s*.153,.071,-.058,.012,edge)
  }else{
   orb(s*.144,.126,0,.029,.06,.049,ink);orb(s*.169,.126,0,.008,.041,.035,edge)
   jewel(s*.125,.229,-.102,.016,gold)
  }
 }
 const accessories=part()
 if(male){cache.set(id,{accessories});return cache.get(id)}
 for(let s of [-1,1]){
  for(let i=0;i<9;i++){
   let a=i/8,r=id===1?.22:.154-.13*a,x=s*r,z=id===1?.07:.036+.1*a
   let y=-.29-.25*sin(a*2.35)-.039*cos(i*3)
   strand([[x*.62,.24,z],[x,.065,z+.079],[x*1.12+s*.014*sin(i),-.145,z+.105],[x+s*.055*sin(i+1),y+.09,z+.117],[x+s*.09,y,z+.086]],.033+i%3*.008,new T.Color(hair).multiplyScalar(.77+.14*(i%4)))
  }
  strand([[s*.115,.208,-.08],[s*.145,.067,-.103],[s*.139,-.12,-.131],[s*.204,-.26,-.167]],.021,hair)
 }
 const locks=part()
 function pleat(y0,y1,r0,r1,col,depth=.84,ruffle=.012){
  let geo=new T.CylinderGeometry(1,1,1,112,7,true),p=geo.attributes.position
  for(let i=0;i<p.count;i++){
   let u=.5-p.getY(i),a=Math.atan2(p.getX(i),p.getZ(i)),r=r0+(r1-r0)*u+ruffle*sin(16*a)*(.28+.72*u)
   p.setXYZ(i,r*sin(a),y0+(y1-y0)*u+ruffle*.46*cos(16*a),r*depth*cos(a))
  }
  geo.computeVertexNormals();add(geo,col,(y,x)=>.98+.1*sin(x*53))
 }
 {
  pleat(.083,-.494,.195,.389,white,.92,.023)
  pleat(.098,-.454,.205,.392,cloth,.92,.019)
  pleat(-.402,-.417,.378,.384,gold,.92,.019)
  pleat(.105,-.315,.212,.353,edge,.93,.016)
  pleat(-.292,-.314,.35,.357,gold,.93,.016)
  for(let j=0;j<14;j++)jewel(.335*sin(j*tau/14),-.257,.313*cos(j*tau/14),.015,white)
 }
 const mantle=part()
 pleat(.139,.063,.215,.218,ink,.85,.004)
 pleat(.118,.106,.22,.219,gold,.85,.004)
 // Raised knit collar connects the neck to the tapered shoulder fabric.
 pleat(.545,.484,.069,.148,white,.82,.002)
 pleat(.548,.524,.072,.108,ink,.84,.001)
 pleat(.536,.528,.103,.114,gold,.78,.001)
 pleat(.526,.342,.118,.288,white,.74,.004)
 pleat(.383,.36,.257,.282,edge,.74,.005)
 pleat(.355,.343,.281,.29,gold,.73,.005)
 for(let i=0;i<3;i++)jewel(0,.294-.055*i,-.174,.011,gold)
 for(let s of [-1,1]){
  strand([[s*.078,.38,-.181],[s*.073,.261,-.175],[s*.14,.13,-.148]],.019,edge)
  jewel(s*.144,.136,-.158,.014,gold)
 }
 
 pleat(.389,.369,.25,.255,gold,.82,.005)
 bow(0,.391,-.209,.087,cloth)
 bow(0,.113,.2,.126,edge)
 jewel(0,.105,-.192,.038,edge)
 for(let s of [-1,1]){
  strand([[0,.106,-.191],[s*.129,.049,-.161],[s*.218,.091,0]],.004,gold,false)
  jewel(s*.136,.045,-.167,.017,gold)
 }
 const torso=part()
 const parts={torso,accessories,locks,mantle}
 cache.set(id,parts);return parts
}
export function atelier(head,body){
 const pieces={},sin=Math.sin
 let id=-1
 function dress(l){
  id=theme(l)
  for(let o of Object.values(pieces))o.visible=false
  if(id<0)return
  if(id===6){
   if(!pieces.shell){
    const {geometry,material}=observer309()
    pieces.shell=new T.Mesh(geometry,material)
    pieces.shell.name='逐日 · 雪线夹克';pieces.shell.userData.fabric309=true
    body.add(pieces.shell)
   }
   pieces.shell.visible=true
  }
  for(let [name,geo] of Object.entries(build(id))){
   if(!geo||l.hat&&['accessories','locks'].includes(name))continue
   let o=pieces[name]
   if(!o){
    o=pieces[name]=new T.Mesh(geo,material)
    ;(['accessories','locks'].includes(name)?head:body).add(o)
   }
   o.geometry=geo;o.visible=true
  }
 }
 function move(t,weight,seated,phase){
  if(id<0||id===6)return
  const {locks,mantle}=pieces
  if(locks){locks.rotation.z=.038*sin(t*2.7)+weight*.045*sin(phase-.32);locks.rotation.x=-.05-weight*.19}
  mantle.scale.y=seated?.37:1;mantle.scale.z=1+.26*weight
  mantle.rotation.x=seated?0:-.044*weight*(1+sin(phase*2))
  mantle.rotation.z=weight*.035*sin(phase-.4)
 }
 return {dress,move}
}