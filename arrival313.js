import * as T from './vendor/three.module.js'
import {unit} from './terrain.js'

// South elevation based on gate150.jpg. Coordinates are in the V5 grid.
// Preserve the original collision-free centreline and the stonework under
// the later ornamental meshes, including when architecture streams in late.
export function reviseGate313(mesh){
 const name=mesh.name
 if(!name.includes('正南门'))return
 const facade=/接待侧窗|侧窗刀片/.test(name),garden=name.includes('迎宾灯')
 if(!facade&&!garden&&!name.includes('秋景前庭'))return
 const g=mesh.geometry,p=g.attributes.position,idx=g.index
 const keep=[]
 for(let i=0;i<(idx?.count??p.count);i+=3){
  const a=idx?idx.getX(i):i,b=idx?idx.getX(i+1):i+1,c=idx?idx.getX(i+2):i+2
  const x=Math.abs((p.getX(a)+p.getX(b)+p.getX(c))/(3*unit)-120)
  const z=(p.getZ(a)+p.getZ(b)+p.getZ(c))/(3*unit)-644.5
  if(facade?x>18:garden?z>12.99:z>5)continue
  keep.push(a,b,c)
 }
 g.setIndex(keep)
}

export function rise313(x,y){
 const edge=Math.min(109-Math.abs(x-945),y-1405,1441-y)
 return .08*T.MathUtils.smoothstep(edge,-.39,.28)
}

