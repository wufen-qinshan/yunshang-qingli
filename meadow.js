import * as T from './vendor/three.module.js'
import {understory,maskPromenades} from './verge308.js'
import {maskRoads} from './clearance63.js'
import {mergeGeometries} from './vendor/utils/BufferGeometryUtils.js'
import {unit,elevation} from './terrain.js'

// A small, recycled patch follows the camera. Read the authored atlas once.
export function meadow(scene,texture,arrival=false){
 const canvas=document.createElement('canvas')
 canvas.width=1650;canvas.height=1521
 const g=canvas.getContext('2d')
 g.drawImage(texture.image,0,0,1650,1521)
 // Remove the walkable network before sampling turf, including paths modeled above the atlas.
 maskRoads(g);maskPromenades(g)
 if(arrival){g.clearRect(835,1404,220,38);g.clearRect(918,1292,56,94)}
 const pixels=g.getImageData(0,0,1650,1521).data
 const geo=new T.BufferGeometry()
 const blades=[],tones=[]
 // Split each blade at a bend instead of a single triangular tuft.
 for(let j=0;j<8;j++){
  const a=j*2.39996,u=Math.sin(a),v=Math.cos(a),r=.045+j*.013
  const height=.091+.105*Math.abs(Math.sin(j*3.94))
  const point=(k,w)=>[u*r*(1+k*k*.87)+v*w,k*height,v*r*(1+k*k*.87)-u*w]
  const l=point(0,-.013),b=point(0,.013),c=point(.57,-.009),d=point(.57,.009),e=point(1,0)
  blades.push(...l,...b,...c,...c,...b,...d,...c,...d,...e)
  for(const k of [.43,.43,.89,.89,.43,.89,.89,.89,1.42])tones.push(k,k,k*.87)
 }
 geo.setAttribute('color',new T.Float32BufferAttribute(tones,3))
 geo.setAttribute('position',new T.Float32BufferAttribute(blades,3))
 geo.computeVertexNormals()
 const mesh=new T.InstancedMesh(geo,new T.MeshLambertMaterial({side:T.DoubleSide,vertexColors:true}),4608)
 mesh.receiveShadow=true;mesh.frustumCulled=false;mesh.count=0;scene.add(mesh)
 // The nearest recycled patch edge is 21 grid units away. Fade geometry
 // before it is replaced, keeping stems and flower heads at the same height.
 const wind={value:0},storm={value:0},focus={value:new T.Vector2()}
 const borders=understory(scene,wind,focus),calm=matchMedia('(prefers-reduced-motion: reduce)')
 function sway(s){
  s.uniforms.storm312=storm
  s.uniforms.grassWind=wind
  s.uniforms.grassFocus=focus
  s.vertexShader='uniform float grassWind,storm312;uniform vec2 grassFocus;\n'+s.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
   vec2 root=instanceMatrix[3].xz;
   float fade=1.-smoothstep(8.,15.6,distance(root,grassFocus));
   float gust=.14*sin(grassWind+dot(root,vec2(.58,.36)))+.072*sin(grassWind*1.52-root.y*.84);
   if(storm312>0.){
    vec2 dir=vec2(.89,.46);
    float pulse=.48+.24*sin(grassWind*1.68-dot(root,dir)*.32);
    vec2 localWind=vec2(dot(normalize(instanceMatrix[0].xz),dir),dot(normalize(instanceMatrix[2].xz),dir));
    float h=position.y;
    #ifdef MEADOW_FLOWER
     h+=instanceMatrix[3].y/length(instanceMatrix[1].xyz);
    #endif
    transformed.xz+=localWind*h*pulse;
    transformed.y-=h*pulse*.2;
   }
   transformed*=fade;
   transformed.x+=gust*transformed.y;
   #ifdef MEADOW_FLOWER
    float stem=instanceMatrix[3].y/length(instanceMatrix[1].xyz);
    transformed.y-=stem*(1.-fade);
    transformed.x+=gust*stem*fade*1.2;
   #endif`)
 }
 mesh.material.onBeforeCompile=sway
 const petals=[]
 for(let i=0;i<6;i++)petals.push(new T.OctahedronGeometry(.041).scale(.56,.32,1).rotateX(-.29).translate(0,.012,.041).rotateY(i*Math.PI/3))
 petals.push(new T.OctahedronGeometry(.033))
 const flowers=new T.InstancedMesh(mergeGeometries(petals),new T.MeshLambertMaterial({side:T.DoubleSide}),1050)
 flowers.material.defines={MEADOW_FLOWER:1}
 flowers.material.onBeforeCompile=sway
 flowers.frustumCulled=false;flowers.count=0;scene.add(flowers)
 const o=new T.Object3D(),color=new T.Color()
 let last=''
 return (x,y,low,season,now)=>{
  low=low||season===2
  focus.value.set((x-825)*unit,(y-760.5)*unit)
  const still=calm.matches||document.documentElement.classList.contains('quiet27')
  if(!still)wind.value=now*.0018
  storm.value=Number(!still&&document.documentElement.dataset.weather==='rain')
  borders(x,y,low,season)
  flowers.visible=!low
  mesh.visible=!low
  if(low)return
  const quality=Number(document.documentElement.dataset.quality??1)
  const cx=Math.round(x/7),cy=Math.round(y/7),key=cx+':'+cy+':'+season+':'+quality
  if(key===last)return
  last=key;mesh.count=flowers.count=0
  for(let i=cx-3;i<=cx+3;i++)for(let j=cy-3;j<=cy+3;j++){
   let seed=(i*7717+j*7919)>>>0
   const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
   for(let t=0;t<(quality<2?44:94);t++){
    const a=(i+rand()-.5)*7,b=(j+rand()-.5)*7,k=4*(Math.floor(b)*1650+Math.floor(a))
    if(Math.abs(a-945)<6.29&&b>1415&&b<1462)continue
    const r=pixels[k],v=pixels[k+1],w=pixels[k+2]
    if(elevation(a,b)>.05||!(r>57&&r<179&&v>w+32&&v>r-19&&v<r+28))continue
    if((b>1200&&Math.abs(a-1457)<73)||(b<490&&Math.abs(a-530)<73))continue
    o.position.set((a-825)*unit,.007,(b-760.5)*unit)
    const patch=Math.sin(.73*a+.41*b)+Math.sin(.94*b-.36*a)
    o.rotation.y=(seed>>>9)%45
    o.scale.setScalar((.54+((seed>>>7)%94)/100)*(1+.18*patch));o.updateMatrix()
    mesh.setMatrixAt(mesh.count,o.matrix)
    mesh.setColorAt(mesh.count++,color.setHex((season===3?[0x80a94a,0x9cb64b,0x6e9a53,0x71994b]:season===1?[0x598644,0x869e39,0x86b456,0x508550]:[0x6d792f,0x959349,0xc2a650,0x7a8733])[(seed>>>18)%4]))
    if(patch>.19&&((seed>>>24)&3)<(season===3?3:season===1?2:1)&&flowers.count<1050){
     o.position.y=.15*o.scale.y;o.scale.y*=1.2;o.updateMatrix()
     flowers.setMatrixAt(flowers.count,o.matrix)
     flowers.setColorAt(flowers.count++,color.setHex([0xffc72b,0xffed96,0xfffbfa,0xb7b2fd][(seed>>>4)%4]))
    }
   }
  }
  flowers.instanceMatrix.needsUpdate=true
  if(flowers.instanceColor)flowers.instanceColor.needsUpdate=true
  mesh.instanceMatrix.needsUpdate=true
  if(mesh.instanceColor)mesh.instanceColor.needsUpdate=true
 }
}
