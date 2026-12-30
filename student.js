import {umbrella} from './rain312.js'
import {atelier,theme,kits152} from './atelier152.js'
import {toon151} from './toon151.js'
import {advanceGait74,foot74,gaitState74,leg74,moving74} from './gait74.js'

import {loadDetail} from './detail.js'

import {vehicle,ridingPose} from './ride.js'

import {mergeGeometries} from './vendor/utils/BufferGeometryUtils.js'

import * as T from './vendor/three.module.js'



// Local forward is -Z. Campus headings are clockwise from north, in radians.

export const outfits=[

 ['向日葵',0xf19a34,0xa84a21,0xffc860],['藏蓝',0x214d85,0x152841,0x6695d0],['绯红',0xc6434d,0x782e46,0xff9275],

 ['松绿',0x248778,0x124942,0x68c5a3],['丁香',0xa783d6,0x614e94,0xe4c2f2],['云白',0xede8d9,0x8497ae,0xfffaf3],

 ['湖蓝',0x2d98c2,0x134369,0x9fe5eb],['沙棕',0xaa6641,0x542e26,0xf3c9a6],['夜黑',0x252c39,0x0d131e,0x667588],['冰川青',0x1b9591,0x133449,0x88eadb],['雪橙',0xf37735,0x263953,0xffdb94],['雾紫',0x746c94,0x39425d,0xd5cbe2],['浅燕麦',0xc9b8a1,0x8f7864,0xf2e4cd],['松烟蓝',0x3b5569,0x213345,0x9dc4d2]

]

export const trousers=[['丹宁蓝',0x264463],['炭黑',0x292834],['浅卡其',0xc5a880],['灰绿',0x5d746a]]

export const bags=[['湖蓝',0x134b60,0x23748a],['栗棕',0x854834,0xbd7655],['樱粉',0xbf5878,0xeb97a9],['不背包',0,0],['摄影包',0x1d5262,0x327986],['邮差包',0x783c27,0x327986],['登山包',0x24465a,0x388588]]

export const options={role:['男生','女生'],face:['自然','清朗','柔和','英朗'],mood:['放松','开怀','专注'],tone:[['墨黑',0x242337],['栗棕',0x814636],['亚麻',0xb78a60],['雾蓝',0x465984],['葡萄紫',0x764463]],hair:['短发','马尾','丸子头','齐肩发'],top:['连帽衫','棒球服','短袖','冲锋衣','冬装','信使服','山地马甲','田径外套'],coat:outfits,pants:trousers,bag:bags,hat:['无帽','棒球帽','针织帽','耳机','头盔'],specs:['无','圆框','方框']}

export const defaults={role:0,face:0,mood:0,tone:0,hair:0,top:6,coat:13,pants:1,bag:3,hat:0,specs:0}

export function readLook(){

 let chosen={}

 try{chosen=JSON.parse(localStorage.getItem('qingli.look'))||{}}catch{}

 return Object.fromEntries(Object.entries(options).map(([k,v])=>[k,Number.isInteger(chosen[k])&&v[chosen[k]]?chosen[k]:defaults[k]]))

}

import {GLTFLoader} from './vendor/loaders/GLTFLoader.js'

// Parse once. Rigid sections share GPU buffers across the fitting room and all visitors.

const original=await loadDetail(new GLTFLoader(),'walker')

const sections=[]

let boneNames

original.scene.traverse(o=>{

 if(!o.isMesh)return

 if(o.isSkinnedMesh)boneNames??=o.skeleton.bones.map(b=>b.name)

 const [bone,dye,variant]=o.name.split('__')

 if(dye!=='fixed')o.geometry.deleteAttribute('color')

 sections.push({bone,dye,variant,geo:o.geometry})

})

// Cache alternate bind-pose sections. All facial joints use the same deformation

// field, so the eyelids, pupils and lips stay flush with the underlying skin.

const heads60=new WeakMap()

function faceSection(geo,variant,preset){

 if(!preset||!/^(ridge|lake)face/.test(variant))return geo

 let cache=heads60.get(geo)

 if(!cache){cache=[];heads60.set(geo,cache)}

 if(cache[preset])return cache[preset]

 const out=geo.clone(),v=out.attributes.position

 const sharp=preset===1||preset===3,defined=preset===3

 for(let i=0;i<v.count;i++){

  const x=v.getX(i),y=v.getY(i),z=v.getZ(i)

  const front=1-T.MathUtils.smoothstep(z,-.081,-.008)

  const chin=(1-T.MathUtils.smoothstep(y,1.428,1.55))*front

  const cheek=Math.exp(-(((y-1.487)/.046)**2))*front

  const brow=Math.exp(-(((y-1.581)/.014)**2))*front

  const eye=Math.exp(-(((y-1.549)/.027)**2))*front

  const eyeX=1-T.MathUtils.smoothstep(Math.abs(Math.abs(x)-.054),.027,.049)

  const dx=x*(chin*(defined?-.105:sharp?-.075:.083)+cheek*(defined?.015:sharp?-.02:.035))

  const dy=chin*(sharp?-.006:.006)+eye*eyeX*(y-1.549)*(sharp?-.15:.105)

          +brow*eyeX*(Math.abs(x)-.054)*(sharp?.143:-.145)

  const ridge=defined?Math.exp(-((x/.026)**2+((y-1.505)/.031)**2))*front*.0028:0

  v.setXYZ(i,x+dx,y+dy,z-cheek*(sharp?.0005:.0036)-ridge)

 }

 out.computeVertexNormals()

 out.computeBoundingSphere()

 cache[preset]=out

 return out

}

