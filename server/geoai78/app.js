(()=>{'use strict'
const $=id=>document.getElementById(id),canvas=$('canvas'),ctx=canvas.getContext('2d')
let cases={},mode='positive',points=[],labels=[],box=null,start=null,current=null,image=null,busy=false
function draw(){
 ctx.clearRect(0,0,1024,1024);if(image?.complete)ctx.drawImage(image,0,0,1024,1024)
 const r=start&&current?[Math.min(start[0],current[0]),Math.min(start[1],current[1]),Math.max(start[0],current[0]),Math.max(start[1],current[1])]:box
 if(r){ctx.strokeStyle='#ffcb55';ctx.lineWidth=4;ctx.setLineDash([12,7]);ctx.strokeRect(r[0],r[1],r[2]-r[0],r[3]-r[1]);ctx.setLineDash([])}
 points.forEach((p,i)=>{ctx.beginPath();ctx.arc(p[0],p[1],8,0,Math.PI*2);ctx.fillStyle=labels[i]?'#38fa8f':'#fc5353';ctx.fill();ctx.lineWidth=2;ctx.strokeStyle='white';ctx.stroke()})
 $('prompts').textContent=points.length+' 个提示点 · '+(box?'已框选':'未框选')+' · '+points.filter((p,i)=>labels[i]).length+' 个前景'
 $('run').disabled=busy||(!box&&!labels.includes(1));$('undo').disabled=busy||(!box&&!points.length)
}
function tile(){image=new Image();image.onload=draw;image.src='/tiles/'+$('tile').value+'.png';points=[];labels=[];box=null;start=current=null;$('resultCard').hidden=true;$('metrics').hidden=true;$('resultState').textContent='';draw()}
function preset(){const b=cases[$('tile').value];if(!b)return;points=b.points.map(p=>[...p]);labels=[...b.labels];box=[...b.box];draw()}
document.querySelectorAll('[data-mode]').forEach(b=>b.onclick=()=>{mode=b.dataset.mode;document.querySelectorAll('[data-mode]').forEach(x=>x.setAttribute('aria-pressed',String(x===b)))})
function pos(e){const r=canvas.getBoundingClientRect();return [Math.max(0,Math.min(1023.99,(e.clientX-r.left)*1024/r.width)),Math.max(0,Math.min(1023.99,(e.clientY-r.top)*1024/r.height))].map(x=>Math.round(x*100)/100)}
canvas.onpointerdown=e=>{if(busy||e.button!==0)return;canvas.setPointerCapture(e.pointerId);const p=pos(e);if(mode==='box'){start=p;current=p}else if(points.length<32){points.push(p);labels.push(mode==='positive'?1:0)}draw()}
canvas.onpointermove=e=>{if(start&&mode==='box'){current=pos(e);draw()}}
canvas.onpointerup=e=>{if(start){const p=pos(e),b=[Math.min(start[0],p[0]),Math.min(start[1],p[1]),Math.max(start[0],p[0]),Math.max(start[1],p[1])];if(b[2]-b[0]>3&&b[3]-b[1]>3)box=b;start=current=null;draw()}}
canvas.onpointercancel=()=>{start=current=null;draw()}
$('tile').onchange=tile;$('preset').onclick=preset;$('undo').onclick=()=>{if(points.length){points.pop();labels.pop()}else box=null;draw()}
$('clear').onclick=()=>{points=[];labels=[];box=null;draw()}
function metric(name,v){const d=document.createElement('div'),s=document.createElement('small'),b=document.createElement('b');s.textContent=name;b.textContent=String(v);d.append(s,b);return d}
async function json(url,body){const r=await fetch(url,body?{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)}:{});const j=await r.json();if(!r.ok)throw Error(j.error||r.status);return j}
async function status(){try{const j=await json('/api/status');$('state').textContent=(j.gpu?'GPU已检测':'GPU不可用')+' · '+(j.loaded?'模型已载入':'待推理载入')}catch(e){$('state').textContent='服务不可用'}}
$('run').onclick=async()=>{if(busy)return;busy=true;draw();$('tile').disabled=true;$('resultState').textContent='GPU 正在推理；首轮还需加载本地模型…';$('resultCard').hidden=true;$('metrics').hidden=true
 try{const r=await json('/api/predict',{tile:$('tile').value,box,points,labels});$('resultState').textContent='完成 · 真实模型输出';$('metrics').replaceChildren(metric('像元面积',r.area_m2.toFixed(2)+' m²'),metric('预测掩膜分数',r.predicted_iou_scores[r.selected].toFixed(3)),metric('推理耗时',r.seconds+' s'),metric('GPU峰值分配',r.peak_gpu_allocated_mib+' MiB'));$('metrics').hidden=false;$('overlay').src=r.files.overlay;$('geo').href=r.files.geojson;$('tiff').href=r.files.tiff;$('wkt').href=r.files.wkt;$('resultCard').hidden=false}
 catch(e){$('resultState').textContent=e.message+'（未生成替代结果）'}finally{busy=false;$('tile').disabled=false;draw();status()}}
$('release').onclick=async()=>{if(busy)return;try{await json('/api/release',{});$('resultState').textContent='已释放模型显存';status()}catch(e){$('resultState').textContent=e.message}}
(async()=>{try{const list=await json('/api/presets');cases=Object.fromEntries(list.map(x=>[x.tile,x]));tile();preset();status();try{const r=await json('/api/trial');$('trial').replaceChildren(...r.map(c=>{const d=document.createElement('div');d.textContent=c.label+' · '+c.area_m2.toFixed(2)+' m² · 分数 '+c.predicted_iou_scores[c.selected].toFixed(3)+' · '+c.seconds+'秒';return d}))}catch{}}catch(e){$('resultState').textContent=e.message}})()
})();