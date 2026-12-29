#version 330
uniform float T,U,H;
uniform int kind;
in vec4 pos;
out vec3 col;
#define S smoothstep
const vec3 blue=vec3(.18,.64,1.),gold=vec3(1.,.52,.15);
mat2 rot(float a){return mat2(cos(a),sin(a),-sin(a),cos(a));}
float peak(float v,float w){return w*w/(v*v+w*w);}
float hash(vec2 p){vec3 a=fract(p.xyx*vec3(.1031,.103,.0973));a+=dot(a,a.yzx+33.33);return fract((a.x+a.y)*a.z);}
float noise(vec2 v){
 vec2 i=floor(v),f=fract(v); f=f*f*(3.-2.*f);
 return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);
}
void main(){
 vec3 p=pos.xyz;
 float v=pos.w,sz=1.,d=.7;
 float t=T;
 float h=hash(p.xy+p.z);
 if(kind==0){
  bool top=T>30.;
  float u=U;
  float radius=length(p.xz);
  float angle=top?1.1-u*.93:-.63+.8*u;
  float tilt=top?.48+u*.89:.91-.50*u;
  float draw=top?1.:S(-.45,.14,1.7*u-radius);
  float dash=peak(radius-fract(t*.5)*1.14,.03);
  p.y*=draw;
  col=blue*.028;
  if(v<.5)col=blue*.065*draw;
  if(v>=.5&&v<1.5)col=mix(blue,vec3(.78,.94,1.),.64)*(.32+.6*draw);
  if(v>1.5&&v<2.5)col=gold*(.37+2.*peak(p.z+.96-fract(t*.5)*2.,.06));
  if(v>2.5)col=blue*.028;
  if(v>3.5){
   col=mix(gold,vec3(1.,.83,.46),h)*(.9+1.8*peak(fract(T*.5+radius)-.65,.07));
   p.y+=.11*sin(3.14*radius);
  }
  col+=blue*dash*.48;
  if(v<2.)col+=gold*.43*peak(p.y-.118,.003);
  sz=1.2+float(v>.5&&v<2.5)*1.15;
  p.xz=rot(angle)*p.xz;
  p.y-=.035;
  p.yz=rot(tilt)*p.yz;
  d=(top?.56+.87*u:1.44-.91*u)-p.z;
  col*=S(.04,.25,d)*(.4+.85*S(1.86,.25,d));
 }else if(kind==1){
  vec2 a=p.xz*2.8+vec2(0.,T*.14);
  float field=noise(a)*.53+noise(a*2.2)*.29+noise(a*4.7)*.15+noise(a*9.4)*.08+noise(a*22.)*.04;
  float crest=1.-abs(2.*field-1.);
  float valley=S(.02,.82,abs(p.x+.15*sin(p.z*2.6)));
  p.y=(.22+valley*.54)*pow(crest,3.)-.12;
  float glow=peak(p.z+1.5-3.4*fract(T*.25),.052);
  col=mix(blue,vec3(.77,.91,1.),pow(crest,3.))*(.25+pow(crest,8.)*1.35+glow*2.2);
  col+=gold*1.38*peak(p.x+.15*sin(p.z*2.6),.015);
  p.y-=.193;
  p.xz=rot(.22*sin(t*.77))*p.xz;
  p.yz=rot(.16+.12*sin(t*.61))*p.yz;
  d=1.54-p.z;
  col*=S(.05,.45,d)*S(3.5,.63,d);
  sz=2.43;
 }else if(kind==2){
  float a=p.x*6.2832+t*.64;
  float r=.27+.055*sin(a*3.+p.z*2.4+t*2.)+.14*p.y;
  float phi=a+12.*p.y+t*.39;
  vec3 k=vec3(r*cos(phi),r*sin(phi),p.z);
  k.xy+=.23*vec2(sin(k.z*2.+t),cos(k.z*2.+t));
  k.xy*=rot(.9*t);
  if(T>27.)k.xy=rot(-2.*t)*k.yx*1.42;
  d=1.-k.z;
  col=mix(blue,gold,step(T>27.?.38:.875,p.y))*(.23+1.5*peak(fract(2.*p.z-.83*t)-.5,.041))*S(.15,.44,d);
  p=k;
  sz=1.65;
 }else{
  float a=v*617.+t*1.27;
  float u=S(-.08,.75,U-.19*v);
  vec2 target=p.xy*.685;
  p.xy=mix(vec2(cos(a),sin(a))*(.32+.08*sin(5.*a+8.*h+T)+.49*h*h),target,u);
  p.xy=rot(6.*(1.-u))*p.xy;
  col=mix(blue,gold,step(.61,h))*(1.1+.65*sin(4.*a)-.28*u);
  sz=mix(2.7,1.9,u);
  d=1.0;
 }
 gl_Position=vec4(p.x/1.77778,p.y,0.,d*.5);
 gl_PointSize=clamp(sz*H/830./sqrt(max(.32,d)),1.,5.);
}
