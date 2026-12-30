import * as T from './vendor/three.module.js'

// A per-room light mask. Project low furniture towards the floor, then soften
// the footprints once at entry. No extra shadow pass is needed on each frame.
export function roomFinish(mat,records,half,end,type,period,dim,storm){
 const night=period==='night',sunset=period==='sunset'||period==='dawn'
 const mask=document.createElement('canvas')
 mask.width=mask.height=384
 const g=mask.getContext('2d'),sx=192/half,sz=192/end
 g.fillStyle='#fff';g.fillRect(0,0,384,384)
 g.fillStyle='#000'
 for(const [c,x,y,z,w,h,d] of records){
  if(y-h/2>.85||y<.035||h<.04||w>half*1.8||d>end*1.8)continue
  const lift=Math.max(0,y-h/2)
  g.globalAlpha=(lift<.1?.42:.18)*Math.min(1,h*5+.3)
  const edge=.058+lift*.105
  g.fillRect(192+(x-w/2-edge)*sx,192+(z-d/2-edge)*sz,(w+edge*2)*sx,(d+edge*2)*sz)
 }
 const blur=document.createElement('canvas')
 blur.width=blur.height=384
 const ctx=blur.getContext('2d')
 ctx.fillStyle='#999';ctx.fillRect(0,0,384,384)
 ctx.filter='blur(4px)';ctx.drawImage(mask,0,0)
 ctx.filter='none';ctx.globalAlpha=.29;ctx.drawImage(mask,0,0)
 const contact=new T.CanvasTexture(blur)
 contact.flipY=false
 const mode=type==='hall'?0:type==='bed'||type==='wash'?1:type==='classroom'||type==='study'?2:3
 mat.customProgramCacheKey=()=> 'room306'
 mat.onBeforeCompile=s=>{
  s.uniforms.roomMask={value:contact}
  s.uniforms.extent306={value:new T.Vector4(half,end,mode,night||dim?0:storm?.14:sunset?.52:1)}
  s.vertexShader='varying vec3 local306;\n'+s.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
   local306=(instanceMatrix*vec4(position,1.)).xyz;`)
  s.fragmentShader=`varying vec3 local306;
   uniform vec4 extent306;
   uniform sampler2D roomMask;
   float speckle306(vec2 p){
    vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);
   }
   `+s.fragmentShader.replace('#include <emissivemap_fragment>',`#include <emissivemap_fragment>
   vec3 p=local306;
   vec2 edge=extent306.xy-abs(p.xz);
   float kind=extent306.z;
   float light=extent306.w;
   float low=smoothstep(0.,.72,p.y);
   float ambient=.74+.26*smoothstep(.01,.57,min(edge.x,edge.y));
   ambient*=.73+.27*smoothstep(.02,.46,min(p.y,3.52-p.y));
   float shade=mix(.65,1.,low);
   if(p.y<.035){
    shade=texture2D(roomMask,p.xz/(2.*extent306.xy)+.5).r;
    float grain=speckle306(floor(p.xz*114.));
    float chips=speckle306(floor(p.xz*37.));
    shade*=.945+.10*grain+.034*(chips-.5);
    if(kind<.5){
     float stripe=abs(abs(p.x)-1.41);
     if(stripe<.033||abs(stripe-.102)<.013)diffuseColor.rgb=vec3(.088,.20,.19);
    }
   }else if(diffuseColor.r>diffuseColor.b*1.53&&diffuseColor.g>diffuseColor.b*1.28){
    float grain=sin(p.y*174.+4.*sin(p.z*4.5+p.x*4.)+sin(p.y*41.)*2.)*(1.-smoothstep(.006,.018,fwidth(p.y)));
    shade*=.94+.046*grain+.04*speckle306(floor(p.xy*89.));
   }
   float beam=0.;
   if(kind==2.){
    float loc=p.z+.35*(p.x+5.72);
    float u=abs(mod(loc,3.2)-1.6);
    float v=p.y+.53*(p.x+5.72);
    beam=(1.-smoothstep(1.03,1.36,u))*smoothstep(.024,.14,u)*smoothstep(.63,.88,v)*(1.-smoothstep(2.95,3.2,v));
    beam*=smoothstep(.028,.11,abs(v-2.51))*(1.-smoothstep(5.92,6.29,abs(loc)));
   }
   if(kind==1.){
    float u=p.x+.24*(p.z+extent306.y),v=p.y+.54*(p.z+extent306.y);
    beam=(1.-smoothstep(1.09,1.39,abs(u)))*smoothstep(.054,.116,abs(u))*smoothstep(.67,.83,v)*(1.-smoothstep(2.93,3.18,v));
   }
   float pool=pow(max(.0,.5+.5*cos(p.z*2.0944)),2.);
   diffuseColor.rgb*=shade*ambient*(.79+.095*pool+.095*light);
   diffuseColor.rgb*=vec3(1.)+beam*light*vec3(.68,.52,.32);
   if(p.y>3.35&&p.y<3.456&&vColor.b>.94&&vColor.r>.96)totalEmissiveRadiance+=vec3(.91,.86,.72);
   if(p.y<.035)totalEmissiveRadiance+=vec3(.056,.046,.031)*pool*shade;
   `)
 }
 mat.addEventListener('dispose',()=>contact.dispose())
}

// A small shared window panorama for each room. Projection uses the camera
// ray so the silhouettes shift behind the mullions while crossing the room.
export function glazing(scene,panes,floor,period,sky312){
 if(!panes.length)return
 const night=period==='night',warm=period==='sunset'||period==='dawn'
 const c=document.createElement('canvas');c.width=1536;c.height=512
 const g=c.getContext('2d')
 let seed=347
 const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
 const sky=g.createLinearGradient(0,0,0,342)
 sky.addColorStop(0,night?'#101c38':warm?'#586691':'#5298cf')
 sky.addColorStop(1,night?'#547699':warm?'#ffc388':'#e4f5ff')
 g.fillStyle=sky;g.fillRect(0,0,1536,512)
 for(let k=0;k<3;k++){
  g.fillStyle=night?['#283952','#212f47','#18283a'][k]:warm?['#aa8290','#907483','#695d6b'][k]:['#adcadc','#89aabe','#698a98'][k]
  g.beginPath();g.moveTo(0,512)
  for(let x=0;x<=1536;x+=6)g.lineTo(x,245+27*k+17*Math.sin(.017*x+2*k)+9*Math.cos(.039*x+k)+rand()*6)
  g.lineTo(1536,512);g.fill()
 }
 g.fillStyle=night?'#182630':'#839674';g.fillRect(0,346,1536,166)
 for(let x=0;x<1536;x+=124+rand()*77){
  const w=88+rand()*66,y=276+rand()*47+floor*5
  g.fillStyle=night?'#293850':'#d5c3a9';g.fillRect(x,y,w,99)
  g.fillStyle=night?'#50617a':'#f7eddd';g.fillRect(x-2,y-3,w+4,4)
  for(let i=x+5;i<x+w-10;i+=13)for(let j=y+6;j<y+92;j+=17){
   g.fillStyle=night?(rand()<.48?'#ffcf84':'#15253b'):(rand()<.46?'#617e98':'#7898ac')
   g.fillRect(i,j,8,12)
  }
 }
 for(let i=0;i<580;i++){
  const x=rand()*1536,y=348+rand()*116
  g.fillStyle=night?'#13212d':rand()<.6?'#526b48':'#819052'
  g.beginPath();g.ellipse(x,y,4+rand()*11,9+rand()*26,0,0,Math.PI*2);g.fill()
 }
 const tex=new T.CanvasTexture(c)
 const rain312=new T.Vector2(sky312==='rain'?1:sky312==='after'?.4:0,0)
 const mat=new T.ShaderMaterial({
  uniforms:{rain312:{value:rain312},view306:{value:tex},rise306:{value:Math.min(.135,.023*(floor-1))}},
  vertexShader:`varying vec3 toGlass;varying vec2 pane312;
   void main(){vec4 p=modelMatrix*instanceMatrix*vec4(position,1.);
    pane312=vec2(p.x+p.z,p.y);toGlass=p.xyz-cameraPosition;gl_Position=projectionMatrix*viewMatrix*p;}`,
  fragmentShader:`varying vec3 toGlass;uniform sampler2D view306;uniform float rise306;
   varying vec2 pane312;
   uniform vec2 rain312;
   float hash312(vec2 p){
    vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);
   }
   // World-aligned rivulets stay attached to the pane as the camera turns.
   vec3 drops312(vec2 p,float t){
    float seed=hash312(vec2(floor(p.x),.5));
    p.y+=t*(.21+.42*seed)+seed*18.;
    vec2 id=floor(p);
    float k=hash312(id);
    vec2 f=fract(p)-vec2(.2+.6*k,.46);
    f.x+=.035*sin(6.*p.y+seed*32.);
    float width=.048+.091*fract(27.*k);
    float drop=1.-smoothstep(width*.48,width,length(f*vec2(1.,2.8)));
    float tail=(1.-smoothstep(.0,width*.32,abs(f.x)))*smoothstep(0.,.042,f.y)*(1.-smoothstep(.04,.43,f.y));
    return vec3(f*drop,drop*(.76-12.*f.y)+.24*tail)*smoothstep(.15,.34,k);
   }
   void main(){vec3 d=normalize(toGlass);
    vec2 uv=vec2(.5+atan(d.x,-d.z)*.153,.397+d.y*.64+rise306);
    vec3 c;
    if(rain312.x>0.){
     vec3 drops=drops312(pane312*vec2(8.,2.2),rain312.y);
     drops+=.57*drops312(pane312*vec2(19.,5.7)+7.,0.);
     c=texture2D(view306,uv+vec2(.14,.48)*drops.xy).rgb;
     c=mix(c,c*vec3(.61,.72,.83)+vec3(.05,.077,.10),rain312.x);
     c+=rain312.x*drops.z*vec3(.26,.29,.31);
    }else c=texture2D(view306,uv).rgb;
    gl_FragColor=vec4(mix(c,vec3(.72,.84,.91),.075),1.);
   }`
 })
 mat.addEventListener('dispose',()=>tex.dispose())
 const mesh=new T.InstancedMesh(new T.PlaneGeometry(),mat,panes.length),o=new T.Object3D()
 panes.forEach(([x,y,z,w,h,angle],i)=>{
  o.position.set(x,y,z);o.rotation.y=angle;o.scale.set(w,h,1);o.updateMatrix();mesh.setMatrixAt(i,o.matrix)
 })
 scene.add(mesh)
 if(rain312.x===1&&!matchMedia('(prefers-reduced-motion: reduce)').matches){
  return now=>{if(!document.documentElement.classList.contains('quiet27')&&document.documentElement.dataset.quality!=='0')rain312.y=now*.001}
 }
}