// Preserve the highlight painted into each lock. Shared dye variants reuse

// geometry attributes and never modify the original glTF or the teal hair tie.

const fibres61=new Set(['baseScalp','uncovered','covered','crop61','sweep61','short','long','bob','bun','tail'])

const dyed61=new WeakMap()

function section61(geo,variant,preset,tone){

 if(!tone||!fibres61.has(variant))return faceSection(geo,variant,preset)

 let dyes=dyed61.get(geo)

 if(!dyes){dyes=[];dyed61.set(geo,dyes)}

 if(dyes[tone])return dyes[tone]

 const out=new T.BufferGeometry()

 out.setIndex(geo.index)

 for(const [key,attr] of Object.entries(geo.attributes))out.setAttribute(key,attr)

 const values=geo.attributes.color.clone(),tint=new T.Color(options.tone[tone][1])

 for(let i=0;i<values.count;i++){

  const r=values.getX(i),g=values.getY(i),b=values.getZ(i)

  if(g>r*1.6||r>b*1.6)continue

  const factor=Math.min(2.4,(r*.23+g*.64+b*.13)/.025)

  values.setXYZ(i,tint.r*factor,tint.g*factor,tint.b*factor)

 }

 out.setAttribute('color',values)

 return dyes[tone]=out

}

const shadowGeo=new T.PlaneGeometry(1.02,.79).rotateX(-Math.PI/2)

const c=document.createElement('canvas');c.width=c.height=64

const brush=c.getContext('2d'),gradient=brush.createRadialGradient(32,32,1,32,32,32)

gradient.addColorStop(0,'#1b1725ba');gradient.addColorStop(.56,'#1b17256a');gradient.addColorStop(1,'#1b172500')

brush.fillStyle=gradient;brush.fillRect(0,0,64,64)

const shadowMat=new T.MeshBasicMaterial({map:new T.CanvasTexture(c),transparent:true,depthWrite:false,opacity:.62})

export const gestures={wave:'挥手',cheer:'欢呼',open:'展臂',bow:'鞠躬'}

