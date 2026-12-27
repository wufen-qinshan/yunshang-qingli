import {createCrew} from './crew.js'
import {matchRoom} from './race.js'
import {roomUI} from './lounge.js'
import './vendor/peerjs.min.js'
import {crowd} from './visitors.js'
import {options,gestures,readLook} from './student.js'
import {types} from './campus.js'
const $=id=>document.getElementById(id)
const phrases=['在这里等你','一起骑车吧','去图书馆吧','来张合影','出发！','下次见']
const names=['','青海湖','祁连山','昆仑山','茶卡盐湖','湟水河','可可西里','日月山','金银滩']
function clean(row,id){
 if(!row||![1,2,3,4,5,6,7,8].includes(id)||typeof row.place!=='string'||!/^p(?:[0-2]\d|3[0-3])$/.test(row.place)||!Array.isArray(row.at))return
 const [zone,x,y,z,a,seat,mode=0,lift=0,paint=0]=row.at
 if(typeof zone!=='string'||zone.length>40||typeof seat!=='boolean')return
 if(zone!=='yard'&&(!/^p\d\d:-?\d:[a-z]+$/.test(zone)||zone.split(':')[0]!==row.place||!Object.hasOwn(types,zone.split(':')[2])))return
 if(![x,y,z,a,lift].every(Number.isFinite)||Math.max(Math.abs(x),Math.abs(z))>(zone==='yard'?750:12)||Math.abs(y)>30||Math.abs(a)>7)return
 if(!Number.isInteger(paint)||paint<0||paint>4||![0,1,2,3].includes(mode)||lift<0||lift>.8||mode&&lift||(seat||zone!=='yard')&&(mode||lift))return
 const look={}
 for(const [k,list] of Object.entries(options)){
  const v=row.look?.[k]??(['face','mood','tone'].includes(k)?0:undefined)
  if(!Number.isInteger(v)||v<0||v>=list.length)return
  look[k]=v
 }
 return {id,name:names[id],at:[zone,x,y,z,a,seat,mode,lift,paint],look,place:row.place}
}
const charset='ABCDEFGHJKLMNPQRSTUVWXYZ23456789'
const token=()=>Array.from(crypto.getRandomValues(new Uint8Array(12)),v=>charset[v%32]).join('')
const send=(c,msg)=>{if(c?.open&&c.dataChannel.bufferedAmount<(msg.type==='race'?262144:16384))c.send(msg)}
export function connect(invite,ui){
 const host=!invite,code=invite||token()
 const peer=new Peer('qh28-'+(host?code:token()),{secure:true,config:{iceServers:[{urls:'stun:stun.cloudflare.com:3478'}]}})
 const links=new Map(),rows=new Map()
 let lounge,race,crew,join=1
 let self=host?1:0,done=false,ready=false,world,lastList='',lastPhrase=0,lastAt,serial=0,changed=false
 const timeout=setTimeout(()=>ui.stop('连接超时，请确认房主仍在，或换网络重试。'),20000)
 ui.state(host?'正在创建同行房间…':'正在连接房主…')
 function render(){
  if(!ready||done)return
  changed=true
  const all=[...rows.values()].sort((a,b)=>a.id-b.id)
  world.sync(all.filter(r=>r.id!==self&&r.at[0]===world.zone))
  const signature=JSON.stringify(all.map(r=>[r.id,r.at[0],r.place]))
  if(lastList===signature)return
  lastList=signature
  $('companions').textContent='同行 '+Math.max(all.length,1)
  $('hikePeople').replaceChildren()
  for(const r of all){
   const el=document.createElement('div'),label=document.createElement('span')
   const zone=r.at[0],where=window.campusNavigator?.name(r.place)||Array.from($('jump').options).find(o=>o.value===r.place)?.textContent.split(' ·')[0]||'校园'
   label.textContent=r.name+(self===r.id?'（我）':'')+' · '+where+(zone==='yard'?'附近':' '+zone.split(':')[1]+'F '+types[zone.split(':')[2]])
   el.append(label)
   if(r.id!==self&&world.zone==='yard'&&!window.makeGuestCar59){
    const b=document.createElement('button');b.textContent='去附近'
    b.onclick=()=>{if(window.racing27)return ui.state('请先结束挑战');$('hike').close();$('jump').value=r.place;$('jump').dispatchEvent(new Event('change'))}
    el.append(b)
   }
   if(host&&r.id!==self){
    const kick=document.createElement('button');kick.textContent='移出'
    kick.onclick=()=>{if(confirm('从当前房间移出这位成员？'))links.get(r.id)?.close()}
    el.append(kick)
   }
   $('hikePeople').append(el)
  }
 }
 function broadcast(){
  if(!host||done||!changed)return
  changed=false
  const packet={type:'list',rows:[...rows.values()]}
  for(const c of links.values())send(c,packet)
 }
 function action(id,kind,value){
  if(kind==='act'&&typeof value==='string'&&Object.hasOwn(gestures,value))world.gesture(id,value)
  else if(kind==='say'&&Number.isInteger(value)&&phrases[value])world.bubble(id,phrases[value])
  else return
  if(host)for(const [target,c] of links)if(target!==id)send(c,{type:kind,id,value})
 }
 function emit(kind,value){
  if(!ready||done)return
  if(host)action(1,kind,value)
  else send(links.get(1),{type:kind,value})
 }
 function position(at){
  if(!ready||!at)return
  const me=clean({at,look:readLook(),place:window.campusLocation?.()||'p29'},self)
  if(!me)return
  rows.set(self,me)
  if(!host)send(links.get(1),{type:'pos',row:me})
  render()
 }
 function start(id,mine='1-1'){
  if(done||ready)return
  ready=true;self=id;clearTimeout(timeout)
  world=window.campusLive=crowd(m=>{
   if(m.type==='move'){lastAt=m.at;position(lastAt)}
   if(m.type==='gesture')emit('act',m.name)
   return true
  },()=>{lastList=''})
  lounge=roomUI({host,self,mine,names,rows,links,send,world})
  crew=createCrew({host,rows,links,send,lounge})
  race=matchRoom({host,mine,links,names,rows,send,lounge})
  ui.ready(code,host?'解散房间':'退出房间')
  $('hikeSay').replaceChildren()
  phrases.forEach((text,i)=>{
   const b=document.createElement('button');b.textContent=text
   b.onclick=()=>{
    if(Date.now()-lastPhrase<1000)return
    lastPhrase=Date.now();emit('say',i);ui.state('已发送「'+text+'」')
   }
   $('hikeSay').append(b)
  })
 }
 function attach(c,id){
  links.set(id,c)
  const seat=id+'-'+(++join)
  let windowStart=0,n=0,spoke=0
  const wait=setTimeout(()=>{if(!c.open&&links.get(id)===c){links.delete(id);c.close()}},16000)
  c.on('open',()=>{clearTimeout(wait);if(host&&lounge){send(c,{type:'welcome',id,seat});lounge.history(c);race.snapshot(c);crew.snapshot(c)}})
  c.on('data',m=>{
   if(done||links.get(id)!==c||!m||typeof m!=='object')return
   const now=Date.now()
   if(now-windowStart>=1000){windowStart=now;n=0}
   if(++n>32)return
   if(!host&&m.type==='welcome'&&[2,3,4,5,6,7,8].includes(m.id)&&typeof m.seat==='string'&&m.seat.startsWith(m.id+'-')&&/^[2-8]-[0-9]{1,9}$/.test(m.seat))return start(m.id,m.seat)
   if(!host&&m.type==='full')return ui.stop('房间已满，请让房主另开一间。')
   if(!ready)return
   if(!host&&m.type==='lamps')return crew.receive(m)
   if(m.type==='race')return race.receive(c,seat,m)
   if(host&&m.type==='intent'&&['chat','posts','heart','remove'].includes(m.op))return lounge.accept(id,seat,m.op,m.value)
   if(!host&&(m.type==='roomChat'||m.type==='wall'))return lounge.receive(m)
   if(host&&m.type==='pos'){
    const row=clean(m.row,id)
    if(row){rows.set(id,row);render()}
   }else if(!host&&m.type==='list'&&Array.isArray(m.rows)&&m.rows.length<=8){
    for(const k of rows.keys())if(k!==self)rows.delete(k)
    for(const r of m.rows){
     const row=clean(r,r?.id)
     if(row&&row.id!==self)rows.set(row.id,row)
    }
    render()
   }else if((m.type==='act'||m.type==='say')&&now-spoke>400){
    const from=host?id:m.id
    if(!rows.has(from)||from===self)return
    spoke=now;action(from,m.type,m.value)
   }
  })
  function drop(){
   clearTimeout(wait)
   if(done||links.get(id)!==c)return
   links.delete(id);rows.delete(id)
   if(!host)ui.stop('与房主的连接已结束，请重新加入。')
   else{race?.drop(seat);render();broadcast()}
  }
  c.on('error',drop);c.on('close',drop)
 }
 peer.on('open',()=>{
  if(done)return
  if(host)start(1)
  else attach(peer.connect('qh28-'+code,{serialization:'json',reliable:true}),1)
 })
 peer.on('connection',c=>{
  if(done||!host||c.serialization!=='json'){c.close();return}
  const id=[2,3,4,5,6,7,8].find(k=>!links.has(k))
  if(!id){c.on('open',()=>{send(c,{type:'full'});setTimeout(()=>c.close(),300)});return}
  attach(c,id)
 })
 peer.on('call',call=>call.close())
 peer.on('error',e=>{
  if(done)return
  if(ready&&host&&!['network','server-error','socket-closed','socket-error'].includes(e.type))return
  ui.stop(e.type==='peer-unavailable'?'找不到房主，请核对同行码。':'直连失败，请检查网络。单人漫游仍可用。')
 })
 peer.on('disconnected',()=>{if(!done)ui.stop('同行服务已断开，请重新连接。')})
 function wear(){position(lastAt)}
 window.addEventListener('wear',wear)
 const interval=setInterval(()=>{
  if(!ready||done)return
  if(host&&links.size)broadcast()
  if(++serial%24===0)position(lastAt)
 },110)
 return ()=>{
  done=true;clearTimeout(timeout);clearInterval(interval)
  window.removeEventListener('wear',wear)
  crew?.close();race?.close();lounge?.close()
  world?.clear()
  if(window.campusLive===world)delete window.campusLive
  $('nameplates')?.remove()
  peer.destroy()
 }
}
