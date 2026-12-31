import {choose} from './walk.js'
import {onTraffic} from './traffic.js'
const $=id=>document.getElementById(id)
const args=new URLSearchParams(location.search)
const origin=args.get('place')||args.get('from'),destination=args.get('to')||''
let verification=false,places,account,mode="login",tab='favorites',busy=false
const find=id=>places.find(p=>p.id===id)
const label=(a,b)=>find(a).name+(b?' → '+find(b).name:'')
const params=(a,b)=>new URLSearchParams(b?{from:a,to:b}:{place:a})
const requested=args.get('via')||''
const same=r=>r.origin===origin&&r.destination===destination&&(!requested||requested===r.via)
const eventId=Number(args.get('event'))
const fields={name:'名称',desc:'介绍'}
function node(tag,text,cls){
 const n=document.createElement(tag)
 if(text)n.textContent=text
 if(cls)n.className=cls
 return n
}
let clearStatus
function status(text='',err=false){
 clearTimeout(clearStatus)
 if(text&&!err)clearStatus=setTimeout(()=>status(),3600)
 $('status').textContent=text
 $('status').classList.toggle('error',err)
}
async function api(action,data){
 const res=await fetch('/api/'+action,data?{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(data)}:{})
 if(!res.headers.get('Content-Type')?.includes('application/json'))throw Error('请重新启动新版校园服务')
 const result=await res.json()
 if(!res.ok){
  if(res.status===401&&account?.email){account=null;render()}
  throw Error(result.error)
 }
 return result
}
async function run(fn){
 if(busy)return
 busy=true;status()
 document.querySelectorAll('button').forEach(b=>b.disabled=true)
 try{await fn()}catch(e){status(e.message,true)}
 finally{busy=false;document.querySelectorAll('button').forEach(b=>b.disabled=false)}
}
// Normalize each trip's actual polyline into its own thumbnail, north up.
function thumbnail(route){
 const points=route.points,xs=points.map(p=>p[0]),ys=points.map(p=>p[1])
 const dx=Math.min(...xs),dy=Math.min(...ys),w=Math.max(...xs)-dx,h=Math.max(...ys)-dy
 const scale=Math.min(56/(w||1),42/(h||1))
 const pts=points.map(([x,y])=>[39+(x-dx-w/2)*scale,31+(y-dy-h/2)*scale])
 const svg=document.createElementNS('http://www.w3.org/2000/svg','svg')
 svg.setAttribute('viewBox','0 0 78 62');svg.setAttribute('aria-hidden','true')
 function draw(tag,attrs){
  const s=document.createElementNS(svg.namespaceURI,tag)
  for(const k in attrs)s.setAttribute(k,attrs[k])
  svg.append(s)
 }
 draw('polyline',{points:pts.join(' '),fill:'none',stroke:'#2480b8','stroke-width':3,'stroke-linejoin':'round'})
 for(const i of [0,-1])draw('circle',{cx:pts.at(i)[0],cy:pts.at(i)[1],r:4,fill:i?'#db6031':'#07806e',stroke:'#fff'})
 return svg
}
function entry({origin:a,destination:b,via}){
 const row=node('article','','entry'),body=node('div')
 const route=b&&choose(a,b,via)
 const info=route?Math.round(route.meters)+' 米 · 约 '+route.minutes+' 分钟'+(via&&via!==route.via?' · 已绕行':''):b?'道路封闭，暂无可用路线':find(a).desc
 body.append(node('h3',label(a,b)),node('small',info))
 const link=node('a',b?'沿路线走 ↗':'地图定位 ↗')
 const query=params(a,b)
 if(route)query.set('via',route.via)
 if(b&&!route)link.textContent='查看路况 ↗'
 link.href=(route?'explore.html?':'map.html?')+query
 const remove=node('button','移除')
 remove.onclick=()=>save(false,a,b)
 row.append(b?thumbnail(route):node('span',find(a).cat,'category'),body,link,remove)
 return row
}
function edit(r){
 const row=node('article','','entry'),body=node('div')
 body.append(node('small',new Date(r.created*1000).toLocaleDateString('zh-CN')+' · #'+r.id),
  node('h3',find(r.place).name+' · '+fields[r.field]+'纠错'),node('p',r.proposed))
 if(r.note)body.append(node('p','管理员回复　'+r.note))
 const title={pending:'待审核',accepted:'已采纳 · 第 '+r.published+' 版',declined:'已退回'}
 row.append(body,node('em',title[r.state],r.state))
 return row
}
function render(){
 const logged=!!account?.email,p=find(origin)
 const valid=!!p&&(!destination||find(destination)&&destination!==origin)
 $('auth').hidden=logged;$('personal').hidden=!logged
 $('identity').textContent=account?.email||''
 $('items').replaceChildren()
 const back=params(origin,destination)
 if(requested)back.set('via',requested)
 $('back').href=valid?'map.html?'+back:'map.html'
 if(eventId>0){$('back').textContent='返回活动 ↗';$('back').href='events.html#event-'+eventId}
 if(!logged){
  $('eraseAccount').reset();$('closure').open=false
  $('prompt').textContent=valid?'登录后继续处理「'+label(origin,destination)+'」':'登录后可查看收藏和纠错进度。'
  return
 }
 $('context').hidden=!valid
 if(valid){
  $('target').textContent=label(origin,destination)
  $('type').textContent=destination?'当前路线':'当前地点'
  $('save').textContent=account.saved.some(same)?'取消收藏':account.saved.some(r=>r.origin===origin&&r.destination===destination)?'更新路线':'加入收藏'
  $('correction').hidden=!!destination
  $('field').onchange()
 }
 for(const key of ['favorites','edits'])$(key).setAttribute('aria-pressed',String(tab===key))
 const saved=tab==='favorites'
 const rows=saved?account.saved:account.edits
 $('items').replaceChildren(...rows.map(saved?entry:edit))
 if(!rows.length)$('items').append(node('p',saved?'在地图中点选地点或规划路线，即可收藏。':'暂无记录。在地点详情中选择「地点纠错」提交建议。'))
}
async function load(){
 const [res,user]=await Promise.all([fetch('/places.json'),api('me')])
 if(account?.email!==user.email){$('propose').reset();$('credentials').reset()}
 places=await res.json();account=user
 if(!user.email){
  verification=user.verification
  $('forgot').hidden=!verification||mode!=='login'
  $('accountNotice').textContent=verification?'注册和重置密码需要验证邮箱。请勿使用学校统一认证密码。':'本机演示未配置邮件服务，邮箱仅作账号名，无法收信重置密码。请使用测试账号。'
 }
 render()
}
function save(add,a,b){
 run(async()=>{
  await api(add?'save':'remove',{origin:a,destination:b,via:add?requested:''})
  tab='favorites';await load();status(add?'已加入收藏':'已取消收藏')
 })
}
$('save').onclick=()=>save(!account.saved.some(same),origin,destination)
$('sendCode').onclick=()=>{
 if(!$('email').reportValidity())return
 run(async()=>{
  $('sendCode').textContent='发送中…'
  try{
   await api(mode==='reset'?'send-reset-code':'send-code',{email:$('email').value.trim()})
   status(mode==='reset'?'若邮箱已注册，重置码将在 5 分钟内有效':'已发送验证码，5 分钟内有效')
   $('code').focus()
  }finally{$('sendCode').textContent='重新发送'}
 })
}
function authMode(next){
 mode=next
 const login=mode==='login',reset=mode==='reset'
 $('verify').hidden=login||!verification
 $('code').required=!login&&verification
 $('code').value=''
 $('authTitle').textContent=login?'登录云上青理':reset?'重置密码':'创建账号'
 $('prompt').textContent=reset?'填写注册邮箱，获取验证码。重置后所有设备都需要重新登录。':login?'登录后可查看收藏和纠错进度。':'使用独立密码注册云上青理账号。'
 $('submit').textContent=login?'登录':reset?'设置新密码':'注册并登录'
 $('switch').textContent=login?'没有账号？注册新账号':'返回登录'
 $('forgot').hidden=!login||!verification
 $('passwordLabel').textContent=reset?'新密码':'密码'
 $('password').autocomplete=login?'current-password':'new-password'
 $('password').value=''
 $('sendCode').textContent='获取验证码'
 status()
}
$('switch').onclick=()=>authMode(mode==='login'?'register':'login')
$('forgot').onclick=()=>authMode('reset')
$('credentials').onsubmit=e=>{
 e.preventDefault()
 run(async()=>{
  const resetting=mode==='reset'
  await api(resetting?'reset-password':mode,{email:$('email').value.trim(),password:$('password').value,code:$('code').value})
  $('credentials').reset()
  authMode('login')
  if(resetting){
   sessionStorage.removeItem('ql.live')
   status('密码已重置，请使用新密码登录')
   return
  }
  if(args.has('live')){const target=new URLSearchParams(args.get('live'));target.set('live','1');location.replace('explore.html?'+target);return}
  if(args.has('events')){location.replace('events.html?mine=1');return}
  if(eventId>0){location.replace('events.html#event-'+eventId);return}
  await load()
 })
}
$('eraseAccount').onsubmit=e=>{
 e.preventDefault()
 run(async()=>{
  try{
   await api('delete-account',{password:$('currentPassword').value,confirm:$('confirmErase').checked})
   sessionStorage.removeItem('ql.live')
   account=null;tab='favorites';$('propose').reset();render();await load();status('账号已注销')
  }finally{$('eraseAccount').reset()}
 })
}
$('logout').onclick=()=>run(async()=>{
 sessionStorage.removeItem('ql.live')
 await api('logout',{})
 account=null;tab='favorites';$('propose').reset();render();await load();status('已退出登录')
})
$('field').onchange=()=>{
 const key=$('field').value
 $('before').textContent='当前'+fields[key]+'　'+find(origin)[key]
 $('value').maxLength=key==='name'?12:120
}
$('propose').onsubmit=e=>{
 e.preventDefault()
 run(async()=>{
  await api('propose',{place:origin,field:$('field').value,value:$('value').value,revision:find(origin).revision})
  $('propose').reset();$('correction').open=false;tab='edits'
  await load();status('已提交，等待管理员审核')
 })
}
for(const key of ['favorites','edits'])$(key).onclick=()=>run(async()=>{tab=key;await load()})
$('correction').open=args.has('edit')
document.addEventListener('visibilitychange',()=>{
 if(!document.hidden&&account?.email)run(load)
})
onTraffic(()=>{if(account?.email&&tab==='favorites')render()})
window.addEventListener('pageshow',e=>{if(e.persisted)run(load)})
run(load)

