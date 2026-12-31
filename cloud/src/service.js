// Sites supplies verified user identity. No client-provided user id is accepted.
const json=(data,status=200)=>Response.json(data,{status,headers:{'Cache-Control':'private, no-store','X-Content-Type-Options':'nosniff'}})
const fail=(text,status=400)=>json({error:text},status)
const allowed=(a,b)=>Object.hasOwn(ROUTES,a+'-'+b)
const validID=id=>typeof id==='string'&&/^[a-f0-9]{32}$/.test(id)
const ttl=24*60*60*1000
// Only the Sites dispatch endpoint may assert identity. The deployment
// binding is opt-in. A matching request Host alone is never sufficient.
function sitesUser(request,env,url){
 const gateway='https://qingli-together.proudherb8.chatgpt.site'
 if(env.TRUSTED_SITES_ORIGIN!==gateway||url.origin!==gateway)return null
 const id=request.headers.get('oai-authenticated-user-id')
 return id&&/^[^,\s]{1,256}$/u.test(id)?id:null
}
async function api(request,db,url,user){
 const now=Date.now()
 const stmt=(sql,...params)=>db.prepare(sql).bind(...params)
 const rows=async(...params)=>(await stmt(...params).all()).results
 const action=url.pathname.slice(5)
 if(request.method==='GET'){
  if(action==='health'){
   await db.prepare('SELECT 1 FROM rooms LIMIT 1').first()
   return json({version:300,locations:PLACES.length,routes:Object.keys(ROUTES).length,database:'ready'})
  }
  if(action==='route'){
   const a=url.searchParams.get('from'),b=url.searchParams.get('to')
   if(!allowed(a,b))return fail('请选择两个不同的校内地点。')
   return json({from:a,to:b,...ROUTES[a+'-'+b]})
  }
  if(action==='me'){
   if(!user)return json({signedIn:false})
   const saved=await rows('SELECT src,dst FROM favorites WHERE account=? ORDER BY created DESC',user)
   const rooms=await rows('SELECT r.id,r.src,r.dst,r.expires,m.seat FROM rooms r JOIN members m ON r.id=m.room WHERE m.account=? AND r.expires>? ORDER BY m.joined DESC LIMIT 32',user,now)
   return json({signedIn:true,saved,rooms})
  }
  return fail('找不到该接口。',404)
 }
 if(request.method!=='POST')return fail('请求方式不支持。',405)
 if(!user)return fail('请先登录再操作。',401)
 if(request.headers.get('Origin')!==url.origin||request.headers.get('X-Qingli')!=='300'||request.headers.get('Content-Type')?.split(';')[0]!=='application/json')return fail('请从同行页发起操作。',403)
 if(+request.headers.get('Content-Length')>2048)return fail('请求过大。',413)
 let input
 try{
  const reader=request.body.getReader(),decoder=new TextDecoder()
  let raw='',size=0
  for(;;){
   const part=await reader.read()
   if(part.done)break
   size+=part.value.length
   if(size>2048){await reader.cancel();return fail('请求过大。',413)}
   raw+=decoder.decode(part.value,{stream:true})
  }
  input=JSON.parse(raw+decoder.decode())
  if(!input||Array.isArray(input)||typeof input!=='object')throw Error()
 }catch{return fail('请求内容有误。')}
 const {src,dst,id}=input
 if(['save','remove','create'].includes(action)){
  if(typeof src!=='string'||typeof dst!=='string'||!allowed(src,dst))return fail('路线无效。')
  if(action==='remove'){
   await stmt('DELETE FROM favorites WHERE account=? AND src=? AND dst=?',user,src,dst).run()
   return json({ok:true})
  }
  if(action==='save'){
   await stmt('INSERT INTO favorites(account,src,dst,created) VALUES(?,?,?,?) ON CONFLICT(account,src,dst) DO UPDATE SET created=excluded.created',user,src,dst,now).run()
   return json({ok:true})
  }
  const room=crypto.randomUUID().replaceAll('-','')
  const result=await db.batch([
   stmt('DELETE FROM rooms WHERE id IN (SELECT id FROM rooms WHERE expires<=? LIMIT 32)',now),
   stmt('INSERT INTO rooms(id,owner,src,dst,created,expires) SELECT ?,?,?,?,?,? WHERE (SELECT count(*) FROM rooms WHERE owner=? AND expires>?)<6',room,user,src,dst,now,now+ttl,user,now),
   stmt('INSERT INTO members(room,account,seat,joined) SELECT id,?,1,? FROM rooms WHERE id=?',user,now,room)
  ])
  return result[1].meta.changes?json({id:room},201):fail('最多同时发起 6 个房间，请先结束旧房间。',429)
 }
 if(!validID(id))return fail('邀请链接无效。')
 const room=await stmt('SELECT src,dst,owner,expires FROM rooms WHERE id=? AND expires>?',id,now).first()
 if(!room)return fail('房间已结束或邀请已过期。',404)
 if(action==='join'){
  await stmt('INSERT OR IGNORE INTO members(room,account,seat,joined) SELECT ?,?,coalesce(max(seat),0)+1,? FROM members WHERE room=? HAVING count(*)<24 AND EXISTS(SELECT 1 FROM rooms WHERE id=? AND expires>?)',id,user,now,id,id,now).run()
 }
 const me=await stmt('SELECT seat FROM members WHERE room=? AND account=?',id,user).first()
 if(!me)return fail(action==='join'?'房间已满。':'请先加入该房间。',403)
 if(action==='close'){
  if(room.owner!==user)return fail('仅发起人可结束同行。',403)
  await stmt('DELETE FROM rooms WHERE id=? AND owner=?',id,user).run()
  return json({ok:true})
 }
 if(action==='message'){
  if(typeof input.body!=='string')return fail('消息格式有误。')
  const body=input.body.trim().normalize('NFC')
  if(!body||body.length>140||/[\x00-\x1f\x7f\u202a-\u202e\u2066-\u2069]/.test(body))return fail('请发送 1 到 140 字的单行消息。')
  const result=await db.batch([
   stmt('INSERT INTO notes(room,seat,body,created) SELECT ?,?,?,? WHERE NOT EXISTS (SELECT 1 FROM notes WHERE room=? AND seat=? AND created>?)',id,me.seat,body,now,id,me.seat,now-1800),
   stmt('DELETE FROM notes WHERE room=? AND id < (SELECT id FROM notes WHERE room=? ORDER BY id DESC LIMIT 1 OFFSET 99)',id,id)
  ])
  if(!result[0].meta.changes)return fail('请稍后再发。',429)
 }else if(action==='recall'){
  if(!Number.isSafeInteger(input.note))return fail('消息编号有误。')
  await stmt('DELETE FROM notes WHERE room=? AND seat=? AND id=?',id,me.seat,input.note).run()
 }else if(!['join','read'].includes(action))return fail('操作不存在。',404)
 const list=await rows('SELECT id,seat,body,created FROM notes WHERE room=? ORDER BY id DESC LIMIT 50',id)
 const count=(await stmt('SELECT count(*) AS n FROM members WHERE room=?',id).first()).n
 return json({id,src:room.src,dst:room.dst,expires:room.expires,owner:room.owner===user,seat:me.seat,count,notes:list.reverse()})
}
export default {
 async fetch(request,env){
  const url=new URL(request.url)
  try{
   if(url.pathname.startsWith('/api/'))return await api(request,env.DB,url,sitesUser(request,env,url))
   if(url.pathname!=='/')return fail('页面不存在。',404)
   return new Response(HOME,{headers:{'content-type':'text/html; charset=utf-8','cache-control':'no-cache','referrer-policy':'no-referrer','x-content-type-options':'nosniff','permissions-policy':'geolocation=(),camera=(),microphone=()'}})
  }catch{return fail('服务暂时无法连接，请稍后重试。',503)}
 }
}
