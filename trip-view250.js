// The route graph and the detail map share model coordinates. No external map requests.
window.tripView250=({card,trip,core,el,btn,map,reverse})=>{
 const {legs,path,minutes,meters,end,answer,delta}=trip
 const name=id=>core.place(id).name
 const walk=({from,to})=>'explore.html?from='+from+'&to='+to+'&go=1'
 const link=(label,href,cls='outline')=>{const a=el('a',label,cls);a.href=href;return a}
 card.classList.add('trip250')
 const meta=el('div',undefined,'tripMeta')
 meta.append(el('strong',minutes+' 分钟'),el('span',meters+' 米  ·  '+legs.length+' 段'))
 if(legs.length>1&&legs.length<=5&&new Set(path).size===path.length)
  meta.append(link('三维走完全程','explore.html?'+new URLSearchParams({from:path[0],to:path[1],leg:0,stops:path.join('.'),go:1}),'primary'))
 card.append(meta)
 if(answer)card.append(el('div',answer,delta<0?'late250':'ok250'))
 const area=el('div',undefined,'atlas250'),list=el('div',undefined,'legs250')
 const plot=el('canvas');plot.width=720;plot.height=398;plot.setAttribute('role','img')
 const paths=legs.map(l=>l.shape.split(';').map(p=>p.split(',').map(Number)))
 const points=paths.flat(),xs=points.map(p=>p[0]),ys=points.map(p=>p[1])
 const mid=a=>(Math.min(...a)+Math.max(...a))/2
 const x=mid(xs),y=mid(ys),k=Math.min(2.5,605/(Math.max(...xs)-Math.min(...xs)),280/(Math.max(...ys)-Math.min(...ys)))
 const xy=([a,b])=>[360+(a-x)*k,199+(b-y)*k]
 let selected=0,roads=[]
 function paint(){
  const g=plot.getContext('2d')
  g.fillStyle='#102e43';g.fillRect(0,0,720,398)
  g.fillStyle='#2e4b5d'
  for(let i=12;i<720;i+=22)for(let j=12;j<398;j+=22)g.fillRect(i,j,2,2)
  function draw(ps,color,w){
   g.beginPath();ps.forEach((p,i)=>i?g.lineTo(...xy(p)):g.moveTo(...xy(p)))
   g.strokeStyle=color;g.lineWidth=w;g.lineJoin=g.lineCap='round';g.stroke()
  }
  for(const ps of roads)draw(ps,'#315066',5)
  paths.forEach(p=>draw(p,'#829bac',7))
  draw(paths[selected],'#071e2c',17);draw(paths[selected],'#54f2cd',10)
  g.font='bold 24px system-ui';g.textAlign='center';g.textBaseline='middle'
  g.fillStyle='#dae8ef';g.fillText('↑ N',654,36)
  const pos=paths.map(ps=>ps[0]).concat([paths.at(-1).at(-1)])
  const drawStop=i=>{
   const [a,b]=xy(pos[i]),active=i===selected||i===selected+1
   g.beginPath();g.arc(a,b,active?21:17,0,Math.PI*2);g.fillStyle=active?'#efffff':'#9db8cb';g.fill()
   g.strokeStyle='#102e43';g.lineWidth=4;g.stroke();g.fillStyle='#103845';g.fillText(String(i+1),a,b)
  }
  pos.forEach((_,i)=>drawStop(i));drawStop(selected);drawStop(selected+1)
 }
 area.append(plot,list);card.append(area)
 const actions=el('div',undefined,'tripTools'),steps=el('details'),more=el('div',undefined,'tripMore')
 const summary=el('summary'),body=el('div')
 steps.append(summary,body)
 const data=el('small','校园模型估算 · 分段时间相加，不含停留','data250')
 card.append(actions,steps,more,data)
 const focus=btn('看地图',()=>map(legs[selected]),'primary')
 const go=link('三维带路',walk(legs[0]))
 const photo=btn('实景对照',()=>window.compare250?.(legs[selected].to),'outline')
 actions.append(focus,go,photo)
 function select(i){
  selected=i
  const leg=legs[i],label=name(leg.from)+' → '+name(leg.to)
  plot.setAttribute('aria-label','步行示意图，高亮'+label)
  ;[...list.children].forEach((b,j)=>b.setAttribute('aria-pressed',String(i===j)))
  go.href=walk(leg);photo.hidden=!window.stations210?.some(p=>p.id===leg.to)
  summary.textContent='第 '+(i+1)+' 段 · '+leg.steps.length+' 步指引'
  body.replaceChildren(...leg.steps.map((step,n)=>btn((n+1)+'　'+step.road+' · 向'+step.heading+' '+step.meters+' 米',()=>map(leg,n),'step250')))
  body.append(el('p',core.place(leg.to).desc))
  paint()
 }
 legs.forEach((l,i)=>{
  const b=btn('',()=>select(i),'leg250')
  b.append(el('b',(i+1)+' '+name(l.from)+' → '+name(l.to)),el('span',l.meters+' 米 · '+l.minutes+' 分钟'))
  list.append(b)
 })
 if(end.id!=='p33')more.append(link('进入'+end.name,'explore.html?place='+end.id+'&inside=1','mini'))
 window.journeys290?.button(path,more)
 more.append(btn('返程怎么走',()=>reverse([...path].reverse()),'mini'))
 select(0)
 window.net180.load('roads77.json').then(rows=>{
  if(!card.isConnected)return
  roads=rows.map(r=>r[1].split(' ').map(p=>p.split(',').map(Number)));paint()
 }).catch(()=>{})
}
