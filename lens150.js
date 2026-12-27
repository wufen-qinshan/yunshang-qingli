import * as T from './vendor/three.module.js'
import {GLTFLoader} from './vendor/loaders/GLTFLoader.js'
import {loadCampus,detail,enrich} from './model.js'
import {architecture150} from './architecture150.js'
import {sky} from './sky.js'
import {unit} from './terrain.js'
const $=id=>document.getElementById(id),args=new URLSearchParams(location.search)
const stations=[
 ['p29','正南门',[945,1405,11],[[878,1491,40],[925,1483,24],[959,1474,16],[1019,1458,25]],.49],
 ['p33','中轴广场',[958,1113,4],[[833,1300,98],[932,1282,124],[994,1270,126],[1085,1240,107]],.56],
 ['p22','学术中心',[968,858,29],[[836,989,76],[901,946,122],[993,911,179],[1111,932,96]],.62],
 ['p23','体育馆',[1435,1011,14],[[1312,1144,64],[1435,1168,56],[1534,1151,65],[1601,1070,90]],.39],
 ['p02','唐古书院',[1431,648,12],[[1347,729,40],[1399,747,50],[1456,741,62],[1534,723,60]],.48],
 ['p20','静思楼',[1183,799,16],[[1069,880,85],[1151,945,93],[1255,909,110],[1330,810,87]],.64]
]
const world=([x,y,h])=>new T.Vector3((x-825)*unit,h*unit,(y-760.5)*unit)
let site,path,focus,t=0,direction=1,playing=false,dusk=args.has('dusk'),loaded=false,last=0,dirty=true,hintUntil=0
let renderer,cam,scene,sun,hemi,dome
const reduced=matchMedia('(prefers-reduced-motion:reduce)').matches
const key='qingli.lens150.v1'
let book={}
try{book=JSON.parse(localStorage.getItem(key)||'{}')||{}}catch{}
function album(){
 $('album').replaceChildren()
 let count=0
 for(const [id,name] of stations){
  const item=book[id]
  if(!item?.url?.startsWith?.('data:image/jpeg;base64,'))continue
  count++
  const a=document.createElement('a'),img=new Image();img.src=item.url;img.alt=name
  a.href=item.url;a.download='青理-'+name+'.jpg';a.append(img,name+' · '+item.score+' 分 ↓');$('album').append(a)
 }
 $('count').textContent='已收集 '+count+' / '+stations.length
}
function play(value){playing=value;$('play').textContent=playing?'暂停':'播放'}
function select(s){
 site=s
 const [id,name,target,points]=s
 $('compareTools').hidden=!['p22','p29'].includes(id)
 compare(false)
 focus=world(target)
 path=new T.CatmullRomCurve3(points.map(world),false,'centripetal')
 t=.15;direction=1;hintUntil=0;dirty=true
 $('name').textContent=name;$('enter').href='explore.html?place='+id+'&time='+(dusk?'sunset':'day')
 for(const a of $('stations').children)a.setAttribute('aria-pressed',String(a.dataset.id===id))
 play(!reduced);light()
}
function compare(on){
 $('reference').hidden=!on;$('split').hidden=!on
 $('compare').setAttribute('aria-pressed',String(on))
 $('compare').textContent=on?'收起实景':'对照实景'
 if(on){
  play(false)
  $('reference').querySelector('img').src=site[0]==='p29'?'https://www.qhit.edu.cn/xyjs/kfrzxm.jpg':dusk?'https://www.qhit.edu.cn/xyjs/zhxszx.JPG':'https://www.qhit.edu.cn/xyjs/zhxszx3.JPG'
  $('split').value=50;$('reference').style.setProperty('--crop','50%')
 }
}
$('compare').onclick=()=>compare($('reference').hidden)
$('split').oninput=e=>$('reference').style.setProperty('--crop',(100-e.target.value)+'%')
function light(){
 if(!$('reference').hidden)compare(true)
 $('sun').textContent=dusk?'日光':'暮色'
 const bg=dusk?0xf5b890:0xc0e0f4
 scene.background=new T.Color(bg);scene.fog=new T.FogExp2(bg,.00138)
 sun.color.setHex(dusk?0xffac66:0xffe7c7);sun.position.set(dusk?-350:230,dusk?90:320,145)
 dome.material.uniforms.period.value=dusk?1:0
 hemi.intensity=dusk?1.25:1.85
 $('enter').href='explore.html?place='+site[0]+'&time='+(dusk?'sunset':'day');dirty=true
}
function render(){
 cam.position.copy(path.getPointAt(t));cam.lookAt(focus);dome.position.copy(cam.position)
 renderer.render(scene,cam)
 const delta=site[4]-t,lock=Math.abs(delta)<=.065
 $('slider').value=Math.round(t*1000)
 $('frame').classList.toggle('lock',lock)
 if(performance.now()>hintUntil)$('guide').textContent=lock?'已对准 · 按下快门':delta>0?'沿航线向右 →':'← 沿航线向左'
 dirty=false
}
function tick(now){
 requestAnimationFrame(tick)
 const dt=Math.min(.075,(now-last)/1000);last=now
 if(document.hidden)return
 if(playing){t=T.MathUtils.clamp(t+direction*dt/12,0,1);if(t===1||t===0)direction*=-1;dirty=true}
 if(dirty)render()
}
function capture(){
 if(!loaded)return
 compare(false);play(false);render()
 const score=Math.max(0,Math.round(100-Math.abs(t-site[4])*500))
 if(Math.abs(t-site[4])>.065){$('guide').textContent='还差一点，'+(t<site[4]?'向右 →':'向左 ←');return}
 const c=document.createElement('canvas'),src=renderer.domElement
 c.width=960;c.height=Math.round(960*src.height/src.width)
 const ctx=c.getContext('2d');ctx.drawImage(src,0,0,c.width,c.height)
 ctx.fillStyle='#071d32cc';ctx.fillRect(0,c.height-58,c.width,58);ctx.fillStyle='#fff2d9';ctx.font='22px Microsoft YaHei'
 ctx.fillText('云上青理    /    '+site[1]+'     ·     '+(dusk?'暮色':'日光')+'     '+score+' 分',24,c.height-21)
 let note=score+' 分 · 已收集'
 if(!book[site[0]]||book[site[0]].score<=score){
  book[site[0]]={score,url:c.toDataURL('image/jpeg',.87)}
  try{localStorage.setItem(key,JSON.stringify(book))}catch{note='存储不足，请点击下方照片下载'}
 }else note=score+' 分 · 已保留最高分'
 hintUntil=performance.now()+1600;$('guide').textContent=note
 if(!reduced){document.body.classList.add('flash');setTimeout(()=>document.body.classList.remove('flash'),95)}
 album()
}
async function init(){
 renderer=new T.WebGLRenderer({canvas:$('camera'),antialias:true})
 renderer.setPixelRatio(Math.min(1.5,devicePixelRatio))
 cam=new T.PerspectiveCamera(46,2,.5,2600);scene=new T.Scene()
 sun=new T.DirectionalLight(0xfff6da,2.1);hemi=new T.HemisphereLight(0xe7f6ff,0xb19f86,1.8)
 dome=sky();scene.add(sun,hemi,dome)
 const loader=new GLTFLoader()
 const [base,extra]=await Promise.all([loadCampus(loader),detail(loader,'architecture').catch(()=>null)])
 scene.add(base.scene);if(extra)scene.add(extra.scene)
 architecture150(scene)
 const ground=new T.Mesh(new T.PlaneGeometry(3600,3600),new T.MeshStandardMaterial({color:0x82906e}))
 ground.position.y=-2;ground.rotation.x=-Math.PI/2;scene.add(ground)
 new ResizeObserver(([entry])=>{
  const {width,height}=entry.contentRect
  if(!width||!height)return
  renderer.setSize(width,height,false);cam.aspect=width/height;cam.fov=cam.aspect<1.4?62:46;cam.updateProjectionMatrix();dirty=true
 }).observe($('viewfinder'))
 for(const s of stations){const b=document.createElement('button');b.textContent=s[1];b.dataset.id=s[0];b.onclick=()=>select(s);$('stations').append(b)}
 select(stations.find(x=>x[0]===args.get('place'))||stations[0])
 album();loaded=true;$('snap').disabled=false
 $('slider').oninput=e=>{play(false);t=e.target.value/1000;hintUntil=0;dirty=true}
 $('play').onclick=()=>play(!playing);$('sun').onclick=()=>{dusk=!dusk;light()};$('snap').onclick=capture
 addEventListener('keydown',e=>{
  if(e.repeat||e.target.matches('button,a'))return
  if(e.code==='Space'){e.preventDefault();play(!playing)}
  if(e.code==='Enter')capture()
 })
 enrich(loader,base.scene,()=>dirty=true);requestAnimationFrame(tick)
}
init().catch(e=>{console.error(e);$('guide').textContent='三维加载失败，请刷新或返回首页使用交互地图。'})
