import * as T from './vendor/three.module.js'

import {origin,radii,heights} from './ridges306.js'

// Concentric rings share vertices at north. The camera moves in metres in the
// original terrain before the shell is projected inside the existing far clip.
function basin(dome){
 const bytes=atob(heights),size=384,positions=[],triangles=[]
 const coarse=innerWidth<650||new URLSearchParams(location.search).get('save')==='1'
 const stride=coarse?2:1,n=size/stride
 for(let j=radii.length-1;j>=-stride;j-=stride){
  const distance=j<0?260:radii[j],offset=positions.length/3
  for(let k=0;k<size;k+=stride){
   const theta=k*Math.PI*2/size,ix=2*(Math.max(0,j)*size+k)
   const elevation=bytes.charCodeAt(ix)+256*bytes.charCodeAt(ix+1)-origin
   const beyond=Math.max(Math.abs(Math.sin(theta)*distance)-624,Math.abs(Math.cos(theta)*distance)-575)
   const blend=T.MathUtils.smoothstep(beyond,0,320)
   const y=j<0?-40:(elevation-distance**2/12742000)*blend
   positions.push(Math.sin(theta)*distance,y,-Math.cos(theta)*distance)
   if(offset){
    const a=offset+k/stride,b=offset+(k/stride+1)%n
    triangles.push(a,b,a-n,b,b-n,a-n)
   }
  }
 }
 const geo=new T.BufferGeometry()
 geo.setAttribute('position',new T.Float32BufferAttribute(positions,3))
 geo.setIndex(triangles);geo.computeVertexNormals()
 const material=new T.ShaderMaterial({
  uniforms:{...dome.material.uniforms,winter:{value:0},summer:{value:0}},
  depthWrite:false,side:T.DoubleSide,
  vertexShader:`varying vec3 point,face;
  void main(){
   point=position;face=normal;
   vec3 sight=position-cameraPosition;
   vec3 projected=normalize(sight)*(1060.+min(315.,length(sight)*.013));
   gl_Position=projectionMatrix*modelViewMatrix*vec4(projected,1.);
  }`,
  fragmentShader:`uniform float period,mist57,winter,summer;
  uniform vec3 sunDirection75;
  varying vec3 point,face;
  float seed(vec2 v){vec3 a=fract(v.xyx*.1031);a+=dot(a,a.yzx+33.33);return fract((a.x+a.y)*a.z);}
  float patchiness(vec2 p){
   vec2 u=fract(p),i=floor(p);u=u*u*(3.-2.*u);
   return mix(mix(seed(i),seed(i+vec2(1,0)),u.x),mix(seed(i+vec2(0,1)),seed(i+1.),u.x),u.y);
  }
  void main(){
   vec3 n=normalize(face);
   float reach=length(point-cameraPosition);
   float overcast=clamp(mist57,0.,1.);
   vec2 uv=point.xz*.003;
   float field=patchiness(uv)+.43*patchiness(uv*3.7)+.19*patchiness(uv*9.3);
   vec3 axis=normalize(sunDirection75);
   float sun=dot(n,axis);
   float relief=dot(n.xz,vec2(.31,.80));
   float terrace=patchiness(vec2(point.x+point.z,point.y*4.)*.021);
   float folds=clamp(.45+.95*(sun-axis.y)+relief*.58+.34*(field-.82)+.23*(terrace-.5),0.,1.);
   float rock=smoothstep(.12,.48,length(n.xz)+.19*(field-.86));
   vec3 earth=mix(vec3(.55,.52,.34),vec3(.30,.44,.25),summer*.74);
   vec3 soil=mix(earth,vec3(.52,.44,.36),rock);
   float snow=smoothstep(860.,1210.,point.y+150.*(field-.89)+winter*1090.-180.*rock);
   soil=mix(soil,vec3(.91,.94,.97),snow);
   vec3 light=vec3(1.06,1.,.91),shade=vec3(.21,.28,.36),air=vec3(.76,.86,.95);
   if(period>1.5&&period<2.5){
    light=vec3(.14,.22,.34);shade=vec3(.032,.067,.13);air=vec3(.116,.207,.34);
   }else if(period>.5){
    light=vec3(1.14,.71,.46);shade=vec3(.22,.18,.29);air=period<1.5?vec3(.83,.54,.47):vec3(.85,.71,.61);
   }
   // Small terrain patches are artistic albedo detail, not extra DEM samples.
   vec2 contour=vec2(point.x+point.z*.83,point.y*2.4)*.094;
   float scrub=patchiness(contour+field*3.);
   float gullies=patchiness(point.xz*.042+point.yy*.021+scrub*.47);
   float local=1.-smoothstep(2500.,8700.,reach);
   soil*=1.+local*(.23*(scrub-.5)+.46*(gullies-.5));
   vec3 lit=mix(shade,light*soil*(.71+.33*field),.12+.88*folds);
   float haze=1.-exp(-reach*(.000092+overcast*.00026));
   float foot=1.-smoothstep(-12.,105.,point.y);
   lit=mix(lit,air,clamp(.12+.25*foot+.85*haze+.38*overcast,0.,.96));
   gl_FragColor=vec4(lit,1.);
  }`
 })
 const hills=new T.Mesh(geo,material)
 hills.name='西宁盆地 · 公开高程采样'
 hills.frustumCulled=false;hills.renderOrder=1001
 hills.onBeforeRender=()=>{
  const season=document.documentElement.dataset.season
  material.uniforms.winter.value=season==='snow'?1:0
  material.uniforms.summer.value=season==='green'?1:season==='spring'?.64:0
 }
 dome.add(hills)
}

