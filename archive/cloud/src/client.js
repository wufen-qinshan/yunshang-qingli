const $=id=>document.getElementById(id),home='https://wufen-qinshan.github.io/yunshang-qingli/'
const params=new URLSearchParams(location.search),places=new Map(PLACES.map(p=>[p.id,p]))
let profile={signedIn:false},room=null,invite='',serial=0,lastLog='',loading=false
const node=(tag,text,parent,style='')=>{const n=document.createElement(tag);n.textContent=text;n.className=style;parent.append(n);return n}
const svg=(tag,attrs,parent)=>{const el=document.createElementNS('http://www.w3.org/2000/svg',tag);for(const [key,value] of Object.entries(attrs))el.setAttribute(key,value);parent.append(el);return el}
const msg=text=>{$('status').textContent=text}
const label=(a,b)=>places.get(a)?.name+' → '+places.get(b)?.name
const route=()=>({src:$('src').value,dst:$('dst').value})
const query=({src,dst})=>'?from='+src+'&to='+dst
const link=id=>location.origin+'/'+query(route())+(id?'#join='+id:'')
const stamp=time=>new Date(time).toLocaleString('zh-CN',{month:'numeric',day:'numeric',hour:'2-digit',minute:'2-digit',hour12:false})
const idok=s=>/^[0-9a-f]{32}$/.test(s||'')
$('back').href=home+'visit.html'
for(const [,points] of ROADS)svg('polyline',{points},$('roads'))
for(const p of PLACES){
 for(const select of [$('src'),$('dst')])select.add(new Option(p.name,p.id))
 svg('circle',{cx:p.x,cy:p.y,r:9,fill:'#89b2a2'},$('spots'))
}
async function api(path,body){
 const r=await fetch('/api/'+path,body?{method:'POST',headers:{'Content-Type':'application/json','X-Qingli':'300'},body:JSON.stringify(body)}:{cache:'no-store'})
 const data=await r.json()
 if(!r.ok)throw Object.assign(Error(data.error||'服务暂不可用'),{status:r.status})
 return data
}
function guarded(fn){
 return async function(e){
  if(loading)return
  loading=true;msg('');$('copyField').hidden=true
  try{await fn(e)}catch(err){msg(err.message)}finally{loading=false}
 }
}
function auth(){
 const path='/'+query(route())
 $('login').textContent=profile.signedIn?'退出登录':'登录'
 $('login').href=(profile.signedIn?'/signout-with-chatgpt':'/signin-with-chatgpt')+'?return_to='+encodeURIComponent(path)
 $('login').onclick=()=>{
  try{if(invite&&!profile.signedIn)sessionStorage.setItem('pendingJoin',invite);else sessionStorage.removeItem('pendingJoin')}catch{}
 }
}
function signed(){
 if(profile.signedIn)return true
 msg('请先点右上角登录，返回后再继续。');$('login').focus();return false
}
function select(src,dst){
 $('src').value=src;$('dst').value=dst;refresh()
}
function draw({shape,steps,meters,minutes},src,dst){
 const group=$('line');group.replaceChildren()
 const points=shape.replaceAll(';',' ')
 for(const [stroke,width] of [['#112f37',40],['#ffcc77',20]])svg('polyline',{points,stroke,'stroke-width':width,'stroke-linejoin':'round',fill:'none'},group)
 const xy=points.split(' ').map(v=>v.split(',').map(Number))
 const first=xy[0],end=xy.at(-1)
 const xs=xy.map(p=>p[0]),ys=xy.map(p=>p[1])
 const w=Math.min(1760,Math.max(1080,Math.max(...xs)-Math.min(...xs)+550,Math.max(...ys)-Math.min(...ys)+400))
 const cx=(Math.min(...xs)+Math.max(...xs))/2,cy=(Math.min(...ys)+Math.max(...ys))/2
 $('atlas').setAttribute('viewBox',[Math.min(Math.max(-70,cx-w/2),1720-w),Math.min(Math.max(-90,cy-w/2),1640-w),w,w].join(' '))
 for(const [i,[x,y]] of [first,end].entries()){
  const name=places.get(i?dst:src).name
  const w=Math.max(182,name.length*54+55),cx=Math.min(1680-w/2,Math.max(w/2-15,x))
  const cy=y+(i===(first[1]>end[1]?1:0)?-99:99)
  const pos=Math.min(1556,Math.max(21,cy))
  svg('circle',{cx:x,cy:y,r:30,stroke:'#102b30','stroke-width':11,fill:i?'#ffcb73':'#88f1d4'},group)
  svg('rect',{x:cx-w/2,y:pos-38,width:w,height:76,rx:16,fill:'#082227'},group)
  svg('text',{x:cx,y:pos+14,fill:'#fff','font-size':51,'text-anchor':'middle'},group).textContent=name
 }
 $('meters').textContent=meters;$('minutes').textContent=minutes
 $('atlas').setAttribute('aria-label',label(src,dst)+'，步行约 '+meters+' 米')
 $('stepsTitle').textContent='分段指引 · '+steps.length+' 段'
 $('steps').replaceChildren()
 for(const s of steps)node('span',s.meters+' 米',node('li',s.road+' · 向'+s.heading,$('steps')))
}
function showSave(){
 const {src,dst}=route()
 $('save').textContent=profile.saved?.some(x=>x.src===src&&x.dst===dst)?'取消收藏':'云收藏'
}
async function refresh(){
 const {src,dst}=route(),key=++serial
 $('copyField').hidden=true
 if(src===dst){msg('请选择不同的起点和终点。');return}
 msg('');auth();showSave()
 $('walk').href=home+'explore.html'+query(route())
 history.replaceState(null,'',link(invite))
 $('line').replaceChildren();$('meters').textContent='…';$('minutes').textContent='…'
 $('steps').replaceChildren();$('stepsTitle').textContent='分段指引'
 try{const data=await api('route'+query(route()));if(key===serial)draw(data,src,dst)}
 catch{if(key===serial)msg('路线暂未加载，请刷新。仍可直接进入三维校园。')}
}
for(const id of ['src','dst'])$(id).onchange=()=>{
 const {src,dst}=route()
 if(src===dst)$(id==='src'?'dst':'src').value=src==='p29'?'p22':'p29'
 refresh()
}
$('swap').onclick=()=>select($('dst').value,$('src').value)
async function copy(url){
 try{await navigator.clipboard.writeText(url);msg('链接已复制。')}
 catch{$('copyField').hidden=false;$('copyField').value=url;$('copyField').select();msg('请复制上方链接。')}
}
$('share').onclick=()=>copy(link())
$('invite').onclick=()=>copy(link(room.id))
$('save').onclick=guarded(async()=>{
 if(!signed())return
 const r=route(),remove=profile.saved.some(x=>x.src===r.src&&x.dst===r.dst)
 await api(remove?'remove':'save',r);await loadMine();msg(remove?'已取消收藏。':'路线已保存到云端。')
})
function panels(){
 $('lobby').hidden=!!room||!!invite;$('room').hidden=!room;$('invitation').hidden=!invite||!!room
 for(const id of ['src','dst','swap'])$(id).disabled=!!room||!!invite
}
function updateRoom(r){
 const change=room?.id!==r.id
 room=r;invite=r.id;panels()
 if(change){
  $('text').value='';lastLog='';$('log').replaceChildren();select(r.src,r.dst)
 }
 $('roomTitle').textContent='同行 · '+r.count+' 人'
 $('roomSub').textContent='我是 '+r.seat+' 号 · '+stamp(r.expires)+' 失效'
 $('close').hidden=!r.owner
 const ids=r.notes.map(x=>x.id).join(',')
 if(ids===lastLog)return
 lastLog=ids
 const log=$('log'),atEnd=log.scrollHeight-log.scrollTop-log.clientHeight<52
 log.replaceChildren()
 for(const n of r.notes){
  const own=n.seat===r.seat,box=node('article','',log,own?'mine':'')
  const meta=node('small',(own?'我':n.seat+' 号')+' · '+stamp(n.created),box)
  if(own)node('button','撤回',meta,'link').onclick=guarded(async()=>updateRoom(await api('recall',{id:r.id,note:n.id})))
  node('p',n.body,box)
 }
 if(atEnd)log.scrollTop=log.scrollHeight
}
async function loadMine(){
 profile=await api('me');auth();showSave()
 const list=$('personal');list.replaceChildren()
 if(!profile.signedIn)return
 $('notice').textContent=profile.rooms.length+profile.saved.length?'云端存档只对当前账号可见。':'还没有收藏，选好路线后点「云收藏」。'
 for(const r of profile.rooms){
  const row=node('div','',list,'row item')
  node('button','同行 · '+label(r.src,r.dst),row).onclick=guarded(async()=>updateRoom(await api('read',{id:r.id})))
  node('small',stamp(r.expires)+' 失效',row)
 }
 for(const r of profile.saved){
  const row=node('div','',list,'row item')
  node('button',label(r.src,r.dst),row).onclick=()=>{if(loading)return;leave();select(r.src,r.dst)}
  node('small','已收藏',row)
 }
}
function leave(){room=null;invite='';panels();auth();history.replaceState(null,'',link());$('log').replaceChildren();$('copyField').hidden=true}
$('exit').onclick=$('ignore').onclick=()=>{if(!loading)leave()}
$('create').onclick=guarded(async()=>{
 if(!signed())return
 const {id}=await api('create',route());updateRoom(await api('read',{id}));await loadMine()
})
$('join').onclick=guarded(async()=>{if(signed()){updateRoom(await api('join',{id:invite}));await loadMine()}})
$('close').onclick=guarded(async()=>{
 if(!confirm('结束后所有成员都将无法查看本房间，聊天记录将删除。确定结束？'))return
 await api('close',{id:room.id});leave();await loadMine();msg('房间已结束。')
})
const send=guarded(async()=>{
 const body=$('text').value.trim();if(!room||!body)return
 const result=await api('message',{id:room.id,body});updateRoom(result)
 if($('text').value.trim()===body)$('text').value=''
})
document.querySelector('form').onsubmit=e=>{e.preventDefault();send()}
let polling=false
async function poll(){
 if(!room||document.hidden||loading||polling)return
 const before=room;polling=true
 try{const r=await api('read',{id:before.id});if(room===before&&!loading)updateRoom(r)}
 catch(e){if(room===before){if([401,403,404].includes(e.status)){leave();loadMine().catch(()=>{})}msg(e.message)}}
 finally{polling=false}
}
setInterval(poll,5000);document.addEventListener('visibilitychange',poll)
let start=params.get('from'),end=params.get('to')
if(!places.has(start))start='p29'
if(!places.has(end)||start===end)end=start==='p22'?'p29':'p22'
let token=location.hash.slice(6)
try{if(!token)token=sessionStorage.getItem('pendingJoin');sessionStorage.removeItem('pendingJoin')}catch{}
if(idok(token))invite=token
select(start,end);panels()
loadMine().then(async()=>{if(invite&&profile.rooms?.some(r=>r.id===invite))updateRoom(await api('read',{id:invite}))}).catch(()=>msg('暂时无法读取云端行程。'))
