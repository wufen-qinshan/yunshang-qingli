import {fly311} from './flight310.js'
import {scenery311} from './scenery311.js'
import {loadDetail} from './detail.js'
import {streamArchitecture} from './model.js'
import {visitURL,visitLabel,indoors} from './campus.js'
import {createPlanner} from './planner.js'
import {plan} from './walk.js'
import {matches,parseWalk,nearestGates} from './guide.js'
import {createLighting} from './lighting.js'
import * as T from './vendor/three.module.js'
import {OrbitControls} from './vendor/OrbitControls.js'
import {GLTFLoader} from './vendor/loaders/GLTFLoader.js'
import {grove} from './grove.js'
import {loadCampus,enrich} from './model.js'
import {fastCore,fastDecor} from './map303-model.js'
import placeData303 from './places.json' with {type:'json'}
const $=s=>document.querySelector(s), el=id=>$('#'+id)
const paths={
 walk:'M14 4a1.6 1.6 0 1 1-3.2 0A1.6 1.6 0 0 1 14 4M5 13l1-4 5-2 4 4 4 1M11 7l-1 7 5 3 1 5M10 14l-2 5-4 3',
 swap:'M7 3v17m-4-4 4 4 4-4m6 5V4m-4 4 4-4 4 4',
 down:'M6 9l6 6 6-6',
 search:'M20.8 21 16 16 M18 10.5a7.5 7.5 0 1 1-15 0 7.5 7.5 0 1 1 15 0',
 list:'M8 5h13M8 12h13M8 19h13M3 5h.4M3 12h.4M3 19h.4',
 out:'M6 18 18 6M7 6h11v11',x:'M6 6l12 12M18 6 6 18',plus:'M4 12h16M12 4v16',minus:'M4 12h16',
 fit:'M9 3H4v5m11-5h5v5M4 16v5h5m6 0h5v-5M15 12a3 3 0 1 1-6 0 3 3 0 0 1 6 0',
 full:'M8 3H3v5m13-5h5v5M3 16v5h5m8 0h5v-5',
 layers:'m2 7 10-5 10 5-10 5zM2 12l10 5 10-5M2 17l10 5 10-5',
 cube:'m12 2 9 5v10l-9 5-9-5V7zM3 7l9 5 9-5m-9 5v10',
 mouse:'M5 9a7 7 0 0 1 14 0v6a7 7 0 0 1-14 0zM12 6v4',
 pin:'M20 10q0 5-8 12-8-7-8-12a8 8 0 1 1 16 0M15 10a3 3 0 1 1-6 0 3 3 0 1 1 6 0',
 教学:'m1 9 11-6 11 6-11 6zM5 12v5q7 5 14 0v-5m3-2v7',
 生活:'M3 20V5m0 11h18v4m0-4v-5q0-2-2-2h-7v7M10 11a2 2 0 1 1-4 0 2 2 0 1 1 4 0',
 运动:'M21.5 12a9.5 9.5 0 1 1-19 0 9.5 9.5 0 1 1 19 0M4 7q10 0 13 13M7 20q9-5 10-16M3 14q4 1 9-11M13 21q0-7 8-9',
 服务:'M5 10v11h14V10M3 4h18l1 5q-2 4-5 1-2 3-5 0-3 3-5 0-3 3-5-1zM10 21v-6h4v6',
 校门:'M2 6h20M5 3h14M4 6v15h4V10h8v11h4V6M2 21h7m6 0h7',
}
const icon=(n,s=20)=>'<svg width="'+s+'" height="'+s+'" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="'+paths[n]+'"/></svg>'
document.querySelectorAll('i[data-i]').forEach(i=>i.innerHTML=icon(i.dataset.i))
const cats={教学:'#145fc6',生活:'#078a7f',运动:'#df612c',服务:'#8157c8',校门:'#3973a4'}
const map=el('map'), scene=new T.Scene(),cam=new T.OrthographicCamera(-1,1,1,-1,1,6500)
const v=(...args)=>new T.Vector3(...args),S=6237*.2/1650
const pos=(p,y=0)=>v((p.x-825)*S,y,(p.y-760.5)*S)
const economy303=new URLSearchParams(location.search).get('save')==='1'
let renderer
try{
 renderer=new T.WebGLRenderer({canvas:map,antialias:!economy303,alpha:true,powerPreference:economy303?'low-power':'default'})
}catch(e){throw new Error('WEBGL2_UNAVAILABLE: '+e.message)}
renderer.setPixelRatio(Math.min(devicePixelRatio,economy303?1:1.55,Math.sqrt((economy303?720000:2300000)/(innerWidth*innerHeight))))
renderer.shadowMap.enabled=!economy303
renderer.shadowMap.type=T.PCFSoftShadowMap
renderer.shadowMap.autoUpdate=false
const ctrl=new OrbitControls(cam,map)
ctrl.enableDamping=true;ctrl.dampingFactor=.12;ctrl.screenSpacePanning=false;ctrl.zoomToCursor=true
ctrl.maxPolarAngle=1.28;ctrl.minZoom=.55;ctrl.maxZoom=23
const sun=new T.DirectionalLight(0xfff6e0,2.28)
sun.position.set(-720,1050,480);sun.castShadow=!economy303
Object.assign(sun.shadow.camera,{left:-875,right:875,top:875,bottom:-875,near:50,far:2600})
sun.shadow.camera.updateProjectionMatrix()
sun.shadow.mapSize.setScalar(innerWidth>680?4096:2048)
sun.shadow.bias=-.00016;sun.shadow.normalBias=.32
const ambient=new T.HemisphereLight()
scene.add(sun,ambient)
const main=$('main'),mobile=()=>innerWidth<=680
let W,H,unit,dirty=true,places=[],current=null,tween=null,filter='',tour=-1,ground,modelMat,orthoMat,photo=false,showTags=true
const trip=['p29','p33','p22','p19','p02','p23','p25']
const topNames=['p22','p24','p23','p29','p19','p00','p25','p13','p04','p15','p31','p32','p12','p27']
const frame=(a,p)=>v().setFromSphericalCoords(1900,p,a)
const homeView=()=>({a:mobile()?.12:.32,p:mobile()?.59:.88,c:v(mobile()?66:-5,0,mobile()?-30:0),z:1})
function resize(){
 W=main.clientWidth;H=main.clientHeight;unit=mobile()?Math.max(1110/W,1320/H):Math.max(1520/W,980/H)
 Object.assign(cam,{left:-W*unit/2,right:W*unit/2,top:H*unit/2,bottom:-H*unit/2})
 renderer.setSize(W,H,false);cam.updateProjectionMatrix();dirty=true
 measureLabels()
}
function measureLabels(){
 const labels=el('labels'),hidden=labels.hidden
 labels.hidden=false
 for(const p of places)p.btn.hidden=false
 for(const p of places){p.w=p.btn.offsetWidth;p.hh=p.btn.offsetHeight}
 for(const p of places)p.btn.hidden=true
 labels.hidden=hidden
}
const planner=createPlanner({
 prepare(){stop();hideSearch()},
 changed(){dirty=true;el('labels').hidden=planner.active},
 focus(points,bounds,angle){
   const {left,right,top,bottom}=bounds
   const xs=points.map(p=>p[0]),ys=points.map(p=>p[1])
   const x1=Math.min(...xs),x2=Math.max(...xs),y1=Math.min(...ys),y2=Math.max(...ys)
   const tilt=angle??(photo?.001:.53)
   const hFactor=Math.cos(tilt)
   const zoom=T.MathUtils.clamp(Math.min((right-left)*unit/((x2-x1)*S+32),(bottom-top)*unit/((y2-y1)*S*hFactor+35)),.11,8.5)
   const c=pos({x:(x1+x2)/2,y:(y1+y2)/2})
   c.x-=(left+right-W)*unit/(2*zoom)
   c.z-=(top+bottom-H)*unit/(2*zoom*hFactor)
   move({a:0,p:tilt,c,z:zoom},680)
 },
 showPlace:select,leave:reset
})
ctrl.minZoom=.12
resize();window.addEventListener('resize',()=>{resize();planner.fit()})
function move({a=ctrl.getAzimuthalAngle(),p=ctrl.getPolarAngle(),c=ctrl.target.clone(),z=cam.zoom},duration=820){
 let start=ctrl.getAzimuthalAngle()
 tween={a:start,ad:Math.atan2(Math.sin(a-start),Math.cos(a-start)),p:ctrl.getPolarAngle(),pd:p-ctrl.getPolarAngle(),c:ctrl.target.clone(),end:c,z:cam.zoom,ze:T.MathUtils.clamp(z,ctrl.minZoom,ctrl.maxZoom),t:performance.now(),duration:matchMedia('(prefers-reduced-motion: reduce)').matches?0:duration}
}
let flightTick=null,flightScene,previewTime,requestedTime=null
function animate(t){
 flightTick?.(t)
 if(tween){
  const x=tween,k=x.duration?T.MathUtils.clamp((t-x.t)/x.duration,0,1):1,e=k*k*(3-2*k)
  ctrl.target.lerpVectors(x.c,x.end,e)
  cam.position.copy(ctrl.target).add(frame(x.a+x.ad*e,x.p+x.pd*e))
  cam.zoom=x.z*Math.pow(x.ze/x.z,e);cam.updateProjectionMatrix()
  if(k===1)tween=null
  dirty=true
 }
 ctrl.update()
 if(dirty){
  dirty=false
  if(flightTick)flightScene.reflect(renderer,economy303)
  renderer.render(scene,flightTick?flightScene.camera:cam)
  if(!flightTick)layout()
 }
 requestAnimationFrame(animate)
}
ctrl.addEventListener('start',()=>tween=null)
ctrl.addEventListener('change',()=>dirty=true)
function layout(){
 $('#north div').style.transform='rotate('+ctrl.getAzimuthalAngle()+'rad)'
 const dim=ctrl.getPolarAngle()<.08?'3D':'2D'
 if(el('flat').textContent!==dim)el('flat').textContent=dim
 const m=unit/cam.zoom,n=[500,200,100,50,20,10,5,2,1].find(n=>n/m<=110)||1
 el('scale').style.width=n/m+'px';if(el('scale').textContent!==n+' 米')el('scale').textContent=n+' 米'
 const project=([x,y])=>{
    const q=pos({x,y},.3).project(cam)
    return [(1+q.x)*W/2,(1-q.y)*H/2]
  }
 planner.drawBlocks(project)
 if(planner.active){planner.draw(project);return}
 const boxes=[],close=cam.zoom>1.65
 const visible=places.slice().sort((a,b)=>(a===current?-1:a.rank)-(b===current?-1:b.rank))
 const blocked=[$('.search'),el('cats'),el('results'),$('article'),$('aside'),el('layers'),el('hint'),$('footer')].filter(e=>e.offsetWidth).map(e=>e.getBoundingClientRect())
 const shown=new Set()
 for(const item of visible){
  const b=item.btn
  if(!showTags||item!==current&&((filter&&item.cat!==filter)||(!filter&&!close&&item.rank>=(mobile()?7:13))||(current&&!filter&&cam.zoom>2.4&&item.rank>13)))continue
  const u=pos(item,photo?0:item.h*S).project(cam),x=(1+u.x)*W/2,y=(1-u.y)*H/2-17,w=item.w,h=item.hh
  if(x<w/2+3||x>W-w/2-3||y<h+5||y>H-16)continue
  if(blocked.some(r=>x+w/2>r.left-5&&x-w/2<r.right+5&&y>r.top-innerHeight+H&&y-h<r.bottom-innerHeight+H))continue
  if(boxes.some(q=>Math.abs(x-q.x)<(w+q.w)/2+9&&Math.abs(y-q.y)<h+19))continue
  shown.add(b);b.style.transform='translate3d('+Math.round(x-w/2)+'px,'+Math.round(y-h)+'px,0)'
  boxes.push({x,y,w})
 }
 for(const p of places)if(p.btn.hidden===shown.has(p.btn))p.btn.hidden=!p.btn.hidden
}
function addPlace(p){
 p.rank=topNames.includes(p.id)?topNames.indexOf(p.id):99
 const b=document.createElement('button');p.btn=b
 b.className='marker'+(p.rank===0?' feature':'')
 b.style.setProperty('--col',cats[p.cat])
 b.innerHTML='<i>'+icon(p.cat,16)+'</i>';b.append(p.name)
 b.onclick=()=>select(p)
 el('labels').append(b)
 b.hidden=true
}
function selected(p){
 if(current){
  current.btn.classList.remove('selected')
  if(current.mesh)current.mesh.material.emissive.set(0)
 }
 current=p
 el('explore').href=p?'explore.html?place='+p.id:'explore.html'
 if(p){
  p.btn.classList.add('selected')
  if(p.mesh)p.mesh.material.emissive.set(0x174670)
 }
 dirty=true
}
const article=$('article'),results=el('results'),query=el('query')
function hideSearch(){
 query.value='';results.hidden=true;filter=''
 document.querySelectorAll('#cats button').forEach(b=>b.classList.remove('on'));dirty=true
}
function stop(){
 tour=-1;article.hidden=true;selected(null)
 el('tour').classList.remove('on');el('home').classList.add('on')
}
function reset(){
 history.replaceState(null,'',photo?'map.html?layer=photo':'map.html')
 planner.close(false);stop();hideSearch();move(photo?{...homeView(),a:0,p:.001}:homeView())
}
function select(p,index=-1){
 planner.close();hideSearch();stop();selected(p);tour=index
 history.replaceState(null,'','map.html?'+new URLSearchParams({...(index<0?{place:p.id}:{tour:String(index+1)}),...(photo?{layer:'photo'}:{})}))
 if(index>=0){el('home').classList.remove('on');el('tour').classList.add('on')}
 $('article small').textContent=index>=0?'校园漫游  '+(index+1)+' / '+trip.length:p.cat+' · 青海理工学院'
 $('article h2').textContent=p.name;$('article p').textContent=p.desc
 const action=el('actions');action.replaceChildren()
 function btn(s,cb){const b=document.createElement('button');b.textContent=s;b.onclick=cb;action.append(b)}
 if(index<0){
   if(indoors(p.id))btn(visitLabel(p.id),()=>location.href=visitURL(p.id))
   btn('步行漫游',()=>location.href='explore.html?place='+p.id)
   btn('环绕查看',()=>beginFlight(p))
   btn('收藏地点',()=>location.href='member.html?place='+p.id)
   btn('从这出发',()=>planner.open(p.id,p.id==='p22'?'p29':'p22'))
   btn('到这里',()=>planner.open(p.id==='p29'?'p22':'p29',p.id))
 }
 else{btn('退出',reset);if(index>0)btn('上一站',()=>visit(index-1));btn(index===trip.length-1?'结束漫游':'下一站',()=>index===trip.length-1?reset():visit(index+1))}
 article.hidden=false
 // Oblique views aligned with the plaza axis, western entrance and stadium tower.
 const shots={p33:[958,1117,1,.015,1.14,142],p23:[1430,1010,11,-.82,1.21,174],p25:[1417,1359,13,-.48,1.18,214]}
 if(!photo&&shots[p.id]){
  const [x,y,h,a,tilt,span]=shots[p.id]
  const zoom=Math.min(W*unit/span,H*unit/(span*.68))
  const center=pos({x,y},h)
  if(mobile())center.y-=(article.offsetHeight*.38)*unit/zoom
  move({c:center,a,p:tilt,z:zoom},1000)
  return
 }
 const gate=p.id==='p29'&&!photo,dist=gate?106:['p24','p25'].includes(p.id)?375:255
 move({c:pos(p,gate?11:mobile()?-6:4),a:photo?0:gate?.08:.36+(index>=0?index*.23:0),p:photo?.001:gate?1.275:1.02,z:Math.min(W*unit/dist*.86,H*unit/dist*.93)},1000)
}
function visit(i){select(places.find(p=>p.id===trip[i]),i)}
function list(cat=''){
 stop();filter=cat;results.replaceChildren();results.hidden=false
 document.querySelectorAll('#cats button').forEach(b=>b.classList.toggle('on',b.textContent===cat))
 const q=query.value.trim()
 const gates=nearestGates(places,q,plan)
 if(gates.length){
   for(const {from,to,trip} of gates){
     const b=document.createElement('button')
     b.textContent=from.name+' → '+to.name+(trip?' · 约 '+Math.round(trip.meters)+' 米':' · 暂时不通')
     b.onclick=()=>planner.open(from.id,to.id)
     results.append(b)
   }
   dirty=true;return
 }
 const tripQuery=parseWalk(places,q)
 if(tripQuery){
  const b=document.createElement('button')
  b.textContent=tripQuery.from.name+' → '+tripQuery.to.name+' · 规划路线'
  b.onclick=()=>planner.open(tripQuery.from.id,tripQuery.to.id)
  results.append(b);dirty=true;return
 }
 const rows=matches(places,q).filter(p=>!cat||p.cat===cat)
 for(const p of rows){
  const b=document.createElement('button');b.style.setProperty('--col',cats[p.cat])
  b.innerHTML='<i>'+icon(p.cat,18)+'</i>';b.append(p.name);const catText=document.createElement('span');catText.textContent=p.cat;b.append(catText)
  b.onclick=()=>select(p);results.append(b)
 }
 if(!rows.length)results.innerHTML='<p>未找到地点，试试“体育场”或“书院”。</p>'
 results.scrollTop=0;dirty=true
}
for(const [name,col] of Object.entries(cats)){
 const b=document.createElement('button');b.innerHTML='<i>'+icon(name)+'</i>'+name;b.style.setProperty('--col',col)
 b.onclick=()=>{query.value='';if(filter===name)hideSearch();else list(name)}
 el('cats').append(b)
}
query.oninput=query.onfocus=()=>list()
query.onkeydown=e=>{if(e.key==='Enter'&&!e.isComposing)$('#results button')?.click()}
el('all').onclick=()=>results.hidden?list():hideSearch()
el('close').onclick=reset
el('brand').onclick=()=>location.assign('./')
el('home').onclick=()=>{reset()}
el('reset').onclick=()=>planner.active?planner.fit():reset()
el('tour').onclick=()=>{if(places.length){visit(0)}}
el('plus').onclick=()=>move({z:cam.zoom*1.45},300)
el('minus').onclick=()=>move({z:cam.zoom/1.45},300)
el('north').onclick=()=>move({a:0})
el('flat').onclick=()=>{if(planner.active){planner.fit(ctrl.getPolarAngle()<.08?.64:.001);return}move(ctrl.getPolarAngle()<.08?{p:.9,a:.32}:{p:.001,a:0})}
el('tags').onclick=()=>{showTags=!showTags;el('tags').classList.toggle('on',showTags);dirty=true}
el('full').onclick=()=>document.fullscreenElement?document.exitFullscreen():document.documentElement.requestFullscreen()
const dialog=$('dialog')
el('dismiss').onclick=()=>dialog.close()
dialog.onclick=e=>{if(e.target===dialog)dialog.close()}
el('about').onclick=()=>{
 el('body').innerHTML='<small>青海省 · 西宁市</small><h2>青海理工学院</h2><p>学校坐落在西宁市城北区修远街 2 号，占地约 1641 亩。校园一期于 2023 年 9 月竣工交付。学校以工为主，发展高原生态环境科学、新材料与新能源开发、人工智能与网络安全等学科群。</p><p>从正南门出发，沿步行中轴穿过圆形广场，前方有圆形采光顶的建筑就是智慧学术中心。</p><a target="_blank" rel="noopener" href="https://www.qhit.edu.cn/xygk1/xxjj.htm">学校简介 ↗</a><a target="_blank" rel="noopener" href="http://zs.qhit.edu.cn/">招生就业 ↗</a>'
 dialog.showModal()
}
el('source').onclick=()=>{
 el('body').innerHTML='<small>校园可视化 · 学生作品</small><h2>地图说明</h2><p>本地图为学习展示作品，未经学校官方发布。校园范围、路网及建筑轮廓参考个人提供的 0.2 米分辨率 GeoTIFF 影像手工绘制。地点名称参考校园导览图，部分楼名与位置待核实。</p><p>圆形广场、教学楼和场馆参考秋景与雪景航拍重建。楼高、立面和景观均为近似表达。晚霞和星夜为模拟光照，亮灯与场馆开放情况无关。比例尺表示水平方向的近似距离。影像拍摄日期未知，实际通行请以现场指引为准。</p><p>单指旋转，双指平移或缩放。点选地标查看详情，点击指北针恢复朝北视角。</p><a target="_blank" rel="noopener" href="https://www.qhit.edu.cn/xyfw/xydt.htm">学校地图 ↗</a>'
 dialog.showModal()
}
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!dialog.open){query.blur();reset()}})
el('model').onclick=()=>planner.active?planner.fit():reset()
const ray=new T.Raycaster(),mouse=new T.Vector2()
let down,campus
map.onpointerdown=e=>{down=[e.clientX,e.clientY];hideSearch()}
map.onclick=e=>{
 if(planner.active||!down||Math.hypot(down[0]-e.clientX,down[1]-e.clientY)>5||!campus)return
 mouse.set(2*e.clientX/W-1,1-2*(e.clientY-innerHeight+H)/H)
 ray.setFromCamera(mouse,cam)
 const hit=ray.intersectObjects(photo?[ground]:[ground,...places.map(p=>p.mesh).filter(Boolean)],false)[0]
 if(!hit)return
 let p=places.find(p=>p.mesh===hit.object)
 if(!p)p=places.find(p=>{const q=pos(p),x=Math.abs(hit.point.x-q.x),z=Math.abs(hit.point.z-q.z);return ['p24','p25'].includes(p.id)?x<51&&z<91:photo&&x<27&&z<23})
 if(p)select(p);else if(current)stop()
}
function configure303(root,isCore){
 root.traverse(o=>{
  if(!o.isMesh)return
  if(o.material.map&&isCore){
   ground=o;modelMat=o.material;modelMat.map.anisotropy=Math.min(economy303?2:8,renderer.capabilities.getMaxAnisotropy())
  }else{
   o.castShadow=!economy303&&!o.name.includes("广场铺装")
   const p=places.find(p=>o.name.startsWith(p.id+'_'))
   if(p){p.mesh=o;if(p.id==='p29')p.h=32;o.material=o.material.clone()}
  }
  o.updateMatrix();o.matrixAutoUpdate=false;o.receiveShadow=!economy303&&!o.name.includes("广场铺装")
 })
}
function detail303(detail){
 if(!detail)return
 detail.scene.traverse(o=>{
  if(!o.isMesh||!o.name.includes('广场铺装'))return
  o.material=o.material.clone()
  o.material.polygonOffset=true;o.material.polygonOffsetFactor=-2;o.material.polygonOffsetUnits=-3
 })
 configure303(detail.scene,false);campus.add(detail.scene);dirty=true
}
function attachTimeControl(preview){
 previewTime=preview
 if(requestedTime!==null)previewTime(requestedTime)
}
function beginFlight(place=null){
 if(flightTick||!places.length)return
 tween=null;ctrl.enabled=false
 const params=new URLSearchParams(location.search)
 const modes311=['day','sunset','night','dawn']
 let saved
 try{saved=sessionStorage.getItem('light-preview')||localStorage.getItem('campus-light')}catch{}
 const oldTime=Math.max(0,modes311.indexOf(document.documentElement.dataset.light||params.get('time')||saved))
 if(!previewTime)document.documentElement.dataset.light=modes311[oldTime]
 const restore=place||current
 stop();hideSearch()
 const orbit=place?{place,radius:Math.max(88,Math.min(255,(place.mesh?new T.Box3().setFromObject(place.mesh).getSize(v()).length():134)*.96))}:null
 flightScene??=scenery311(scene)
 flightTick=fly311({
  places,orbit,
  pose(t,plate){flightScene.draw(t,orbit,innerWidth/innerHeight,economy303,plate);dirty=true},
  preview(i){requestedTime=i;document.documentElement.dataset.light=modes311[i];previewTime?.(i)},
  onLeave(){
   flightTick=null;ctrl.enabled=true;flightScene.hide();delete map.dataset.pool311
   requestedTime=null
   document.documentElement.dataset.light=modes311[oldTime];previewTime?.(oldTime)
   for(const key of ['flight','orbit','at','pause'])params.delete(key)
   history.replaceState(null,'','map.html'+(params.size?'?'+params:''))
   resize()
   if(restore)select(restore)
   else{move(homeView());el('home').focus()}
   dirty=true
  }
 })
 resize();flightTick(performance.now())
}
function background303(){
 const label=document.getElementById('map303Detail')
 const update=s=>{if(label)label.textContent=s}
 async function load(){
  update('原版核心已显示 · 正在补载建筑细节')
  const results=await Promise.allSettled([fastDecor(new GLTFLoader()),loadDetail(new GLTFLoader(),'architecture')])
  for(const r of results)if(r.status==='fulfilled')detail303(r.value)
  try{
   campus.traverse(o=>{if(o.isMesh&&o.name.startsWith('树阵_'))o.visible=false})
   grove(scene,campus,null,renderer,true)(825,760.5,0,0,0)
   createLighting({campus,scene,sun,ambient,renderer,onPreviewReady:attachTimeControl,onChange:()=>{dirty=true}})
  }catch(e){console.warn('Optional map detail',e)}
  document.documentElement.dataset.scenery=results.every(r=>r.status==='fulfilled')?'economy':'economy-core'
  update(results.every(r=>r.status==='fulfilled')?'省流 · 原版细节已补齐':'省流 · 部分细节未载入')
  dirty=true
 }
 requestAnimationFrame(()=>requestAnimationFrame(load))
}
async function init(){
 move(homeView(),0);animate(performance.now())
 let gltf,attachArchitecture,dressLighting
 if(economy303){
  gltf=await fastCore(new GLTFLoader())
  // Match the original daytime lighting for the first true model frame; the
  // interactive light controller and decorative geometry arrive afterwards.
  ambient.color.setHex(0xe8f4ff);ambient.groundColor.setHex(0xd1d9f4);ambient.intensity=1.63
  sun.color.setHex(0xffebd0);sun.intensity=2.76
 }else{
  attachArchitecture=streamArchitecture(new GLTFLoader())
  gltf=await loadCampus(new GLTFLoader())
 }
 campus=gltf.scene;places=placeData303
 configure303(campus,true);scene.add(campus)
 if(!economy303){
  campus.traverse(o=>{if(o.isMesh&&o.name.startsWith('树阵_'))o.visible=false})
  grove(scene,campus,null,renderer,true)(825,760.5,0,0,0)
  createLighting({campus,scene,sun,ambient,renderer,onPreviewReady:attachTimeControl,onMaterialReady:fn=>{dressLighting=fn},onChange:()=>{dirty=true}})
  attachArchitecture(detail=>{
   detail303(detail)
   detail.scene.traverse(dressLighting)
   renderer.shadowMap.needsUpdate=true;dirty=true
  })
 }
 modelMat=ground.material
 renderer.shadowMap.needsUpdate=true
 places.forEach(addPlace);measureLabels();planner.init(places)
 // Render first; a hidden loader is evidence of a real, drawn Three.js frame.
 renderer.render(scene,cam);dirty=true
 document.documentElement.dataset.map303Drawn=String(renderer.info.render.triangles)
 el('status').hidden=true
 if(economy303){document.documentElement.dataset.scenery='economy-core';background303()}
 else enrich(new GLTFLoader(),campus,()=>{renderer.shadowMap.needsUpdate=true;dirty=true})
 const params=new URLSearchParams(location.search)
 const target=places.find(p=>p.id===params.get('place'))
 if(params.get('flight')==='1')beginFlight()
 else if(params.has('orbit')&&places.some(p=>p.id===params.get('orbit')))beginFlight(places.find(p=>p.id===params.get('orbit')))
 else if(params.has('from')&&params.has('to'))planner.open(params.get('from'),params.get('to'),params.get('via'))
 else if(params.has('route'))planner.open()
 else if(params.has('tour'))visit(Math.min(trip.length-1,Math.max(0,(parseInt(params.get('tour'))||1)-1)))
 else if(target)select(target)
}
export const ready=init()
