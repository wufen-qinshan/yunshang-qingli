(async function(){
'use strict';
const $=id=>document.getElementById(id),G=window.QingliGIS76,N=window.QingliNetwork77,M=window.QingliMap106,D=window.Qingli69.core.campus,W=G.REF.grid[0],H=G.REF.grid[1],svg=$('map'),NS='http://www.w3.org/2000/svg';
let g,state={from:null,to:null,blocked:new Set(),mode:'from',result:null},view=[0,0,W,H],hold=null;
const pmap=new Map(D.places.map(p=>[p.id,p])),fmt=x=>Number(x).toFixed(1),el=(tag,content)=>{const e=document.createElement(tag);if(content!==undefined)e.textContent=content;return e;};
const S=(tag,attrs)=>{const e=document.createElementNS(NS,tag);for(const [k,v] of Object.entries(attrs))e.setAttribute(k,String(v));return e;};
function path(points,stroke,width,dash=''){return S('polyline',{points:points.map(p=>p.join(',')).join(' '),fill:'none',stroke,'stroke-width':width,'stroke-linecap':'round','stroke-linejoin':'round','stroke-dasharray':dash,'vector-effect':'non-scaling-stroke','pointer-events':'none'});}
function mark(layer,p,color,r,text){if(!p)return;const circle=S('circle',{cx:p[0],cy:p[1],r,fill:color,stroke:'#fff','stroke-width':3,'vector-effect':'non-scaling-stroke','pointer-events':'none'});layer.append(circle);if(text){const t=S('text',{x:p[0],y:p[1]+r*.32,fill:'#fff','font-size':r,'font-weight':'700','text-anchor':'middle','pointer-events':'none'});t.textContent=text;layer.append(t);}}
function showView(x,y,w,h){w=Math.max(W/8,Math.min(W,w));h=w*H/W;view=[Math.max(0,Math.min(W-w,x)),Math.max(0,Math.min(H-h,y)),w,h];svg.setAttribute('viewBox',view.join(' '));paint();}
function zoom(f){const w=view[2]*f,h=view[3]*f;showView(view[0]+(view[2]-w)/2,view[1]+(view[3]-h)/2,w,h);}
function setMode(mode){state.mode=mode;for(const b of document.querySelectorAll('[data-mode]')){const on=b.dataset.mode===mode;b.classList.toggle('on',on);b.setAttribute('aria-pressed',String(on));}svg.dataset.pan=String(mode==='pan');$('hint').textContent={from:'点击地图设置起点；选中后自动切换终点。',to:'点击地图设置终点；可重新选点或用右侧地点列表。',block:'点击附近路段模拟封闭，再点可恢复。',pan:'按住并拖动地图；用右上角按钮缩放。'}[mode];}
function coord(p){const q=G.point(...p);return q.easting.toFixed(2)+' E / '+q.northing.toFixed(2)+' N';}
function setEnd(which,p,id=null){state[which]=p?{p:[...p],id}:null;$(''+which).value=id||'';if(which==='from'&&p)setMode('to');$('progress').value=0;compute();}
function readParams(){const q=new URLSearchParams(location.search);for(const [name,rawkey] of [['from','a'],['to','b']]){
 const id=q.get(name),raw=q.get(rawkey);if(raw){const p=raw.split(',').map(Number);if(p.length===2&&p.every(Number.isFinite)&&G.inside(...p))state[name]={p,id:null};}
 if(!state[name]&&pmap.has(id))state[name]={p:g.anchors[id],id};
 $(''+name).value=state[name]?.id||'';
 }
 if(q.get('speed')&&/^[0-9]+$/.test(q.get('speed'))){const v=Number(q.get('speed'));if(v>=45&&v<=120&&v%3===0)$('speed').value=v;}
 if(q.get('block'))for(const v of q.get('block').split(',')){if(/^\d+$/.test(v)&&Number(v)<g.edges.length&&state.blocked.size<25)state.blocked.add(Number(v));}
 if(!state.from&&!state.to){state.from={p:g.anchors.p29,id:'p29'};state.to={p:g.anchors.p22,id:'p22'};$('from').value='p29';$('to').value='p22';}
 setMode(state.from?'to':'from');
}
function compute(){
 if(!g)return;
 $('sharebox').hidden=true;$('speedValue').textContent=$('speed').value+' m/min';state.result=null;
 if(state.from&&state.to){try{state.result=M.route(g,state.from.p,state.to.p,{blocked:[...state.blocked],speed:Number($('speed').value)});const r=state.result;let msg='蓝线仅计算吸附后沿路距离；虚线不是实际通道。';
 if(state.blocked.size){try{const ref=M.route(g,state.from.p,state.to.p);msg+=' 未封路基线 '+fmt(ref.distanceM)+' m，变化 '+(r.distanceM-ref.distanceM>=0?'+':'')+fmt(r.distanceM-ref.distanceM)+' m（如吸附位置改变，亦计入差值）。';}catch(e){}}
 $('status').textContent=msg;
 }catch(e){$('status').textContent=e.message;}}
 else $('status').textContent='请选择两个端点。';
 const walk=$('walkDirect151'),ok=state.result&&state.from?.id&&state.to?.id&&state.from.id!==state.to.id&&!state.blocked.size
 walk.hidden=!ok;walk.style.display=ok?'inline-block':'none'
 if(ok)walk.href='explore.html?from='+state.from.id+'&to='+state.to.id+'&go=1'
 const r=state.result;$('headline').textContent=r?'路线已计算':state.from&&state.to?'无法规划':'等待选点';$('metrics').replaceChildren();
 if(r){const n=el('div');n.className='metric-grid';for(const [k,v] of [['沿路距离',fmt(r.distanceM)+' m'],['预计步行',fmt(r.minutes)+' min'],['吸附间直距',fmt(r.directM)+' m'],['绕行系数',r.detour===null?'—':r.detour.toFixed(2)+' ×']]){const c=el('div',k);c.append(el('b',v));n.append(c);} $('metrics').append(n);}
 for(const id of ['progress','fit','export','share'])$(id).disabled=!r;
 if(!r)$('progressDetails').textContent='手动拖动，模拟沿路线前进。';
 $('positions').replaceChildren();for(const name of ['from','to']){const end=state[name];if(!end)continue;const d=el('div');d.className='position';d.append(el('strong',(name==='from'?'起点：':'终点：')+(end.id?pmap.get(end.id).name:'地图选点')),el('span','原选点 '+coord(end.p)));try{const snap=r?(name==='from'?r.from:r.to):M.snap(g,end.p,[...state.blocked]);d.append(el('span','吸附 '+coord(snap.point)+'（距原点 '+fmt(snap.gap)+' m，不计入路线）'));}catch(e){}$('positions').append(d);}
 $('closureList').replaceChildren();if(!state.blocked.size)$('closureList').append(el('li','未设置封路'));for(const i of state.blocked){const li=el('li','路段 #'+(i+1)+' · '+fmt(g.edges[i].lengthM)+' m');const b=el('button','取消');b.onclick=()=>{state.blocked.delete(i);compute();};li.append(b);$('closureList').append(li);} $('unblock').disabled=!state.blocked.size;
 paint();
}
let footprints={},labelAreas=[]
function labels151(){
 const layer=$('poi');layer.replaceChildren();labelAreas=[]
 const z=view[2]/Math.max(270,svg.clientWidth),h=22*z
 const priority=['p29','p22','p33','p12','p02','p23','p15','p20','p24','p25','p27','p31','p32']
 const order=new Set([state.from?.id,state.to?.id,...priority,...pmap.keys()])
 for(const id of order){
  if(!id)continue
  const p=pmap.get(id),w=(p.name.length*12+12)*z
  for(let dy of [0,h,-h]){
   const x=p.x-w/2,y=p.y-h/2+dy
   if(x<view[0]||x+w>view[0]+view[2]||y<view[1]||y+h>view[1]+view[3])continue
   if(labelAreas.some(m=>x<m.x+m.w+z&&x+w+z>m.x&&y<m.y+h+z&&y+h+z>m.y))continue
   const bg=S('rect',{x,y,width:w,height:h,rx:4*z,fill:'#fffffff0'})
   const txt=S('text',{x:x+w/2,y:y+15.5*z,fill:'#153949','font-size':12*z,'font-weight':650,'text-anchor':'middle'})
   txt.textContent=p.name;layer.append(bg,txt);labelAreas.push({x,y,w,h,id});break
  }
 }
}
function paint(){if(!g)return;labels151();const r=state.result,route=$('route'),straight=$('straight'),marks=$('markers'),blocked=$('blocked');for(const layer of [route,straight,marks,blocked])layer.replaceChildren();
 for(const i of state.blocked)blocked.append(path(g.edges[i].points,'#d2713c',6,'7 4'));
 const radius=Math.max(3,view[2]/85);
 if(r){straight.append(path([r.from.point,r.to.point],'#637b91',2,'7 4'));for(const s of [r.from,r.to])if(s.gap>.01){straight.append(path([s.raw,s.point],'#637b91',3,'4 4'));mark(marks,s.raw,'#8190a0',radius*.63,'');}
 if(r.path.length>1)route.append(path(r.path,'#fff',9),path(r.path,'#245caf',6));
 mark(marks,r.from.point,'#16847c',radius,'起');mark(marks,r.to.point,'#b45530',radius,'终');
 const f=Number($('progress').value)/100,p=M.progress(r.path,f);mark(marks,p.point,'#142d55',radius*.66,'');$('progressValue').textContent=$('progress').value+'%';$('progressDetails').textContent='模拟已走 '+fmt(p.distance)+' m / 剩余 '+fmt(p.total-p.distance)+' m。';
 }else{for(const n of ['from','to'])if(state[n])mark(marks,state[n].p,n==='from'?'#16847c':'#b45530',radius,n==='from'?'起':'终');}
}
function fit(){if(!state.result)return;const ps=state.result.path.concat(state.result.from.raw?[state.result.from.raw,state.result.to.raw]:[]),xs=ps.map(p=>p[0]),ys=ps.map(p=>p[1]),a=Math.min(...xs),b=Math.max(...xs),c=Math.min(...ys),d=Math.max(...ys),w=Math.max(b-a+150,(d-c+150)*W/H,W/8),h=w*H/W;showView((a+b-w)/2,(c+d-h)/2,w,h);}
function nearestEdge(p){return M.snap(g,p);}
function mapPoint(e){const x=new DOMPoint(e.clientX,e.clientY).matrixTransform(svg.getScreenCTM().inverse());return [x.x,x.y];}
svg.addEventListener('pointerdown',e=>{if(e.button!==0)return;hold={x:e.clientX,y:e.clientY,p:mapPoint(e),v:view.slice(),id:e.pointerId};svg.setPointerCapture(e.pointerId);});
svg.addEventListener('pointermove',e=>{if(!hold||hold.id!==e.pointerId||state.mode!=='pan')return;const now=mapPoint(e);showView(view[0]+hold.p[0]-now[0],view[1]+hold.p[1]-now[1],view[2],view[3]);});
svg.addEventListener('pointercancel',()=>{hold=null;});
svg.addEventListener('pointerup',e=>{if(!hold||hold.id!==e.pointerId)return;const drag=Math.hypot(e.clientX-hold.x,e.clientY-hold.y)>8;hold=null;if(drag||state.mode==='pan')return;const p=mapPoint(e);if(!G.inside(...p))return;
 if(state.mode==='block'){const s=nearestEdge(p);if(s.gap>35){$('hint').textContent='请在道路 35 米内点击。';return;}if(state.blocked.has(s.edge))state.blocked.delete(s.edge);else if(state.blocked.size<25)state.blocked.add(s.edge);else{$('hint').textContent='本次最多模拟封闭 25 个路段。';return;}compute();}
 else {
 const b=$('poiToggle').checked&&labelAreas.find(a=>p[0]>=a.x&&p[0]<=a.x+a.w&&p[1]>=a.y&&p[1]<=a.y+a.h)
 if(b)setEnd(state.mode,g.anchors[b.id],b.id)
 else setEnd(state.mode,p)
 }
});
for(const b of document.querySelectorAll('[data-mode]'))b.onclick=()=>setMode(b.dataset.mode);
for(const name of ['from','to'])$(name).onchange=()=>{const p=$(name).value;setEnd(name,p?g.anchors[p]:null,p||null);};
for(const b of document.querySelectorAll('[data-coord]'))b.onclick=()=>{try{const a=$('easting').value.trim(),c=$('northing').value.trim(),p=G.projectedToGrid(Number(a),Number(c));if(!a||!c||!G.inside(...p))throw Error('投影坐标须位于当前模型图幅内。');setEnd(b.dataset.coord,p);}catch(e){$('hint').textContent=e.message;}};
$('swap').onclick=()=>{[state.from,state.to]=[state.to,state.from];$('from').value=state.from?.id||'';$('to').value=state.to?.id||'';$('progress').value=0;compute();};
$('clear').onclick=()=>{state.from=state.to=null;$('from').value=$('to').value='';$('progress').value=0;setMode('from');compute();};
$('plus').onclick=()=>zoom(.67);$('minus').onclick=()=>zoom(1.5);$('reset').onclick=()=>showView(0,0,W,H);$('fit').onclick=fit;$('speed').oninput=compute;$('progress').oninput=paint;$('unblock').onclick=()=>{state.blocked.clear();compute();};
for(const [control,layer] of [['base','basemap'],['poiToggle','poi'],['roadToggle','roads']])$(control).onchange=()=>$(layer).style.display=$(control).checked?'':'none';
$('export').onclick=()=>{if(!state.result)return;const b=new Blob(['\uFEFF',M.projectedCSV(state.result)],{type:'text/csv;charset=utf-8'}),u=URL.createObjectURL(b),a=el('a');a.href=u;a.download='qingli-route106-EPSG4543.csv';a.click();setTimeout(()=>URL.revokeObjectURL(u),2000);};
$('share').onclick=()=>{const u=new URL(location.href);u.search='';for(const [n,k] of [['from','a'],['to','b']]){const e=state[n];if(e.id)u.searchParams.set(n,e.id);else u.searchParams.set(k,e.p.map(x=>x.toFixed(6)).join(','));}
 u.searchParams.set('speed',$('speed').value);if(state.blocked.size)u.searchParams.set('block',[...state.blocked].join(','));$('sharebox').hidden=false;$('shareurl').value=u.href;$('shareurl').focus();$('shareurl').select();};
 try{
 const res=await fetch('roads77.json');if(!res.ok)throw Error('模型路网资源未加载');g=N.build(await res.json(),D);$('counts').textContent=g.nodes.length+' 节点 / '+g.edges.length+' 道路段 / '+D.places.length+' 地点';
 for(const p of D.places)for(const n of ['from','to']){$(n).add(new Option(p.name+' · '+p.cat,p.id));}
 for(const n of ['from','to'])$(n).add(new Option('地图选点 / 未设置',''),0);
 for(const e of g.edges)$('roads').append(path(e.points,'#8497a5',1.3));
 svg.insertBefore($('poi'),$('route'))
 const buildings=S('g',{'pointer-events':'none'});svg.insertBefore(buildings,$('roads'))
 fetch('projections150.json').then(r=>r.json()).then(rows=>{
  for(const obj of Object.values(rows)){
   const q=obj.geometry
   for(const poly of q.type==='Polygon'?[q.coordinates]:q.coordinates){
    buildings.append(S('path',{d:poly.map(r=>'M'+r.map(p=>p.join(',')).join('L')+'Z').join(' '),fill:'#b1ced9',stroke:'#608297','fill-rule':'evenodd'}))
   }
  }
 }).catch(()=>{})
 new ResizeObserver(()=>{if(g)paint()}).observe(svg)
 readParams();compute();
 }catch(e){$('status').textContent='地图初始化失败：'+e.message;}
})();