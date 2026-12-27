import {$,node,status,request,dateTime,fillSelect} from './board.js'
import {plan} from './walk.js'
import {onTraffic} from './traffic.js'

let board,places,mine=new URLSearchParams(location.search).has('mine'),busy=false
const stateOf=e=>e.cancelled?'已取消':e.starts<=board.now?'已开始':!e.rank?'':e.rank<=e.capacity?'报名成功':'候补第 '+(e.rank-e.capacity)+' 位'

function render(){
 $('upcoming').setAttribute('aria-pressed',String(!mine))
 $('mine').setAttribute('aria-pressed',String(mine))
 const rows=board.items.filter(e=>mine?e.rank:!e.cancelled&&e.starts>board.now)
 const list=$('cards')
 list.replaceChildren()
 if(!rows.length){
  const empty=node('div',mine?'还没有报名记录。':'暂无近期活动。','empty')
  if(mine&&!board.signedIn){
   const login=node('a','登录查看我的报名 ↗')
   login.href='member.html?events=1'
   empty.replaceChildren(login)
  }
  list.append(empty)
 }
 const start=$('departure').value
 for(const e of rows){
  const place=places.find(p=>p.id===e.place)
  const card=$('card').content.firstElementChild.cloneNode(true)
  const get=q=>card.querySelector(q)
  card.id='event-'+e.id
  const photo=e.place==='p23'||place.cat==='运动'?'arena':e.place==='p22'?'hall':'class'
  get('.image').style.backgroundImage='linear-gradient(0deg,#03162bd9,transparent 64%),url(scenes/'+photo+'.webp)'
  get('.badge').textContent=(e.demo?'示例':'模拟')+' · '+(stateOf(e)||(e.total>=e.capacity?'可候补':'报名中'))
  if(e.rank)get('.badge').classList.add('joined')
  get('time').textContent=dateTime(e.starts)
  get('time').dateTime=new Date(e.starts*1000).toISOString()
  get('h2').textContent=e.title
  get('.venue').textContent=place.name+' ↗'
  get('.venue').href='map.html?place='+e.place
  get('.detail').textContent=e.detail
  get('.count').textContent='已报 '+e.confirmed+' / '+e.capacity+' 人　'+(e.waiting?'候补 '+e.waiting+' 人':'余 '+(e.capacity-e.confirmed)+' 席')
  get('progress').max=e.capacity;get('progress').value=e.confirmed
  const button=get('button')
  button.disabled=!!e.cancelled||e.starts<=board.now
  button.textContent=button.disabled?stateOf(e):e.rank?(e.rank>e.capacity?'退出候补':'取消报名'):!board.signedIn?'登录报名':e.total>=e.capacity?'加入候补':'立即报名'
  button.classList.toggle('secondary',!!e.rank)
  button.onclick=()=>act(e,button)
  const trip=plan(start,e.place)
  get('.route').href=start===e.place?'map.html?place='+start:'map.html?from='+start+'&to='+e.place
  get('.route').textContent=trip?'步行 '+trip.minutes+' 分钟 ↗':start===e.place?'查看场地 ↗':'查看封路 ↗'
  list.append(card)
 }
}
async function act(e,button){
 if(!board.signedIn){location.href='member.html?event='+e.id;return}
 if(busy||e.rank&&!confirm('确定退出「'+e.title+'」？原有顺序无法恢复。'))return
 busy=true;button.disabled=true
 try{
  await request('/api/'+(e.rank?'withdraw':'join'),{id:e.id})
  await refresh()
  const after=board.items.find(a=>a.id===e.id)
  status(e.rank?'已退出活动':after?stateOf(after):'请刷新查看结果')
 }catch(err){status(err.message,true)}
 finally{button.disabled=false;busy=false}
}
let serial=0
async function refresh(quiet=false){
 const id=++serial
 const data=await request('/api/events')
 if(id!==serial)return
 if(quiet&&board&&board.signedIn===data.signedIn&&JSON.stringify(board.items)===JSON.stringify(data.items))return
 board=data;render()
}
async function init(){
 places=await request('/places.json')
 fillSelect($('departure'),places,'p29')
 $('departure').onchange=render
 await refresh()
 status()
 if(location.hash)document.getElementById(location.hash.slice(1))?.scrollIntoView({block:'center'})
 for(const id of ['upcoming','mine','reload'])$(id).onclick=()=>{
  if(busy)return
  if(id!=='reload')mine=id==='mine'
  history.replaceState(null,'',mine?'events.html?mine=1':'events.html')
  refresh().then(()=>status()).catch(e=>status(e.message,true))
 }
 onTraffic(render)
 setInterval(()=>{if(!document.hidden&&!busy)refresh(true).catch(e=>status(e.message,true))},12000)
 document.addEventListener('visibilitychange',()=>{if(!document.hidden&&!busy)refresh().catch(e=>status(e.message,true))})
}
init().catch(e=>status(e.message,true))

