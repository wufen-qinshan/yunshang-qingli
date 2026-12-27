// The host issues a fresh seat tag at each join. Clients only submit intents.
// Room messages live in memory. A new teammate gets the shared wall, not prior chat.
const $=id=>document.getElementById(id)
const clean=(value,n)=>typeof value==='string'?value.slice(0,n).replace(/[\x00-\x1f\x7f\u202a-\u202e\u2066-\u2069]/g,' ').trim():''
const member=x=>typeof x==='string'&&/^[1-8]-[0-9]{1,9}$/.test(x)
const postOK=p=>p&&Number.isSafeInteger(p.time)&&typeof p.place==='string'&&/^p[0-9]{2}$/.test(p.place)&&member(p.by)&&Number.isSafeInteger(p.key)&&p.key>0&&typeof p.text==='string'&&p.text.length<=180&&Array.isArray(p.hearts)&&p.hearts.length<=80&&p.hearts.every(member)
export function roomUI({host,self,mine,names,rows,links,send,world}){
 const wrap=document.createElement('section')
 wrap.id='lounge'
 wrap.innerHTML='<div class="roomTabs"><button data-tab="members">队友</button><button data-tab="match">竞速</button><button data-tab="chat">聊天</button><button data-tab="posts">动态空间</button></div><div id="roomFeed" role="log" aria-live="polite"></div><form id="roomComposer"><textarea rows="2" required aria-label="房间内容"></textarea><button id="send27">发送</button></form><small id="roomNote" role="status"></small>'
 $('hikePeople').before(wrap)
 const members=document.createElement('div')
 members.id='memberTab'
 members.append($('hikePeople'),$('hikeSay'),$('hikeActive').querySelector(':scope > small'))
 wrap.append(members)
 const feed=$('roomFeed'),form=$('roomComposer'),box=form.querySelector('textarea'),note=$('roomNote')
 let tab='members',history=[],wall=[],counter=0,lastText=0
 const muted=new Set(),pending=new Set(),sentAt=new Map(),drafts={chat:'',posts:''}
 function label(id){return names[Number(id[0])]+' · '+id.split('-')[1]}
 function text(el,k,v){
  const node=document.createElement(k);node.textContent=v;el.append(node);return node
 }
 function action(el,label,fn){
  const b=text(el,'button',label);b.type='button';b.onclick=fn
 }
 function mark(kind){
  if(!$('hike').open||kind!==tab)pending.add(kind)
  if(!$('hike').open)$('pals27')?.classList.add('unread')
  for(const b of wrap.querySelectorAll('[data-tab]'))b.classList.toggle('ping',pending.has(b.dataset.tab))
 }
 function draw(){
  if(tab==='members'||tab==='match')return
  const posts=tab==='posts'
  const list=posts?wall:history,prev=feed.scrollTop
  feed.replaceChildren()
  for(const item of list){
   if(muted.has(item.by))continue
   const card=document.createElement('article')
   const own=item.by===mine
   const place=window.campusNavigator?.name(item.place)||'校园'
   if(own)card.className='myNote'
   const top=text(card,'div','')
   text(top,'b',own?'我':label(item.by))
   const t=new Date(Number(item.time))
   text(top,'small',(posts?place+' · ':'')+(Number.isFinite(t.getTime())?t.toLocaleTimeString('zh-CN',{hour:'2-digit',minute:'2-digit'}):''))
   text(card,'p',item.text)
   const actions=text(card,'div','')
   if(posts){
    action(actions,(item.hearts.includes(mine)?'♥ ':'♡ ')+item.hearts.length,()=>intent('heart',item.key))
    if(!window.makeGuestCar59&&!window.racing27&&!document.body.classList.contains('indoors')&&place!=='校园')action(actions,'去这里',()=>{
     $('hike').close();$('jump').value=item.place;$('jump').dispatchEvent(new Event('change'))
    })
    if(host||own)action(actions,'删除',()=>{if(confirm('从房间动态中删除这条内容？'))intent('remove',item.key)})
   }
   if(!own)action(actions,'屏蔽',()=>{muted.add(item.by);draw()})
   feed.append(card)
  }
  if(muted.size)action(feed,'解除本机屏蔽（'+muted.size+'）',()=>{muted.clear();draw()})
  if(!feed.childElementCount)text(feed,'p',posts?'发一条校园动态，邀请队友来你附近。':'和同行的同学打个招呼吧。')
  feed.scrollTop=posts?prev:feed.scrollHeight
 }
 function select(next){
  if(tab==='chat'||tab==='posts')drafts[tab]=box.value
  tab=next
  for(const b of wrap.querySelectorAll('[data-tab]'))b.setAttribute('aria-pressed',String(b.dataset.tab===tab))
  pending.delete(tab)
  $('pals27')?.classList.toggle('unread',!!pending.size)
  wrap.querySelector('[data-tab="'+tab+'"]').classList.remove('ping')
  members.hidden=tab!=='members';feed.hidden=form.hidden=note.hidden=tab==='members'||tab==='match'
  if($('raceRoom'))$('raceRoom').hidden=tab!=='match'
  if(tab==='match')return
  const posts=tab==='posts'
  box.value=drafts[tab]||'';box.maxLength=posts?180:100
  box.placeholder=posts?'此刻的校园 · 自动附上附近地标':'发给房间里的所有人'
  $('send27').textContent=posts?'发布':'发送'
  note.textContent=posts?'新成员可见最近 20 条动态，散房后清空。':'全房间可见 · 仅从入房时开始保留最近 40 条。'
  draw()
 }
 for(const b of wrap.querySelectorAll('[data-tab]'))b.onclick=()=>select(b.dataset.tab)
 const opening=new MutationObserver(()=>{if($('hike').open){select(tab);draw()}})
 opening.observe($('hike'),{attributes:true,attributeFilter:['open']})
 function receive(packet){
  if(packet.type==='roomChat'&&postOK(packet.entry)){
   const item=packet.entry
   if(muted.has(item.by))return
   history=[...history,item].slice(-40)
   const id=Number(item.by[0])
   if(!host&&item.by!==mine||host&&id!==1)world.bubble(id,clean(item.text,32))
   if(item.by!==mine)mark('chat')
  }else if(packet.type==='wall'&&Array.isArray(packet.items)&&packet.items.length<=20&&packet.items.every(postOK)){
   const old=wall[0]?.key
   wall=packet.items
   if(wall.length&&old!==wall[0].key&&wall[0].by!==mine)mark('posts')
  }else return
  draw()
  if(!$('hike').open&&packet.type==='roomChat'&&packet.entry.by!==mine)dispatchEvent(new CustomEvent('ql-chime',{detail:'chat'}))
 }
 function distribute(packet){
  receive(packet)
  for(const c of links.values())send(c,packet)
 }
 function accept(from,by,op,value){
  if(!host||!member(by))return
  const now=Date.now(),slow=op==='chat'||op==='posts',key=by+(slow?'-text':'-tap')
  if(now-(sentAt.get(key)||0)<(slow?650:150))return
  sentAt.set(key,now)
  if(slow){
   const text=clean(value,op==='chat'?100:180)
   if(!text)return
   const entry={key:++counter,by,time:now,text,place:rows.get(from)?.place||'p29',hearts:[]}
   if(op==='chat')return distribute({type:'roomChat',entry})
   wall=[entry,...wall].slice(0,20)
  }else{
   const item=wall.find(p=>p.key===value)
   if(!item)return
   if(op==='heart')item.hearts=item.hearts.includes(by)?item.hearts.filter(x=>x!==by):[...item.hearts,by].slice(-80)
   else if(op==='remove'&&(from===1||by===item.by))wall=wall.filter(p=>p!==item)
   else return
  }
  distribute({type:'wall',items:wall})
 }
 function intent(op,value){
  if(host){accept(self,mine,op,value);return true}
  const link=links.get(1)
  if(!link?.open||link.dataChannel.bufferedAmount>=16384){note.textContent='连接繁忙，请稍后重试。';return false}
  send(link,{type:'intent',op,value});return true
 }
 form.onsubmit=e=>{
  e.preventDefault()
  const message=clean(box.value,box.maxLength)
  if(!message)return
  if(Date.now()-lastText<850){note.textContent='请稍等片刻再发送。';return}
  if(intent(tab,message)){
   lastText=Date.now();box.value='';drafts[tab]=''
   note.textContent='房间内共享，请保护个人隐私。'
  }
 }
 box.onkeydown=e=>{
  if(e.key==='Enter'&&!e.shiftKey&&!e.isComposing){e.preventDefault();form.requestSubmit()}
 }
 select('members')
 return {select,mark,receive,accept,history:c=>send(c,{type:'wall',items:wall}),close(){
  opening.disconnect();$('hikeActive').append(...members.childNodes);wrap.remove()
  $('pals27')?.classList.remove('unread')
 }}
}
