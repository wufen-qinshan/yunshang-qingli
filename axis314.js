import * as T from './vendor/three.module.js'
import {unit} from './terrain.js'
import {poolMirror311} from './poolMirror311.js'

// The V10 export joins the static flag and tall angular flower heads into
// larger meshes. Keep the pole, terrace, circular paving and seat walls.
export function trimAxis314(mesh){
 const flag=mesh.name.includes('国旗台'),ring=mesh.name.startsWith('p33_')
 if(!flag&&!ring)return
 const g=mesh.geometry,p=g.attributes.position,index=g.index
 if(!index)return
 const keep=[]
 for(let i=0;i<index.count;i+=3){
  const a=index.getX(i),b=index.getX(i+1),c=index.getX(i+2)
  const x=(p.getX(a)+p.getX(b)+p.getX(c))/(3*unit)+825
  const y=(p.getZ(a)+p.getZ(b)+p.getZ(c))/(3*unit)+760.5
  const h=(p.getY(a)+p.getY(b)+p.getY(c))/(3*unit)
  if(flag&&x>949.22&&x<954&&h>16&&Math.abs(y-1257)<.2)continue
  if(ring&&Math.abs(Math.hypot(x-958,y-1143)-29.5)<2.1&&h>.65)continue
  keep.push(a,b,c)
 }
 g.setIndex(keep)
}

// Keep young trees on the inner verges, clear of both flanking paths.
export const saplings314=[]
for(const sign of [-1,1])for(let j=0;j<7;j++){
 const x=946+sign*18.25,z=1300.5+12.7*j
 saplings314.push([x,z,7.45+1.3*Math.sin(j*4+sign),.74+.06*Math.cos(j*2)])
}

