const $=id=>document.getElementById(id), relations={apart:'分离',touch:'接触',overlap:'重叠'}, kinds={segmentation:'单期分割',change:'变化候选',reference:'人工参考'}
const el=(tag,t)=>Object.assign(document.createElement(tag),{textContent:t})
let data,roof,visible=[],selected,both=false
function rings(g){return g.type==='Polygon'?g.coordinates:g.coordinates.flat()}
function draw(){
 const svg=$('board'),score=selected?.scores[roof.id],rr=rings(roof.plan),ss=selected?rings(selected.plan):[]
 svg.replaceChildren()
 const pts=(both?rr.concat(ss):rr).flat(),xs=pts.map(p=>p[0]),ys=pts.map(p=>p[1])
 const a=Math.min(...xs),b=Math.max(...xs),c=Math.min(...ys),d=Math.max(...ys),k=Math.min(407/(b-a),304/(d-c))
 const xy=([x,y])=>[240+(x-(a+b)/2)*k,190+(y-(c+d)/2)*k]
 function add(tag,attrs,t=''){const v=document.createElementNS(svg.namespaceURI,tag);for(const [k,s] of Object.entries(attrs))v.setAttribute(k,s);v.textContent=t;svg.append(v)}
 function path(rs,color){if(rs.length)add('path',{d:rs.map(r=>'M'+r.map(xy).join('L')+'Z').join(' '),stroke:color,'stroke-width':2,fill:color,'fill-opacity':.3,'fill-rule':'evenodd'})}
 path(rr,'#127a61');path(ss,'#d6731a')
 const [cx,cy]=xy(roof.point)
 add('circle',{cx,cy,r:4,fill:'#163d37',stroke:'white'})
 add('text',{x:435,y:28,fill:'#193c45'},'N ↑')
 const length=[1,2,5,10,20,50,100,200,500].filter(n=>n*k/.756<=123).pop()
 add('path',{d:'M18 360h'+length*k/.756,stroke:'#163d37','stroke-width':3})
 add('text',{x:18,y:351},length+' m')
 $('fit').textContent=both?'聚焦屋顶':'查看两者'
 $('fit').disabled=!selected
 $('summary').textContent=(roof.source==='trace'?'手绘面积 ':'模型投影 ')+roof.area+' m²'+(selected?'　/　'+selected.label+' · '+relations[score.relation]+(!both&&score.relation==='apart'?'，可点「查看两者」缩放':''):'')
 $('metrics').replaceChildren()
 if(score)for(const [key,val] of [['交叠面积',score.overlap+' m²'],['最近间距',score.gap+' m'],['屋顶覆盖率',score.coverage+'%'],['斑块占比',score.share+'%'],['交并比',score.iou],['斑块面积',selected.area+' m²']]){
  const s=el('span',key);s.append(el('b',val));$('metrics').append(s)
 }
}
function render(){
 const id=roof.id
 const quick=['p22','p02','p23','p11','p20','p26']
 $('allBuildings').replaceChildren(...data.roofs.slice().sort((a,b)=>a.id.localeCompare(b.id)).map(r=>new Option(r.name+(r.source==='trace'?' · 手绘':' · 模型'),r.id)))
 $('allBuildings').value=id
 $('allBuildings').onchange=()=>{roof=data.roofs.find(r=>r.id===$('allBuildings').value);selected=null;both=false;render()}
 $('picker').replaceChildren(...quick.map(id=>data.roofs.find(r=>r.id===id)).map(r=>{
  const b=el('button',r.name);b.setAttribute('aria-pressed',r===roof);b.onclick=()=>{roof=r;both=false;selected=null;render()};return b
 }))
 $('title').textContent=roof.name
 $('model').href=(['p11','p20','p26'].includes(id)?'scene105.html?place=':['p22','p23','p02'].includes(id)?'lens150.html?place=':'explore.html?place=')+id
 visible=data.items.filter(r=>(!$('state').value||r.state===$('state').value)&&r.area>=Number($('area').value)&&(!$('relation').value||r.scores[id].relation===$('relation').value)).sort((a,b)=>b.scores[id].overlap-a.scores[id].overlap||a.scores[id].gap-b.scores[id].gap)
 if(!visible.includes(selected))selected=visible[0]
 $('status').textContent=(visible.length?'共 '+visible.length+' 条，按交叠面积与间距排序':'没有匹配斑块，可更换条件或到台账导入')+(data.truncated?'（限最新 500 条）':'')
 $('rows').replaceChildren(...visible.map(r=>{
  const b=el('button',r.label),s=r.scores[id];b.setAttribute('aria-pressed',r===selected)
  b.append(el('span',kinds[r.kind]+' · 最接近 '+data.roofs.find(z=>z.id===r.best).name+' · '+relations[s.relation]+' · '+(s.relation==='apart'?s.gap+' m':s.coverage+'% 覆盖')))
  b.onclick=()=>{selected=r;both=true;draw();for(const n of $('rows').children)n.setAttribute('aria-pressed',n===b)}
  return b
 }))
 $('csv').disabled=!visible.length
 draw()
}
function save(name,content,type){
 const a=el('a','');a.href=URL.createObjectURL(new Blob([content],{type}));a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),3000)
}
function csvCell(x){let t=String(x);if(/^\s*[=+@-]/.test(t))t="'"+t;return '"'+t.replaceAll('"','""')+'"'}
$('csv').onclick=()=>save(roof.id+'.csv','\ufeff建筑,斑块,ID,类型,状态,修订,面积m2,交叠m2,屋顶覆盖%,斑块占比%,IoU,间距m\r\n'+visible.map(r=>{
 const m=r.scores[roof.id];return [roof.name,r.label,r.id,r.kind,r.state,r.revision,r.area,m.overlap,m.coverage,m.share,m.iou,m.gap].map(csvCell).join(',')
}).join('\r\n'),'text/csv')
$('geo').onclick=()=>save(roof.id+'.geojson',JSON.stringify({type:'FeatureCollection',features:[{type:'Feature',geometry:roof.geo,properties:{name:roof.name,area_m2:roof.area,source:roof.source+' / approximate geographic coordinates'}}]}),'application/geo+json')
async function load(){
 $('refresh').disabled=true;$('geo').disabled=true;$('csv').disabled=true;$('fit').disabled=true
 try{const res=await fetch('/twin105/api/roof-audit',{cache:'no-store'});if(!res.ok)throw Error()
 data=await res.json();roof=data.roofs.find(r=>r.id===roof?.id)||data.roofs.find(r=>r.id==='p22');render()
 $('geo').disabled=false
 }catch{$('status').textContent='无法刷新，请使用本机 V150 服务。已显示的内容可能过期。'}
 finally{$('refresh').disabled=false}
}
$('refresh').onclick=load;$('fit').onclick=()=>{both=!both;draw()}
for(const n of ['area','state','relation'])$(n).oninput=()=>{if(data)render()}
load()