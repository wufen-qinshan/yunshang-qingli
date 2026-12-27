import * as T from './vendor/three.module.js'
// World-anchored snowfall. Only the outdoor pass pays for the points.
export function weather(scene,cam,invalidate){
 const panel=document.getElementById('qualityMenu')
 const field=document.createElement('div')
 field.className='season'
 field.innerHTML='<strong>模拟环境</strong><button id="realTime" aria-pressed="false">西宁太阳位置（北京时间）</button><output id="solar75" style="display:block;font-size:12px"></output><button id="snow" aria-pressed="false">飘雪</button>'
 panel.append(field)
 const clock=field.querySelector('#realTime'),snow=field.querySelector('#snow')
 let enabled=false,auto=false,cloud,last=0,changing=false
 try{enabled=sessionStorage.getItem('ql-snow')==='1';auto=sessionStorage.getItem('ql-clock')==='1'}catch{}
 function remember(){
  clock.setAttribute('aria-pressed',String(auto));snow.setAttribute('aria-pressed',String(enabled));if(!auto){field.querySelector('#solar75').textContent='手动光照 / 模拟天气';delete document.documentElement.dataset.solarMode75}
  try{sessionStorage.setItem('ql-snow',enabled?'1':'0');sessionStorage.setItem('ql-clock',auto?'1':'0')}catch{}
  invalidate()
 }
 const lights=[...document.querySelectorAll('#lightModes button')]
 function sync(){
  if(!auto)return
  const solar=window.campusSolar75?.applyDate(new Date())
  if(solar){field.querySelector('#solar75').textContent=solar.local+' · 太阳高度 '+solar.elevation.toFixed(1)+'° · 方位 '+solar.azimuth.toFixed(1)+'°（几何估算）';invalidate()}
 }
 for(const b of lights)b.addEventListener('click',()=>{if(!changing){auto=false;remember()}})
 clock.onclick=()=>{auto=!auto;sync();remember()}
 snow.onclick=()=>{enabled=!enabled;remember()}
 function flakes(){
  const geo=new T.BufferGeometry(),a=new Float32Array(2700*3)
  for(let i=0;i<a.length;i++)a[i]=Math.random()
  geo.setAttribute('position',new T.BufferAttribute(a,3))
  const material=new T.ShaderMaterial({
   transparent:true,depthWrite:false,uniforms:{t:{value:0},origin:{value:cam.position}},
   vertexShader:`uniform float t;uniform vec3 origin;varying float alpha;
   void main(){
    vec3 box=vec3(29.,16.,29.);
    vec3 p=position*box+vec3(.39*t+sin(t*.7+position.z*19.)*.42,-t*(.9+position.x*.75),sin(position.x*22.+t*.55)*.32);
    p=mod(p-origin+.5*box,box)-.5*box;
    vec4 world=viewMatrix*vec4(p+origin,1.);
    gl_Position=projectionMatrix*world;
    gl_PointSize=clamp(22./max(.1,-world.z),1.5,6.);
    alpha=(1.-smoothstep(8.,14.,length(p)))*smoothstep(.2,1.2,-world.z)*.87;
   }`,fragmentShader:`varying float alpha;void main(){float v=1.-smoothstep(.17,.5,length(gl_PointCoord-.5));gl_FragColor=vec4(.9,.96,1.,v*alpha);}`
  })
  const o=new T.Points(geo,material);o.frustumCulled=false;scene.add(o);return o
 }
 sync();remember();setInterval(sync,60000)
 return (now,low)=>{
  if(!enabled){if(cloud)cloud.visible=false;return false}
  cloud??=flakes();cloud.visible=true
  if(now-last<(low?66:34))return false
  cloud.geometry.setDrawRange(0,low?900:2700)
  cloud.material.uniforms.t.value=(now*.001)%10000
  last=now;return true
 }
}
