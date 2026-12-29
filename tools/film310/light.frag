#version 330
uniform float T,U,beat,hit;
uniform int mode;
uniform sampler2D mark,nameTex,slogan,photo,edges;
uniform vec2 resolution;
uniform vec4 crop;
uniform float photoAspect;
out vec4 color;
#define S smoothstep
#define PI 3.14159265
const vec3 ice=vec3(.32,.72,1.), sun=vec3(1.,.56,.21),pearl=vec3(.91,.965,1.);
mat2 rot(float a){return mat2(cos(a),sin(a),-sin(a),cos(a));}
float rand(vec2 p){vec3 a=fract(p.xyx*vec3(.1031,.103,.0973));a+=dot(a,a.yzx+33.33);return fract((a.x+a.y)*a.z);}
float sat(float x){return clamp(x,0.,1.);}
float peak(float x,float w){return w*w/(w*w+x*x);}
float ring(float d,float r,float w){return peak(d-r,w);}
vec3 flare(vec2 p,float f){
 float d=length(p);
 return mix(ice,vec3(1.,.69,.35),f)*(.018/(.018+d*d*23.)+.08*peak(p.y,.0015)*peak(p.x,.53)+.25*peak(p.y,.005)*peak(p.x,.17)+.3*peak(d,.066));
}
vec3 space(vec2 p){
 vec3 c=vec3(.006,.012,.026)+vec3(.019,.053,.099)*exp(-4.*dot(p,p));
 c+=vec3(.04,.093,.127)*peak(p.y+.24*sin(p.x*2.+T*.26),.25)*peak(p.x-.37,.38);
 for(int n=1;n<4;n++){
  float i=float(n);
  vec2 st=(rot(i*.71)*(p+vec2(.008,.004)*T*i))*vec2(16.+i*12.);
  vec2 k=floor(st);
  float r=rand(k);
  vec2 pt=fract(st)-.15-.7*vec2(rand(k+11.),rand(k+3.));
  float size=.013+pow(r,24.)*.019;
  c+=mix(ice,sun,r*r)*pow(r,12.)*(.4+.3*sin(6.*r+T+i))*peak(length(pt),size);
 }
 return c;
}
float printTex(sampler2D im,vec2 p,vec2 wh){
 vec2 st=p/wh+.5;
 if(any(greaterThan(abs(st-.5),vec2(.5))))return 0.;
 return texture(im,st).r;
}
vec3 seal(vec2 p, vec3 bg){
 bool macro=mode==0;
 float e=S(0.,1.,U),turn=macro?-.72+.39*U:-.84*(1.-e);
 vec2 center=macro?mix(vec2(-.71,.86),vec2(.36,.5),e):vec2(0.,mix(0.,.131,S(51.8,54.8,T)));
 float size=macro?1.41-.63*e:mix(.342,.223,S(49.,55.,T));
 vec2 q=(p-center)/size;
 q.x/=cos(turn)+q.x*sin(turn)*.135;
 q.y*=1.-q.x*sin(turn)*.135;
 q*=rot(macro?.21-.54*e:.21*(1.-e));
 float d=length(q),a=atan(q.y,q.x);
 vec3 crest=texture(mark,q*.432+.5).rgb;
 vec2 N=(crest.xy-.494)*2.;
 float opacity=crest.z;
 float arc=a+T*1.3;
 float outer=1.045;
 float face=1.-S(outer-.002,outer+.002,d);
 vec3 c=bg;
 float angle=(macro?T*.98:T*1.11);
 float beam=dot(q,vec2(cos(angle),sin(angle)));
 float side=dot(q,vec2(-sin(angle),cos(angle)));
 float spec=beam+dot(N,vec2(.27,.42));
 vec3 metal=vec3(.15,.20,.26)+pearl*(.32+.28*sin(4.*spec+1.))+ice*.36*peak(spec-.22,.26)+pearl*1.3*peak(spec+.61,.12)+sun*.85*peak(spec-.82,.075);
 float specArc=pow(abs(cos(arc+.12)),8.);
 vec3 rim=mix(vec3(.085,.13,.19),pearl,specArc)+sun*peak(sin(arc-1.),.11);
 float bevel=.8*peak(d-.992,.009)+.85*peak(d-1.036,.006)+.53*ring(d,1.018,.003);
 vec3 base=vec3(.01,.022,.044)+ice*(.04+.13*peak(beam+.35,.37))+.07*vec3(1.,.81,.58)*peak(beam-.47,.21);
 base+=.02*rand(floor(q*1100.))+.012*sin(d*1600.);
 base+=rim*bevel;
 if(!macro){
  metal=mix(metal,pearl*.93+sun*.18*peak(beam,.25),.77*S(53.,56.,T));
  base*=1.-.37*S(53.,56.,T);
 }
 vec3 body=mix(base,metal,opacity)+rim*.34*length(N)*opacity;
 if(macro)body*=.19+.86*peak(side-.5*cos(T),.38)+.4*peak(beam+.43,.25);
 c=mix(c,body,face);
 c+=ring(d,1.058,.021)*(.02+.20*specArc)*ice;
 c+=flare((q-1.035*vec2(cos(-angle),sin(-angle)))*.73,.66)*.7;
 c+=.27*ice*ring(d,1.12,.0018)*(.2+specArc);
 if(!macro){
   c+=printTex(nameTex,p-vec2(0.,-.196),vec2(.47,.113))*S(53.7,54.9,T)*vec3(1.,.972,.885);
   c+=printTex(slogan,p-vec2(0.,-.322),vec2(.57,.064))*S(55.+p.x*1.3,55.8+p.x*1.3,T)*vec3(1.,.785,.489);
 }
 return c;
}
// A set of nested brushed alloy hoops with independently rotating gimbals.
vec3 engine(vec2 p,vec3 bg){
 float t=T-8.34;
 bool zoom=mode==2;
 float lens=zoom?mix(.64,1.48,S(0.,1.,U)):.98+.22*U;
 if(mode==7)lens=.58+.43*S(0.,.8,U);
 p*=lens;
 p=rot(.26*sin(t*.45))*p;
 vec3 c=bg;
 if(T>34.)p=rot(.92)*p*vec2(.83,1.23);
 float zmin=-1.5;
 for(int i=0;i<9;i++){
  float j=float(i),r=.14+j*.047;
  float a=t*(.55+.045*j)+j*.83;
  float lock=S(.65,1.,U);
  float b=(.34+1.03*sin(.69*t+j*.57))*(1.-lock);
  vec2 q=rot(a)*p;
  q.y/=cos(b);
  float d=length(q),delta=d-r,phi=atan(q.y,q.x);
  float w=.006+.006*pow(sin(j*3.4),2.);
  float z=sin(b)*q.y;
  vec3 col=(i==1||i==6)?sun:ice;
  float pos=sin(phi*2.-t*1.28+j),glint=pow(abs(pos),16.);
  float intensity=(.04+.96*glint);
  c+=col*peak(delta,w*2.)*intensity*.11;
  if(z>zmin&&abs(delta)<w){
   zmin=z;
   float norm=delta/w;
   vec3 alloy=mix(col,vec3(.85,.95,1.),i==6||i==1?.13:.68);
   vec3 m=alloy*(.05+.55*glint+.62*peak(norm-.45*pos,.23)+.73*peak(norm+.72,.11)+.33*pow(abs(norm),5.));
   m*=.62+.38*pos;
   m+=col*peak(norm-.87,.06);
   if(i%3==2)m+=col*.45*S(.79,.9,sin(phi*140.))*step(0.,norm);
   c=mix(c,m,1.-S(w-.0014,w,abs(delta)));
  }
  vec2 light=vec2(cos(t+j),cos(b)*sin(t+j))*r;
  c+=flare(p-rot(-a)*light,i==1||i==6?1.:.07)*.26;
 }
 c+=flare(p,.39)*(.67+hit*.18);
 return c;
}
vec3 pic(vec2 p){
 float e=1.-pow(1.-U,3.);
 float z=mix(crop.x,crop.y,U*.61+.39*e);
 float a=mode==5?.25*(1.-e):0.;
 vec2 q=rot(a)*p;
 vec2 uv=(q/z)*vec2(1./photoAspect,1.)*min(1.,photoAspect/1.77778)+crop.zw;
 vec3 rgb=texture(photo,uv).rgb;
 float line=texture(edges,uv).r;
 float lum=dot(rgb,vec3(.21,.72,.07));
 rgb=clamp((rgb-.43)*1.13+.43,0.,1.);
 rgb=pow(rgb,vec3(1.07,1.028,.985));
 rgb+=vec3(-.02,.017,.044)*(1.-lum)+vec3(.064,.02,-.018)*lum;
 vec3 ink=mix(ice,vec3(.91,.987,1.),line);
 vec3 blueprint=vec3(.009,.022,.046)+vec3(.035,.098,.18)*lum+ink*line*.92;
 vec2 grid=abs(fract(uv*vec2(82.,54.))-.5);
 blueprint+=ice*(.037*peak(min(grid.x,grid.y),.042)+.24*peak(length(grid),.06));
 float scan=p.x+.24*p.y+1.2-2.45*S(0.,.68,U);
 if(mode==1){
  float v=p.x+p.y*.28+.94-2.02*U;
  return blueprint*(.26+.76*S(0.,.4,U))+sun*peak(v,.12)*line*1.8+ice*peak(v,.008)*.56+flare(vec2(v,p.y-.02),.42)*.32;
 }
 if(mode==5||mode==6){
  rgb=mix(rgb,blueprint,S(-.04,.08,scan));
  rgb+=sun*peak(scan,.024)*(.08+line)+ice*.40*peak(scan,.0025)+flare(vec2(scan,p.y),.64)*.21;
 }
 return rgb;
}
void main(){
 vec2 p=(gl_FragCoord.xy-resolution*.5)/resolution.y;
 vec3 c;
 if(mode==1||mode==4||mode==5||mode==6)c=pic(p);
 else{
  c=space(p);
  if(mode==0||mode==8)c=seal(p,c);
  if(mode==12)c+=flare(p,.54)*(.42+.38*cos(6.*U));
  if(mode==2||mode==7)c=engine(p,c);
 }
 float vignette=1.-.4*dot(p,p);
 c*=vignette;
 if(T>8.33&&T<48.35)c+=.075*exp(-beat*7.)*c;
 c+=.054*hit*vec3(.86,.937,1.)+.012*(rand(gl_FragCoord.xy+floor(30.*T))-.5);
 color=vec4(c,1.);
}