export function forecourt313(scene,terrain){
 const group=new T.Group(),parts=[]
 group.name='正南门 · 守卫室与前广场'
 group.position.set(120*unit,0,644.5*unit)
 group.scale.setScalar(unit)
 const stone=0xdac6b2,cap=0xf0dfca,metal=0x333b42,glass=0x425666
 const box=(x,y,z,w,h,d,c)=>parts.push([x,y,z,w,h,d,c])
 for(const s of [-1,1]){
  const u=82*s
  terrain.boxes.push([945+u-19,1398,945+u+19,1412])
  box(u,.56,0,38,1.12,14,stone)
  box(u,6.45,-.72,34,10.8,10.2,glass)
  for(const a of [-1,1]){
   const x=u+a*16.85
   box(x,7.6,0,4.4,15.2,14,stone)
   box(x,15.31,0,4.65,.38,14.25,cap)
   box(x,15.83,0,3,.7,11,stone)
   box(x,7.54,7.05,2.1,11.34,.15,0xc4ac94)
   for(let j=1;j<=8;j++)box(x,j*1.62,7.15,3.98,.038,.065,0x9b897b)
  }
  box(u,12.2,0,32,3.15,13.6,stone)
  box(u,13.87,0,31,.24,13.9,cap)
  box(u,10.51,0,30,.29,13.67,metal)
  for(let i=-6;i<=6;i++){
   box(u+i*2.34,5.8,4.49,.16,9.45,.21,metal)
   if(i<6)box(u+i*2.34+1.17,7.98,4.4,2.17,3.7,.1,i%3===0?0x738189:0x53656e)
  }
  box(u,6.14,4.48,29,.22,.23,metal)
  box(u,2.4,4.5,29,2.65,.32,stone)
  for(const j of [47,55,62]){
   box(j*s,1.86,0,.37,3.72,.43,metal)
   box(j*s,3.81,0,.48,.21,.56,cap)
  }
  // Retracted sliding panels. The open part of each side lane is traversable.
  for(let j=0;j<17;j++)box((55+j*.47)*s,1.47,0,.11,2.94,.17,metal)
  for(const h of [.25,2.87])box(58.76*s,h,0,7.73,.13,.26,metal)
  terrain.boxes.push([945+Math.min(s*55,s*63),1404.78,945+Math.max(s*55,s*63),1405.22])
  terrain.ellipses.push([945+47*s,1405,.24,.25])
  // Flush grilles along the edge of the carriageway.
  for(const dx of [8,29,51,75]){
   const x=dx*s
   box(x,.125,24.29,1.27,.024,.59,metal)
   for(let j=-5;j<=5;j++)box(x+j*.11,.144,24.29,.052,.017,.53,0x73777b)
  }
  for(let j=0;j<14;j++){
   const x=s*(6.17+j*2.83)
   box(x,.095,11.56,2.79,.1,.38,cap)
  }
 }
 const mesh=new T.InstancedMesh(new T.BoxGeometry(),new T.MeshStandardMaterial({roughness:.78}),parts.length)
 const tmp=new T.Object3D(),color=new T.Color()
 parts.forEach(([x,y,z,w,h,d,c],i)=>{
  tmp.position.set(x,y,z);tmp.scale.set(w,h,d);tmp.updateMatrix()
  mesh.setMatrixAt(i,tmp.matrix);mesh.setColorAt(i,color.setHex(c))
 })
 mesh.castShadow=mesh.receiveShadow=true;group.add(mesh)
 // Continuous surface. An inset apron with a curved nose separates the
 // carriageway from the stone island. Grain is evaluated in ground space.
 const clock={value:0},water={value:0},winter={value:0}
 const mat=new T.MeshStandardMaterial({roughness:.87})
 mat.customProgramCacheKey=()=> 'forecourt313'
 mat.onBeforeCompile=s=>{
  Object.assign(s.uniforms,{clock313:clock,rain313:water,winter313:winter})
  s.fragmentShader=`uniform float clock313,rain313,winter313;
  float hash313(vec2 v){
   vec3 p=fract(v.xyx*.1031);p+=dot(p,p.yzx+33.33);return fract((p.x+p.y)*p.z);
  }
  float noise313(vec2 p){
   vec2 i=floor(p),t=fract(p);t=t*t*(3.-2.*t);
   return mix(mix(hash313(i),hash313(i+vec2(1,0)),t.x),mix(hash313(i+vec2(0,1)),hash313(i+1.),t.x),t.y);
  }
  `+s.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
   vec2 p=v313;
   float dist=length(max(abs(p-vec2(0.,2.))-vec2(32.,4.),0.))-6.;

   float island=1.-smoothstep(-.085,.085,dist);
   float plaza=smoothstep(-.08,.08,p.y-24.8);
   float walk=max(island,plaza);
   vec2 grid=p/vec2(1.53,1.02);
   vec2 aa=max(vec2(.002),fwidth(grid));
   vec2 seam=1.-smoothstep(.004-aa*.45,.004+aa*.65,abs(fract(grid+.5)-.5));
   float joint=max(seam.x,seam.y)*(1.-smoothstep(.028,.18,length(aa)));
   float fleck=(hash313(floor(p*74.))-.5)*(1.-smoothstep(.006,.072,length(fwidth(p))));
   float variation313=noise313(p*.55)-.5;
   vec3 stone=vec3(.63,.597,.542)*(.92+.14*hash313(floor(grid))-.34*joint+.17*fleck+.062*variation313);
   float lane=abs(abs(p.y-18.3)-3.2);
   float track=1.-smoothstep(.15,.92,abs(lane-1.13)+.21*variation313);
   vec3 tar=vec3(.119,.124,.14)*(.93+.18*variation313+.073*(noise313(p*4.)-.5)+.57*fleck-.145*track);
   float rim=min(abs(dist),abs(p.y-24.8));
   vec3 surface=mix(tar,stone,walk);
   surface*=1.-.37*exp(-rim*4.5);
   float lid=abs(length(vec2(abs(p.x)-14.,p.y-18.1))-.405);
   surface=mix(surface,vec3(.067,.07,.076),1.-smoothstep(.031,.064,lid));
   float shade=length(max(abs(vec2(abs(p.x)-82.,p.y))-vec2(19.,7.),0.));
   surface*=1.-.41*exp(-shade*1.28);
   surface=mix(surface,vec3(.72,.674,.591),1.-smoothstep(.09,.16,rim));
   float pool=smoothstep(-.17,.26,variation313);
   float wet=rain313*(.43+.56*pool);
   float frost=winter313*(.54+.34*variation313);
   diffuseColor.rgb=mix(surface*(1.-wet*.47),vec3(.79,.86,.91),frost);
  `).replace('#include <roughnessmap_fragment>',`#include <roughnessmap_fragment>
    roughnessFactor=mix(roughnessFactor,.29,wet);`).replace('#include <emissivemap_fragment>',`#include <emissivemap_fragment>
    float f=1.-abs(dot(normal,normalize(vViewPosition)));
    totalEmissiveRadiance+=wet*vec3(.19,.26,.35)*f*f*clock313;
  `)
  s.vertexShader='varying vec2 v313;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n v313=vec2(position.x,-position.y+18.);')
  s.fragmentShader='varying vec2 v313;\n'+s.fragmentShader
 }
 const apron=new T.Mesh(new T.PlaneGeometry(218,36),mat)
 apron.rotation.x=-Math.PI/2;apron.position.set(0,.109,18)
 apron.receiveShadow=true;group.add(apron)
 scene.add(group)
 return (x,y,season)=>{
  group.visible=Math.abs(x-945)<310&&Math.abs(y-1405)<255
  const {weather,light}=document.documentElement.dataset
  clock.value=light==='night'?.09:light==='day'?1:.54
  water.value=weather==='rain'?1:weather==='after'?.76:0
  winter.value=season===2?1:0
 }
}