function lawn314(group){
 const season={value:0},wet={value:0}
 const mat=new T.MeshStandardMaterial({roughness:.91})
 mat.customProgramCacheKey=()=> 'axis-lawn314'
 mat.onBeforeCompile=s=>{
  s.uniforms.growth=season;s.uniforms.damp314=wet
  s.vertexShader='varying vec2 local314;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n local314=position.xy;')
  s.fragmentShader=`varying vec2 local314;
  uniform float growth,damp314;
  float rand314(vec2 p){
   vec3 q=fract(vec3(p.xyx)*.1031);
   q+=dot(q,q.yzx+33.33);
   return fract((q.x+q.y)*q.z);
  }
  float n314(vec2 p){
   vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
   return mix(mix(rand314(i),rand314(i+vec2(1,0)),f.x),mix(rand314(i+vec2(0,1)),rand314(i+1.),f.x),f.y);
  }
  `+s.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
   vec2 p=local314;
   float w=abs(p.x);
   float snow=1.-step(.5,abs(growth-2.));
   float rain=damp314;
   float field=n314(p*.19);
   float fine=1.-smoothstep(.025,.18,length(fwidth(p)));
   float grain=(rand314(floor(p*vec2(42.,15.)))-.5)*fine;
   vec2 grid=p/vec2(1.6,.8);
   vec2 aa=max(vec2(.002),fwidth(grid));
   vec2 edge=abs(fract(grid+.5)-.5);
   float cut=1.-min(smoothstep(.006-aa.x*.5,.006+aa.x*.65,edge.x),smoothstep(.009-aa.y*.5,.009+aa.y*.65,edge.y));
   vec3 stone=vec3(.62,.605,.569)*(.91+.133*rand314(floor(grid))+.06*grain-.26*cut*(1.-smoothstep(.05,.23,length(aa))));
   stone*=1.-.32*rain;
   float stripe=.5+.5*sin(p.y*1.74+.22*field);
   float blades=n314(p*vec2(6.,2.));
   vec3 grass=mix(vec3(.038,.092,.016),vec3(.136,.248,.042),field);
   if(growth<.5)grass=mix(grass,vec3(.28,.211,.067),.43);
   grass*=.83+.13*stripe+.24*blades+.37*grain-.18*rain;
   float curb=max(w-19.84,abs(p.y)-42.65);
   vec3 col=mix(grass,stone,smoothstep(-.05,.05,curb));
   col=mix(col,vec3(.41,.382,.321),1.-smoothstep(.085,.14,abs(curb)));
   float pits=length(vec2(w-18.25,mod(p.y+6.35,12.7)-6.35));
   col=mix(col,vec3(.097,.052,.023),1.-smoothstep(.95,1.07,pits));
   col=mix(col,vec3(.8,.86,.92),snow*(.79-.22*field));
   col*=1.-.39*exp(-pits*pits*.31)-.27*exp(-abs(w-16.43)*1.54)*(1.-smoothstep(40.,42.,abs(p.y)));
   diffuseColor.rgb=col;
  `)
 }
 const mesh=new T.Mesh(new T.PlaneGeometry(54,91),mat)
 mesh.rotation.x=-Math.PI/2
 mesh.position.set(946,.047,1338.6);mesh.receiveShadow=true;group.add(mesh)
 return (value,rain)=>{season.value=value;wet.value=rain}
}

function flag314(group){
 const c=document.createElement('canvas');c.width=768;c.height=512
 const g=c.getContext('2d')
 g.scale(c.width/30,c.height/20)
 g.fillStyle='#dd1924';g.fillRect(0,0,30,20)
 g.fillStyle='#ffde32'
 for(const [x,y,r] of [[5,5,3],[10,2,1],[12,4,1],[12,7,1],[10,9,1]]){
  g.beginPath()
  for(let j=0;j<10;j++){
   const a=(r===3?-Math.PI/2:Math.atan2(5-y,5-x))+j*Math.PI/5,d=j%2?r*.382:r
   g.lineTo(x+d*Math.cos(a),y+d*Math.sin(a))
  }
  g.closePath();g.fill()
 }
 const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace
 const geo=new T.PlaneGeometry(4.5,3,28,10).translate(2.25,-1.5,0)
 const cloth=new T.Mesh(geo,new T.MeshStandardMaterial({map,side:T.DoubleSide,roughness:.79}))
 cloth.position.set(949.11,19.55,1257);group.add(cloth)
 const p=geo.attributes.position,uv=geo.attributes.uv
 let then=-1
 return time=>{
  if(then>=0&&Math.abs(time-then)<.043)return
  then=time
  for(let i=0;i<p.count;i++){
   const u=uv.getX(i),v=uv.getY(i),wave=u*8.3-time*4.1+v*.74
   p.setXYZ(i,u*(4.25+.085*Math.sin(wave)),3*v-3-.26*u*u+.073*u*Math.sin(wave+1.6),u*(.57*Math.sin(wave)+.13*Math.sin(2.2*wave-v)))
  }
  p.needsUpdate=true;geo.computeVertexNormals()
 }
}

export function axis314(scene){
 const sections=[]
 const shape=new T.BoxGeometry(),stem=new T.CylinderGeometry(.5,.53,1,6)
 const shrub=new T.IcosahedronGeometry(.5,1)
 const material=new T.MeshStandardMaterial({roughness:.82})
 const green=new T.MeshLambertMaterial(),o=new T.Object3D(),col=new T.Color()
 let seed=3749
 const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
 function sector(y,reach,build){
  const group=new T.Group(),batches=new Map()
  group.position.set(-825*unit,0,-760.5*unit)
  group.scale.setScalar(unit)
  function add(geo,x,h,z,w,b,d,c,ry=0,rz=0){
   if(!batches.has(geo))batches.set(geo,[])
   batches.get(geo).push([x,h,z,w,b,d,c,ry,rz])
  }
  build(group,add)
  for(const [geo,list] of batches){
   const mesh=new T.InstancedMesh(geo,geo===shrub?green:material,list.length)
   list.forEach(([x,h,z,w,b,d,c,ry,rz],i)=>{
    o.position.set(x,h,z);o.rotation.set(0,ry,rz,'YXZ');o.scale.set(w,b,d);o.updateMatrix()
    mesh.setMatrixAt(i,o.matrix);mesh.setColorAt(i,col.setHex(c))
   })
   mesh.receiveShadow=true;mesh.castShadow=geo!==shrub;group.add(mesh)
  }
  sections.push({group,y,reach});scene.add(group);return group
 }
 let lawn,flag
 sector(1338,193,(group,add)=>{
  lawn=lawn314(group);flag=flag314(group)
  for(const [x,z] of saplings314){
   for(let k=0;k<3;k++){
    const a=k*Math.PI*2/3+.28
    add(stem,x+.53*Math.cos(a),1.04,z-.53*Math.sin(a),.086,2.48,.086,0x8a7155,a,.455)
   }
   for(let j=0;j<3;j++)add(stem,x,1.93+j*.12,z,.38,.083,.38,0x2b674d)
  }
  for(const s of [-1,1]){
   for(let j=0;j<107;j++){
    const z=1298+j*.76,x=946+16.4*s
    add(shrub,x+rand()*.18,.337,z,1.23,.59+rand()*.31,1.35,[0x586c33,0x4d6125,0x50632e,0x60763d][j%4],rand())
   }
   for(let j=0;j<9;j++){
    const x=946+s*10.7,z=1302+9*j
    add(stem,x,.311,z,.039,.59,.039,0x2a3d32)
    add(stem,x,.62,z,.107,.07,.107,0x313931)
   }
  }
 })
 sector(1143,145,(_,add)=>{
  for(let k=0;k<4;k++){
   const span=Math.PI/2-.58
   for(let j=0;j<52;j++){
    const a=k*Math.PI/2+.29+(j+.5)*span/52,c=Math.cos(a),s=Math.sin(a)
    add(shape,958+29.52*c,.625,1143+29.52*s,.59,.096,2.74,0x493d2a,-a-Math.PI/2)
    for(let i=0;i<2;i++){
     const r=28.86+i*1.27+rand()*.24
     add(shrub,958+c*r,.92,1143+s*r,1.67,.88+.47*rand(),1.57,[0x415628,0x667431,0x758339][j%3],a)
    }
   }
  }
 })
 sector(910,249,(_,add)=>{
  // Recessed bronze window linings and pale capstones on the east/west returns.
  for(let i=0;i<30;i++){
   const x=968+(i-14.5)*3.2
   for(let j=0;j<6;j++){
    const h=15.17+j*3.4
    add(shape,x,h+.29,905.87,2.96,.11,.84,0xbba17c)
    add(shape,x,h+3.08,905.75,2.94,.124,.74,0x66513d)
    add(shape,x-.03,h+1.68,905.29,.06,2.66,.18,0x2d393e)
    if(rand()<.41)add(shape,x,h+2.77,905.14,2.75,.36+rand()*.66,.06,0x655e56)
   }
  }
  for(const s of [-1,1]){
   for(let j=0;j<15;j++){
    const z=913.49+j*.72,h=3.288-.21*j
    add(shape,968+21*s,h+.016,z,3.2,.036,.72,j===0||j===14?0xd5ad57:0xb3a897)
   }
  }
 })
 const focus=new T.Vector3()
 let mirror,lastReflection=-Infinity
 const calm=matchMedia('(prefers-reduced-motion:reduce)')
 return {
  water(mesh){mirror=poolMirror311(mesh)},
  release(){mirror?.release();lastReflection=-Infinity},
  frame(x,y,level,now,season,renderer,cam){
   const root=document.documentElement
   for(const s of sections)s.group.visible=Math.abs(y-s.y)<s.reach&&Math.abs(x-953)<s.reach
   const wet=['rain','after'].includes(root.dataset.weather)
   lawn(season,wet?1:0)
   green.color.setHex(season===2?0xb7bbaf:season===0?0xf2cc89:0xffffff)
   if(sections[0].group.visible)flag(!level||calm.matches||root.classList.contains('quiet27')?0:now*.001)
   const near=level>0&&innerWidth>=720&&Math.abs(x-960)<39&&y>977&&y<1049
   if(!near){
    if(lastReflection!==-Infinity)this.release()
   }else if(now-lastReflection>(level===2?65:120)){
    cam.getWorldDirection(focus).multiplyScalar(130).add(cam.position)
    mirror.update(renderer,scene,cam,focus);lastReflection=now
   }
  }
 }
}
