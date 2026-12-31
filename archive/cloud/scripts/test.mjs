import {sandbox} from './db-local.mjs'
import worker from '../dist/server/index.js'
import assert from 'node:assert/strict'
const DB=sandbox(),origin='https://qingli-together.proudherb8.chatgpt.site'
const trusted={DB,TRUSTED_SITES_ORIGIN:origin}
for(const [host,env] of [[origin,{DB}],[origin,{DB,TRUSTED_SITES_ORIGIN:'true'}],['https://campus.test',trusted]]){
 const headers={'oai-authenticated-user-id':'test-user'}
 const res=await worker.fetch(new Request(host+'/api/me',{headers}),env)
 assert.equal((await res.json()).signedIn,false)
 assert.equal((await worker.fetch(new Request(host+'/api/save',{method:'POST',headers}),env)).status,401)
}
async function call(path,body,user='a',code=200,site=origin){
 const headers={'Content-Type':'application/json','X-Qingli':'300','Origin':site}
 if(user)headers['oai-authenticated-user-id']=user
 const r=await worker.fetch(new Request(origin+'/api/'+path,{headers,method:body?'POST':'GET',body:body?JSON.stringify(body):null}),trusted)
 const j=await r.json()
 assert.equal(r.status,code,path+' '+JSON.stringify(j));return j
}
const route={src:'p29',dst:'p22'}
assert.equal((await call('route?from=p29&to=p22',null,'')).meters,406)
await call('route?from=p22&to=p22',null,'',400)
await call('save',route,'',401)
await call('save',route,'a,b',401)
await call('save',route,'a',403,'https://outside.invalid')
await call('save',route);await call('save',route)
assert.equal((await call('me')).saved.length,1);assert.equal((await call('me',null,'b')).saved.length,0)
await call('remove',route);assert.equal((await call('me')).saved.length,0)
const {id}=await call('create',route,'a',201)
await call('read',{id},'b',403)
assert.equal((await call('join',{id},'b')).seat,2)
assert.equal((await call('join',{id},'b')).count,2)
await call('message',{id,body:'正在南门等你'},'a')
await call('message',{id,body:'重复'},'a',429)
await call('message',{id,body:'x'.repeat(141)},'b',400)
const {notes}=await call('read',{id},'b')
assert.equal(notes[0].body,'正在南门等你')
assert.equal((await call('recall',{id,note:notes[0].id},'b')).notes.length,1)
assert.equal((await call('recall',{id,note:notes[0].id},'a')).notes.length,0)
for(let i=3;i<=24;i++)assert.equal((await call('join',{id},'member'+i)).seat,i)
await call('join',{id},'overflow',403)
await call('close',{id},'b',403)
await call('close',{id})
await call('read',{id},'b',404)
assert.equal(DB.prepare('SELECT count(*) AS n FROM members').first().n,0)
const exp=await call('create',route,'a',201)
DB.prepare('UPDATE rooms SET expires=0 WHERE id=?').bind(exp.id).run()
await call('read',exp,'a',404)
assert.equal((await call('me')).rooms.length,0)
console.log('PASS route, identity isolation, origin, favorites, room, messages, recall, rate, 24-seat limit, expiry & deletion')
