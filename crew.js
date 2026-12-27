import {unit} from './terrain.js'
// Both lamps must be occupied by distinct outdoor players in the same host sample.
// Only the room's existing virtual coordinates are used. No device location.
export const pairs=[
 [['p02','唐古书院',1430,716],['p03','西海书院',1534,719]],
 [['p19','学思楼',1217,711],['p12','丁香园',1207,523]],
 [['p29','正南门',945,1450],['p33','圆形广场',958,1194]]
]
function near(row,point){
 const at=row.at
 return at?.[0]==='yard'&&Math.hypot(at[1]-(point[2]-825)*unit,at[3]-(point[3]-760.5)*unit)<=17
}
export function occupied(rows,round){
 const pair=pairs[round]
 if(!pair)return [[],[]]
 return pair.map(p=>[...rows.values()].filter(row=>near(row,p)).map(row=>row.id))
}
export function createCrew({host,rows,links,send,lounge}){
 const el=document.createElement('details')
 el.id='crew35';el.open=new URLSearchParams(location.search).has('crew')
 el.innerHTML='<summary>双人点灯 <b></b></summary><p></p><div></div><small role="status"></small>'
 document.getElementById('memberTab').prepend(el)
 const text=el.querySelector('p'),note=el.querySelector('small'),buttons=el.querySelector('div')
 let round=0,edition=0,shown=-1,previous='',sent=0
 let enabled=el.open
 el.ontoggle=()=>{if(el.open)enabled=true}
 function snapshot(c){send(c,{type:'lamps',edition,round})}
 function broadcast(){for(const c of links.values())snapshot(c)}
 function redraw(){
  if(shown===round)return
  shown=round;previous=''
  el.querySelector('b').textContent=round+' / '+pairs.length
  buttons.replaceChildren();note.textContent=''
  function action(label,fn){
   const b=document.createElement('button');b.textContent=label;b.onclick=fn;buttons.append(b)
  }
  if(round===pairs.length){
   text.textContent='三对灯都亮了！'
   action('写入动态草稿',()=>{
    lounge.select('posts')
    const box=document.querySelector('#roomComposer textarea')
    if(!box.value)box.value='和同行的伙伴点亮了三对校园灯，从唐古、西海一路到南门和圆形广场！'
    box.focus()
   })
   if(host)action('再来一次',()=>{round=0;edition++;redraw();broadcast()})
  }else{
   text.textContent='房主展开点灯后，两名队友各选一处，在室外同时到达。可点下方地点直接前往。'
   for(const [id,name] of pairs[round])action(name,()=>{
    if(window.racing27||document.body.classList.contains('indoors')){
     note.textContent='请先结束挑战并回到室外。';return
    }
    const jump=document.getElementById('jump')
    document.getElementById('hike').close()
    jump.value=id;jump.dispatchEvent(new Event('change'))
   })
  }
 }
 function advance(next){
  round=next;redraw()
  if(el.open)dispatchEvent(new CustomEvent('ql-chime',{detail:next===pairs.length?'win':'gate'}))
  lounge.mark('members')
 }
 function tick(){
  if(!enabled)return
  if(host&&Date.now()-sent>2400){broadcast();sent=Date.now()}
  if(round>=pairs.length)return
  const [a,b]=occupied(rows,round)
  const sig=a.length+':'+b.length
  if(sig!==previous){
   previous=sig
   note.textContent=pairs[round].map((p,i)=>p[1]+' '+([a,b][i].length?'已到达':'等待中')).join('　')
  }
  if(host&&a.some(id=>b.some(other=>id!==other))){advance(round+1);broadcast()}
 }
 function receive(m){
  if(host||!Number.isSafeInteger(m.edition)||m.edition<edition||!Number.isInteger(m.round)||m.round<0||m.round>pairs.length)return
  if(m.edition===edition&&m.round<=round)return
  edition=m.edition;advance(m.round)
 }
 redraw()
 const interval=setInterval(tick,350)
 return {receive,snapshot,close(){clearInterval(interval);el.remove()}}
}
