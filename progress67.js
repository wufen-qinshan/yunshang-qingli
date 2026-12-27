const KEY='qingli.mission67.guest'
let catalog=null
export const loadCatalog=()=>catalog?Promise.resolve(catalog):fetch('missions67.json').then(r=>{if(!r.ok)throw Error('任务目录不可用');return r.json()}).then(v=>catalog=v)
const read=()=>{try{return JSON.parse(localStorage.getItem(KEY))||{}}catch{return {}}}
function guestState(items){
 const raw=read(),completed={}
 for(const m of items)if(Number.isFinite(raw[m.id])&&m.before.every(x=>completed[x]!=null))completed[m.id]=raw[m.id]
 const points=items.reduce((n,m)=>n+(completed[m.id]!=null?m.points:0),0)
 return {completed,points,level:1+Math.floor(points/50),catalog:items,mode:'guest'}
}
async function request(path,payload){
 throw Error('公网账号暂未部署');const r=await fetch('./api/'+path,payload?{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(payload)}:{})
 if(r.status===401||r.status===404)return null
 if(!r.ok){const e=await r.json().catch(()=>({}));throw Error(e.error||'任务服务暂不可用')}
 if(!r.headers.get('Content-Type')?.includes('application/json'))return null
 return r.json()
}
export async function state(){
 const items=await loadCatalog()
 try{const remote=await request('mission67');if(remote)return {...remote,mode:'account'}}catch{}
 return guestState(items)
}
export async function claim(id,kind){
 const items=await loadCatalog(),m=items.find(x=>x.id===id)
 if(!m||m.kind!==kind)throw Error('无效任务')
 const current=await state()
 if(current.completed[id]!=null)return current
 if(!m.before.every(x=>current.completed[x]!=null))throw Error('先完成前置任务')
 if(current.mode==='account'){
  const remote=await request('mission67-claim',{id,kind})
  if(!remote)throw Error('会话已失效，请重新登录')
  return {...remote,mode:'account'}
 }
 const save={...read(),[id]:Math.floor(Date.now()/1000)}
 try{localStorage.setItem(KEY,JSON.stringify(save))}catch{throw Error('本地存档不可写')}
 return guestState(items)
}
export async function syncGuest(){
 const items=await loadCatalog(),remote=await request('mission67')
 if(!remote)throw Error('请先登录校园账号')
 const local=guestState(items);let next=remote
 for(const m of items)if(local.completed[m.id]!=null&&next.completed[m.id]==null&&m.before.every(x=>next.completed[x]!=null)){
  next=await request('mission67-claim',{id:m.id,kind:m.kind});if(!next)throw Error('会话已失效')
 }
 return {...next,mode:'account'}
}
