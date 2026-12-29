import {markers311,stops311} from './path311.js'
const photos={p29:['photo301-gate.jpg','正南门'],p33:['photo301-axis.jpg','校园中轴'],p22:['pool150.jpg','学术中心水庭'],p23:['photo301-arena.jpg','体育运动中心']}
const periods=['day','sunset','night','dawn'],titles=['晴昼','晚霞','星夜','晨曦']
const duration=30,stamp=t=>'00:'+String(Math.floor(t)).padStart(2,'0')
export function fly311({places,orbit,pose,preview,onLeave}){
 const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches
 const params=new URLSearchParams(location.search)
 const limit=t=>Math.min(duration,Math.max(0,t))
 let clock=limit(Number(params.get('at'))||0),playing=!reduced&&!params.has('pause'),old=performance.now(),index=-1,done=false
 let speed=1,redraw=true,comparing=false,mode=periods.indexOf(document.documentElement.dataset.light)
 if(mode<0)mode=0
 const bar=document.createElement('section')
 bar.id='flight310';bar.setAttribute('aria-label',orbit?'地标环绕':'三维飞越')
 bar.innerHTML=`<div class="top311"><small>光迹　/　${orbit?'地标环绕':'三维飞越'}</small><button data-time></button><button data-close>退出${orbit?'环绕':'飞越'}</button></div>
 <div class="split311" hidden>
  <img alt=""><span>校园实景</span><span>三维模型</span>
  <input type="range" min="3" max="97" value="50" aria-label="拖动比较实景和三维模型">
  <i></i><output hidden>正在读取校园照片…</output>
 </div>
 <section class="deck311">
  <div class="title311"><h2 aria-live="polite"></h2><button data-compare aria-pressed="false">实景对照</button></div>
  <div class="rail311"><input type="range" min="0" max="30" step=".01" value="0" aria-label="镜头进度"><progress aria-hidden="true" max="30" value="0"></progress><time></time></div>
  <nav><button data-back aria-label="上一站">←</button><button data-play></button><button data-next aria-label="下一站">→</button><button data-speed aria-label="切换播放速度">1×</button><a>落地漫游 ↗</a></nav>
 </section>`
 document.body.append(bar);document.body.classList.add('fly310')
 const $=s=>bar.querySelector(s)
 const play=$('[data-play]'),seek=$('.rail311 input'),rate=$('[data-speed]'),split=$('.split311'),compare=$('[data-compare]'),image=$('img')
 const modeBtn=$('[data-time]'),anchor=$('a')
 const sync=()=>{play.textContent=clock>=duration?'重播':playing?'暂停':'播放';if(!modeBtn.disabled)modeBtn.textContent=titles[mode]+' ◇';rate.textContent=speed+'×'}
 const place=()=>orbit?.place||places.find(p=>p.id===stops311[index])
 function landing(){
  const p=place(),q=new URLSearchParams({place:p.id,time:comparing&&p.id==='p22'?'night':periods[mode]})
  if(params.has('save'))q.set('save',params.get('save'))
  anchor.href='explore.html?'+q
 }
 function closeCompare(){
  if(comparing){preview(mode);modeBtn.disabled=false;sync();redraw=true}
  split.hidden=true;comparing=false;landing();compare.textContent='实景对照';compare.setAttribute('aria-pressed','false')
 }
 compare.onclick=()=>{
  if(comparing){closeCompare();return}
  const photo=photos[place().id]
  if(!photo)return
  playing=false;sync()
  comparing=true;redraw=true;split.hidden=false
  compare.textContent='关闭对照';compare.setAttribute('aria-pressed','true')
  if(place().id==='p22'){preview(2);modeBtn.textContent='星夜';modeBtn.disabled=true}
  landing()
  const output=$('output')
  output.hidden=false;output.textContent='正在读取校园照片…'
  image.hidden=true
  image.onload=()=>{output.hidden=true;image.hidden=false}
  image.onerror=()=>{output.textContent='照片未加载，请关闭对照后重试'}
  image.alt=photo[1]+'实景参考';image.src=photo[0]
 }
 $('.split311 input').oninput=e=>split.style.setProperty('--cut',e.target.value+'%')
 function tick(t){
  if(done)return
  if(playing&&!document.hidden)clock=limit(clock+Math.max(0,Math.min(.16,(t-old)/1000))*speed)
  old=t
  if(!playing&&!redraw)return
  const i=Math.min(4,Math.floor(clock/6))
  const render=redraw||!reduced||!playing||i!==index
  redraw=false
  if(clock>=duration){playing=false;sync()}
  if(index!==i){
   index=i
   const p=place()
   $('h2').textContent=!orbit&&i===4?'校园全景':p.name
   bar.dataset.stop=p.id;compare.hidden=!photos[p.id]||!orbit&&i===4
   landing()
  }
  const pct=clock/duration*100+'%'
  seek.value=clock;seek.style.setProperty('--played',pct)
  $('progress').value=clock
  const label=stamp(clock)+' / 00:30'
  if($('time').textContent!==label)$('time').textContent=label
  if(render)pose(reduced&&playing?(orbit?i*6:markers311[i]):clock,comparing?place().id:null)
 }
 function jump(t){
  closeCompare();clock=limit(t);redraw=true;sync()
  old=performance.now();tick(old)
 }
 function skip(step){
  if(orbit)jump((clock+step*5+duration)%duration)
  else jump(markers311[Math.min(4,Math.max(0,index+step))])
 }
 function end(){
  if(done)return
  done=true
  removeEventListener('keydown',key,true);removeEventListener('resize',resize);document.removeEventListener('visibilitychange',resume)
  document.getElementById('map').removeEventListener('webglcontextlost',end)
  bar.remove();document.body.classList.remove('fly310');onLeave()
 }
 function key(e){
  if(!['Escape','ArrowRight','ArrowLeft','Space'].includes(e.code))return
  if(e.code==='Space'&&e.target.closest?.('button,a'))return
  if(e.code.startsWith('Arrow')&&e.target.tagName==='INPUT')return
  e.preventDefault();e.stopImmediatePropagation()
  if(e.code==='Escape')comparing?closeCompare():end()
  else if(e.code==='Space')play.click()
  else skip(e.code==='ArrowRight'?1:-1)
 }
 function resize(){redraw=true}
 function resume(){old=performance.now()}
 seek.oninput=()=>{playing=false;jump(Number(seek.value))}
 play.onclick=()=>{closeCompare();if(clock>=duration)jump(0);playing=!playing;old=performance.now();sync()}
 rate.onclick=()=>{speed=speed===1?1.5:speed===1.5?2:speed===2?.5:1;sync()}
 modeBtn.onclick=()=>{closeCompare();mode=(mode+1)%4;preview(mode);redraw=true;sync();landing()}
 if(orbit){
  $('[data-back]').setAttribute('aria-label','后退五秒')
  $('[data-next]').setAttribute('aria-label','前进五秒')
 }
 $('[data-back]').onclick=()=>skip(-1);$('[data-next]').onclick=()=>skip(1)
 $('[data-close]').onclick=end
 addEventListener('keydown',key,true);addEventListener('resize',resize);document.addEventListener('visibilitychange',resume)
 document.getElementById('map').addEventListener('webglcontextlost',end)
 sync();tick(old)
 return tick
}
