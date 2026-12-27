// Sample only sustained player/camera motion. Two slow windows reduce load,
// four fast ones restore detail. Ignore background tabs and initial shader stalls.
export function governor(start=2){
 let level=start,ms=0,count=0,score=0,skip=true
 return (dt,moving)=>{
  if(!moving||dt>500||dt<=0){
   ms=count=score=0;skip=true;return level
  }
  if(skip){skip=false;return level}
  ms+=dt;count++
  if(ms>=750){
   const avg=ms/count
   score=avg>32?Math.max(score,0)+1:avg<21?Math.min(score,0)-1:0
   ms=count=0
   if(score>=2||score<=-4){
    level=Math.max(0,Math.min(2,level+(score<0?1:-1)))
    score=0;skip=true
   }
  }
  return level
 }
}
export function createQuality(apply){
 const button=document.getElementById('quality')
 const panel=document.createElement('dialog')
 panel.id='qualityMenu';panel.setAttribute('aria-labelledby','qualityTitle')
 panel.innerHTML=`<div><h2 id="qualityTitle">画质与环境</h2><button aria-label="关闭画质设置" type="button">×</button></div>
 <p></p><section></section><small>画质选择会保存在本机。下方环境只影响漫游场景。</small>`
 document.body.append(panel)
 const presets=[
  ['auto','自动','根据移动时的流畅度调整，恢复后提高画质'],
  ['low','流畅','减少远景和草丛，适合手机长时间漫游'],
  ['balanced','均衡','控制远景和像素数量，保留环境细节'],
  ['high','高清','提高渲染分辨率，保留林带与人物投影'],
  ['ultra','极致','更高像素预算，适合性能充足的电脑']]
 const names=['流畅','均衡','高清']
 let mode='auto',level=2,measure
 try{const saved=localStorage.getItem('walk-quality');if(presets.some(([k])=>k===saved))mode=saved}catch{}
 if(new URLSearchParams(location.search).get('save')==='1')mode='low'
 if(new URLSearchParams(location.search).get('hd')==='1')mode='high'
 const options=presets.map(([k,label,desc])=>{
  const item=document.createElement('button')
  item.dataset.quality=k
  item.innerHTML='<strong>'+label+'</strong><span>'+desc+'</span><b aria-hidden="true">✓</b>'
  item.onclick=()=>{
   mode=k
   try{localStorage.setItem('walk-quality',mode)}catch{}
   reset();panel.close()
  }
  panel.querySelector('section').append(item)
  return item
 })
 function resize(){
  const ultra=mode==='ultra',fixed=mode==='high'||ultra
  const mobileDrive=new URLSearchParams(location.search).get('drive')==='1'&&(innerWidth<650||navigator.maxTouchPoints>0&&Math.min(innerWidth,innerHeight)<650)
  const ratio=Math.min(fixed?Math.max(1.45,devicePixelRatio):devicePixelRatio,[mobileDrive&&!fixed ? .8 : 1,1.32,ultra?2.6:mode==='high'?2:1.78][level],Math.sqrt([690000,1280000,ultra?4800000:mode==='high'?3600000:2600000][level]/(innerWidth*innerHeight)))
  apply(level,ratio)
  document.documentElement.dataset.quality=String(level)
  document.documentElement.dataset.qualityMode=mode
  button.textContent=mode==='auto'?'自动':mode==='ultra'?'极致':names[level]
  button.setAttribute('aria-label','画质与环境，当前'+names[level]);button.title='画质与环境 · '+names[level]
  panel.querySelector('p').textContent='当前为'+names[level]+'画质 · '+Math.floor(innerWidth*ratio)+' × '+Math.floor(innerHeight*ratio)
  options.forEach(item=>item.setAttribute('aria-pressed',String(item.dataset.quality===mode)))
 }
 function reset(){
  const phoneDrive=new URLSearchParams(location.search).get('drive')==='1'&&(innerWidth<650||navigator.maxTouchPoints>0&&Math.min(innerWidth,innerHeight)<650)
  level=mode==='auto'&&phoneDrive?0:mode==='auto'&&navigator.deviceMemory<=4?1:mode==='low'?0:mode==='balanced'?1:2
  measure=governor(level);resize()
 }
 panel.querySelector('button').onclick=()=>panel.close()
 panel.onclick=e=>{if(e.target===panel)panel.close()}
 button.onclick=()=>{window.dispatchEvent(new Event('portalopen'));panel.showModal()}
 addEventListener('resize',resize)
 reset()
 return {sample(dt,moving){
  if(mode!=='auto')return
  const next=measure(dt,moving&&!document.hidden)
  if(next!==level){level=next;resize()}
 }}
}
