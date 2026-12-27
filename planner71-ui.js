(function(){
'use strict';
const data=globalThis.QingliCampus71,solver=globalThis.QingliPlanner71,$=id=>document.getElementById(id);
const names=Object.fromEntries(data.places.map(p=>[p.id,p.name])),el=(tag,txt)=>{const e=document.createElement(tag);e.textContent=txt;return e;};
const selected=['p22','p00','p24'];let warning='';
for(const p of data.places)$('origin').add(new Option(p.name,p.id));$('origin').value='p29';
for(const c of ['全部',...new Set(data.places.map(p=>p.cat))])$('category').add(new Option(c,c));
const ns='http://www.w3.org/2000/svg',svg=(tag,attrs)=>{const e=document.createElementNS(ns,tag);for(const [k,v] of Object.entries(attrs))e.setAttribute(k,v);return e;};
const roads=new Set();for(const r of Object.values(data.routes)){const pts=r.shape.split(';');for(let i=1;i<pts.length;i++)roads.add([pts[i-1],pts[i]].sort().join(' '));}
const xy=[...roads].flatMap(e=>e.split(' ').map(p=>p.split(',').map(Number))),xs=xy.map(p=>p[0]),ys=xy.map(p=>p[1]);
const x0=Math.min(...xs)-65,y0=Math.min(...ys)-65,x1=Math.max(...xs)+65,y1=Math.max(...ys)+65;
function draw(res){
 const map=$('map');map.replaceChildren();map.setAttribute('viewBox',[x0,y0,x1-x0,y1-y0].join(' '));
 const base=svg('path',{d:[...roads].map(e=>'M'+e.replace(' ',' L')).join(' '),fill:'none',stroke:'#c5c1b8','stroke-width':4});map.append(base);
 for(const l of res.legs)map.append(svg('polyline',{points:l.shape.replaceAll(';',' '),fill:'none',stroke:'#b25431','stroke-width':9,'stroke-linejoin':'round','stroke-linecap':'round'}));
 const markers=new Map();for(const l of res.legs){const pts=l.shape.split(';');if(!markers.has(l.from))markers.set(l.from,pts[0]);if(!markers.has(l.to))markers.set(l.to,pts.at(-1));}
 if(!markers.size){const p=data.places.find(p=>p.id===res.start);markers.set(p.id,[p.x,p.y].join(','));}
 for(const [id,pt] of markers){const [cx,cy]=pt.split(',').map(Number);map.append(svg('circle',{cx,cy,r:30,fill:id===res.start?'#203e59':'#fffdf8',stroke:'#203e59','stroke-width':5}));const t=svg('text',{x:cx,y:cy+10,'text-anchor':'middle','font-size':31,fill:id===res.start?'white':'#203e59'});t.textContent=id===res.start?'起':1+res.ordered.indexOf(id);map.append(t);}
}
function choices(){
 const box=$('choices');box.replaceChildren();
 for(const p of data.places.filter(p=>p.id!==$('origin').value&&($('category').value==='全部'||p.cat===$('category').value))){
  const i=selected.indexOf(p.id),b=el('button',(i<0?'':(i+1)+' · ')+p.name);b.type='button';b.dataset.id=p.id;b.setAttribute('aria-pressed',String(i>=0));
  b.onclick=()=>{warning='';if(i>=0)selected.splice(i,1);else if(selected.length<8)selected.push(p.id);else warning='最多选 8 站，请先移除一站。';refresh();box.querySelector('[data-id="'+p.id+'"]')?.focus();};box.append(b);
 }
}
function refresh(){
 choices();const start=$('origin').value,mode=$('mode').value;
 try{
 const res=solver.solve(data,{start,stops:selected,budget:$('budget').valueAsNumber,dwell:$('dwell').valueAsNumber,roundTrip:$('back').checked,mode});
 $('count').textContent='已选 '+selected.length+' / 8 站';$('headline').textContent=selected.length?'从'+names[start]+'出发':'先选想去的地方';
 $('status').textContent=warning||(selected.length?(res.over?'所有站点均保留，超出预算 '+res.over+' 分钟。':res.deferred.length?'按预算最多可去 '+res.ordered.length+' 站，余下的站点列在下方。':'可走完全部站点，还剩 '+res.remaining+' 分钟。'):'在下方选择停靠点即可规划。');
 const metrics=$('metrics');metrics.replaceChildren();for(const s of [res.meters+' 米步行','步行 '+res.walk+' 分钟','停留 '+res.stay+' 分钟','共 '+res.total+' 分钟'])metrics.append(el('span',s));
 const legs=$('legs');legs.replaceChildren();for(const [i,l] of res.legs.entries()){const row=el('div','');row.className='leg';row.append(el('b',(i+1)+'. '+names[l.from]+' → '+names[l.to]),el('span',l.meters+' 米'));legs.append(row);}
 $('deferred').textContent=res.deferred.length?'本次未安排：'+res.deferred.map(id=>names[id]).join('、'):'';draw(res);
 }catch(e){$('status').textContent='请检查设置：'+e.message;for(const id of ['map','metrics','legs','deferred'])$(id).replaceChildren();}
}
$('origin').onchange=()=>{const pos=selected.indexOf($('origin').value);if(pos>=0)selected.splice(pos,1);warning='';refresh();};
for(const id of ['mode','budget','dwell','back','category'])$(id).addEventListener('input',()=>{warning='';refresh();});
refresh();
})();