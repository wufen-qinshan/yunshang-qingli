import * as T from './vendor/three.module.js'
import {mergeGeometries} from './vendor/utils/BufferGeometryUtils.js'
// Face textures share the same spherical projection as the skinned avatar's head bone.
import {theme,kits152} from './atelier152.js'
// Outline, cheek taper, jaw depth, iris width and eyelid slant for each preset.
const profiles=[
 {width:.964,height:1.015,jaw:.33,chin:.047,eye:1.025,tilt:0},
 {width:.93,height:1.05,jaw:.34,chin:.052,eye:.97,tilt:-.058},
 {width:1.04,height:.965,jaw:.19,chin:.035,eye:1.055,tilt:.058},
 {width:1.005,height:1.045,jaw:.225,chin:.057,eye:.945,tilt:-.095}
]
const textures=new Map()
function portrait(look,closed){
 const key=[look.role,look.mood,look.face,look.specs,theme(look),closed].join(':')
 if(textures.has(key))return textures.get(key)
 const c=document.createElement('canvas');c.width=c.height=512
 const g=c.getContext('2d')
 const kit=theme(look),female=!!look.role,profile=profiles[look.face]||profiles[0]
 const skin=g.createLinearGradient(0,0,0,512)
 skin.addColorStop(0,'#cd8778');skin.addColorStop(.34,'#f0baa4');skin.addColorStop(.47,'#ffe3cc');skin.addColorStop(.69,'#ffe9d4');skin.addColorStop(1,'#e3a089')
 g.fillStyle=skin;g.fillRect(0,0,512,512)
 g.translate(256,270);g.scale(1.96,1.89);g.lineCap='round'
 function dot(x,y,w,h,color){g.fillStyle=color;g.beginPath();g.ellipse(x,y,w,h,0,0,6.283);g.fill()}
 function curve(x,y,u,v,a,b,width,color){g.beginPath();g.moveTo(x,y);g.quadraticCurveTo(u,v,a,b);g.lineWidth=width;g.strokeStyle=color;g.stroke()}
 const ink=['#593c68','#442838','#3e2958','#2a1f32','#282054','#612d24','#192039'][kit]||'#332339'
 const happy=look.mood===1
 for(const s of [-1,1]){
  g.save();g.scale(s,1)
  let blush=g.createRadialGradient(61,39,1,61,39,34)
  blush.addColorStop(0,female?'#ef728264':'#da706533');blush.addColorStop(1,'#ff849600');dot(61,39,35,34,blush)
  if(female)for(let i=0;i<3;i++)curve(52+i*6,39,54+i*6,36,55+i*6,34,.86,'#d9737d88')
  let tilt=look.mood===2?12:kit===3?-4:0
  curve(18,-23+tilt,42,female?-37:-31,67,-25+profile.tilt*48,female?2.3:3.4,ink)
  curve(27,-26+tilt*.66,49,female?-35:-30,69,-25+profile.tilt*48,1,ink+'9c')
  g.save();g.translate(female?44:42,9)
  g.scale(profile.eye,(closed===1?.54:1)*(female?[.87,1,1.04,.91,.97,.91][kit]||.94:look.face===3?.68:.86))
  g.rotate(profile.tilt+(kit===0||kit===3?.024:-.045))
  if(closed===2)curve(-26,4,-5,-10,27,-1,3,ink)
  else{
   const eye=new Path2D('M-26 0 Q-8 -26 27 -13 Q26 18 6 21 Q-16 24 -26 0')
   const white=g.createLinearGradient(0,-17,0,10)
   white.addColorStop(0,'#a799b4');white.addColorStop(.48,'#f6f3ff');white.addColorStop(1,'#fff')
   g.fillStyle=white;g.fill(eye);g.save();g.clip(eye)
   const color=kit===2&&s===1?'#e9a74c':['#a578c6','#4b92f4','#e57cae','#90758b','#547ac6','#ca6938','#1b99b5'][kit]||'#955955'
   let iris=g.createLinearGradient(0,-14,0,22)
   iris.addColorStop(0,ink);iris.addColorStop(.31,ink);iris.addColorStop(.72,color);iris.addColorStop(1,'#fff1ca')
   dot(-2,1,18,23,ink);dot(-2,1,16,21,iris)
   for(let i=0;i<11;i++){
    const a=i*.23+.44
    curve(-2+9*Math.cos(a),10*Math.sin(a),-2+12*Math.cos(a),14*Math.sin(a),-2+14*Math.cos(a),17*Math.sin(a),.92,'#fff4ab80')
   }
   dot(-2,-1,7.5,12,ink)
   dot(-2,-1,4.6,8,'#111427')
   dot(-5,-6,9,3.1,'#ccecff3d')
   curve(-14,12,-2,24,9,13,2,'#ffebaaba')
   dot(-2-7*s,-5,4.2,4.2,'#fffffe');dot(9,8,2.8,2.8,'#fff');dot(3,14,1.4,2.3,'#fff');g.restore()
   g.fillStyle=ink;g.fill(new Path2D(female?'M-27 1 Q-9 -27 24 -17 L34 -22 L28 -13 L35 -14 Q28 -11 24 2 L22 -10 Q-7 -21 -27 1':'M-27 1 Q-11 -23 22 -16 L30 -18 L25 -10 L24 0 L22 -11 Q-7 -19 -27 1'))
   curve(-21,-10,-6,-26,15,-22,1.35,'#a65759aa')
   curve(4,21,13,21,19,16,1.4,ink)
   if(female)curve(22,-12,28,-15,28,-23,1.8,ink)
  }
  g.restore()
  if(look.specs){
   g.strokeStyle='#37273a';g.lineWidth=3;g.beginPath();g.roundRect(9,-21,70,61,look.specs===1?30:11);g.stroke();g.fillStyle='#453342';g.fillRect(0,-2,10,4);g.fillRect(79,-3,35,4)
  }
  g.restore()
 }
 curve(0,32,-2,37,1,39,1.2,'#ad6954ce')
 dot(2,35,1.55,1.23,'#fff7ef')
 if(happy){dot(0,70,15,10,'#90364e');dot(0,75,9,4,'#fc9a95')}
 else{
  curve(-14,59,1,look.mood===2?58:68,15,58,1.87,'#813c47')
  curve(-5,66,0,68,5,66,1.7,'#f9b1ab')
  dot(-1,67,3.2,.95,'#fff6e3')
 }
 const tex=new T.CanvasTexture(c);tex.colorSpace=T.SRGBColorSpace;textures.set(key,tex)
 if(textures.size>36){
  const first=textures.keys().next().value
  textures.get(first).dispose();textures.delete(first)
 }
 return tex
}
const shapes=new Map()
function hairShape(look){
 const key=[look.hair,look.role,look.tone,look.hat,theme(look)].join(':')
 if(shapes.has(key))return shapes.get(key)
 const shapesToMerge=[],base=new T.Color(kits152[theme(look)]?.[1]??[0x343653,0x743f38,0xbd875c,0x3a5586,0x703659,0xd7dcff][look.tone||0])
 function add(geo,col){
  const attr=geo.attributes.position,a=[]
  for(let i=0;i<attr.count;i++){const x=attr.getX(i),y=attr.getY(i),z=attr.getZ(i)
   const glint=Math.exp(-(((y-.259+.029*Math.cos(x*29)+.016*Math.sin(z*27))/.014)**2))
   const f=.56+.66*T.MathUtils.smoothstep(y,.04,.31)+.33*glint
   const fill=(.021+.098*glint)*(.44+.56*Math.cos(88*x+37*z)**2)
   a.push(col.r*f+fill*.59,col.g*f+fill*.72,col.b*f+fill)}
  geo.setAttribute('color',new T.Float32BufferAttribute(a,3));shapesToMerge.push(geo)
 }
 const crown=new T.SphereGeometry(.155,36,20),attr=crown.attributes.position
 for(let i=0;i<attr.count;i++){
  const x=attr.getX(i),z=attr.getZ(i),y=attr.getY(i)
  const front=T.MathUtils.smoothstep(-z,.04,.115)
  attr.setXYZ(i,x*1.025,.195+y*(1-front*.52)+front*.051,z*1.04+.018+front*.041)
 }
 crown.computeVertexNormals();add(crown,base)
 // Bridge the swept fringe and the crown with a curved hairline.
 const cap=new T.SphereGeometry(1,44,22,0,Math.PI*2,0,Math.PI*.51)
 const p=cap.attributes.position
 for(let j=0;j<p.count;j++){
  const x=p.getX(j),y=p.getY(j),z=p.getZ(j)
  const fringe=(.014*Math.sin(8*x+.72)+.008*Math.sin(17*x)+.004*Math.cos(23*x))*(1-y)**3*Math.max(0,-z)
  p.setXYZ(j,x*.149,.219+.12*y-.025*Math.abs(x)+fringe,z*.159-.006)
 }
 cap.computeVertexNormals();add(cap,base.clone().multiplyScalar(.89))
 // Curved, tapered locks with separate root, crest and tip. One draw call for the hair.
 function lock(a,b,c,w,f){
  const p=new T.QuadraticBezierCurve3(...[a,b,c].map(t=>new T.Vector3(...t)))
  let s=new T.TubeGeometry(p,10,1,7,false),v=s.attributes.position
  for(let i=0;i<v.count;i++){
   const u=Math.floor(i/8)/10,o=p.getPointAt(u),r=w*(.02+Math.pow(1-u,.63))*(1+.67*sinPi(u))
   v.setXYZ(i,o.x+(v.getX(i)-o.x)*r,o.y+(v.getY(i)-o.y)*r,o.z+(v.getZ(i)-o.z)*r*.7)
  }
  s.computeVertexNormals();add(s,base.clone().multiplyScalar(f))
 }
 const sinPi=u=>Math.sin(Math.PI*u)
 const side=theme(look)===5?-1:1
 for(let i=-5;i<=5;i++){
  const x=i*.024,lean=(look.role?[.012,.032,.008,.018,.025,.048][theme(look)]||.025:.046)*side
  const y=look.role?.156+.023*Math.abs(Math.sin(i*1.27+.43+theme(look)))+.006*Math.abs(i)+.009*Math.abs(i%2):.174+.028*Math.abs(Math.sin(i*.69+.68))+.003*Math.abs(i)+(i>1?.014:0)
  const end=x*.94+lean*.49+.012*Math.sin(i*1.31)
  lock([x*.39-lean,.315,-.088],[x-lean*.21,.303,-.186],[end,y,-.152+end*end*3.6],.026,1.07+.13*((i+5)%4))
  if(i%2)lock([x*.39-lean,.315,-.09],[x-lean*.12,.303,-.193],[end+.008,y-.012,-.156+end*end*3.6],.004,1.85)
 }
 if(look.role)for(let s of [-1,1]){
  lock([s*.053,.308,-.062],[s*.158,.216,-.115],[s*.106,.039,-.119],.021,1.29)
  lock([s*.066,.3,-.07],[s*.18,.172,-.121],[s*.119,-.045,-.08],.013,1.53)
 }
 for(const sign of [-1,1]){
  for(let i=0;i<5;i++){
   const z=-.061+i*.047
   lock([sign*.086,.29,z*.75],[sign*.18,.208,z],[sign*(.127+.011*(i%2)),.073+Math.abs(i-2)*.023-(look.hair===3?.166:0),z-.024],.033,1+i*.085)
  }
  for(let i=0;i<5;i++){
   const x=sign*i*.029
   lock([x,.255,.094],[x*1.33,.163,.18-i*.008],[x*1.08,.047-(look.hair===3?.14:0)+i*.007,.124-.011*i],.034,1+.085*i)
  }
 }
 for(let i=-1;i<=1;i++)lock([0,.301,0],[.058,.416,.014],[.083+i*.012,.335,-.022+i*.02],.006,1.45)
 if(look.role&&theme(look)<0){
  for(let i=0;i<2;i++){
   const pin=new T.BoxGeometry(.047,.008,.009).rotateZ(.45).translate(.115,.231-i*.017,-.108)
   add(pin,new T.Color(i?0xffda77:0x82f0ed))
  }
 }
 if(!look.role){
  for(let i=0;i<4;i++){
   const x=.03+i*.013
   lock([-.014+i*.016,.31,-.08],[x+.009,.265,-.189],[x-.026-i*.005,.183+i*.011,-.167+i*.003],.008,1.32+.13*i)
  }
  for(const s of [-1,1]){
   lock([s*.06,.302,-.08],[s*.157,.235,-.13],[s*.127,.092,-.084],.017,1.31)
   lock([s*.123,.233,-.086],[s*.161,.162,-.056],[s*.139,.072,-.023],.014,1.02)
   // Sweep locks around the ear and down the nape rather than a round cap.
   for(let j=0;j<6;j++){
    const x=.027*j,crest=.192-.00195*j*j
    lock([s*x*.31,.319,.079],[s*(x+.023),.213,crest+.027],[s*(x+.019),.061+.008*(j%3),crest-.064],.021,1.22+.11*(j%3))
    lock([s*x*.39,.301,.124],[s*(x+.012),.212,crest+.04],[s*x,.083+.032*(j%2),crest-.038],.004,1.71)
   }
   for(let j=0;j<3;j++){
    const y=.2+j*.036
    lock([s*.029,.31,.027],[s*.134,y+.081,.022],[s*(.184-j*.006),y-.031,-.001],.018,1.28)
   }
  }
 }
 const result=mergeGeometries(shapesToMerge);shapes.set(key,result);return result
}
const cloth=new T.MeshStandardMaterial({vertexColors:true,roughness:.8})
export function toon151(head){
 const faceGeo=new T.SphereGeometry(1,80,56),v=faceGeo.attributes.position,uv=faceGeo.attributes.uv
 const sphere=v.array.slice()
 function sculpt(style){
  const profile=profiles[style.face]||profiles[0]
  const kit=theme(style),width=[.965,1,1.01,.95,1,.973,1.01][kit]||1
  for(let i=0;i<v.count;i++){
   let x=sphere[i*3],y=sphere[i*3+1],z=sphere[i*3+2]
   const low=Math.max(0,-y),front=Math.max(-z,0)
   const taper=1-(profile.jaw+(style.role?.025:-.024))*low**1.32
   const nose=.016*Math.exp(-100*x*x-50*(y+.32)**2)+.004*Math.exp(-110*x*x-19*(y+.17)**2)
   const cheek=.004*Math.exp(-23*(Math.abs(x)-.46)**2-40*(y+.26)**2)
   const jaw=profile.chin*low**2
   const depth=.136*z-.011-jaw-(.042*x*x+nose+cheek)*front
   v.setXYZ(i,x*.144*taper*width*profile.width,.155+y*(style.role?.137:.146)*profile.height,depth)
   uv.setXY(i,z<=0?.5+x*.48:.01,.5+y*.48)
  }
  v.needsUpdate=uv.needsUpdate=true;faceGeo.computeVertexNormals();faceGeo.computeBoundingSphere()
 }
 const material=new T.MeshStandardMaterial({roughness:1,emissive:0xffffff,emissiveIntensity:.405,color:0xbebebe})
 const face=new T.Mesh(faceGeo,material),hair=new T.Mesh(new T.BufferGeometry(),cloth)
 face.userData.portrait306=true
 head.add(face,hair)
 let style,shut
 function blink(closed){
  if(!style||closed===shut)return
  shut=closed;material.map=material.emissiveMap=portrait(style,closed)
 }
 return {dress(look){
  style={...look};sculpt(style);shut=null;blink(0)
  hair.visible=!look.hat||look.hat===3
  if(hair.visible)hair.geometry=hairShape(look)
  head.scale.setScalar(look.role?1.17:1.104)
 },blink,dispose(){material.dispose();faceGeo.dispose()}}
}