export function sky(street=false){
 const dome=new T.Mesh(new T.SphereGeometry(1450,48,24),new T.ShaderMaterial({
  side:T.BackSide,depthWrite:false,
  uniforms:{art153:{value:new URLSearchParams(location.search).get('art')==='1'?1:0},drift:{value:0},period:{value:0},mist57:{value:0},sunDirection75:{value:new T.Vector3(.72,.83,.48).normalize()}},
  vertexShader:`varying vec3 dir;
  void main(){dir=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}`,
  fragmentShader:`varying vec3 dir;
  uniform float art153,period,drift,mist57;
  uniform vec3 sunDirection75;
  float hash(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
  float noise(vec2 p){
   vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
   return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y);
  }
  float fbm(vec2 p){
   float n=0.,a=.52;
   for(int i=0;i<5;i++){n+=noise(p)*a;p=mat2(1.68,1.26,-1.26,1.68)*p+5.;a*=.49;}
   return n;
  }
  float stars(vec2 pos){
   vec2 p=floor(pos);
   float brightness=hash(p);
   vec2 q=fract(pos)-.18-.64*vec2(hash(p+12.),hash(p-57.));
   float s=1.-smoothstep(.005,.04+.042*brightness,length(q));
   return smoothstep(.87,.998,brightness)*s;
  }
  void main(){
   vec3 d=normalize(dir);
   float h=max(.0,d.y);

   vec3 c,nearHill;
   if(period<.5){
    c=mix(vec3(.87,.94,1.),vec3(.085,.40,.78),1.-exp(-3.5*h));
    nearHill=vec3(.40,.57,.65);
    float sunRadius=length(d-normalize(sunDirection75));
    c+=vec3(1.,.93,.76)*(.34*exp(-9.*sunRadius)+.96*(1.-smoothstep(.004,.007,sunRadius)));
   }else if(period<1.5||period>2.5){
    c=mix(vec3(1.,.66,.34),vec3(.86,.44,.48),smoothstep(.01,.32,h));
    c=mix(c,vec3(.12,.21,.46),smoothstep(.12,.72,h));
    float sun=length(d-normalize(sunDirection75));
    c+=vec3(1.,.58,.29)*(.6*exp(-4.5*sun)+.97*(1.-smoothstep(.004,.008,sun)));
    nearHill=vec3(.27,.25,.37);
    if(period>2.5){c=mix(c,mix(vec3(.99,.75,.57),vec3(.18,.47,.71),smoothstep(.045,.62,h)),.68);nearHill=vec3(.29,.42,.52);}
   }else{
    c=mix(vec3(.135,.28,.48),vec3(.013,.036,.12),1.-exp(-4.*h));
    vec2 coord=d.xz/(1.+h)*97.;
    float field=stars(coord)+.46*stars(coord*1.81+42.);
    c+=vec3(.86,.93,1.)*field*smoothstep(.09,.28,h);
    vec3 moon=normalize(sunDirection75);
    float radius=length(d-moon);
    c+=vec3(.30,.54,.87)*(.42*exp(-7.4*radius)+.52*exp(-32.*radius));
    c=mix(c,vec3(.91,.96,1.)-.08*noise(d.xy*135.),1.-smoothstep(.026,.029,radius));
    nearHill=vec3(.047,.094,.18);
   }
   if(h>.055){
    vec2 uv=d.xz*vec2(1.4,2.6)/(h+.13);
    float cloud=fbm(uv+vec2(2.+drift,4.+.31*drift));
    float density=smoothstep(.44,.735,cloud)*smoothstep(.06,.2,h);
    ${street?`
    if(period<.5){
     // A separate angular cloud field avoids stretching cloud tops at the horizon.
     vec2 domeUV=d.xz*4.5+vec2(drift,drift*.43);
     domeUV.y+=h*5.2;
     float billow=fbm(domeUV+vec2(.14,.38));
     float alpha=smoothstep(.505,.658,billow+.17*(cloud-.45))*smoothstep(.073,.193,h);
     vec3 light=mix(vec3(.56,.68,.81),vec3(1.,.995,.97),smoothstep(.48,.718,billow+h*.11));
     c=mix(c,light,alpha*.864);
    }`:'if(period<.5)c=mix(c,vec3(.985,.995,1.),density*.83);'}

    else if(period<1.5||period>2.5)c=mix(c,mix(vec3(1.,.76,.54),vec3(.40,.30,.49),smoothstep(.52,.73,cloud)),density*.93);
    else c=mix(c,vec3(.21,.31,.47),density*.23);
   }
   if(d.y<.008){
    float f=smoothstep(-.09,.008,d.y);
    vec3 ground=period<.5?vec3(.48,.48,.32):(period<1.5||period>2.5?vec3(.39,.34,.27):vec3(.051,.079,.12));
    c=mix(ground,nearHill,f);
   }
   if(art153>.5 && period>1.5 && period<2.5 && d.y>.16){
    float longitude=atan(d.x,d.z);
    float veil=0.;
    for(int i=0;i<3;i++){
     float p=float(i)*.12+drift*1.6;
     float band=.32+.098*sin(longitude*4.+p)+.048*cos(longitude*7.-p*3.)+.045*float(i);
     float strands=noise(vec2(longitude*119.+p*9.,d.y*2.));
     veil+=exp(-abs(d.y-band)*(9.+12.*strands))*(.26+.7*strands);
    }
    c+=mix(vec3(.01,.45,.36),vec3(.29,.09,.55),smoothstep(.23,.58,d.y))*veil*.51*smoothstep(.16,.31,d.y);
   }
   if(mist57>.01){
    float grey=dot(c,vec3(.21,.72,.07));
    vec3 cloud57=(period<1.5||period>2.5)?vec3(.49,.585,.67):vec3(.075,.118,.205);
    c=mix(c,mix(cloud57,vec3(.73,.84,1.)*grey,.57),mist57*.88);
   }
   gl_FragColor=vec4(c,1.);
  }`
 }))
 basin(dome)
 return dome
}