export function student(skin=false,style=0){

 const root=new T.Group(),joints={},pivots={},dyes={},parts=[]

 function joint(name,parent,x,y,z){

  const node=joints[name]=new T.Bone(),pivot=pivots[name]=new T.Vector3(x,y,z)

  node.name=name;node.position.copy(pivot)

  if(parent)node.position.sub(pivots[parent])

  ;(parent?joints[parent]:root).add(node)

  return node

 }

 const body=joint('body',null,0,.84,0),head=joint('head','body',0,1.397,0)

 const avatar151=toon151(head),costume=atelier(head,body)
 const ribbon=joint('ribbon','body',-.102,1.368,.122),fringe=joint('fringe','ribbon',-.216,1.226,.341)

 const eyes=joint('eyes','head',0,1.549,0),pony=joint('pony','head',0,1.62,.15)

 const iris=joint('iris','eyes',0,1.548,-.132),smile=joint('smile','head',0,1.469,-.123)

 const brows=[-1,1].map(s=>joint(s<0?'browL':'browR','head',s*.05,1.59,-.123))

 const limbs=[]

 for(const s of [-1,1]){

  const k=s<0?'L':'R'

  const arm=joint('arm'+k,'body',s*.223,1.246,0)

  const elbow=joint('elbow'+k,'arm'+k,s*.269,.996,0)

  const hand=joint('hand'+k,'elbow'+k,s*.269,.724,0)

  const leg=joint('leg'+k,'body',s*.105,.82,0)

  const knee=joint('knee'+k,'leg'+k,s*.105,.444,0)

  const foot=joint('foot'+k,'knee'+k,s*.105,.105,0)

  limbs.push({s,arm,elbow,hand,leg,knee,foot})

 }

 // The controllable avatar uses the Blender skin weights. Crowds retain instanced rigid sections.

 root.updateMatrixWorld(true)

 const skeleton=skin&&boneNames?new T.Skeleton(boneNames.map(k=>joints[k])):null

 // Skinned sections share bind pose and vertex format. Bake visible clothing

 // colours at wardrobe changes so the player takes one draw per pass.

 const surface=skeleton?new T.MeshStandardMaterial({vertexColors:true,roughness:.76}):null

 // Soft bounce light along the far contour, kept in linear space.

 if(surface)surface.onBeforeCompile=shader=>{

  shader.vertexShader='varying vec3 rest40;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n rest40=position;')

  shader.fragmentShader='varying vec3 rest40;\n'+shader.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>

   // Filter fabric weave at a distance. Bind-space coordinates move with the skin.

   if(rest40.y<1.396&&rest40.y>.14&&!(rest40.y>1.31&&length(rest40.xz)<.064)){

    vec2 fiber40=vec2(rest40.x+.67*rest40.z,rest40.y)*245.;

    float cloth40=(1.-smoothstep(.19,.62,length(fwidth(fiber40))));

    diffuseColor.rgb*=1.+cloth40*(.049*sin(fiber40.x*6.28)+.053*cos(fiber40.y*6.28));

    float ao40=smoothstep(.04,.19,abs(rest40.x))*.12*(1.-smoothstep(.81,1.09,rest40.y));

    diffuseColor.rgb*=.91+ao40+.08*smoothstep(.82,1.23,rest40.y);

   }`)

  shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>',`

   float edge=pow(1.-clamp(dot(normal,normalize(vViewPosition)),0.,1.),3.);

   outgoingLight+=vec3(.18,.22,.28)*edge*(.5+.45*normal.y)*(.24+min(1.,length(outgoingLight)*1.7));

   vec3 tint40=diffuseColor.rgb;

   float shade40=1.-smoothstep(.16,.49,dot(outgoingLight,vec3(.21,.72,.07)));

   outgoingLight+=tint40*shade40*vec3(.065,.065,.09);

   if(rest40.y>1.414 && tint40.r>tint40.b*1.52){

    float cheek65=exp(-pow((rest40.y-1.49)/.044,2.))*smoothstep(.018,.067,abs(rest40.x))*(1.-smoothstep(-.15,-.06,rest40.z));

    outgoingLight+=tint40*vec3(.13,.092,.084)*(.5+shade40*.53)+vec3(.021,.007,.003)*cheek65;

   }

   #include <opaque_fragment>`)

 }

 let outfit,signature

 function batch(active,colors,preset,tone){

  const next=JSON.stringify([[...active],colors,preset,tone])

  if(next===signature)return

  const chunks=[]

  for(const {variant,dye,geo} of sections){

   if(!active.has(variant))continue

   if(dye==='fixed'){chunks.push(section61(geo,variant,preset,tone));continue}

   const part=new T.BufferGeometry()

   part.setIndex(geo.index)

   for(const [key,attr] of Object.entries(geo.attributes))part.setAttribute(key,attr)

   const color=new T.Color(colors[dye]),n=geo.attributes.position.count

   const rgb=new Float32Array(3*n)

   for(let i=0;i<n;i++)color.toArray(rgb,i*3)

   part.setAttribute('color',new T.BufferAttribute(rgb,3));chunks.push(part)

  }

  const combined=mergeGeometries(chunks)

  if(!combined)throw Error('角色服饰格式不一致')

  if(outfit){outfit.geometry.dispose();outfit.geometry=combined}

  else{

   outfit=new T.SkinnedMesh(combined,surface)

   outfit.name='校园角色';outfit.bind(skeleton,new T.Matrix4())

   outfit.frustumCulled=false;root.add(outfit)

  }

  signature=next

 }

 if(!skeleton)for(const {bone,dye,variant,geo} of sections){

  const mat=dyes[dye]??=new T.MeshStandardMaterial({vertexColors:dye==='fixed',roughness:.82})

  const m=new T.Mesh(geo,mat)

  m.name=bone+'_'+variant

  m.position.copy(pivots[bone]).negate()

  joints[bone].add(m);parts.push({m,variant,geo})

 }

 const shadow=new T.Mesh(shadowGeo,shadowMat);shadow.position.y=.019;root.add(shadow)

 let mood61=0,glad61=0,trail61=0,phase=0,stride=0,weight=0,heading=0,role=0,bank=0,lastYaw=null

 function dress(look){

  const {hair,hat,top,coat,pants,bag}=look

  role=look.role;body.scale.set(role?.846:1,role?.968:1,1)

  head.scale.set(role?.975:1,role?1.02:1,1)

  const [_,main,trim]=outfits[coat]

  const colors={coat:main,cuff:trim,pants:trousers[pants][1],bag:bags[bag][1],pocket:bags[bag][2],sleeve:top===6?0x22374b:top===1?0xfff5df:main}

  const kit=theme(look)
  if(kit>=0)Object.assign(colors,{sleeve:kit===6?0x183958:0xfff5ec,cuff:kits152[kit][3]})
  if(!skeleton)for(const key in colors)dyes[key].color.setHex(colors[key])

  const active=new Set(['base','baseScalp',role?'lakeface':'ridgeface',['hood','varsity','tee','shell','parka','trail','ridge','track'][top],['uncovered','cap','knit','phones','helmet'][hat],hair?'long':'short'])

  const tone=look.tone||0

  mood61=look.mood||0

  active.add((role?'lakeface':'ridgeface')+['relaxed','bright','intent'][mood61])

  if(hat===3)active.add('uncovered')

  if(active.has('uncovered'))active.add(hair?'sweep61':'crop61')

  root.userData.mood=mood61;root.userData.tone=tone

  if(hat===1||hat===2||hat===4)active.add('covered')

  if(look.specs)active.add(look.specs===1?'wire':'square')

  if(hair===3)active.add('bob')

  if(hair===1)active.add('tail')

  if(hair===2&&!hat)active.add('bun')

  if(top!==2)active.add('full')

  if(bag===6)active.add('summit')

  else if(bag===5)active.add('mail')

  else if(bag!==3)active.add('pack')

  if(bag===4)active.add('field')

  const preset=look.face||0

  for(const key of [...active])if(/face|baseScalp|uncovered|crop61|sweep61|square|wire/.test(key)||(!hat||hat===3)&&['short','long','bob'].includes(key))active.delete(key)
  if(kit>=0){
   active.delete('ridge')
   if(kit!==6){active.add('varsity');if(!hat){active.delete('tail');active.delete('bun')}}
  }
  avatar151.dress(look);costume.dress(look)
  root.userData.face=preset

  if(skeleton)batch(active,colors,preset,tone)

  for(const {m,variant,geo} of parts){

   m.visible=active.has(variant)

   if(m.visible)m.geometry=section61(geo,variant,preset,tone)

  }

  body.position.y=.84*body.scale.y

 }

 let action='',begin=0,air=0,landing=0,focus=0,shoulder=0
 let planted=false,settle=0,previousHip=null

 const epoch=Math.random()*12

 function expression(t,mood=0){

  const beat=t?(t+epoch)%9:0

  const blink=d=>T.MathUtils.smoothstep(Math.abs(beat-d),.017,.142)

  const open=blink(2.2)*blink(6.48)*blink(6.79)

  const happy=mood61===1?1:0,concentrating=mood61===2?1:0

  avatar151.blink(open<.32?2:open<.82?1:0,mood>.73)
  eyes.scale.y=.035+.965*open*(1-.17*happy-.105*concentrating-.06*mood)

  const glance=Math.tanh(3*Math.sin(beat*.69813))*Math.sin(beat*1.396)

  iris.position.x=.0023*glance*(1-.7*focus)-.002*eyeYaw

  iris.position.y=.0008*Math.sin(beat*2.7)+.001*mood+.007*lookUp

  smile.scale.set(1+.07*mood,1+.105*mood,1)

  smile.rotation.z=.052*mood

  for(const [i,b] of brows.entries()){

   const raise=(i===0?.0032:.0018)*Math.sin(beat*1.396)

   b.position.y=.193+raise*.55+.0035*mood-.002*(1-open)+.002*happy-.003*concentrating

   b.rotation.z=(i===0?1:-1)*(.05*glance-.05*mood+.09*happy-.105*concentrating)

  }

 }

 let lookYaw=0,lookUp=0,eyeYaw=0,flutter=0,tail=0

 function watch(value,angle=0,tilt=0){

  focus=value?1:0

  const gap=Math.atan2(Math.sin(angle),Math.cos(angle))

  const track=focus*(1-T.MathUtils.smoothstep(Math.abs(gap),.91,1.79))

  lookYaw=-T.MathUtils.clamp(gap,-.64,.64)*track

  lookUp=T.MathUtils.clamp(tilt,-.31,.31)*track

  eyeYaw=T.MathUtils.clamp(gap,-1,1)*track

 }

 function gesture(name){

  if(!Object.hasOwn(gestures,name))return

  action=name;begin=performance.now()

 }

 function express(name,w,t){

  const pulse=Math.sin(12*t)

  if(name==='bow'){

   body.rotation.x-=.61*w;head.rotation.x-=.18*w

   for(const {leg,arm} of limbs){leg.rotation.x+=.61*w;arm.rotation.x+=.50*w}

   return

  }

  head.rotation.z+=(name==='wave'?-.14:.065)*w

  head.rotation.x+=.075*w

  for(const {s,arm,elbow,hand} of limbs){

   if(name==='wave'&&s===1)continue

   const [spread,bend,reach]=name==='wave'?[1.65,.94+.32*pulse,.15]:name==='cheer'?[2.25+.12*pulse,.3,.12]:[1.24,.03,.24]

   arm.rotation.z+=s*spread*w;arm.rotation.x+=reach*w

   elbow.rotation.z+=s*bend*w;elbow.rotation.x+=.09*w

   hand.rotation.y+=s*(name==='wave'?1.32:.55)*w

   hand.rotation.z+=s*(name==='wave'?.29*Math.sin(t*12-.6):.07)*w

  }

 }

 // Snapshot poses never advance the walking simulation or broadcast a gesture.

 function portrait(name,yaw,draw){

  const nodes=[root,shadow,...Object.values(joints)]

  const mounted=[...vehicles.values()].find(v=>v.group.visible)

  if(mounted)mounted.group.visible=false

  const saved=nodes.map(n=>[n.position.clone(),n.rotation.clone(),n.scale.clone()])

  try{

   shadow.scale.z=1;shadow.position.z=0

   root.rotation.set(0,Math.PI-yaw-.09,0)

   for(const n of Object.values(joints))n.rotation.set(0,0,0)

   expression(0,name==='idle'?.28:.9);body.position.y=.84*body.scale.y

   for(const {arm,s,elbow} of limbs){arm.rotation.z=s*.07;elbow.rotation.x=.13}

   if(name!=='idle')express(name,1,.18)

   draw()

  }finally{

   if(mounted)mounted.group.visible=true

   nodes.forEach((n,i)=>{const [p,r,s]=saved[i];n.position.copy(p);n.rotation.copy(r);n.scale.copy(s)})

   root.updateMatrixWorld(true)

  }

 }

 const gait74=gaitState74(),anchors74=[null,null],invBody74=new T.Matrix4(),local74=new T.Vector3(),sole74=new T.Quaternion(),axis74=new T.Vector3(1,0,0),clamp74=T.MathUtils.clamp

 const vehicles=new Map()

 function pose(dt,meters,angle,sitting=false,time=0,mode=0,lift=0,seatMix=null){


  const fold=seatMix??(sitting?1:0)

  if(mode&&!vehicles.has(mode)){

   const bike=vehicle(mode,style);vehicles.set(mode,bike);root.add(bike.group)

   if(projected)fitLights(bike,mode)

  }

  for(const [id,bike] of vehicles)bike.group.visible=mode===id

  shadow.scale.set(mode?1:.79-.14*Math.min(1,lift),1,mode?2.45:.83-.12*Math.min(1,lift))

  shadow.position.z=mode?-.18:-.035

  const walking=moving74(meters,dt)
  const grounded=!mode&&!sitting&&!lift
  if(grounded!==planted){anchors74.fill(null);planted=grounded;previousHip=null}
  if(grounded){
   settle=T.MathUtils.damp(settle,walking?1:0,walking?12:9,dt)
  }else settle=0

  if(meters>Math.max(.9,dt*14)){
   anchors74.fill(null);previousHip=null;settle=0
   Object.assign(gait74,gaitState74())
  }
  const params74=advanceGait74(gait74,dt,walking&&!mode&&!sitting&&!lift?meters:0,root.scale.x)

  stride=gait74.fast

  const fast=stride

  weight=mode?T.MathUtils.damp(weight,walking?1:0,17,dt):gait74.weight

  if(mode){if(walking)phase=(phase+meters*4.05)%(2*Math.PI)}else phase=(gait74.cycles%1)*2*Math.PI

  heading+=Math.atan2(Math.sin(angle-heading),Math.cos(angle-heading))*(1-Math.exp(-dt*12))

  // Keep turning through a stop, snapping only on first spawn / teleport.
  if(!root.userData.facingReady||meters>Math.max(1,dt*14)){
   root.userData.facingReady=true;heading=angle;anchors74.fill(null)
  }

  root.rotation.y=-heading

  costume.move(time||phase,weight,mode||sitting,phase)
  const w=sitting?0:weight,swing=Math.sin(phase)*w

  body.position.y=.84*body.scale.y+(sitting?-.331*fold:Math.abs(swing)*.018)

  body.rotation.set(sitting?-.07:-w*(.054+fast*.084),swing*.065,Math.cos(phase)*w*.031)

  head.rotation.set(.038*w,-swing*.095,-Math.cos(phase)*w*.026)

  pony.rotation.x=w*.22*Math.sin(phase*2+.52)

  pony.rotation.z=.12*swing

  if(!sitting){

   const run=w*fast

   body.rotation.x-=.064*run

   head.rotation.x+=.053*run

   pony.rotation.x+=run*.14*Math.sin(phase*2)

   body.position.y+=run*.023*Math.sin(phase*2-.45)

  }

  if(time&&!sitting){

   const rest=1-w,breath=Math.sin(time*2.7)*rest

   head.rotation.y+=.072*Math.sin(time*1.17)*rest

   head.rotation.x+=.024*breath

   body.rotation.x+=.008*breath

   head.position.y=1.397-.84+.004*breath

  }

  const idle=!sitting&&!mode&&!lift?1-w:0

  const t=time?time+epoch:0

  const shift=idle*(.6+.4*Math.sin(t*1.04))

  body.position.x=.024*shift*(1-focus)

  body.rotation.z-=.026*shift*(1-focus)

  head.position.y=.557+(time?.0035*Math.sin(t*2.09)*(1-w):0)

  head.rotation.y+=idle*(.105*Math.sin(t*.89))*(1-focus)

  head.rotation.z+=idle*(-.044+.031*Math.sin(t*1.39))

  head.rotation.x+=idle*(.042*Math.cos(t*1.72)+.031*focus)

  const greet=action==='cheer'||action==='wave'||action==='open'

  glad61=T.MathUtils.damp(glad61,greet?1:0,greet?9:4,dt)

  expression(time,T.MathUtils.lerp((.18+.32*focus+.16*Math.sin(t*1.38))*idle,.95,glad61))

  if(air>0&&!lift)landing=.19

  air=lift;landing=Math.max(0,landing-dt)

  const impact=.24*Math.sin(Math.PI*landing/.19)*(mode||sitting?0:1)

  const deltaYaw=angle-heading

  shoulder=T.MathUtils.damp(shoulder,walking&&!mode?T.MathUtils.clamp(Math.atan2(Math.sin(deltaYaw),Math.cos(deltaYaw)),-.24,.24):0,7,dt)

  body.rotation.z-=shoulder*.42

  head.rotation.y-=shoulder*.61

  for(const {s,arm,elbow,hand,leg,knee,foot} of limbs){

   const step=s*swing,heel=Math.max(0,-s*Math.cos(phase))**1.6*w

   leg.rotation.x=sitting?1.49*fold:step*(.54+.19*fast)+w*.081

   knee.rotation.x=sitting?-1.43*fold:-heel*(.82+.43*fast)-.094*w

   foot.rotation.x=sitting?-.06:-(leg.rotation.x+knee.rotation.x)*.7-heel*.41

   leg.rotation.z=-.048*shift+s*.042*idle

   leg.rotation.x+=s*.095*shift+impact

   knee.rotation.x-=2*impact

   foot.rotation.y=-s*.12*idle

   foot.rotation.x+=impact

   arm.rotation.set(sitting?.52*fold:-step*(.49+.18*fast),0,s*(.055+w*.036))

   hand.rotation.set(-step*(.14+.09*fast),.12*s,s*(.05+w*.052))

   elbow.rotation.y=elbow.rotation.z=0

   elbow.rotation.x=sitting?.16+.8*fold:.16+.32*w+.72*fast*w

   if(!sitting){arm.rotation.x-=.15*w+.27*fast*w;arm.rotation.z+=s*.08*fast*w;hand.rotation.z-=s*.084*w}

  }

  if(grounded){

   const sy=body.scale.y,f=fast,wave=Math.cos(phase),hipHeight=.814-(.048+.014*f)*settle-(.018+.016*f)*settle*Math.cos(2*phase-.59+1.67*f)-impact*.106

   const breath=time?Math.sin(t*2.1):0
   body.rotation.set(-w*(.035+.079*f)+(1-w)*.006*breath,wave*w*.068,Math.sin(phase)*w*.014-shoulder*.18-.014*shift*(1-focus))
   body.position.x=.017*shift*(1-focus)

   body.position.x-=.022*Math.sin(phase+.12)*w*(1-f*.57)

   const feet=limbs.map(({s},i)=>{

    const sample=foot74(gait74.cycles+i*.5,params74.support,params74.length,f)

    const stamp=Math.floor(gait74.cycles+i*.5)

    let x=s*(.105+.021*idle-w*(.032+.022*f))*body.scale.x,z=-sample.forward*w+s*.027*idle*(1-focus)

    const co=Math.cos(root.rotation.y),si=Math.sin(root.rotation.y),sc=root.scale.x||1

    const ax=(co*x+si*z)*sc+root.position.x,az=(-si*x+co*z)*sc+root.position.z

    let a=anchors74[i]

    if(sample.stance&&walking&&w>.55&&!root.userData.treadmill){

     if(!a||a.stamp!==stamp||Math.hypot(a.x-ax,a.z-az)>.16*sc)a=anchors74[i]={stamp,x:ax,z:az}

     const dx=(a.x-root.position.x)/sc,dz=(a.z-root.position.z)/sc

     x=co*dx-si*dz;z=si*dx+co*dz

    }else anchors74[i]=null

    const y=(.102+(sample.ankle-.102)*w)*sy

    return {...sample,x,y,z}

   })

   // Pelvis may descend at heel strike; do not stretch fixed-length bones.

   let h=hipHeight*sy

   for(let i=0;i<2;i++){

    const v=feet[i],lat=(v.x-limbs[i].s*.105*body.scale.x)/body.scale.x

    h=Math.min(h,v.y+sy*Math.sqrt(Math.max(.09,.712**2-v.z*v.z-lat*lat)))

   }

   // The lower reach limit wins on contact. Ease the return upward after stopping.
   if(previousHip!==null&&h>previousHip)h=Math.min(h,previousHip+.48*dt)
   previousHip=h
   body.position.y=h+.020*sy

   body.updateMatrix();invBody74.copy(body.matrix).invert()

   for(let i=0;i<2;i++){

    const {leg,knee,foot,arm,elbow,hand,s}=limbs[i],v=feet[i]

    local74.set(v.x,v.y,v.z).applyMatrix4(invBody74).sub(leg.position)

    const ik=leg74(-local74.z,-local74.y,local74.x)

    leg.rotation.set(ik.hip,0,ik.roll,'ZXY');knee.rotation.set(ik.knee,0,0)

    // Shoe stays flat through mid-stance and rolls about heel/toe at transfer.

    sole74.setFromAxisAngle(axis74,v.roll*w)

    foot.quaternion.copy(body.quaternion).multiply(leg.quaternion).multiply(knee.quaternion).invert().multiply(sole74)

    const counter=(i===0?1:-1)*Math.cos(phase+.023+.38*f)
    const follow=(i===0?1:-1)*Math.cos(phase-.39+.38*f)
    if(i===0)head.position.y+=.009*settle*Math.cos(phase*2-.59+1.67*f)

    arm.rotation.set(-w*counter*(.34+.37*f)-(.128+.14*f)*w,s*w*.077*follow,s*(.072+.036*f*w))

    elbow.rotation.set(.15+w*(.145+.82*f+(.068+.056*f)*(1-follow)),s*w*(.08+.19*f),s*.02*w)

    hand.rotation.set(-.06*w*counter,.095*s,-s*.035*w)

   }

  }else{anchors74[0]=anchors74[1]=null}

  if(mode){

   action='';heading=angle;root.rotation.y=-heading

   ridingPose(body,head,limbs,mode,vehicles.get(mode).roll(meters))

   // Lean into corners. Ease out on braking, and ignore large yaw jumps on respawn.

   const delta=lastYaw==null?0:Math.atan2(Math.sin(angle-lastYaw),Math.cos(angle-lastYaw))

   lastYaw=angle

   const velocity=Math.min(9,meters/Math.max(.01,dt))

   const target=Math.abs(delta)>.45?0:T.MathUtils.clamp(-Math.atan2(delta*velocity,9.81*Math.max(.01,dt))*.21,-.19,.19)

   bank=T.MathUtils.damp(bank,target,9,dt)

   body.rotation.z=bank

   head.rotation.z=-bank*.55

   const pedal=mode===1?Math.sin(phase*1.665)*w:0

   head.rotation.y=.048*pedal+bank*.67

   body.rotation.z+=.028*pedal

   body.position.x=.016*pedal

   pony.rotation.x=.1+.12*w

  }else if(lift>0){

   action=''

   const k=Math.min(1,lift*3)

   body.position.y=(.834-.046*(1-k))*body.scale.y+lift

   body.rotation.set(-.1*k,0,0)

   for(const {s,arm,elbow,leg,knee,foot} of limbs){

    leg.rotation.x=.29*(1-k)+(.55+s*.29)*k;knee.rotation.x=-.61*(1-k)-(.94+s*.12)*k

    foot.rotation.x=.32*(1-k)-.19*k;arm.rotation.set(-s*.65*k,0,s*(.09+.62*k))

    elbow.rotation.x=.37*k

   }

  }

  if(!mode){bank=0;lastYaw=null}

  if(grounded&&!action){

   const rest=1-weight

   const relax=(1-focus)*rest*Math.sin(t*.79)
   body.rotation.y+=.028*rest+.032*relax
   head.rotation.y-=.03*relax
   body.rotation.z+=.014*relax

   head.rotation.y-=.026*rest

   for(const {s,arm,elbow} of limbs){

    arm.rotation.z+=s*.033*rest

    arm.rotation.x-=(s===1?.085:.024)*rest

    const sway=.5+.5*Math.sin(t*1.45+s)

    elbow.rotation.x+=(s===1?.16:.033)*rest

    arm.rotation.x+=(-.042+.054*sway)*rest

    if(!walking&&s===1&&time&&!focus){

     const u=t%12,adjust=rest*T.MathUtils.smoothstep(u,3.8,4.52)*(1-T.MathUtils.smoothstep(u,5.24,6.03))

     arm.rotation.x+=.22*adjust;arm.rotation.z+=.09*adjust

     elbow.rotation.x+=1.71*adjust;elbow.rotation.y+=.62*adjust

     head.rotation.x-=.145*adjust;head.rotation.y-=.102*adjust

    }

   }

  }

  if(action){

   const t=(performance.now()-begin)/1000

   if((walking&&action!=='wave')||sitting||t>=2.4)action=''

   else express(action,T.MathUtils.smoothstep(t,0,.33)*(1-T.MathUtils.smoothstep(t,1.88,2.4)),t)

  }

  if(focus){

   head.rotation.y+=lookYaw

   head.rotation.x+=lookUp-.052

   if(!mode){

    head.rotation.z-=.026

    body.rotation.y+=lookYaw*.21

   }

  }

  // Two segments trail the shoulder, with a damped delay on the loose end.

  const wind=walking?Math.min(1,meters/Math.max(.001,dt)/8):0

  flutter=T.MathUtils.damp(flutter,wind,5.8,dt)

  tail=T.MathUtils.damp(tail,flutter,7.3,dt)

  // Delay the ponytail a little behind a turn, then let it settle.

  trail61=T.MathUtils.damp(trail61,-shoulder*.7-.29*lookYaw+.054*Math.sin(2*t)*(1-weight),8,dt)

  pony.rotation.z+=trail61

  pony.rotation.x+=.046*Math.sin(t*2.7)*(1-weight)-.17*impact

  const breeze=time?Math.sin(3*t)*.041:0

  ribbon.rotation.set(-.024-breeze-.79*flutter-.19*lift,.047*swing,.042*Math.sin(2.4*t)+.06*swing)

  fringe.rotation.set(-.035+.08*Math.sin(2.8*t-.5)+tail*(.23*Math.sin(13*t)-.19),.08*Math.sin(3*t),.091*Math.sin(4*t)+.134*swing)

  return Math.abs(Math.sin((angle-heading)*.5))>.002||(!walking&&settle>.008)||flutter>.018||!!action||landing>0||Math.abs(bank)>.002||!walking&&weight>.028

 }

 dress(readLook());pose(.016,0,0);root.userData.facingReady=false

 // Render the live skeleton onto the shoe plane, independent of static shadow updates.

 let cast,projected,sourceLight,haloMap

 function fitLights(bike,mode){

  // Project the same frame and spinning wheels. A shared stencil prevents double-dark overlap.

  bike.shadows=[]

  for(const z of [-.73,.368]){

   const patch=new T.Mesh(shadowGeo,shadowMat)

   patch.scale.set(.39,1,.71);patch.position.set(0,.034,z)

   bike.group.add(patch)

  }

  const parts=[]

  bike.group.traverse(o=>{if(o.isMesh&&o.material!==shadowMat)parts.push(o)})

  for(const part of parts){

   const shadow=new T.Mesh(part.geometry,projected)

   shadow.frustumCulled=false;shadow.renderOrder=-2;shadow.visible=false

   part.add(shadow);bike.shadows.push(shadow)

  }

  if(!haloMap){

   const c=document.createElement('canvas');c.width=c.height=64

   const ctx=c.getContext('2d'),r=ctx.createRadialGradient(32,32,1,32,32,32)

   for(const [t,col] of [[0,'#fff'],[.18,'#ffffffad'],[.42,'#ffffff46'],[1,'#ffffff00']])r.addColorStop(t,col)

   ctx.fillStyle=r;ctx.fillRect(0,0,64,64);haloMap=new T.CanvasTexture(c)

  }

  const lamp=(rgb,y,z,size)=>{

   const m=new T.SpriteMaterial({map:haloMap,color:rgb,transparent:true,blending:T.AdditiveBlending,depthWrite:false})

   const h=new T.Sprite(m);h.position.set(0,y,z);h.scale.set(size,size,1);bike.group.add(h);return h

  }

  bike.head=lamp(0xffedb5,mode===2?.889:.948,-.728,.59)

  bike.tail=lamp(0xff3514,mode===2?(style?.735:.577):.791,mode===2?(style?.598:.397):.163,.28)

 }



 const ground={value:0},shear={value:new T.Vector2()}

 function silhouette(scene,light){

  if(!outfit)return

  sourceLight=light

  projected=new T.MeshBasicMaterial({color:0x101938,transparent:true,opacity:.29,depthWrite:false,stencilWrite:true,stencilRef:1,stencilFunc:T.NotEqualStencilFunc,stencilZPass:T.ReplaceStencilOp,side:T.DoubleSide})

  projected.forceSinglePass=true

  projected.onBeforeCompile=s=>{

   s.uniforms.soleY=ground;s.uniforms.castXZ=shear

   s.vertexShader='uniform float soleY;uniform vec2 castXZ;\n'+s.vertexShader.replace('#include <project_vertex>',`

    vec4 projectedWorld=modelMatrix*vec4(transformed,1.);

    projectedWorld.xz-=castXZ*(projectedWorld.y-soleY);

    projectedWorld.y=soleY;

    vec4 mvPosition=viewMatrix*projectedWorld;

    gl_Position=projectionMatrix*mvPosition;`)

  }

  cast=new T.SkinnedMesh(outfit.geometry,projected)

  cast.bind(skeleton,new T.Matrix4());cast.frustumCulled=false;cast.visible=false

  cast.renderOrder=-2;scene.add(cast)

 }

 function shade(level,light,brake){

  if(!cast)return

  const realSun75=document.documentElement.dataset.solarMode75!==undefined,alt75=Number(document.documentElement.dataset.solarElevation75)
  const rainy=document.documentElement.dataset.weather==='rain'
  projected.opacity=rainy?.09:.29
  cast.visible=root.visible&&level>0&&light!=='night'&&(!realSun75||alt75>0)

  for(const bike of vehicles.values())if(bike.shadows&&bike.group.visible){

   for(const part of bike.shadows)part.visible=cast.visible

   bike.head.visible=rainy||light!=='day'

   bike.tail.visible=brake||light!=='day'

   bike.tail.scale.setScalar(brake?.54:.27)

   bike.tail.material.opacity=brake?1:.74

  }

  if(!cast.visible)return

  cast.geometry=outfit.geometry

  ground.value=root.position.y+.032

  const factor=1/Math.max(realSun75?32:108,sourceLight.y)

  shear.value.set(sourceLight.x*factor,sourceLight.z*factor)

 }

 // Applied after gait evaluation so a greeting does not cancel foot contact.
 function social309(turn,nod,reply,t){
  head.rotation.y+=turn
  head.rotation.x+=nod*.084
  if(reply>0){
   express('wave',reply*.86,t)
   expression(t,.9*reply)
  }
 }

 // Additional local gestures for seated students and the lecturer.

 function activity(kind,time){

  const reach=limbs[1],other=limbs[0],cycle=(time%5.8)/5.8

  const lift=T.MathUtils.smoothstep(cycle,.12,.33)*(1-T.MathUtils.smoothstep(cycle,.43,.72))

  if(kind==='teach'){

   head.rotation.y=.35*Math.sin(time*.7)

   body.rotation.y=.21*Math.sin(time*.7)

   reach.arm.rotation.x=.37+.72*lift

   reach.arm.rotation.z=.16+.72*lift

   reach.elbow.rotation.x=.62+.29*lift

   reach.hand.rotation.z=.12*Math.sin(5*time)

   return

  }

  const meal=kind==='meal',up=meal?lift:0

  body.rotation.x=-.11-.052*up

  head.rotation.x=-.26+.18*lift

  head.rotation.y=.14*Math.sin(time*1.35)

  reach.arm.rotation.x=.91-.24*up

  reach.elbow.rotation.x=.918+1.38*up

  reach.elbow.rotation.y=.39+.28*up+.15*Math.sin(5*time)*(1-up)

  reach.hand.rotation.x=-.42+.59*up

  other.arm.rotation.x=.81

  other.elbow.rotation.x=1.01

  other.elbow.rotation.y=-.43

 }

 let hold312
 function carry312(show,t,index=0){
  if(show&&!hold312)hold312=umbrella(root,limbs[1],index)
  hold312?.(show,t)
 }
 return {root,pose,dress,activity,social309,carry312,gesture,portrait,watch,silhouette,shade,dispose(){avatar151.dispose();for(const bike of vehicles.values()){bike.head?.material.dispose();bike.tail?.material.dispose()}haloMap?.dispose();cast?.removeFromParent();projected?.dispose();skeleton?.dispose();outfit?.geometry.dispose();surface?.dispose();Object.values(dyes).forEach(m=>m.dispose())}}

}



