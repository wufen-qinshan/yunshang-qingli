import * as T from './vendor/three.module.js'
import {unit} from './terrain.js'
import {clear} from './clearance63.js'

// Coordinates in the existing terrain grid. Each group shares materials and
// bounds. The transparent water is a single pass, never another scene render.
// Tiny alpine flower heads, stalks and narrow leaves. Two crossed sprays per clump.
function flowerBed(){
 const c=document.createElement('canvas'),g=c.getContext('2d')
 c.width=512;c.height=256
 let seed=762
 const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
 function oval(x,y,w,h,a,color){
  g.fillStyle=color;g.beginPath();g.ellipse(x,y,w,h,a,0,Math.PI*2);g.fill()
 }
 for(let i=0;i<140;i++){
  const t=rand()-.5,x=256+450*t,u=x+rand()*55-28,y=26+rand()*110+t*t*200
  g.strokeStyle=i%2?'#435522':'#5f743a';g.lineWidth=3
  g.beginPath();g.moveTo(x,256);g.quadraticCurveTo(x,y,u,y);g.stroke()
  for(let j=0;j<12;j++){
   const h=rand(),side=j%2?1:-1
   const color=['#456326','#2f4b24','#56702b','#628036','#749038'][Math.floor(rand()*5)]
   oval(x+(u-x)*h*h+side*9,250+(y-242)*h,10+rand()*17,3+rand()*5,-side*(.35+rand()*.84),color)
  }
  if(i%3===0)continue
  const petal=['#ffbd50','#ffe2ab','#bc2642','#dc3049','#f05257'][Math.floor(rand()*5)]
  const size=4+rand()*6
  for(let j=0;j<8;j++){
   const a=j*Math.PI/4
   oval(u+Math.cos(a)*size,y+Math.sin(a)*size*.75,size*.86,size*.47,a,petal)
  }
  oval(u,y,size*.53,size*.42,0,'#ffb840')
 }
 const tex=new T.CanvasTexture(c);tex.colorSpace=T.SRGBColorSpace
 const mat=new T.MeshLambertMaterial({map:tex,side:T.DoubleSide,alphaTest:.32})
 const geo=new T.PlaneGeometry(1,1,2,1)
 const p=geo.attributes.position,n=geo.attributes.normal
 for(let j=0;j<p.count;j++){
  p.setZ(j,p.getX(j)**2*.54)
  n.setXYZ(j,0,.8,.6)
 }
 return {geo,mat}
}
export function landscape210(scene,onWater,arrival=false){
 const groups=[],solid=new T.MeshStandardMaterial({roughness:.67,metalness:.12})
 const glow=new T.MeshBasicMaterial({toneMapped:false}),box=new T.BoxGeometry(),flowers=flowerBed()
 const o=new T.Object3D(),color=new T.Color()
 let seed=713
 function rand(){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}
 function site(name,x,z,range,build){
  const g=new T.Group(),batches=[[],[],[]]
  g.name=name;g.position.set((x-825)*unit,0,(z-760.5)*unit);g.scale.setScalar(unit)
  function add(i){return (u,h,v,w,t,d,c,yaw=0,rz=0)=>batches[i].push([u,h,v,w,t,d,c,yaw,rz])}
  build(add(0),add(1),add(2),g)
  batches.forEach((list,i)=>{
   if(!list.length)return
   const m=new T.InstancedMesh(i===2?flowers.geo:box,i===2?flowers.mat:i===1?glow:solid,list.length)
   list.forEach(([u,h,v,w,t,d,c,yaw,rz],j)=>{
    o.position.set(u,h,v);o.rotation.set(0,yaw,rz,'YXZ');o.scale.set(w,t,d);o.updateMatrix()
    m.setMatrixAt(j,o.matrix);m.setColorAt(j,color.setHex(c))
   })
   if(i===2)m.name='季节花境'
   m.receiveShadow=i!==1;m.computeBoundingSphere();g.add(m)
  })
  groups.push({g,x,z,range});scene.add(g)
 }
 // Stadium. The existing shell is an ellipse, with two different radii at
 // the western entrance. Sample tangent and elevation together for every strip.
 site('体育中心 · 西门幕墙与檐口',1435,1011,182,(bar,light)=>{
  const metal=0x1c2b36
  // 112 spans. Heights fit the baked glTF rim samples in terrain coordinates.
  for(let i=-28;i<28;i++){
   const a=(i+.5)*Math.PI/56,c=Math.cos(a),s=Math.sin(a)
   function strip(rx,rz,h,dh,col){
    const du=rx*s,dv=rz*c,len=Math.hypot(du,dv)
    light(-rx*c,h,rz*s,Math.hypot(len,dh)*.0565,.158,.115,col,Math.atan2(-dv,du),Math.atan2(dh,len))
   }
   strip(62.56,75.88,20.49+1.133*c-3.94*s,-1.133*s-3.94*c,0xffbc65)
   if(Math.abs(a)>.26)strip(60.36,73.22,10.19-1.912*c-1.611*s,1.912*s-1.611*c,0xff6242)
  }
  // Pair each door leaf with upper transom, dark frame, handle and safety line.
  for(let i=-7;i<7;i++){
   const z=(i+.5)*1.78
   bar(-65.8,5.36,z,.1,3.61,1.74,i%3?0x183749:0x284756)
   bar(-65.8,8.18,z,.1,1.84,1.74,i%3?0x3d5a6a:0x476475)
   bar(-65.88,6.31,z-.89,.13,5.59,.094,metal)
   bar(-65.92,4.96,z,.07,.065,1.63,0x96b6ba)
   bar(-66.02,4.86,z+(i%2===0?.68:-.68),.11,1.11,.07,0xc0c5bc)
   light(-67.85,9.04,z,.29,.055,.29,0xffe0ad)
  }
  for(const h of [3.59,7.18,9.12])bar(-65.95,h,0,.13,.14,25,metal)
  bar(-67.42,9.23,0,3.3,.29,26.2,0xb9c1c5)
  light(-69.09,9.22,0,.06,.071,26,0xffc37e)
 })
 function cluster(blob,x,h,z,r){
  const turn=rand()*Math.PI
  for(let j=0;j<3;j++){
   const a=turn+j*Math.PI/3
   blob(x,h+.08*r,z,r*2.35,r*(1.12+.32*rand()),r,0xffffff,a,.08*(rand()-.5))
  }
 }
 site('南门 · 石材压顶与花境',945,1405,118,(bar,light,blob)=>{
  for(const sign of [-1,1]){
   const x=sign*16.8
   bar(x,.99,12,14,.24,.78,0x7d6760)
   for(let i=-11;i<=11;i++)cluster(blob,x+i*.6,1.23,12+.09*rand(),.53+rand()*.18)
   for(let i=0;i<7;i++){
    const u=sign*(11.4+i*1.88)
    light(u,.78,12.49,1.76,.038,.05,0xffcd81)
   }
   for(let j=0;j<25;j++){
    const u=sign*(10.65+rand()*1.7),w=17+j*1.02
    if((!arrival||w>36)&&clear(945+u,1405+w,.76))cluster(blob,u,.38,w,.77+rand()*.22)
   }
   for(let j=0;j<4;j++){
    const u=sign*(10.65+j*2.3)
    bar(u,18.12,4.64,.18,.36,.47,0x785237)
    light(u,17.98,4.85,.16,.12,.14,0xffda91)
   }
  }
 })
 site('圆形广场 · 弧形花境',958,1143,118,(bar,light,blob)=>{
  for(let i=0;i<192;i++){
   const a=(i+.5)*Math.PI/96,x=Math.cos(a),z=Math.sin(a)
   if(Math.abs(x)<.34||Math.abs(z)<.25)continue
   const r=29.1+rand()*.88
   if(!clear(958+x*r,1143+z*r,.95))continue
   cluster(blob,x*r,(arrival?1.37:1.82)+rand()*.18,z*r,.89)
   if(i%3===0)light(x*27.5,.53,z*27.5,1.56,.054,.105,0xffd688,Math.PI/2-a)
  }
 })
 let water
 site('学术中心 · 水庭',960,980,122,(bar,light,blob,g)=>{
  const plane=new T.PlaneGeometry(22.94,46.94)
  const mat=new T.ShaderMaterial({
   uniforms:{phase:{value:0},evening:{value:0},twilight:{value:0}},
   vertexShader:`varying vec3 world;
    void main(){vec4 p=modelMatrix*vec4(position,1.);world=p.xyz;gl_Position=projectionMatrix*viewMatrix*p;}`,
   fragmentShader:`uniform float phase,evening,twilight;varying vec3 world;
    #ifdef POOL_CAMERA
    uniform sampler2D mirror311;
    uniform mat4 project311;
    uniform float gain311;
    #endif
    float noiseCell(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}
    // Intersect a perturbed reflection ray with the south elevation. The grid
    // is the same 30 x 6 set of window bays used by the academic centre.
    vec3 elevation(vec2 hit,vec3 sky){
      float dx=hit.x-968.,y=hit.y;
      vec2 uv=vec2((dx+48.)/3.2,(y-15.05)/3.4);
      vec2 edge=abs(fract(uv)-.5);
      float filterWidth=clamp(length(fwidth(uv))*.29,.012,.22);
      float frame=smoothstep(.424-filterWidth,.45+filterWidth,max(edge.x,edge.y));
      float seed=noiseCell(floor(uv));
      vec3 stone=mix(vec3(.39,.30,.221),vec3(.09,.058,.037),evening);
      vec3 reflection=stone;
      float facing=smoothstep(.04,.45,abs(dx)/56.);
      if(abs(dx)>57.||y>46.5||y<0.)return sky;
      stone*=.77+.11*cos(dx*1.35)+.12*sin(y*1.95);
      if(y>15.05&&y<35.5&&abs(dx)<48.){
       vec3 dark=vec3(.024,.058,.087);
       vec3 glass=mix(dark,sky,.18+.21*seed);
       glass=mix(glass,vec3(.92,.56,.236)*(.34+.6*seed),step(.43,seed)*evening);
       reflection=mix(glass,stone,frame);
      }else if(y<12.5&&abs(dx)<22.){
       float bars=smoothstep(.42,.49,abs(fract(dx/3.2)-.5));
       reflection=mix(mix(vec3(.039,.112,.14),vec3(.83,.43,.13),evening),vec3(.072,.069,.052),bars);
      }else if(y<14.8){
       float slit=smoothstep(.38,.47,abs(fract(dx/6.)-.5));
       float bay=step(8.7,y)*step(y,10.3)*step(.28,abs(fract(dx/6.)-.5));
       reflection=mix(stone*vec3(.82,.66,.54),vec3(.04,.079,.095),.28*slit+.68*bay);
       reflection+=vec3(.36,.15,.042)*evening*pow(.5+.5*cos(dx*1.047),4.);
      }
      return mix(reflection,sky,.15+.17*facing);
    }
    void main(){
      vec2 q=world.xz;
      float r1=sin(q.y*8.6+cos(q.x*2.7-phase*.45)+phase);
      float r2=cos(dot(q,vec2(4.3,17.1))-phase*.86+sin(q.y*2.3+phase));
      float r3=sin(dot(q,vec2(14.5,-24.4))+phase*1.3);
      vec3 view=normalize(cameraPosition-world);
      vec3 n=normalize(vec3(.005*r1+.009*r3,1.,.006*r2+.011*r1+.002*r3));
      vec3 ray=reflect(-view,n);
      float f=pow(1.-clamp(dot(view,n),0.,1.),3.8);
      vec3 g=world/${unit.toFixed(8)}+vec3(825.,0.,760.5);
      vec3 sky=mix(vec3(.41,.648,.86),vec3(.017,.048,.105),evening);
      sky=mix(sky,vec3(.88,.365,.162),twilight*.79);
      vec3 hit=g+ray*((905.-g.z)/min(-.04,ray.z));
      hit.x+=r1*1.96+r2*1.14+r3*.75;
      hit.y+=r1*.84+r2*.52;
      vec3 scene=elevation(hit.xy,sky);
      vec3 refl=mix(sky,scene,smoothstep(.045,.15,-ray.z));
      #ifdef POOL_CAMERA
      if(gain311>0.){
       vec4 proj=project311*vec4(world,1.);
       vec2 uv=proj.xy/proj.w*.5+.5;
       uv+=vec2(.0014*r1+.00065*r2,.0023*r3+.0015*r1);
       vec2 margin=min(uv,1.-uv);
       float valid=smoothstep(.0,.03,min(margin.x,margin.y));
       refl=mix(refl,texture2D(mirror311,uv).rgb,gain311*valid);
      }
      #endif
      vec3 bottom=mix(vec3(.012,.139,.148),vec3(.004,.016,.034),evening);
      float rim=min(11.47-abs(g.x-960.),23.47-abs(g.z-980.));
      vec3 col=mix(bottom,refl,.19+.53*f+.083*r1+.043*r2);
      col*=.67+.33*smoothstep(.02,1.3,rim);
      col+=vec3(.08,.15,.16)*pow(max(0.,r1*.45+r2*.39+r3*.16),6.);
      col+=evening*vec3(1.,.55,.18)*exp(-max(0.,rim)*1.36)*(.45+.34*r1);
      gl_FragColor=vec4(col,1.);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }`
  })
  water=new T.Mesh(plane,mat);water.rotation.x=-Math.PI/2;water.position.y=.308;g.add(water);onWater?.(water)
  for(const s of [-1,1]){
   for(let i=-5;i<=5;i++)light(s*11.49,.392,i*4.24,.067,.046,3.99,0xffdfa4)
  }
 })
 const quiet=matchMedia('(prefers-reduced-motion:reduce)')
 let lastGain=-1
 return function update(x,z,level,now){
  const mode=document.documentElement.dataset.light
  const snow=document.documentElement.dataset.season==='snow'
  const gain=mode==='night'?1:mode==='sunset'?.48:mode==='dawn'?.2:0
  if(gain!==lastGain){
   glow.color.setScalar(.3+gain*1.68)
   water.material.uniforms.evening.value=gain
   water.material.uniforms.twilight.value=mode==='sunset'?1:mode==='dawn'?.48:0
   lastGain=gain
  }
  for(const {g,x:u,z:v,range} of groups){
   g.visible=(x-u)**2+(z-v)**2<(range+level*47)**2
   if(g.visible)for(const m of g.children)if(m.name==='季节花境')m.visible=!snow
  }
  if(water.parent.visible&&!quiet.matches)water.material.uniforms.phase.value=now*.00085
 }
}
