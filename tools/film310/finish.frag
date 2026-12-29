#version 330
uniform sampler2D scene,bloom;
uniform vec2 resolution;
uniform float T,amp;
out vec4 color;
void main(){
 vec2 uv=gl_FragCoord.xy/resolution;
 vec3 c=texture(scene,uv).rgb;
 vec3 g=vec3(0.);
 for(int i=-4;i<=4;i++)for(int j=-4;j<=4;j++){
  vec2 a=vec2(i,j)*.7;
  g+=max(vec3(0.),textureLod(bloom,uv+a*vec2(.008,.014),3.).rgb-.125)*exp(-.35*dot(a,a))*.055;
 }
 c+=g*amp;
 c*=smoothstep(0.,.45,T)*(1.-smoothstep(59.1,60.,T));
 float edge=abs(uv.y-.5);
 c*=1.-smoothstep(.441,.443,edge);
 color=vec4(c,1.);
}
