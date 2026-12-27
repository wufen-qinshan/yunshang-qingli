// 星野邮差 · Campus courier time trials, driven by the existing metric footpath graph.
import * as T from './vendor/three.module.js'
import {plan} from './walk.js'
import {unit,elevation,makeTrack} from './terrain.js'
export const routes=[
 ['书院急件','唐古书院 → 西海书院','把社团迎新信送到隔壁书院。','p02','p03',32,1],
 ['南门来信','正南门 → 圆形广场','沿中轴路，送出高原第一张明信片。','p29','p33',54,2],
 ['课间接力','学思楼 → 唐古书院','下课铃响了，带上同学落下的笔记。','p19','p02',49,1],
 ['午间专递','学思楼 → 丁香园','转过两个路口，给食堂送去志愿者名单。','p19','p12',78,2],
 ['观星之约','智慧学术中心 → 学思楼','天文社的观测图，等你送到讲台。','p22','p19',92,2]
]
// The tutorial starts on the straight path between the two courtyards.
function course(a,b){
 const route=plan(a,b)
 if(!route||a!=='p02'||b!=='p03'||route.points.length!==5)return route
 const points=route.points.slice(1,-1)
 const meters=points.slice(1).reduce((d,[x,y],i)=>d+unit*Math.hypot(x-points[i][0],y-points[i][1]),0)
 return {...route,points,meters}
}
export function makeCourse(id){
  const [,,,a,b,limit]=routes[id],path=course(a,b)
  if(!path)return
  const at=makeTrack(path),stops=[]
  let d=0
  path.points.slice(1).forEach(([x,y],i)=>{
   const [u,v]=path.points[i],len=Math.hypot(u-x,v-y)*unit
   for(let j=1;j<=Math.ceil(len/28);j++){
    const step=d+len*j/Math.ceil(len/28)
    if(step-(stops.at(-1)||0)>6)stops.push(step)
   }
   d+=len
  })
  if(d-stops.at(-1)<6)stops[stops.length-1]=d
  else stops.push(d)
  return {at,stops,points:stops.map(at),limit,meters:path.meters}
}
const $=id=>document.getElementById(id)
const signal=detail=>dispatchEvent(new CustomEvent('ql-chime',{detail}))
function read(){
 try{const data=JSON.parse(localStorage.getItem('ql-runs-27'));return data&&typeof data==='object'&&!Array.isArray(data)?data:{}}catch{return {}}
}
export function courier(scene,move,atlas){
 const panel=document.createElement('dialog')
 panel.id='relay27';panel.className='qPanel';panel.setAttribute('aria-label','星野邮差')
 const hud=document.createElement('button')
 hud.id='runHud';hud.hidden=true
 hud.innerHTML='<i>↑</i><span><b></b><small></small></span><strong></strong><em>Ⅱ</em>'
 document.body.append(panel,hud)
 const arrow=hud.firstElementChild,sub=hud.querySelector('small'),clock=hud.querySelector('strong')
 const actual=read(),group=new T.Group()
 scene.add(group);group.visible=false
 const gold=new T.MeshBasicMaterial({color:0xffbd3f,side:T.DoubleSide})
 const cream=new T.MeshBasicMaterial({color:0xfffeda,side:T.DoubleSide})
 const teal=new T.MeshBasicMaterial({color:0x00d6c6,side:T.DoubleSide})
 function part(geo,mat,parent=group){
  const m=new T.Mesh(geo,mat);parent.add(m);return m
 }
 const ring=part(new T.RingGeometry(3.55,3.8,56),gold)
 ring.rotation.x=-Math.PI/2
 const core=part(new T.RingGeometry(.94,1.08,36),cream)
 core.rotation.x=-Math.PI/2
 const pillar=part(new T.CylinderGeometry(.13,.5,6,12),new T.MeshBasicMaterial({color:0xffec94,transparent:true,opacity:.32,depthWrite:false}))
 pillar.position.y=3
 const token=new T.Group();group.add(token)
 part(new T.OctahedronGeometry(.63),gold,token).scale.set(.8,1.55,.8)
 part(new T.TorusGeometry(1.17,.06,6,32),cream,token)
 const trail=new T.InstancedMesh(new T.ConeGeometry(.42,.88,3).rotateX(-Math.PI/2),teal,160)
 trail.frustumCulled=false;trail.visible=false;scene.add(trail)
 const point=new T.Object3D()
 let run=null,prev=0,stopped=true
 function dialog(html){
  dispatchEvent(new Event('portalopen'))
  panel.innerHTML=html
  if(!panel.open)panel.showModal()
  panel.scrollTop=0
 }
 const head=title=>'<div class="qHead"><h2>'+title+'</h2><button aria-label="关闭" data-do="close">×</button></div>'
 const best=k=>Number.isFinite(actual[k]?.seconds)?actual[k].seconds.toFixed(1)+' 秒 · '+actual[k].stars+' ★':'待签收'
 function open(){
  if(run?.match){run.match.board();return}
  if(run){
   stopped=true
   dialog(head('途中休息')+'<p>'+routes[run.id][0]+'　已过 '+run.index+' / '+run.points.length+' 站</p><div class="relayBtns"><button data-do="close">继续配送</button><button data-do="rescue">回上站 +3 秒</button><button data-go="'+run.id+'">重新出发</button><button data-do="leave">结束挑战</button></div>')
   return
  }
  const completed=routes.filter((_,k)=>Number.isFinite(actual[k]?.seconds)).length
  dialog(head('星野邮差')+'<a href="game.html" style="display:inline-block;color:#ffc878;margin:10px 0">追风计划 · 游戏大厅</a>'+'<div class="dispatch27"><section><div class="manifest27">青理邮局　 /　 签收 '+completed+' ／ 5</div><div class="runs">'+routes.map(([name,road],i)=>
   '<button data-pick="'+i+'" aria-pressed="false"><i>0'+(i+1)+'</i><span><b>'+name+'</b><small>'+road+'</small></span><em>'+best(i)+'</em></button>'
  ).join('')+'</div></section><section id="mission27"><div class="gps27"><canvas width="880" height="510" aria-label="校园路线预览"></canvas><span>↑ 北</span></div><div id="brief27"></div></section></div><p class="rules27">穿过金圈，靠近中心得精准章。W 或上推摇杆出发，A / D 转向，空格刹车，J 暂停。出发会结束导航，成绩保存在本机。</p>')
  if($('companions')){
   const b=document.createElement('button')
   b.id='teamStart';b.textContent='组队竞速'
   b.onclick=()=>{panel.close();window.wantRace28=true;window.course28=lastRoute;$('companions').click();window.openRace28?.(lastRoute)}
   panel.querySelector('.manifest27').append(b)
  }
  select(lastRoute)
 }
 let lastRoute=0
 function select(id){
  lastRoute=id
  for(const btn of panel.querySelectorAll('[data-pick]'))btn.setAttribute('aria-pressed',String(Number(btn.dataset.pick)===id))
  panel.querySelector('[data-pick="'+id+'"]').scrollIntoView({block:'nearest',inline:'nearest'})
  const [name,road,desc,a,b,time,mode]=routes[id],path=course(a,b)
  if(!path){$('brief27').textContent='当前道路关闭';return}
  $('brief27').innerHTML='<div><b>'+name+'</b><span>'+Math.round(path.meters)+' m　/　'+(mode===1?'单车':'电动车')+'　/　'+time+' s</span></div><p>'+desc+'</p><div class="launch27"><button data-do="close">自由漫游</button><button data-go="'+id+'">接单出发　→</button></div>'
  const canvas=panel.querySelector('canvas'),g=canvas.getContext('2d')
  const xs=path.points.map(p=>p[0]),ys=path.points.map(p=>p[1])
  const cx=(Math.min(...xs)+Math.max(...xs))/2,cy=(Math.min(...ys)+Math.max(...ys))/2
  const s=Math.min(3.55,676/Math.max(1,Math.max(...xs)-Math.min(...xs)),372/Math.max(1,Math.max(...ys)-Math.min(...ys)))
  const project=([x,y])=>[440+(x-cx)*s,255+(y-cy)*s]
  g.fillStyle='#153942';g.fillRect(0,0,880,510)
  g.save();g.filter='grayscale(1) contrast(1.3)';g.globalAlpha=.43
  g.drawImage(atlas,440-cx*s,255-cy*s,1650*s,1521*s);g.restore()
  g.fillStyle='#06293174';g.fillRect(0,0,880,510)
  g.lineJoin=g.lineCap='round';g.beginPath()
  for(const pt of path.points)g.lineTo(...project(pt))
  g.lineWidth=19;g.strokeStyle='#112626';g.stroke()
  g.lineWidth=10;g.strokeStyle='#ffe197';g.stroke()
  for(const k of [0,1]){
   const [x,y]=project(path.points.at(k?-1:0))
   g.beginPath();g.arc(x,y,28,0,Math.PI*2);g.fillStyle=k?'#ffbb51':'#80edd6';g.fill()
   g.lineWidth=5;g.strokeStyle='#142d33';g.stroke()
   g.fillStyle='#102b32';g.textAlign='center';g.textBaseline='middle';g.font='bold 30px system-ui';g.fillText(k?'终':'起',x,y)
  }
 }

 function relocate(){
  const {stops,index,at}=run
  const d=index?stops[index-1]:0
  move(at(d),at(d+1),routes[run.id][6])
 }
 function flag(){
  const {points,index,stops,at}=run
  const [a,b]=points[index]
  group.position.set((a-825)*unit,elevation(a,b)*unit+.17,(b-760.5)*unit)
  group.visible=trail.visible=true
  trail.count=0
  for(let d=(index?stops[index-1]:0)+3;d<stops[index]-3;d+=3.5){
   const [x,y]=at(d),[u,v]=at(d+.35)
   point.position.set((x-825)*unit,elevation(x,y)*unit+.17,(y-760.5)*unit)
   point.rotation.y=-Math.atan2(u-x,y-v);point.updateMatrix()
   trail.setMatrixAt(trail.count++,point.matrix)
  }
  trail.instanceMatrix.needsUpdate=true
 }
 function start(id,match=null){
  const [name,road,desc]=routes[id],path=makeCourse(id)
  if(run||!path)return false
  const {at,limit,stops}=path
  run={id,match,at,limit,stops,points:path.points,index:0,time:0,hits:0,begun:false}
  $('radar').disabled=true;panel.close();stopped=false;window.racing27=true
  document.body.classList.add('racing27')
  relocate();flag();hud.hidden=false;hud.title=desc
  hud.querySelector('b').textContent=name+' · '+road.split(' → ')[1]
  if(match){
   document.body.classList.add('sprint28')
   hud.querySelector('em').textContent='排名'
   sub.textContent='等待发车';clock.textContent='3'
   dispatchEvent(new Event('portalopen'))
  }else signal('start')
  return true
 }
 function leave(){
  const prevMatch=run?.match
  document.body.classList.remove('sprint28')
  hud.querySelector('em').textContent='Ⅱ'
  $('radar').disabled=false;run=null;window.racing27=false;hud.hidden=true;group.visible=trail.visible=false
  document.body.classList.remove('racing27')
  dispatchEvent(new Event('portalopen'))
  dispatchEvent(new Event('ql-draw'))
  prevMatch?.left()
 }
 function finish(success){
  const {time,limit,id,hits,points}=run
  const stars=success?1+Number(time<limit*.8)+Number(time<limit*.62&&hits>=points.length*.4):0
  const newBest=success&&(!Number.isFinite(actual[id]?.seconds)||time<actual[id].seconds)
  let local=true
  if(newBest){
   actual[id]={seconds:time,stars}
   try{localStorage.setItem('ql-runs-27',JSON.stringify(actual))}catch{local=false}
  }
  leave()
  lastRoute=id
  dialog(head(success?'信件已签收':'派送超时')+'<div class="relayIntro"><b>'+routes[id][0]+'　'+('★'.repeat(stars))+'</b><p>'+time.toFixed(1)+' 秒 · 精准过站 '+hits+' / '+points.length+(newBest?(local?' · 本机新纪录':' · 本次最快，存储不可用'):'')+'</p></div><div class="relayBtns"><button data-go="'+id+'">再试一次</button><button data-do="list">其他任务</button><button data-do="close">自由漫游</button></div>')
  if(success)signal('win')
 }
 panel.onclick=e=>{
  const btn=e.target.closest('button')
  if(!btn)return
  if(btn.dataset.pick!=null)return select(Number(btn.dataset.pick))
  if(btn.dataset.go!=null){if(run&&!run.match)leave();return start(Number(btn.dataset.go))}
  if(btn.dataset.do==='list')return open()
  if(btn.dataset.do==='leave')leave()
  if(btn.dataset.do==='rescue'&&run){run.time+=3;relocate()}
  panel.close()
 }
 panel.onclose=()=>{stopped=false;prev=performance.now()}
 hud.onclick=open
 document.addEventListener('visibilitychange',()=>{prev=performance.now();if(document.hidden&&run&&!run.match&&!document.querySelector('dialog[open]'))open()})
 function frame(now,x,y,yaw,meters){
  const dt=Math.max(0,now-prev)/1000;prev=now
  if(!run)return false
  if(run.match){
   run.time=(performance.now()-run.match.startAt)/1000
   if(run.time<0){
    const sec=Math.min(3,Math.ceil(-run.time))
    if(run.beat!==sec){run.beat=sec;signal('tick');run.match.count(sec)}
    sub.textContent='准备出发 · 可按住 W';clock.textContent=String(sec)
    arrow.style.transform='';clock.classList.remove('urgent')
    return true
   }
   if(!run.begun){run.begun=true;signal('start');run.match.count(0)}
   if(run.waiting||run.time>=run.limit){
    sub.textContent=run.waiting?'已到达 · 正在确认':'计时结束 · 正在结算'
    return false
   }
  }else{
   if(stopped||document.hidden||document.querySelector('dialog[open]'))return false
   if(meters>.001)run.begun=true
   if(run.begun)run.time+=dt
   if(run.time>=run.limit){finish(false);return true}
  }
  const [a,b]=run.points[run.index]
  const gap=Math.hypot(x-a,y-b)*unit
  token.position.y=2.25+(document.documentElement.classList.contains('quiet27')?0:.19*Math.sin(now*.004))
  token.rotation.y=-yaw
  arrow.style.transform='rotate('+(Math.atan2(a-x,y-b)-yaw)+'rad)'
  clock.textContent=(run.limit-run.time).toFixed(1)+'s'
  clock.classList.toggle('urgent',run.limit-run.time<8)
  sub.textContent=(run.begun?'第 '+(run.index+1)+' / '+run.points.length+' 站 · '+Math.ceil(gap)+' m':'按 W 或推摇杆出发')
  if(gap<3.8){
   if(gap<2.1||Math.abs((a-x)*Math.cos(yaw)+(b-y)*Math.sin(yaw))*unit<1.38)run.hits++
   const last=++run.index===run.points.length
   if(run.match){
    if(last){run.waiting=true;group.visible=trail.visible=false;dispatchEvent(new Event('portalopen'))}
    else{flag();signal('gate')}
    run.match.gate(run.index,x,y)
   }else if(last)finish(true)
   else{flag();signal('gate')}
  }
  return true
 }
 function radar(ctx){
  if(!run||run.waiting)return
  const p=run.points[run.index]
  ctx.beginPath();ctx.moveTo(...run.at(run.index?run.stops[run.index-1]:0))
  run.points.slice(run.index).forEach(pt=>ctx.lineTo(...pt))
  ctx.strokeStyle='#0c564e';ctx.lineWidth=7;ctx.stroke()
  ctx.beginPath();ctx.arc(...p,9,0,Math.PI*2);ctx.fillStyle='#ffae22';ctx.fill();ctx.strokeStyle='white';ctx.lineWidth=3;ctx.stroke()
  run.match?.peers(ctx)
 }
 return {open,frame,radar,leave,
  lineup:(id,match)=>start(id,match),
  locked:()=>!!run?.match&&(performance.now()<run.match.startAt||run.waiting||run.time>=run.limit),
  release(match){if(run?.match===match){run.match=null;leave()}}
 }
}