// Move the boom towards the player when a facade or a wall blocks the sightline.

export function follow(cam,player,yaw,pitch,third,indoors,clear,chase=false,speed=0,street=false){

 const dx=Math.sin(yaw),dz=-Math.cos(yaw)

 cam.position.copy(player.position)

 let boom=third?(street?5.74+.41*speed:indoors?3:chase?3.54+.53*speed:4.05):0

 let shift=street?0:chase?Math.min(.62,cam.aspect*.54)*(1-speed*.78):0

 for(let d=.19;d<=boom+.17;d+=.17){

  const dist=Math.min(d,boom),x=player.position.x-dx*dist,z=player.position.z-dz*dist

  if(!clear(x,z)){boom=Math.max(0,dist-.21);shift=0;break}

  if(shift&&!clear(x-dz*shift,z+dx*shift))shift=0

 }

 player.visible=boom>1.48

 if(!player.visible)boom=0

 const tilt=boom?T.MathUtils.clamp(pitch*.74-(street?.271+.026*speed:indoors?.259:chase?.211+.049*speed:.28),-.78,.25):pitch

 cam.rotation.set(tilt,-yaw,0,'YXZ')

 cam.position.x-=dx*boom+dz*shift;cam.position.z-=dz*boom-dx*shift

 cam.position.y+=(boom?1.49+(street?.179:indoors?.301:chase?.193+.081*speed:.32)*boom:1.65)-Math.sin(tilt+.24)*boom*.66

 if(indoors)cam.position.y=Math.min(cam.position.y,3.09)

}

