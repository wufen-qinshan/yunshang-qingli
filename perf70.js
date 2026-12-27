import {recordWindow} from './perf70-core.js';
export function installPerf70(renderer){
 const menu=document.querySelector('#qualityMenu');
 if(!menu||menu.querySelector('#perf70'))return;
 const box=document.createElement('aside');box.id='perf70';box.setAttribute('aria-label','漫游实测');
 box.innerHTML='<h3>漫游实测</h3><p>开始后沿同一路线走 6 秒，再到这里看结果。数据仅保存在当前页面。</p><output aria-live="polite">尚未采样</output><footer><button type="button" data-run>开始 6 秒实测</button><button type="button" data-low hidden>用流畅画质复测</button><button type="button" data-export hidden>下载 JSON</button></footer>';
 menu.append(box);
 const run=box.querySelector('[data-run]'),low=box.querySelector('[data-low]'),save=box.querySelector('[data-export]'),out=box.querySelector('output');
 const toast=document.createElement('div');toast.id='perf70Toast';toast.setAttribute('role','status');toast.hidden=true;document.body.append(toast);
 const level=()=>[document.documentElement.dataset.qualityMode,document.documentElement.dataset.quality].join(':');
 let active=false,raf=0,timer=0,lastSecond=null,reports=[];
 function message(s,timeout=0){clearTimeout(timer);toast.textContent=s;toast.hidden=!s;if(timeout)timer=setTimeout(()=>{toast.hidden=true},timeout);}
 function stop(reason){
  if(!active)return;active=false;cancelAnimationFrame(raf);run.disabled=low.disabled=false;
  out.textContent=reason+(reports.length?'；下载仍保留之前完成的记录。':'');
  message(reason,3200);
 }
 function start(){
  if(active||document.hidden)return;
  const canvas=renderer.domElement;if(renderer.getContext().isContextLost()){out.textContent='三维画面已中断，恢复后再试。';return}
  if(menu.open)menu.close();
  const begin=performance.now(),probe=recordWindow(begin,renderer.info.render.frame,level());
  active=true;lastSecond=6;run.disabled=low.disabled=true;out.textContent='正在采样';message('漫游实测 · 请按平时的方式移动，剩余 6 秒');
  function step(now){
   if(!active)return;
   if(document.hidden||renderer.getContext().isContextLost()){stop('采样已中止，请回到可见的三维画面后重试');return}
   let report;try{report=probe(now,renderer.info.render,level())}catch{stop('绘制计数已重置，请重新采样');return}
   if(!report){const left=Math.max(1,Math.ceil((6000-(now-begin))/1000));if(left!==lastSecond){lastSecond=left;message('漫游实测 · 剩余 '+left+' 秒')}raf=requestAnimationFrame(step);return}
   active=false;run.disabled=low.disabled=false;low.hidden=save.hidden=false;
   report.surface={width:canvas.width,height:canvas.height};
   report.resources={geometries:renderer.info.memory.geometries,textures:renderer.info.memory.textures};
   // No URL, coordinates, user name, session id, or device identifier.
   const prev=reports.at(-1);reports=[...reports.slice(-3),report];
   const fmt=n=>n==null?'无绘制':String(Math.round(n*10)/10);
   out.textContent='绘制 '+fmt(report.drawnIntervalsPerSec)+' 次/秒 · 帧间隔 P95 '+fmt(report.intervalP95Ms)+' ms\n空闲 '+report.idleIntervals+' / '+report.samples+' 次回调 · 单次绘制调用 P95 '+fmt(report.lastPassCallsP95)+(prev?'\n上次帧间隔 P95 '+fmt(prev.intervalP95Ms)+' ms（同路线才适合比较）':'');
   message('实测完成，可进入「设置 → 画质、季节与天气」查看',4500);
  }
  raf=requestAnimationFrame(step);
 }
 run.addEventListener('click',start);
 low.addEventListener('click',()=>{menu.querySelector('[data-quality="low"]')?.click();start()});
 save.addEventListener('click',()=>{
  if(!reports.length)return;
  const url=URL.createObjectURL(new Blob([JSON.stringify({version:70,reports},null,2)],{type:'application/json'}));
  const a=document.createElement('a');a.href=url;a.download='campus3d-render-v70.json';document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),10000);
 });
 document.addEventListener('visibilitychange',()=>{if(document.hidden)stop('切换到后台，本次采样已作废')});
 renderer.domElement.addEventListener('webglcontextlost',()=>stop('三维画面已中断，本次采样已作废'));
 addEventListener('pagehide',()=>stop('页面已离开，本次采样已作废'));
}
