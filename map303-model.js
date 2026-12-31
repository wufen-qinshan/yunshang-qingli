// First frame contains an exact subset of V300's original economy GLB nodes.
import {restore} from './model.js'
import {gunzipSync} from './vendor/fflate.js'
import specs from './map303-spec.json' with {type:'json'}
const pending=new Map()
async function transfer(spec,primary){
 const [file,size,digest]=spec,url=new URL(file+'?v='+digest,import.meta.url).href
 if(pending.has(file))return pending.get(file)
 const task=(async()=>{
  let last
  for(let i=0;i<2;i++){
   const ctl=new AbortController();let timer
   const touch=()=>{clearTimeout(timer);timer=setTimeout(()=>ctl.abort(),primary?12000:60000);if(primary)window.campusLoading?.active()}
   touch()
   try{
    const r=await fetch(url,{signal:ctl.signal,cache:i?'reload':'default',priority:primary?'high':'low'})
    if(!r.ok)throw Error('HTTP '+r.status)
    const bytes=new Uint8Array(size);let n=0;touch()
    if(r.body?.getReader){
     const reader=r.body.getReader()
     for(;;){const {done,value}=await reader.read();if(done)break;if(n+value.length>size)throw Error('模型长度错误');bytes.set(value,n);n+=value.length;touch();if(primary)window.campusLoading?.update('正在读取原版校园 · '+Math.round(100*n/size)+'%',.08+.70*n/size)}
    }else{clearTimeout(timer);timer=setTimeout(()=>ctl.abort(),60000);const b=new Uint8Array(await r.arrayBuffer());n=b.length;if(n===size)bytes.set(b)}
    if(n!==size)throw Error('模型长度错误')
    if(globalThis.crypto?.subtle){const h=new Uint8Array(await crypto.subtle.digest('SHA-256',bytes));if(Array.from(h,x=>x.toString(16).padStart(2,'0')).join('')!==digest)throw Error('模型校验失败')}
    if(typeof DecompressionStream==='function'){
     try{return restore(await new Response(new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer())}catch{}
    }
    return restore(gunzipSync(bytes).buffer)
   }catch(e){last=e;if(primary)window.campusLoading?.update('正在连接校园模型…')}finally{clearTimeout(timer)}
  }
  throw last
 })()
 pending.set(file,task);task.catch(()=>pending.delete(file));return task
}
export async function fastCore(loader){
 const bytes=await transfer(specs[0],true)
 window.campusLoading?.update('正在绘制原版校园',.87)
 return loader.parseAsync(bytes,'./')
}
export async function fastDecor(loader){return loader.parseAsync(await transfer(specs[1],false),'./')}
