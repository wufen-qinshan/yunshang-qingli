import {asphalt64} from './street64.js'
import {roadBump75} from './material75.js'
import * as T from './vendor/three.module.js'
import {mergeGeometries} from './vendor/utils/BufferGeometryUtils.js'
import {clear} from './clearance63.js'
import {circuit,lap49} from './circuit49.js'
import {unit} from './terrain.js'
const roadY=x=>1271+(x-757)*Math.tan(.033)
const laneY=x=>roadY(x)+2.35
const pts=[814,884,931]
const mk=(x,y)=>new T.Vector3((x-825)*unit,0,(y-760.5)*unit)
export function highway(scene,service=false,scenic=false,axis=false){
 const lap=lap49(detail=>dispatchEvent(new CustomEvent('ql-chime',{detail})))
 // One repeating surface shared by the four legs of the circuit.
 const tile=asphalt64()
 const mat=new T.MeshStandardMaterial({map:tile,bumpMap:roadBump75(),bumpScale:.018,roughness:.89})
 const wet={value:0},phase57={value:0},ambient64={value:1}
 mat.onBeforeCompile=shader=>{
  shader.uniforms.ambient64=ambient64;shader.uniforms.wet57=wet;shader.uniforms.rainTime57=phase57
  shader.fragmentShader='uniform float wet57,rainTime57,ambient64;\nfloat h57(vec2 p){return fract(sin(dot(mod(p,103.),vec2(17.23,31.61)))*4129.63);}\nfloat n57(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h57(i),h57(i+vec2(1.,0.)),f.x),mix(h57(i+vec2(0.,1.)),h57(i+1.),f.x),f.y);}\n'+shader.fragmentShader.replace('#include <opaque_fragment>',`
   if(wet57>.01){
    vec2 p57=vMapUv*vec2(65.,28.);
    float streak57=.5+.5*sin(p57.x*2.7+.6*sin(6.*p57.y+rainTime57*3.));
    float pool57=smoothstep(.3,.81,.68*n57(p57*.17)+.25*n57(p57*.43)+.07*streak57);
    float edge57=pow(1.-clamp(dot(normal,normalize(vViewPosition)),0.,1.),2.);
    vec3 reflection57=vec3(.32,.44,.55)*(.38+pool57*.32+streak57*.04);
    outgoingLight=mix(outgoingLight,outgoingLight*.56+reflection57*edge57*ambient64,wet57);
   }
   #include <opaque_fragment>`)
 }
 const lights=circuit(scene,mat,lap,service,scenic,axis)
 function weather64(){
  const sky=document.documentElement.dataset.weather
  wet.value=sky==='rain'?1:sky==='after'?.76:0
  mat.roughness=wet.value?.34:.89
  mat.bumpScale=wet.value?.006:.018
  mat.color.setHex(sky==='snow'?0xc9d8e6:0xffffff)
  const tod=document.documentElement.dataset.light
  ambient64.value=tod==='night'?.065:tod==='sunset'?.29:.56
 }
 if(scenic)return ()=>{weather64();lights(true)}
 const poles=[],plates=[]
 const sign=document.createElement('canvas');sign.width=sign.height=192
 const ctx=sign.getContext('2d')
 ctx.fillStyle='#e84826';ctx.beginPath();ctx.arc(96,96,95,0,Math.PI*2);ctx.fill()
 ctx.fillStyle='#fffcef';ctx.beginPath();ctx.arc(96,96,78,0,Math.PI*2);ctx.fill()
 ctx.fillStyle='#132232';ctx.textAlign='center';ctx.font='900 100px system-ui';ctx.fillText(service?'50':'30',96,131)
 const map=new T.CanvasTexture(sign);map.colorSpace=T.SRGBColorSpace
 for(const x of [701,784,867,1032,1141,1266]){
  const y=roadY(x)+16.6
  if(!clear(x,y,.75))continue
  const p=mk(x,y)
  poles.push(new T.CylinderGeometry(.047,.063,2.38,8).translate(p.x,1.19,p.z))
  for(const a of [-1.3,Math.PI-1.3])plates.push(new T.PlaneGeometry(1.16,1.16).rotateY(a).translate(p.x-.09,2.53,p.z))
 }
 scene.add(new T.Mesh(mergeGeometries(poles),new T.MeshStandardMaterial({color:0xb9c6c8})),new T.Mesh(mergeGeometries(plates),new T.MeshBasicMaterial({map,alphaTest:.5})))
 const goal=new T.Group();scene.add(goal);goal.visible=false
 const border=new T.MeshBasicMaterial({color:0x5fffd2})
 const fence=new T.MeshBasicMaterial({color:0x5fffd2,transparent:true,opacity:.22,depthWrite:false,side:T.DoubleSide})
 const dot=new T.Mesh(new T.OctahedronGeometry(.58),border)
 dot.position.y=3.46;goal.add(dot)
 for(const s of [-1,1]){
  const m=new T.Mesh(new T.BoxGeometry(.13,2.6,.13),border)
  m.position.set(s*3.1,1.3,0);goal.add(m)
  const strip=new T.Mesh(new T.BoxGeometry(.135,.035,11),border)
  strip.position.set(s*3.1,.04,0);goal.add(strip)
 }
 const base=new T.Mesh(new T.PlaneGeometry(6.2,11).rotateX(-Math.PI/2),fence)
 base.position.y=.045;goal.add(base);goal.rotation.y=-Math.PI/2-.033
 let count=0,time=0,broken=false,active=false
 function reset(on=false){
  lap.reset();active=on;goal.visible=on;count=time=0;broken=false
 }
 function run(p,dt,alert,driving){
  weather64()
  if(!document.documentElement.classList.contains('quiet27'))phase57.value+=dt
  lights(active||service)
  if(service)return
  if(!active)return lap.step(p,dt,driving&&dt>0&&!['foot','caught','result'].includes(alert))
  if(alert!=='clear')broken=true
  if(time||Math.abs(p.v)>.01)time+=dt
  const x=pts[count],y=laneY(x)
  goal.position.copy(mk(x,y));if(!document.documentElement.classList.contains('quiet27'))dot.rotation.y=time*2
  const last=count===2
  border.color.setHex(last?0xffbe53:0x67ffdc)
  fence.color.copy(border.color)
  const dist=Math.hypot(p.x-x,p.y-y)*unit
  const inside=Math.abs(p.x-x)*unit<=5.4&&Math.abs(p.y-laneY(p.x))*unit<=3
  const msg={title:'环线考核　'+count+' / 3　·　'+time.toFixed(1)+' s',sub:driving?(x<p.x-7.15?'已错过标记，请倒车':(last?'黄框内刹停':'穿过绿框')+' · '+Math.round(dist)+' m'):'回到车内继续考核'}
  if(inside&&driving&&alert==='clear'&&(!last||Math.abs(p.v)<.1)){
   count++
   dispatchEvent(new CustomEvent('ql-chime',{detail:last?'win':'dash'}))
   if(last){
    active=false;goal.visible=false
    let best=null
    try{
     if(!broken){
      best=Math.min(Number(localStorage.getItem('drive45-best'))||Infinity,time)
      localStorage.setItem('drive45-best',String(best))
     }
    }catch{}
    msg.done=(broken?'完成练习，途中收到过提醒。':'全程合规，驾驶考核通过。')+'用时 '+time.toFixed(1)+' 秒。'+(best?' 本机合规最佳 '+best.toFixed(1)+' 秒。':'')
   }
  }
  return msg
 }
 function radar(g){
  if(!active){
   g.beginPath()
   for(const [x,y] of [[577,1265],[775,1272],[959,1278],[1274,1291],[1315,1294],[1338,1012],[1373,545],[974,529],[624,518],[595,920],[577,1265]])g.lineTo(x,y)
   g.lineWidth=9;g.strokeStyle='#143540';g.stroke()
   g.lineWidth=5;g.strokeStyle='#b9ff6c';g.stroke()
   const q=lap.target
   g.beginPath();g.arc(q.x/unit+825,q.z/unit+760.5,10,0,Math.PI*2);g.fillStyle='#bcff5c';g.strokeStyle='#16453c';g.lineWidth=3;g.fill();g.stroke()
   return
  }
  g.fillStyle=count===2?'#ffcd52':'#00e7bd'
  g.fillRect(pts[count]-7,laneY(pts[count])-4,14,8)
 }
 return {reset,run,radar,get active(){return active}}
}
