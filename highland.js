import {unit} from './terrain.js'
import * as T from './vendor/three.module.js'
const seasons=['plateau','green','snow','spring']
export function highland(scene,model,renderer,args,invalidate){
 const panel=document.querySelector('#qualityMenu')
 const field=document.createElement('div')
 field.className='season'
 field.innerHTML='<strong>校园季节</strong>'
 panel.append(field)
 let current=args.get('season')
 if(!seasons.includes(current))try{current=sessionStorage.getItem('qh-season')}catch{}
 const level={value:Math.max(0,seasons.indexOf(current))}
 const cache=new Map()
 // Apply the same material changes to both the initial mesh and streamed foliage.
 function dress(o){
  if(!o.isMesh)return
  const mixed=/秋景前庭|秋杨林/.test(o.name),leaf=mixed||o.name.startsWith('树阵_'),ground=!!o.material.map,roof=/^p\d\d_/.test(o.name)
  if(!leaf&&!ground&&!roof)return
  const original=o.material,tag=mixed?'grove':leaf?'tree':ground?'turf':'roof',key=tag+original.uuid
  if(!cache.has(key)){
   const mat=original.clone()
   mat.customProgramCacheKey=()=>tag+'20'+original.customProgramCacheKey()
   mat.onBeforeCompile=(s,r)=>{
    original.onBeforeCompile(s,r)
    s.uniforms.seasonMode=level
    const code=leaf?`
     vec3 tone=diffuseColor.rgb;
     float lightness=dot(tone,vec3(.39,.53,.08));
     if(seasonMode>.5&&lightness>.041${mixed?'&&tone.b<.09&&(tone.g>tone.r||tone.g>tone.b*2.7)':''}){
      vec3 summer=vec3(.013,.052,.016)+vec3(.49,1.05,.32)*lightness;
      vec3 pine=vec3(.025,.083,.109)+lightness*vec3(.26,.39,.45);
      float frost=smoothstep(-.08,.64,upness+.19*lightness);
      diffuseColor.rgb=seasonMode>2.5?mix(summer,vec3(.19,.31,.095),.25):seasonMode<1.5?summer:mix(pine,vec3(.785,.89,.97),frost);
     }`:ground?`
     vec3 tone=diffuseColor.rgb;
     float turf=smoothstep(.02,.115,tone.g-tone.b)*smoothstep(-.12,.02,tone.g-tone.r);
     // Central garden and flag terrace.
     vec2 grid51=groundPos.xz/${unit.toFixed(8)}+vec2(825.,760.5);
     float grass51=(1.-smoothstep(16.,19.,abs(grid51.x-945.)))*smoothstep(1294.,1300.,grid51.y)*(1.-smoothstep(1394.,1400.,grid51.y));
     grass51+=smoothstep(1190.,1196.,grid51.y)*(1.-smoothstep(1240.,1248.,grid51.y))*(1.-smoothstep(19.,23.,abs(grid51.x-958.)));
     if(seasonMode<1.5||seasonMode>2.5){
      float rows51=.96+.04*cos(grid51.y*1.35);
      float grain51=grain39(floor(groundPos.xz*36.));
      vec3 meadow51=tone*vec3(.69,1.14,.55)*rows51*(.9+.2*grain51);
      diffuseColor.rgb=mix(tone,meadow51,grass51*turf);
      tone=diffuseColor.rgb;
     }
     if(seasonMode>1.5&&seasonMode<2.5){
      float scatter=.5+.5*sin(vMapUv.x*610.)*sin(vMapUv.y*481.);
      diffuseColor.rgb=mix(tone,vec3(.79,.88,.95),mix(.21,.82+.14*scatter,turf));
     }else if(seasonMode>.5)diffuseColor.rgb=mix(tone,tone*vec3(.54,1.38,.96),.87*turf);`:`
     if(seasonMode>1.5&&seasonMode<2.5&&upness>.68)diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.84,.9,.95),.83);
    `
    s.vertexShader='varying float upness;\n'+s.vertexShader.replace('#include <beginnormal_vertex>','#include <beginnormal_vertex>\n upness=normalize(mat3(modelMatrix)*objectNormal).y;')
    s.fragmentShader='varying float upness;uniform float seasonMode;\n'+s.fragmentShader.replace('#include <color_fragment>','#include <color_fragment>\n{'+code+'}')
   }
   cache.set(key,mat)
  }
  o.material=cache.get(key)
 }
 model.traverse(dress)
 // A bounded ring of footprints is local to this visit.
 const prints=new T.InstancedMesh(new T.CircleGeometry(1,10).rotateX(-Math.PI/2),new T.MeshBasicMaterial({color:0x335778,transparent:true,opacity:.32,depthWrite:false}),38)
 prints.frustumCulled=false;prints.count=0;scene.add(prints)
 let index=0,px=0,pz=0
 const point=new T.Object3D()
 function trail(pos,facing,walk){
  const gap=Math.hypot(pos.x-px,pos.z-pz)
  if(gap>3)prints.count=index=0
  if(!walk||level.value!==2||gap>3){px=pos.x;pz=pos.z;return}
  if(gap<.52)return
  const off=index%2?.103:-.103
  point.position.set(pos.x+off*Math.cos(facing)-.18*Math.sin(facing),pos.y+.025,pos.z+off*Math.sin(facing)+.18*Math.cos(facing))
  point.scale.set(.066,1,.141);point.rotation.y=-facing;point.updateMatrix()
  prints.setMatrixAt(index,point.matrix)
  prints.count=Math.min(38,prints.count+1)
  prints.instanceMatrix.needsUpdate=true
  index=(index+1)%38;px=pos.x;pz=pos.z
 }
 function apply(i,explicit){
  level.value=i
  const name=seasons[i],html=document.documentElement
  html.dataset.season=name;prints.visible=i===2
  if(explicit&&args.get('season')!==name){
   const url=new URL(location.href)
   url.searchParams.set('season',name);args.set('season',name)
   history.replaceState(null,'',url)
  }
  if(i!==2)prints.count=index=0
  try{sessionStorage.setItem('qh-season',name)}catch{}
  for(const [j,b] of buttons.entries())b.setAttribute('aria-pressed',String(i===j))
  const snow=document.getElementById('snow')
  if(explicit&&snow.getAttribute('aria-pressed')!==String(i===2))snow.click()
  renderer.shadowMap.needsUpdate=true;invalidate()
 }
 const buttons=['金秋','盛夏','冬雪','春芽'].map((name,i)=>{
  const b=document.createElement('button');b.textContent=name;b.dataset.season=seasons[i]
  b.onclick=()=>apply(i,true);field.append(b);return b
 })
 apply(level.value,args.has('season')||level.value===2)
 return {dress,trail,level}
}
