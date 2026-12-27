import {options,tripParams,closures,affected} from './walk.js'
import {onTraffic,stale} from './traffic.js'
const el=id=>document.getElementById(id)
const panel=el('planner'),a=el('origin'),b=el('destination')
const svg=el('routeTrace'),main=document.querySelector('main')
const line=el('routePath'),markers=[el('startPoint'),el('endPoint')]

export function createPlanner({prepare,changed,focus,leave,showPlace}){
 let routes=[],places=[],route=null,last='',recent=null
 try{recent=JSON.parse(sessionStorage.getItem('campus-route'))}catch{}
 const details=el('directions')
 details.open=innerWidth>=850&&innerHeight>=670
 function init(data){
   places=data
   for(const select of [a,b]){
     for(const cat of ['校门','教学','生活','运动','服务']){
       const group=document.createElement('optgroup')
       group.label=cat
       for(const p of places.filter(p=>p.cat===cat))group.append(new Option(p.name,p.id))
       select.append(group)
     }
   }
   el('routes').disabled=false
 }
 function close(clear=true){
   if(panel.hidden)return
   panel.hidden=true;svg.hidden=true
   main.classList.remove('routing')
   el('side').hidden=false;el('routes').classList.remove('on')
   el('explore').href='explore.html';route=null;last=''
   if(clear)history.replaceState(null,'','map.html')
   changed()
 }
 function open(from=recent?.from||'p29',to=recent?.to||'p22',via=''){
   if(!places.length)return
   prepare()
   panel.hidden=false;el('side').hidden=true;main.classList.add('routing')
   el('home').classList.remove('on');el('routes').classList.add('on')
   a.value=from;b.value=to
   if(!a.value||!b.value){a.value='p29';b.value='p22'}
   update(via)
 }
 function fit(angle){
   if(!route)return
   const w=main.clientWidth,h=main.clientHeight
   const pr=panel.getBoundingClientRect(),top=main.getBoundingClientRect().top
   const compact=pr.width>w*.8
   const short=matchMedia('(max-height:550px) and (orientation:landscape)').matches
   const left=compact?26:pr.right+35,right=w-(compact||short?71:108)
   const bottom=compact?pr.top-top-45:short?h-100:h-113
   const upper=compact?100:short?54:84
   focus(routes.flatMap(r=>r.points),{left,right,top:upper,bottom:Math.max(bottom,upper+70)},angle)
 }
 function update(via=''){
   routes=options(a.value,b.value)
   route=routes.find(r=>r.via===via)||routes[0]||null
   const hit=affected(a.value,b.value),note=el('roadNotice')
   const info=hit[0]||closures.values().next().value
   const describe=r=>r.road+' · '+r.reason+'，预计 '+new Date(r.expires*1000).toLocaleString('zh-CN',{timeZone:'Asia/Shanghai',month:'numeric',day:'numeric',hour:'2-digit',minute:'2-digit'})+' 恢复'
   note.replaceChildren()
   note.hidden=!stale&&!info
   if(stale)note.append('暂时无法同步路况，沿用上次路网。')
   if(info){
    note.append((hit.length?(route?'已绕行 · ':'封闭 · '):'模拟封闭 · ')+describe(info))
    if(closures.size>1){
     const list=document.createElement('details'),head=document.createElement('summary')
     head.textContent='查看全部 '+closures.size+' 段封路信息'
     list.append(head)
     for(const block of closures.values()){
      const row=document.createElement('div')
      row.textContent=describe(block);list.append(row)
     }
     list.ontoggle=()=>fit()
     note.append(list)
    }
   }
   el('same').textContent=a.value===b.value?'起点和终点相同，请更换一个地点。':'当前路网无法到达，请更换地点或等待道路恢复。'
   el('choices').replaceChildren()
   el('choices').hidden=routes.length<2
   for(const [i,r] of routes.entries()){
    const btn=document.createElement('button')
    const prefix=i?'备选 '+i:'最短'
    const diff=r.steps.find(s=>!routes[0].steps.some(q=>q.road===s.road))
    const point=r.points.find(([x,y])=>!routes[i?0:1]?.points.some(([u,v])=>x===u&&y===v))
    const [x,y]=point||[]
    const label=diff?.road||(Math.abs(x-958)<21&&Math.abs(y-1143)<20?
     (x<958?'广场西侧':'广场东侧'):y>1290&&y<1400?(x<945?'南门西侧':'南门东侧'):r.steps.find(s=>point&&s.start===point.join(','))?.road||r.steps[0].road)
    btn.title='经'+label+'，约 '+r.minutes+' 分钟'
    btn.setAttribute('aria-pressed',String(r===route))
    const name=document.createElement('strong')
    name.textContent=prefix
    const pathName=document.createElement('span')
    pathName.textContent=label
    btn.append(name,Math.round(r.meters)+' 米',pathName)
    btn.onclick=()=>update(r.via)
    el('choices').append(btn)
   }
   last=''
   el('explore').href='explore.html'
   el('plannerInfo').hidden=!route
   el('same').hidden=!!route
   el('saveTrip').hidden=!route
   if(route)el('saveTrip').href='member.html?'+tripParams(route)
   if(!route){
     svg.hidden=true
     history.replaceState(null,'','map.html?'+new URLSearchParams({from:a.value,to:b.value}))
     changed();return
   }
   history.replaceState(null,'','map.html?'+tripParams(route))
   el('goWalk').href='explore.html?'+tripParams(route)
   el('explore').href=el('goWalk').href
   recent={from:a.value,to:b.value,via:route.via}
   try{sessionStorage.setItem('campus-route',JSON.stringify(recent))}catch{}
   el('minutes').textContent=route.minutes
   el('distance').textContent=Math.max(1,Math.round(route.meters))
   el('steps').replaceChildren()
   let offset=0
   for(const s of route.steps){
     const li=document.createElement('li'),length=document.createElement('span')
     length.textContent=Math.max(1,Math.round(s.meters))+' 米'
     const link=document.createElement('a')
     link.href=el('goWalk').href+'&at='+offset.toFixed(3)
     link.title='从这段开始步行预览'
     link.append(s.road+' · 向'+s.heading,length)
     li.append(link)
     offset+=s.meters
     el('steps').append(li)
   }
   const names=[a,b].map(e=>e.selectedOptions[0].textContent)
   markers.forEach((m,i)=>m.lastElementChild.textContent=names[i])
   el('stepsTitle').textContent='步行指引 · '+route.steps.length+' 段'
   panel.scrollTop=0;el('steps').scrollTop=0
   svg.hidden=false
   fit();changed()
 }
 function draw(project){
   if(!route)return
   const points=route.points.map(project)
   const path='M'+points.map(p=>p.map(n=>n.toFixed(1)).join(',')).join('L')
   if(path===last)return
   last=path
   line.setAttribute('d',path)
   const rest=routes.filter(r=>r!==route).map(r=>'M'+r.points.map(project).map(q=>q.join(',')).join('L')).join('')
   for(const id of ['otherWhite','otherRoute'])el(id).setAttribute('d',rest)
   const ends=[points[0],points.at(-1)],width=main.clientWidth
   const minX=panel.offsetWidth>width*.8?8:panel.offsetLeft+panel.offsetWidth+5
   for(const [i,m] of markers.entries()){
     const [x,y]=ends[i]
     const near=Math.abs(y-ends[1-i][1])<48&&Math.abs(x-ends[1-i][0])<180
     const down=near?(i===1):y>ends[1-i][1]
     const limit=width<=680?width-70:width-104
     const shift=Math.min(limit-m.offsetWidth/2,Math.max(minX+m.offsetWidth/2,x))-x
     m.style.left=x+'px';m.style.top=y+'px'
     m.style.setProperty('--shift',shift+'px')
     m.classList.toggle('below',down)
   }
 }
 const overlay=el('roadOverlay')
 function drawBlocks(project){
   if(!closures.size){if(overlay.childElementCount)overlay.replaceChildren();return}
   const svg=(tag)=>document.createElementNS(overlay.namespaceURI,tag)
   if(overlay.childElementCount!==closures.size){
    overlay.replaceChildren()
    for(const row of closures.values()){
     const g=svg('g'),path=svg('path'),dot=svg('circle'),bar=svg('path')
     dot.setAttribute('r',9);bar.setAttribute('d','M-5 0H5')
     g.append(path,dot,bar);overlay.append(g)
    }
   }
   let i=0
   for(const key of closures.keys()){
    const [a,b]=key.split(' ').map(q=>project(q.split(',').map(Number)))
    const [path,dot,bar]=overlay.children[i++].children
    path.setAttribute('d','M'+a.join(',')+'L'+b.join(','))
    const mid='translate('+((a[0]+b[0])/2)+' '+((a[1]+b[1])/2)+')'
    dot.setAttribute('transform',mid);bar.setAttribute('transform',mid)
   }
 }
 onTraffic(()=>{if(!panel.hidden)update(route===routes[0]?'':route?.via);else changed()})
 a.onchange=b.onchange=()=>update()
 el('swap').onclick=()=>{const tmp=a.value;a.value=b.value;b.value=tmp;update()}
 el('exitRoute').onclick=()=>{close();leave()}
 el('fitPath').onclick=()=>{if(innerWidth<=680)details.open=false;fit()}
 el('goEnd').onclick=()=>{const dest=places.find(p=>p.id===b.value);close();showPlace(dest)}
 el('routes').onclick=()=>{
   if(!panel.hidden){close();leave();return}
   open(recent?.from,recent?.to,recent?.via)
 }
 el('directions').ontoggle=()=>{
   if(route&&innerWidth<=680)fit()
 }
 return {init,open,close,fit,draw,drawBlocks,get active(){return !panel.hidden}}
}
