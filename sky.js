import * as T from './vendor/three.module.js'

// A direction-only sky keeps the distant ridges at infinity as the viewer walks.
export function sky(){
 return new T.Mesh(new T.SphereGeometry(1450,48,24),new T.ShaderMaterial({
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
   vec2 horizon=normalize(d.xz+vec2(.00001));
   vec3 c,farHill,nearHill,snow;
   if(period<.5){
    c=mix(vec3(.87,.94,1.),vec3(.085,.40,.78),1.-exp(-3.5*h));
    farHill=vec3(.57,.71,.83);nearHill=vec3(.40,.57,.65);snow=vec3(.98,.98,1.);
    float sunRadius=length(d-normalize(sunDirection75));
    c+=vec3(1.,.93,.76)*(.34*exp(-9.*sunRadius)+.96*(1.-smoothstep(.004,.007,sunRadius)));
   }else if(period<1.5||period>2.5){
    c=mix(vec3(1.,.66,.34),vec3(.86,.44,.48),smoothstep(.01,.32,h));
    c=mix(c,vec3(.12,.21,.46),smoothstep(.12,.72,h));
    float sun=length(d-normalize(sunDirection75));
    c+=vec3(1.,.58,.29)*(.6*exp(-4.5*sun)+.97*(1.-smoothstep(.004,.008,sun)));
    farHill=vec3(.49,.34,.45);nearHill=vec3(.27,.25,.37);snow=vec3(1.,.68,.58);
    if(period>2.5){c=mix(c,mix(vec3(.99,.75,.57),vec3(.18,.47,.71),smoothstep(.045,.62,h)),.68);farHill=vec3(.51,.63,.79);nearHill=vec3(.29,.42,.52);snow=vec3(.96,.83,.75);}
   }else{
    c=mix(vec3(.135,.28,.48),vec3(.013,.036,.12),1.-exp(-4.*h));
    vec2 coord=d.xz/(1.+h)*97.;
    float field=stars(coord)+.46*stars(coord*1.81+42.);
    c+=vec3(.86,.93,1.)*field*smoothstep(.09,.28,h);
    vec3 moon=normalize(sunDirection75);
    float radius=length(d-moon);
    c+=vec3(.30,.54,.87)*(.42*exp(-7.4*radius)+.52*exp(-32.*radius));
    c=mix(c,vec3(.91,.96,1.)-.08*noise(d.xy*135.),1.-smoothstep(.026,.029,radius));
    farHill=vec3(.09,.155,.29);nearHill=vec3(.047,.094,.18);snow=vec3(.24,.39,.57);
   }
   if(h>.055){
    vec2 uv=d.xz*vec2(1.4,2.6)/(h+.13);
    float cloud=fbm(uv+vec2(2.+drift,4.+.31*drift));
    float density=smoothstep(.44,.735,cloud)*smoothstep(.06,.2,h);
    if(period<.5)c=mix(c,vec3(.985,.995,1.),density*.83);
    else if(period<1.5||period>2.5)c=mix(c,mix(vec3(1.,.76,.54),vec3(.40,.30,.49),smoothstep(.52,.73,cloud)),density*.93);
    else c=mix(c,vec3(.21,.31,.47),density*.23);
   }
   if(h<.27){
    float ridge=.042+fbm(horizon*9.)*.124+fbm(horizon*31.)*.026;
    float shoulder=.013+fbm(horizon*7.+14.)*.116;
    if(d.y<ridge){
     // Unroll the horizon into valleys. The sinusoid keeps the azimuth seam continuous.
     float az=atan(horizon.y,horizon.x);
     float lateral=sin(az*4.+.72)*.21+sin(az*3.)*.085;
     float valley=sin(az*49.)*.41+sin(az*117.+1.)*.22;
     float cut=ridge-h;
     float fold=valley*(.017+cut*.29);
     vec2 valleyUV=vec2(lateral+fold,h*.73);
     float spur=fbm(valleyUV*71.+11.8*horizon);
     float rock=fbm(valleyUV*193.+vec2(spur*3.,1.-spur));
     float crag=abs(2.*spur-1.);
     float line=.129+.024*noise(horizon*23.);
     float cap=smoothstep(line-.01,line+.009,h-cut*.12+.049*(rock-.49)+.03*(spur-.43)-crag*.015);
     float relief=.62+.29*rock+.25*spur+.14*valley;
     c=mix(farHill*relief,snow*(.65+.38*rock+.22*spur+.135*valley),cap);
     c=mix(c,farHill,.63*(1.-smoothstep(.04,.155,h)));
    }
    if(d.y<shoulder){
     float strata=fbm(vec2(sin(atan(horizon.y,horizon.x)*5.)*19.,d.y*61.)+horizon*14.);
     float spur=.007+noise(horizon*16.+31.)*.027;
     c=nearHill*(.75+.42*strata+.13*smoothstep(spur,shoulder+.025,d.y));
     if(d.y<spur)c=mix(nearHill,farHill,.18)*(.74+.12*strata);
     // A receding grass plain at the mesh boundary hides the hard blue skirt of the sky.
     if(d.y<.006){
      vec2 uv=horizon/max(.008,-d.y);
      float grass=noise(uv*.52)*.07+noise(uv*2.)*.045;
      vec3 plain=period<.5?vec3(.54,.55,.35):(period<1.5||period>2.5?vec3(.46,.41,.31):vec3(.055,.081,.13));
      c=mix(c,plain+grass*((period<1.5||period>2.5)?1.:.22),1.-smoothstep(-.075,.006,d.y));
     }
    }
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
}
