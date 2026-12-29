// An opt-in camera track. Uses the map's existing renderer and campus meshes.
export function fly310({places,pose,onLeave}){
 const stops=[
  ['p29',-.24,.12,1.19,116,11],
  ['p33', .1,-.29,1.06,276,5],
  ['p22',-.48,.41,.82,265,21],
  ['p23',-.96,-.55,1.14,242,12],
  ['p22', .89,.21,.50,1060,4]
 ]
 const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches
 let clock=0,playing=!reduced,old=performance.now(),index=-1,done=false
 const bar=document.createElement('section')
 bar.id='flight310';bar.setAttribute('aria-label','三维飞越')
 bar.innerHTML=`<style>
 body.fly310{height:100dvh} body.fly310>header, body.fly310 main>:not(#map):not(#status){display:none!important}
 body.fly310 main{position:fixed!important;inset:0!important;width:100%!important;height:100dvh!important}
 #flight310{position:fixed;inset:0;z-index:1200;overflow:hidden;pointer-events:auto;color:white;background:linear-gradient(#05112577,transparent 22%,transparent 68%,#050e1ee0);display:flex;flex-direction:column;justify-content:space-between;padding:max(20px,env(safe-area-inset-top)) 4vw max(22px,env(safe-area-inset-bottom));box-sizing:border-box}
 #flight310>div{display:flex;align-items:center;justify-content:space-between;gap:8px}
 #flight310 h2{font-size:clamp(21px,3vw,40px);font-weight:550;letter-spacing:.09em;margin:0;color:white;text-shadow:0 2px 16px #0006}
 #flight310 small{color:white;letter-spacing:.16em;font-size:13px;text-shadow:0 1px 6px #001}
 #flight310 button,#flight310 a{display:inline-flex;align-items:center;justify-content:center;color:white;background:#061326bc;min-height:42px;border-radius:8px;padding:0 14px;border:1px solid #ffffff55;font-size:14px;text-decoration:none;cursor:pointer}
 #flight310 a{color:#112137;background:#ffdb9f;font-weight:600}
 #flight310 progress::-webkit-progress-value{background:#ffdb9f}
 #flight310 progress::-webkit-progress-bar{background:#ffffff35}
 #flight310 progress{display:block;width:100%;height:3px;border:0;accent-color:#ffdfad;margin:12px 0 16px}
 #flight310 nav{position:static;transform:none;left:auto;bottom:auto;height:auto;width:auto;padding:0;background:none;box-shadow:none;display:flex;align-items:center;gap:7px;flex-wrap:wrap}
 #flight310 a{margin-left:auto}
 @media(max-width:420px){#flight310 button,#flight310 a{padding:0 10px;font-size:13px}}
 </style><div><small>光迹　/　三维飞越</small><button data-close>退出飞越</button></div>
 <section><h2 aria-live="polite"></h2><progress aria-label="飞越进度" max="30" value="0"></progress><nav>
 <button data-back aria-label="上一站">←</button><button data-play></button><button data-next aria-label="下一站">→</button>
 <a>落地漫游 ↗</a></nav></section>`
 document.body.append(bar);document.body.classList.add('fly310')
 const $=s=>bar.querySelector(s)
 const button=$('[data-play]'),progress=$('progress')
 const sync=()=>button.textContent=clock>=30?'重播':playing?'暂停':'播放'
 function tick(t){
  if(done)return
  if(playing&&!document.hidden)clock=Math.min(30,clock+Math.max(0,Math.min(.12,(t-old)/1000)))
  old=t
  const i=Math.min(4,Math.floor(clock/6)),u=clock/6-i
  if(i===index&&!playing)return
  if(clock>=30){playing=false;sync()}
  const [id,a,b,p,span,h]=stops[i],place=places.find(x=>x.id===id)
  if(index!==i){
   index=i
   $('h2').textContent=i===4?'校园全景':place.name
   $('a').href='explore.html?place='+id+(new URLSearchParams(location.search).get('save')==='1'?'&save=1':'')
   bar.dataset.stop=id
  }
  progress.value=clock
  const e=reduced?.5:u*u*(3-2*u)
  pose(place,h,a+e*(b-a),p,span*(1.09-.18*e)*(i===0&&innerWidth<680?.7:1))
 }
 function skip(step){clock=Math.min(24,Math.max(0,(index+step)*6));index=-1;sync();tick(performance.now())}
 function end(){
  done=true;document.getElementById('map').removeEventListener('webglcontextlost',end);removeEventListener('keydown',key,true);removeEventListener('resize',resize)
  bar.remove();document.body.classList.remove('fly310');onLeave()
 }
 function key(e){
  if(!['Escape','ArrowRight','ArrowLeft','Space'].includes(e.code))return
  if(e.code==='Space'&&e.target.closest?.('button,a'))return
  e.preventDefault();e.stopImmediatePropagation()
  if(e.code==='Escape')end()
  else if(e.code==='Space')button.click()
  else skip(e.code==='ArrowRight'?1:-1)
 }
 function resize(){index=-1}
 button.onclick=()=>{if(clock>=30){clock=0;index=-1}playing=!playing;sync()}
 $('[data-back]').onclick=()=>skip(-1);$('[data-next]').onclick=()=>skip(1)
 $('[data-close]').onclick=end
 addEventListener('keydown',key,true);addEventListener('resize',resize)
 document.getElementById('map').addEventListener('webglcontextlost',end)
 sync();tick(old)
 return tick
}
