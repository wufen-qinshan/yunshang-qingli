(()=>{
 let ctx,enabled=true
 try{enabled=localStorage.getItem('ql27-quiet151')!=='1'&&localStorage.getItem('ql27-sound')!=='0'}catch{}
 function sync(){for(const x of document.querySelectorAll('[data-sound]')){x.textContent=enabled?'音效 开':'音效 关';x.setAttribute('aria-pressed',String(enabled))}}
 function click(ok=false){
  if(!enabled||!window.AudioContext)return
  try{
   ctx??=new AudioContext();if(ctx.state==='suspended')ctx.resume().catch(()=>{})
   const n=ctx.sampleRate*(ok?.09:.044)|0,b=ctx.createBuffer(1,n,ctx.sampleRate),samples=b.getChannelData(0)
   for(let i=0;i<n;i++){
    const u=i/n;samples[i]=.11*(1-u)**5*(Math.random()-.5+Math.sin(i*(ok?.153:.232)*(1-u*.25)))
   }
   const s=ctx.createBufferSource();s.buffer=b;s.connect(ctx.destination);s.start()
  }catch{}
 }
 sync();window.click151=click
 document.addEventListener('click',e=>{
  const b=e.target.closest('a,button');if(!b||b.disabled)return
  if(b.hasAttribute('data-sound')){enabled=!enabled;try{localStorage.setItem('ql27-quiet151',enabled?'0':'1');if(enabled&&localStorage.getItem('ql27-sound')==='0')localStorage.setItem('ql27-sound','35')}catch{}sync()}
  if(b.id!=='seeFilm'&&!b.closest('#cinema'))click()
 },true)
})()