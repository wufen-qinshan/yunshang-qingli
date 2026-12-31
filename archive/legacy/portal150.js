(()=>{
 const $=id=>document.getElementById(id),modal=$('cinema'),v=$('film'),trigger=$('seeFilm'),jump=$('intoFrame')
 const shots=[0,3.35,11.8,15.55,20.65,24],ids=['p22','p29','p33','p22','p23','p22']
 const chapters=[...document.querySelectorAll('#chapters button')]
 let pending=null
 function mark(t){
  const i=shots.findLastIndex(s=>s<=t)
  chapters.forEach((x,n)=>x.setAttribute('aria-pressed',String(n===i)))
  jump.href='lens150.html?place='+ids[i]+(i===5?'&dusk=1':'')
  jump.textContent='三维看'+['学术中心','正南门','中轴广场','学术中心','体育馆','学术中心暮色'][i]+' ↗'
 }
 function play(){v.play().catch(()=>{if(modal.open&&v.paused)$('filmNote').textContent='请点播放器继续，或下载 MP4 观看。'})}
 trigger.onclick=()=>{modal.showModal();if(!v.getAttribute('src'))v.src='light310-360.mp4';if(v.ended)v.currentTime=0;play()}
 $('closeFilm').onclick=()=>modal.close()
 modal.onclose=()=>{v.pause();trigger.focus({preventScroll:true})}
 v.ontimeupdate=()=>mark(v.currentTime)
 v.onerror=()=>$('filmNote').textContent='当前浏览器无法播放，请下载 MP4。'
 v.onloadedmetadata=()=>{if(pending!==null)v.currentTime=pending;pending=null}
 chapters.forEach((x,i)=>x.onclick=()=>{const t=shots[i]+.05;if(v.readyState)v.currentTime=t;else pending=t;mark(t);play()})
 mark(0)
 addEventListener('pagehide',()=>v.pause())
 if(location.hostname==='127.0.0.1')$('roofLink').hidden=false
})()