import {axle74} from './axle74.js'
import * as T from './vendor/three.module.js'
import {mergeGeometries} from './vendor/utils/BufferGeometryUtils.js'
import {suspension62} from './drive62.js'
import {unit,elevation} from './terrain.js'

const dark=0x142330,trim=0x283a4b,steel=0xc6d4dd,cream=0xffedb6
export const paints=[0x03afae,0xf17832,0xc84862,0x8992ed,0xe5b74c]
export function coupe(scene,patrol=false,style=0,model=0){
 const root=new T.Group(),shell=new T.Group()
 root.add(shell);scene.add(root)
 const groups=new Map(),paint=patrol?0xe9f3f5:paints[style],accent=patrol?0x1759a2:0xffbd3d
 const group=(geo,color,key='body')=>{
  const g=geo.index?geo.toNonIndexed():geo
  g.deleteAttribute('uv')
  const rgb=new T.Color(color),n=g.attributes.position.count,raw=new Float32Array(3*n)
  for(let i=0;i<n;i++)rgb.toArray(raw,3*i)
  g.setAttribute('color',new T.BufferAttribute(raw,3))
  if(!groups.has(key))groups.set(key,[])
  groups.get(key).push(g)
 }
 const box=(x,y,z,w,h,d,c,rot=0,key)=>group(new T.BoxGeometry(w,h,d).rotateX(rot).translate(x,y,z),c,key)
 const rod=(a,b,r,c,key)=>{
  const p=new T.Vector3(...a),d=new T.Vector3(...b).sub(p)
  const g=new T.CylinderGeometry(r,r,d.length(),8)
  p.addScaledVector(d,.5)
  group(g.applyQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),d.normalize())).translate(...p.toArray()),c,key)
 }
 // Chamfered cross sections from the sills to the roof, with independent glass.
 function coach(rows,color,key){
  const pos=[]
  let last
  for(const [y,w,nose,tail,r] of rows){
   const ring=[[-w+r,y,nose],[w-r,y,nose],[w,y,nose+r],[w,y,tail-r],[w-r,y,tail],[-w+r,y,tail],[-w,y,tail-r],[-w,y,nose+r]]
   if(last)for(let i=0;i<8;i++){
    const j=(i+1)%8
    pos.push(...last[i],...ring[i],...ring[j],...last[i],...ring[j],...last[j])
   }
   last=ring
  }
  if(key==='paint'){
   // Only the hood and the rear deck close the body. The cabin sits below the belt line.
   const [y,w,nose,tail,r]=rows.at(-1)
   box(0,y-.014,nose+.094,2*(w-r),.028,.188,color,0,'paint')
   box(0,y-.014,tail-.19,2*(w-r),.028,.38,color,0,'paint')
   box(0,.35,.08,1.74,.07,2.95,dark)
   box(0,.758,-.794,1.725,.36,.33,dark)
   box(0,.702,-.61,1.62,.054,.083,trim)
   box(0,.691,.1,.326,.39,1.37,trim)
   box(0,.777,-.383,.227,.195,.298,dark)
   box(0,.808,-.386,.241,.012,.27,steel)
   for(const s of [-1,1]){
    box(s*.845,.668,.067,.057,.436,2.494,dark)
    box(s*.81,.82,.04,.021,.022,2.2,accent)
    box(s*.414,.462,.056,.553,.163,.634,trim)
   }
  }
  if(key!=='glass'&&key!=='paint')for(let i=1;i<7;i++)pos.push(...last[0],...last[i+1],...last[i])
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.computeVertexNormals()
  group(g,color,key)
 }
 coach([[.16,.83,-1.92,1.9,.18],[.26,.94,-2.05,2,.19],[.38,.94,-2.04,2,.18]],dark)
 coach([[.32,.914,-2,1.94,.17],[.53,.967,-2.08,2.01,.22],[.72,.965,-2.07,1.99,.23],[.81,.94,-1.93,1.92,.21],[.9,.88,-1.14,1.69,.13]],paint,'paint')
 coach([[.874,.858,-1.18,1.64,.135],[1.38,.723,-.444,.933,.12],[1.426,.68,-.336,.82,.1]],0x325973,'glass')
 coach([[1.379,.735,-.451,.954,.14],[1.447,.695,-.369,.881,.13],[1.463,.60,-.245,.77,.13]],patrol?accent:dark)
 box(0,.85,1.905,1.74,.058,.202,dark,-.073)
 box(0,.875,1.954,1.64,.024,.094,accent)
 box(0,.644,2.004,1.55,.18,.037,dark)
 box(0,.65,2.03,1.47,.022,.021,0xff372a,0,'rear')
 box(0,.29,2.015,1.58,.045,.02,accent)
 box(0,.43,-2.067,1.32,.237,.07,dark)
 box(0,.257,-2.071,1.59,.036,.034,accent)
 box(0,.873,-.847,1.57,.14,.295,trim)
 box(0,.901,-.761,1.53,.1,.194,dark)
 box(.048,.931,-.656,.383,.172,.037,dark,-.15)
 box(.048,.931,-.632,.349,.144,.012,0x29607c,-.15)
 box(.051,.939,-.618,.294,.009,.006,0x69f4df,-.15)
 box(.153,.917,-.616,.076,.008,.006,cream,-.15)
 box(-.394,.944,-.645,.311,.133,.071,dark)
 for(let i=0;i<9;i++)box(-.506+.028*i,.967,-.607,.017,.024,.004,i<7?0x62ded1:0xef7642)
 box(-.396,.926,-.607,.198,.013,.004,0x88afc2)
 box(-.397,.96,-.417,.093,.069,.042,trim,0,'steering')
 box(-.397,.962,-.393,.045,.016,.005,accent,0,'steering')
 group(new T.TorusGeometry(.166,.016,8,24).rotateX(-.46).translate(-.397,.966,-.42),dark,'steering')
 rod([-.397,.944,-.42],[-.397,.82,-.714],.043,dark)
 for(const s of [-1,1])rod([-.397,.965,-.42],[-.397+s*.16,.965,-.42],.018,steel,'steering')
 box(0,.848,1.893,.227,.028,.12,steel)
 for(const s of [-1,1]){
  box(s*.959,.756,.356,.026,.267,.016,dark,.082)
  box(s*.23,.47,2.025,.024,.094,.018,steel)
 }
 box(0,1.016,1.469,1.02,.022,.04,0xfe3930,0,'rear')
 for(const s of [-1,1]){
  rod([s*.836,.878,-1.07],[s*.685,1.399,-.366],.056,dark)
  rod([s*.815,.884,1.574],[s*.666,1.41,.876],.065,paint)
  rod([s*.853,.887,.386],[s*.716,1.4,.327],.043,dark)
  box(s*.946,.272,0,.07,.093,1.93,accent)
  box(s*.966,.62,.041,.018,.104,1.74,accent)
  box(s*.958,.773,.17,.029,.035,.205,dark)
  box(s*.959,.986,-.805,.221,.103,.155,dark,.15)
  box(s*.96,.984,-.723,.181,.074,.012,steel)
  box(s*.407,1.006,.452,.529,.576,.147,trim,-.2)
  box(s*.407,1.24,.506,.314,.182,.113,dark)
  box(s*.596,.669,-2.077,.435,.115,.049,dark)
  box(s*.596,.694,-2.111,.403,.043,.018,cream,0,'head')
  for(let i=0;i<4;i++)box(s*(.446+.091*i),.655,2.038,.052,.109,.024,0xff331c,0,'rear')
  box(s*.621,.339,2.022,.222,.091,.092,trim)
  box(s*.621,.34,2.074,.159,.055,.02,dark)
  box(s*.275,.857,-1.543,.085,.016,.762,accent,-.116)
  for(const z of [-1.273,1.269]){
   for(let j=0;j<12;j++){
    const a=j*Math.PI/12,b=a+Math.PI/12
    rod([s*.962,.355+.41*Math.sin(a),z+.41*Math.cos(a)],[s*.962,.355+.41*Math.sin(b),z+.41*Math.cos(b)],.038,dark)
   }
  }
 }
 if(patrol){
  box(0,1.508,.19,1.04,.086,.224,dark)
  for(const s of [-1,1])box(s*.284,1.585,.19,.456,.113,.191,0xffac20,0,s===1?'flash':'flashB')
 }
 if(!patrol){
  for(const s of [-1,1]){
   box(s*.813,.657,2.028,.114,.083,.037,0x653515,0,s<0?'left':'right')
   box(s*.839,.686,-2.076,.081,.086,.046,0x653515,0,s<0?'left':'right')
   box(s*.305,.547,2.038,.146,.038,.018,0x536372,0,'reverse')
  }
 }
 if(model===1){
  // High roof, expedition carrier, rear hatch and underride guards.
  coach([[.88,.854,-1.07,1.766,.12],[1.49,.737,-.38,1.58,.11]],0x25435a,'glass')
  coach([[1.465,.762,-.404,1.609,.12],[1.565,.712,-.29,1.53,.12]],paint)
  for(const s of [-1,1]){
   rod([s*.808,.87,1.68],[s*.69,1.53,1.529],.085,paint)
   rod([s*.84,.9,.81],[s*.71,1.52,.77],.04,dark)
   rod([s*.55,1.646,-.17],[s*.55,1.646,1.416],.033,steel)
   for(const z of [-.13,1.32])box(s*.55,1.59,z,.084,.12,.1,dark)
   box(s*.979,.255,0,.14,.092,1.93,trim)
   box(s*.784,.314,2.051,.308,.15,.122,dark)
  }
  for(const z of [.01,1.25])box(0,1.66,z,1.32,.053,.084,dark)
  coach([[1.684,.526,.046,1.342,.11],[1.823,.51,.103,1.328,.114],[1.91,.421,.36,1.206,.1]],trim)
  box(0,1.769,1.347,.811,.028,.031,accent)
  box(0,1.51,1.596,1.362,.033,.08,dark)
  box(0,1.5,1.641,.65,.025,.014,0xfb3730,0,'rear')
  box(0,.294,2.061,1.31,.123,.054,steel)
 }else if(model===2){
  box(0,.91,1.737,1.613,.038,.28,paint)
  box(0,.821,1.992,1.558,.033,.042,steel)
  for(const s of [-1,1]){
   box(s*.967,.473,0,.034,.034,1.63,steel)
   box(s*.707,.575,2.018,.235,.036,.029,0xdb4431,0,'rear')
  }
 }
 if(model===3){
  box(0,.92,1.65,1.57,.048,.41,paint);box(0,.75,-1.965,1.54,.09,.044,trim)
  box(0,1.48,.19,.89,.031,.93,0x25475d,0,'glass')
  for(const side of [-1,1]){box(side*.93,.42,0,.04,.075,1.94,0x64d4d8);box(side*.69,.67,2.013,.21,.06,.031,0xbaf9ec,0,'rear')}
 }
 if(model===4){
  box(0,.86,1.18,1.61,.09,1.53,trim)
  for(const s of [-1,1]){
   box(s*.865,1.07,1.28,.14,.39,1.27,paint)
   box(s*.839,1.28,1.29,.10,.048,1.29,steel)
   box(s*.975,.44,.05,.054,.15,3.24,dark)
  }
  box(0,1.01,1.95,1.69,.38,.14,paint);box(0,1.04,2.026,1.33,.065,.025,steel)
  for(let k=-3;k<=3;k++)box(k*.192,.915,1.33,.07,.05,1.09,steel)
 }
 if(model===5){
  coach([[.88,.855,-1.14,1.82,.14],[1.55,.78,-.52,1.76,.13]],0x294759,'glass')
  coach([[1.56,.78,-.55,1.76,.13],[1.66,.70,-.41,1.69,.19]],paint)
  for(const s of [-1,1]){
   box(s*.775,1.23,.53,.075,.46,.075,trim)
   box(s*.77,1.21,1.58,.08,.53,.075,trim)
   box(s*.866,.94,.57,.05,.04,1.92,steel)
  }
  box(0,1.12,1.83,1.44,.62,.09,0x294759)
  box(0,.81,1.91,1.58,.06,.12,paint)
 }
 if(!patrol&&model===0){
  // Sports pack. Join the wing, end plates, diffuser and inlays into the body batch.
  for(const s of [-1,1]){
   rod([s*.57,.829,1.77],[s*.57,1.011,1.91],.042,trim)
   box(s*.935,1.023,1.959,.032,.136,.284,dark,-.1)
   box(s*.935,1.071,1.951,.038,.023,.264,accent,-.1)
   box(s*.573,.696,2.053,.485,.018,.018,cream,0,'rear')
   box(s*.68,.308,2.062,.313,.141,.129,dark)
   for(let i=0;i<2;i++){
    const x=s*(.603+i*.131)
    group(new T.CylinderGeometry(.059,.059,.126,16).rotateX(Math.PI/2).translate(x,.309,2.11),steel)
    group(new T.CylinderGeometry(.047,.047,.03,16).rotateX(Math.PI/2).translate(x,.309,2.161),0x11161d)
   }
  }
  for(let n=-3;n<=3;n++)box(n*.126,.228,1.95,.027,.135,.367,dark,-.145)
  box(0,1.038,1.954,1.87,.054,.233,dark,-.066)
  box(0,1.05,2.074,1.815,.013,.01,accent)
  for(let i=0;i<5;i++)box(0,1.035+i*.067,1.493-i*.084,1.24-i*.03,.016,.028,trim,-.59)
 }
 // A shared wheel includes a tyre, inset rim, five spokes and an axle cap.
 const wheel=new T.Group()
 group(new T.CylinderGeometry(.355,.355,.247,28).rotateZ(Math.PI/2),0x111823,'wheel')
 for(const s of [-1,1]){
  group(new T.TorusGeometry(.244,.019,6,26).rotateY(Math.PI/2).translate(s*.13,0,0),steel,'wheel')
  for(let i=0;i<5;i++){
   const a=i*2*Math.PI/5
   rod([s*.137,0,0],[s*.137,.224*Math.cos(a),.224*Math.sin(a)],.026,steel,'wheel')
  }
  rod([s*.142,0,0],[s*.163,0,0],.065,accent,'wheel')
 }
 const mats={},repaint=[]
 const steering=new T.Group();steering.position.set(-.397,.966,-.42);shell.add(steering)
 for(const [k,geo] of groups){
  const mat=mats[k]=new T.MeshStandardMaterial({vertexColors:true,roughness:k==='paint'?.27:.58,side:T.DoubleSide})
  if(k==='glass')Object.assign(mat,{transparent:true,opacity:.54,depthWrite:false,roughness:.17})
  const m=new T.Mesh(mergeGeometries(geo),mat)
  if(!patrol&&(k==='paint'||k==='body')){
   const colors=m.geometry.attributes.color,base=new T.Color(paint)
   const ids=[]
   for(let i=0;i<colors.count;i++)if(Math.abs(colors.getX(i)-base.r)+Math.abs(colors.getY(i)-base.g)+Math.abs(colors.getZ(i)-base.b)<.0001)ids.push(i)
   repaint.push({colors,ids})
  }
  m.receiveShadow=true
  if(k==='steering'){
   m.position.copy(steering.position).negate()
   steering.add(m)
  }else (k==='wheel'?wheel:shell).add(m)
 }
 const wheels=[]
 for(const z of [-1.273,1.269])for(const s of [-1,1]){
  const steer=new T.Group(),roll=wheel.clone()
  steer.add(roll);root.add(steer);steer.position.set(s*.892,.355,z);wheels.push({steer,roll,z})
 }
 function sign(text,x,y,z,w,h,a){
  const c=document.createElement('canvas');c.width=512;c.height=128
  const g=c.getContext('2d')
  g.fillStyle=patrol?'#124887':'#102938';g.fillRect(0,0,512,128)
  g.fillStyle='#fffbda';g.font='900 92px system-ui';g.textAlign='center';g.fillText(text,256,98,474)
  const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace
  const p=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({map}))
  p.position.set(x,y,z);p.rotation.y=a;shell.add(p)
 }
 sign(patrol?'校园巡逻':['QL · 050','QL · 065','QL · 230','QL · EV','QL · PK','QL · VAN'][model],0,.474,2.024,.557,.14,0)
 if(patrol){
  sign('校园巡逻',0,.605,-2.133,.86,.216,Math.PI)
  for(const s of [-1,1])sign('校园巡逻',s*.985,.616,0,1.26,.304,s*Math.PI/2)
 }
 // Simulate the sky/ground reflection at grazing angles without a live cubemap.
 for(const k of ['paint','glass']){
  const material=mats[k]
  material.onBeforeCompile=shader=>{
   shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>',`
    vec3 rv=reflect(-normalize(vViewPosition),normal);
    float tilt=(vec4(rv,0.)*viewMatrix).y;
    float skyBand=smoothstep(-.03,.22,tilt)*(1.-smoothstep(.2,.82,tilt));
    float edge=pow(1.-clamp(dot(normal,normalize(vViewPosition)),0.,1.),2.);
    outgoingLight+=vec3(.69,.86,1.)*(skyBand*.28+edge*.25)*clamp(length(outgoingLight)+.19,.25,1.);
    #include <opaque_fragment>`)
  }
 }
 const c=document.createElement('canvas');c.width=c.height=64
 const g=c.getContext('2d'),r=g.createRadialGradient(32,32,1,32,32,32)
 r.addColorStop(0,'#000');r.addColorStop(.63,'#000b');r.addColorStop(1,'#0000')
 g.fillStyle=r;g.fillRect(0,0,64,64)
 const blob=new T.Mesh(new T.PlaneGeometry(3.35,5.9).rotateX(-Math.PI/2),new T.MeshBasicMaterial({transparent:true,depthWrite:false,map:new T.CanvasTexture(c),opacity:.76}))
 blob.position.y=.044;root.add(blob)
 const axis=new T.Vector3(0,Math.sin(.46),Math.cos(.46))
 const chassis=suspension62()
 function pose(p,dt,t,brake=false,hit=0){
  root.position.set((p.x-825)*unit,.026+elevation(p.x,p.y)*unit,(p.y-760.5)*unit)
  root.rotation.y=-p.a
  const speed=p.v||0
  const {pitch,roll,lift}=chassis.step(p,dt,hit)
  const steady=document.documentElement.classList.contains('quiet27')
  shell.rotation.z=steady?0:roll
  shell.rotation.x=steady?0:pitch
  shell.position.y=steady?0:lift
  steering.quaternion.setFromAxisAngle(axis,-(p.steer||0)*1.96)
  for(const {steer,roll,z} of wheels){
   if(z<0)steer.rotation.y=-axle74(p.wheel??(p.steer||0)*.49,steer.position.x,2.542)
   roll.rotation.x-=speed*dt/.355
  }
  const dark=document.documentElement.dataset.light!=='day'
  mats.head.emissive.setHex(dark?0xffefba:0x57534a)
  mats.rear.emissive.setHex(brake?0xff2815:dark?0xa70000:0x520000)
  if(!patrol){
   const blink=steady||t%1<.5
   mats.left.emissive.setHex(blink&&p.steer<-.22?0xff980c:0x190b02)
   mats.right.emissive.setHex(blink&&p.steer>.22?0xff980c:0x190b02)
   mats.reverse.emissive.setHex(speed<-.05?0xe1f6ff:0)
  }
  if(patrol){
   const blink=document.documentElement.classList.contains('quiet27')||Math.sin(t*9)>0
   mats.flash.emissive.setHex(blink?0xffa820:0x371900)
   mats.flashB.emissive.setHex(blink?0x371900:0xffa820)
  }
 }
 function respray(i){
  if(!paints[i])return
  const c=new T.Color(paints[i])
  for(const {colors,ids} of repaint){for(const id of ids)colors.setXYZ(id,c.r,c.g,c.b);colors.needsUpdate=true}
 }
 function cockpit(on){
  mats.glass.opacity=on?.075:.54
 }
 function dispose(){
  root.removeFromParent()
  const seen=new Set()
  root.traverse(o=>{if(o.isMesh)for(const v of [o.geometry,o.material,o.material.map])if(v&&!seen.has(v)){seen.add(v);v.dispose()}})
 }
 return {root,pose,respray,cockpit,dispose,resetChassis:chassis.reset}
}
