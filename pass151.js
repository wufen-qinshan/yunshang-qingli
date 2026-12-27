const ideas=['西操场的晨光','书院之间的连廊','唐古门前的晚风','西海的窗影','三江的清晨','河湟的暮色','榆园楼角','杉园树影','松园天际线','柳园午后','杨园小径','贤园转角','丁香园饭点','社团活动日','卓远的格栅','望远的窄窗','西南教学楼前','修远的课间','致远楼梯口','学思的庭院','静思的折角','创新工坊','天窗下的书香','体育馆红色腰线','西看台日出','东跑道终点','动力中心长廊','校医院门前','后勤服务站','校徽里的南门','南一门的路口','东门晨光','西门远眺','中轴圆环']
const $=id=>document.getElementById(id),el=(tag,t)=>Object.assign(document.createElement(tag),{textContent:t})
export function stamps(){try{return JSON.parse(localStorage.qlStamps151||'{}')||{}}catch{return {}}}
export function stamp(places,coords,x,y,notice){
 const measure=p=>{const [a,b]=coords(p);return Math.hypot(x-a,y-b)*.756}
 const near=places.slice().sort((a,b)=>measure(a)-measure(b))[0],dist=measure(near),record=stamps()
 if(!Number.isFinite(dist))return
 if(dist>24){notice('距'+near.name+'入口约 '+Math.round(dist)+' 米，走到 24 米内可打卡');return}
 if(record[near.id]){notice('已点亮 '+near.name+' · '+Object.keys(record).length+'/34');return}
 record[near.id]=Date.now()
 try{localStorage.qlStamps151=JSON.stringify(record)}catch{notice('浏览器未允许本地存储，无法保存');return}
 window.dispatchEvent(new CustomEvent('ql-chime',{detail:'tick'}))
 notice('已打卡 · '+ideas[Number(near.id.slice(1))]+'　'+Object.keys(record).length+'/34')
}
if($('collection')){
 const [{seal},places,roofs]=await Promise.all([import('./seals151.js'),fetch('places.json').then(r=>r.json()),fetch('projections150.json').then(r=>r.json())])
 let f='全部'
 function draw(){
  const saved=stamps()
  $('done').value=places.filter(p=>saved[p.id]).length;$('total').textContent=$('done').value+' / '+places.length
  $('filter').replaceChildren(...['全部','已点亮','未到访',...new Set(places.map(p=>p.cat))].map(t=>{
   const b=el('button',t);b.setAttribute('aria-pressed',String(f===t));b.onclick=()=>{f=t;draw()};return b
  }))
  $('collection').replaceChildren()
  for(const [i,p] of places.entries()){
   const time=saved[p.id]
   if(!(f==='全部'||p.cat===f||(time?'已点亮':'未到访')===f))continue
   const a=el('article',''),foot=el('footer','')
   if(time)a.className='on'
   a.append(seal(p,roofs[p.id]?.geometry,time,ideas[i]),el('strong',String(i+1).padStart(2,'0')+'　 /　'+(time?'已点亮 · '+new Date(time).toLocaleDateString():'未到访')),el('b',p.name),el('p',ideas[i]+'　·　'+p.desc))
   for(const [name,href] of [['去现场','explore.html?place='+p.id+'&stamp=1'],['看路线','/?from='+(p.id==='p29'?'p22':'p29')+'&to='+p.id],...(p.id==='p33'?[]:[['进楼','explore.html?place='+p.id+'&inside=1']])]){
    const link=el('a',name);link.href=href;foot.append(link)
   }
   a.append(foot);$('collection').append(a)
  }
  if(!$('collection').children.length)$('collection').append(el('p','还没有这一类足迹。'))
 }
 draw();addEventListener('pageshow',draw)
}