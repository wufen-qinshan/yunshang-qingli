// Temporary room sprint. The host owns the roster, monotonic stopwatch and standings.
// Do not compare Date.now between devices. Measure a guest's clock offset at ready time.
import {makeCourse,routes} from './relay.js'
import {unit} from './terrain.js'
const $=id=>document.getElementById(id)
const now=()=>performance.now()
const tag=s=>typeof s==='string'&&/^[1-8]-[0-9]{1,9}$/.test(s)
const seatNo=seat=>Number(seat[0])
const idOK=n=>Number.isSafeInteger(n)&&n>=0
const raceId=n=>idOK(n)&&n<routes.length
const active=a=>a.state==='riding'
const complete=a=>a.state==='done'
const entry=seat=>({seat,state:'ready',passed:0,ms:0})
const order=(a,b)=>Number(complete(b))-Number(complete(a))||Number(active(b))-Number(active(a))||b.passed-a.passed||a.ms-b.ms||seatNo(a.seat)-seatNo(b.seat)
const labels={ready:'已准备',riding:'骑行中',done:'已签收',quit:'退出',out:'超时',lost:'掉线'}
const planCache=new Map()
function track(n){
 if(!planCache.has(n))planCache.set(n,makeCourse(n))
 return planCache.get(n)
}
function valid(s){
 if(!s||!raceId(s.course)||!idOK(s.round)||!['lobby','live','over'].includes(s.phase)||!Number.isFinite(s.start)||!Array.isArray(s.riders)||s.riders.length>8)return false
 const max=track(s.course)?.points.length
 return !!max&&s.riders.every(r=>r&&tag(r.seat)&&Object.hasOwn(labels,r.state)&&typeof r.state==='string'&&idOK(r.passed)&&r.passed<=max&&idOK(r.ms)&&r.ms<=100000)
}
// Only an ordered crossing on the prescribed course can advance a seat.
// This is a friendly game; reported positions and the host itself are not trusted infrastructure.
export function crossing(room,seat,m,time){
 const r=room.riders.find(a=>a.seat===seat)
 if(!r||!active(r)||m.round!==room.round||room.phase!=='live'||m.n!==r.passed+1)return false
 const data=track(room.course),point=data.points[r.passed],ms=Math.round(time-room.start)
 if(!point||ms<0||ms>data.limit*1000||!Number.isFinite(m.x)||!Number.isFinite(m.y))return false
 if(Math.hypot(m.x-point[0],m.y-point[1])*unit>3.9)return false
 const start=data.at(0),minimum=Math.hypot(m.x-start[0],m.y-start[1])*unit/(routes[room.course][6]===1?6.6:9)
 if(ms+400<minimum*1000)return false
 r.passed++;r.ms=ms
 if(r.passed===data.points.length)r.state='done'
 return true
}
export function matchRoom({host,mine,links,names,rows,send,lounge}){
 const wrap=document.createElement('section')
 wrap.id='raceRoom';wrap.hidden=true
 wrap.innerHTML='<div class="heat28"><div><span id="heatTitle"></span><strong id="heatCount"></strong></div><h3></h3><div id="course28"></div><div id="metrics28"></div></div><div id="pick28"></div><ol id="standings28"></ol><p id="raceHelp"></p><div id="raceButtons"></div>'
 $('lounge').append(wrap)
 const badge=document.createElement('div')
 badge.id='rank28';badge.hidden=true;document.body.append(badge)
 const dial=document.createElement('div')
 dial.id='count28';dial.hidden=true;dial.setAttribute('role','status');document.body.append(dial)
 let off
 function count(n){
  clearTimeout(off)
  dial.hidden=false;dial.textContent=n||'出发'
  if(!document.documentElement.classList.contains('quiet27'))dial.animate([{scale:1.13,opacity:.75},{scale:1,opacity:1}],{duration:195})
  if(!n)off=setTimeout(()=>dial.hidden=true,550)
 }
 function peers(ctx){
  for(const r of room.riders){
   if(r.seat===mine||!active(r))continue
   const at=rows.get(seatNo(r.seat))?.at
   if(!at||at[0]!=='yard')continue
   const x=825+at[1]/unit,y=760.5+at[3]/unit
   ctx.beginPath();ctx.arc(x,y,10,0,Math.PI*2);ctx.fillStyle='#ed6134';ctx.fill()
   ctx.strokeStyle='#fffeed';ctx.lineWidth=3;ctx.stroke()
  }
 }
 const rank=$('standings28'),buttons=$('raceButtons'),hint=$('raceHelp'),picker=$('pick28')
 let room={course:0,round:1,start:0,phase:'lobby',riders:[]}
 let armed=false,session=null,launched=-1,offset=0,stamp=-1,changed=0,closed=false,leaderAt=0,localStart=0
 const title=wrap.querySelector('h3')
 const readyHere=()=>!!window.challenge27&&!document.body.classList.contains('indoors')&&!window.racing27
 const my=()=>room.riders.find(r=>r.seat===mine)
 const live=()=>room.phase==='live'
 const name=seat=>names[seatNo(seat)]+(seat===mine?' · 我':seatNo(seat)===1?' · 房主':'')
 function text(el,k,v){
  const node=document.createElement(k);node.textContent=v;el.append(node);return node
 }
 function action(el,label,cmd,fn){
  const b=text(el,'button',label);b.type='button';b.dataset.race=cmd;b.onclick=fn;return b
 }
 function openBoard(){
  if(!$('hike').open)$('companions').click()
  lounge.select('match');draw()
  $('hike').scrollTop=0
 }
 const courseOptions=routes.map(([label],i)=>action(picker,label,'track'+i,()=>choose(i)))
 function choose(i){
  if(!host||room.phase!=='lobby'||!raceId(i)||!track(i)||room.course===i)return
  room={course:i,round:room.round+1,start:0,phase:'lobby',riders:[]}
  armed=false;push()
 }
 function paintClock(){
  const remain=localStart-now()
  $('heatCount').textContent=live()?remain>0?Math.ceil(remain/1000)+' 秒出发':Math.max(0,Math.ceil(track(room.course).limit+remain/1000))+' 秒剩余':room.riders.length+' / 8 人'
 }
 function draw(){
  if(closed)return
  const i=room.course,[label,road,,, ,limit,mode]=routes[i],data=track(i),n=data.points.length
  const sorted=[...room.riders].sort(order),me=my(),lobby=room.phase==='lobby'
  $('heatTitle').textContent=lobby?'同路竞速　/　集结':live()?'同路竞速　/　进行中':'同路竞速　/　完赛榜'
  title.textContent=label
  $('course28').textContent=road
  $('metrics28').textContent=Math.round(data.meters)+' 米　·　'+n+' 站　·　'+(mode===1?'单车':'电动车')+'　·　'+limit+' 秒'
  paintClock()
  picker.hidden=!host||!lobby
  courseOptions.forEach((b,k)=>b.setAttribute('aria-pressed',String(k===i)))
  rank.replaceChildren();buttons.replaceChildren()
  sorted.forEach((r,k)=>{
   const li=text(rank,'li','')
   if(r.seat===mine)li.className='mySeat'
   text(li,'i',complete(r)?String(1+sorted.findIndex(a=>complete(a)&&a.ms===r.ms)).padStart(2,'0'):lobby?'✓':'·')
   const info=text(li,'div','')
   text(info,'b',name(r.seat))
   if(!lobby){
    const meter=text(info,'progress','');meter.max=n;meter.value=r.passed;meter.setAttribute('aria-label','已过 '+r.passed+' 站')
   }
   text(li,'span',complete(r)?(r.ms/1000).toFixed(3)+' 秒':active(r)?r.passed+' / '+n+' 站':labels[r.state])
  })
  if(!sorted.length)text(rank,'li','还没有人准备，邀请同学来一场。')
  if(lobby){
   hint.textContent=!readyHere()?'请先回到室外并结束个人挑战。':(host?'房主选路线，换线后需重新准备。':'等待房主选路线并发车。')+'准备后请保持面板打开，至少两人可开赛。'
   const button=action(buttons,armed?'取消准备':'准备参赛','ready',()=>setReady(!armed))
   button.disabled=!readyHere()&&!armed
   if(host)action(buttons,'开始比赛','go',begin).disabled=!me||!armed||room.riders.length<2
   else if(!armed)action(buttons,'返回校园','watch',()=>$('hike').close())
  }else if(live()){
   hint.textContent=active(me||{})?'比赛计时不会暂停。关掉面板继续骑行。':'可以在这里看队友的过站进度。'
   if(session)action(buttons,'退出本场','quit',()=>{intent('quit');release()})
   action(buttons,session?'继续骑行':'返回校园','back',()=>$('hike').close())
  }else{
   hint.textContent='按房主收到末站的时间排序，同毫秒并列。网络延迟会影响成绩。'+(host?'可发起下一局。':'等房主再开一局。')
   action(buttons,'返回校园','back',()=>$('hike').close())
   if(host)action(buttons,'再来一局','again',()=>{room={course:i,round:room.round+1,start:0,phase:'lobby',riders:[]};push()})
  }
  badge.hidden=!session
  if(session&&me){
   const ahead=sorted.find(r=>(active(r)||complete(r))&&r.passed>me.passed)
   const tied=sorted.filter(r=>active(r)&&r.passed===me.passed).length
   badge.textContent='已过 '+me.passed+' 站　·　'+(ahead?'落后 '+(ahead.passed-me.passed)+' 站':tied>1?tied+' 人并列':'领骑中')
  }
 }
 function release(){
  if(!session)return
  window.challenge27?.release(session);session=null;badge.hidden=true;dial.hidden=true;clearTimeout(off)
 }
 function setReady(on){
  if(on&&!readyHere())return draw()
  armed=on
  if(!host&&on){stamp=now();intent('ping',{stamp})}
  intent(on?'ready':'unready');draw()
 }
 function begin(){
  if(!host||!armed||!my()||room.riders.length<2||!readyHere()||room.phase!=='lobby')return
  room.phase='live';room.start=now()+3200
  for(const r of room.riders)r.state='riding'
  push()
 }
 function apply(){
  const r=my()
  if(live()&&launched!==room.round){
   localStart=room.start-offset
   launched=room.round
   if(r&&active(r)){
    const ok=armed&&readyHere()&&$('hike').open
    armed=false
    if(ok){
     $('hike').close()
     const ref=session={startAt:localStart,board:openBoard,count,peers,
      gate:(n,x,y)=>intent('pass',{n,x,y}),
      left:()=>{if(session===ref){release();intent('quit')}}
     }
     if(!window.challenge27.lineup(room.course,ref)){session=null;intent('quit')}
    }else intent('quit')
   }else lounge.mark('match')
  }
  if(session&&(!r||!active(r)||!live())){
   release()
   if(r&&complete(r))dispatchEvent(new CustomEvent('ql-chime',{detail:'win'}))
   if(!document.querySelector('dialog[open]')||$('hike').open)openBoard()
   else lounge.mark('match')
  }
  draw()
 }
 function sendState(c){send(c,{type:'race',op:'state',room,stamp:now()})}
 function push(){
  if(!host||closed)return
  if(live()&&!room.riders.some(active))room.phase='over'
  for(const c of links.values())sendState(c)
  changed=now();apply()
 }
 function accept(seat,m){
  if(m.round!==room.round||!tag(seat))return
  const r=room.riders.find(a=>a.seat===seat)
  if(room.phase==='lobby'){
   if(m.op==='ready'&&!r&&room.riders.length<8&&(!rows.has(seatNo(seat))||rows.get(seatNo(seat)).at[0]==='yard')){room.riders.push(entry(seat));push()}
   else if(m.op==='unready'&&r){room.riders=room.riders.filter(a=>a!==r);push()}
   return
  }
  if(!live()||!r||!active(r))return
  if(m.op==='quit'){r.state='quit';push()}
  if(m.op==='pass'&&crossing(room,seat,m,now()))push()
 }
 function intent(op,fields={}){
  const m={type:'race',op,round:room.round,...fields}
  if(host)accept(mine,m);else send(links.get(1),m)
 }
 function receive(c,seat,m){
  if(host){
   if(m.op==='ping'&&Number.isFinite(m.stamp))send(c,{type:'race',op:'pong',stamp:m.stamp,time:now()})
   else accept(seat,m)
  }else if(m.op==='pong'&&m.stamp===stamp&&Number.isFinite(m.time)){
   offset=m.time-(now()+stamp)/2
  }else if(m.op==='state'&&valid(m.room)&&m.room.round>=room.round&&Number.isFinite(m.stamp)){
   if(m.room.round!==room.round)armed=false
   if(stamp<0||Math.abs(m.stamp-(now()+offset))>3000)offset=m.stamp-now()
   if(m.room.phase==='live'&&(m.room.start>m.stamp+4000||m.stamp-m.room.start>100000))return
   leaderAt=now()
   if(live()&&JSON.stringify(m.room)===JSON.stringify(room))return
   room=m.room;apply()
  }
 }
 function drop(seat){
  const r=room.riders.find(a=>a.seat===seat)
  if(!r)return
  if(room.phase==='lobby')room.riders=room.riders.filter(a=>a!==r)
  else if(active(r))r.state='lost'
  push()
 }
 const timer=setInterval(()=>{
  if(!live())return
  paintClock()
  if(host){
   if(now()>room.start+track(room.course).limit*1000){
    for(const r of room.riders)if(active(r))r.state='out'
    push()
   }else if(now()-changed>1300){changed=now();for(const c of links.values())sendState(c)}
  }else if(session&&now()-leaderAt>12000){
   release();intent('quit');window.campusNavigator?.notify('房主长时间未响应，已返回漫游')
  }
 },250)
 function dismiss(){if(armed&&room.phase==='lobby')setReady(false)}
 function refresh(){if(!$('hike').open)dismiss();else draw()}
 const observer=new MutationObserver(refresh)
 observer.observe($('hike'),{attributes:true,attributeFilter:['open']})
 window.openRace28=i=>{window.wantRace28=false;choose(i);openBoard()}
 addEventListener('game-ready',draw)
 if(window.wantRace28)window.openRace28(window.course28??0)
 window.course28=undefined
 draw()
 return {receive,drop,snapshot:sendState,close(){
  closed=true;clearInterval(timer);observer.disconnect();removeEventListener('game-ready',draw)
  if(session)window.campusNavigator?.notify('同行连接已结束，已退出竞速')
  release();dial.remove();badge.remove();wrap.remove();delete window.openRace28
 }}
}

