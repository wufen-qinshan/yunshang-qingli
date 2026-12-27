// The first four parts are a self-contained glTF. Full resolution
// textures are separate so a failed background transfer cannot block navigation.
const saveData=new URLSearchParams(location.search).get('save')==='1'
const [originalCore]=[[["campus.bin", 226354, "3841552739c3d1b74c3ae0a9e4f133f0ba5f21506f8d8113750436c776245b4f"], ["campus-01.bin", 226354, "b3da8e108d4cd073342274914e9790356e7a7cd347d3c5f307214febde234907"], ["campus-02.bin", 226354, "ce841ae7f05b05b780aaa68f3b26d46faec915727dd54f8f23611506ed3e03c9"], ["campus-03.bin", 226354, "2a286dd95bd3539bee3acd07bfd4e35253c331284044760f06e7e7a5283c89b5"]]],extras={"atlas": [["ground-0.mesh", 15802, "eac190a71d1c4eb69699a9386ea9ea5ae43ea81d4acf10e031b52168df8ac8c2"], ["ground-1.mesh", 15802, "2f29c57bd31159fb12ce6b5fd1ae783d17fcd8803b1ddcbf9734e3ae57fab1b0"], ["ground-2.mesh", 15803, "1bc61369a5e05b101f9554578de125352bbc1b98f78b7b1dfa03fdc4c1a3e15a"]], "walker": ["walker.mesh", 990583, "9a70c5e0b969ebfe671b48a1e09f264fc54a6483af32128b7cd52a81773844af"], "architecture": ["architecture.mesh", 622742, "6d831e9c55721ab14cb52fdaa2f66d791d6731fa2d05015959aaac71b9f1e1df"]}
const compact={"walker":["eco180-walker-0.mesh",519600,"852773e9847ab49c7b48856282afe878426abe8ef2b9464eefa4ac1a7f8affb2"],"architecture":["eco180-architecture-0.mesh",226814,"387e782720ba47e523b896c12a4ed3ab36ce79d5f83900a9e6abddf068c03446"],"campus":[["eco180-campus-0.mesh", 168044, "fa02a52b59e0593cf856a30ef5f1badd72456cb7d86d9df2d68125ee984b5e2b"],["eco180-campus-1.mesh", 168045, "4324f3dfcd9dd5b9b0763c5e4e41f3893c91e711394405b6fa31eeb0f88518dc"],["eco180-campus-2.mesh", 168045, "ef88b4972828b2711c405e47a1703d0f09bf2c5a808b0b18698f0371e4ff9aad"]]}
const core=saveData?compact.campus:originalCore
if(saveData)Object.assign(extras,{walker:compact.walker,architecture:compact.architecture})
const sleep=ms=>new Promise(r=>setTimeout(r,ms))
const cacheReady=Promise.race([Promise.resolve().then(()=>globalThis.caches?.open('qingli-3d-v16')).catch(()=>null),sleep(350)])
let corePromise
const inflight=new Map()
function read(spec,low=false,progress){
 const [file,size,digest]=spec
 if(inflight.has(file))return inflight.get(file)
 const url=new URL(file+'?v='+digest,import.meta.url).href
 async function valid(buffer){
  if(buffer.byteLength!==size)return false
  if(!globalThis.crypto?.subtle)return true
  const hash=await crypto.subtle.digest('SHA-256',buffer)
  return Array.from(new Uint8Array(hash),n=>n.toString(16).padStart(2,'0')).join('')===digest
 }
 const promise=(async()=>{
  const cache=await cacheReady
  if(cache){
   const buffer=await Promise.race([cache.match(url).then(r=>r?.arrayBuffer()).catch(()=>null),sleep(400)])
   if(buffer&&await valid(buffer)){progress?.(size);return buffer}
   if(buffer)await Promise.race([cache.delete(url).catch(()=>{}),sleep(250)])
  }
  for(let n=0;n<2;n++){
   const controller=new AbortController()
   // Weak connections can take a long time in total. Only restart a stalled stream.
   let timer
   function active(){
    clearTimeout(timer)
    timer=setTimeout(()=>controller.abort(),low?18000:9500)
    if(!low)window.campusLoading?.active()
   }
   active()
   try{
    const r=await fetch(url,{signal:controller.signal,cache:n?'reload':'default',priority:low?'low':'high'})
    if(!r.ok)throw Error('HTTP '+r.status)
    active()
    let data
    if(r.body?.getReader){
     const reader=r.body.getReader(),bytes=new Uint8Array(size)
     let offset=0
     for(;;){
      const {done,value}=await reader.read()
      if(done)break
      if(offset+value.length>size){controller.abort();throw Error('文件大小不符')}
      bytes.set(value,offset);offset+=value.length
      active();progress?.(offset)
     }
     data=bytes.buffer.slice(0,offset)
    }else{
     clearTimeout(timer)
     timer=setTimeout(()=>controller.abort(),low?35000:25000)
     data=await r.arrayBuffer()
     progress?.(data.byteLength)
    }
    if(!await valid(data))throw Error('文件校验失败')
    if(cache)cache.put(url,new Response(data)).catch(()=>{})
    return data
   }catch(error){
    if(n===1)throw error
    if(!low)window.campusLoading?.update('连接不稳定，正在重试缺失的文件')
    await sleep(250)
   }finally{clearTimeout(timer)}
  }
 })()
 inflight.set(file,promise)
 promise.catch(()=>inflight.delete(file))
 return promise
}
// Undo the build-time byte shuffle before Three.js sees the GLB.
// Dense, non-interleaved accessors only. Prefix sums wrap at the original bit width.
export function restore(buffer){
 const bytes=new Uint8Array(buffer)
 if(bytes[0]===103&&bytes[1]===108&&bytes[2]===84&&bytes[3]===70)return buffer
 if(new DataView(buffer).getUint32(0,false)!==0x514c3231)throw Error('模型格式不支持')
 const size=new DataView(buffer).getUint32(12,true)
 const doc=JSON.parse(new TextDecoder().decode(bytes.subarray(20,20+size)))
 const seen=new Set()
 let scratch=new Uint8Array(0)
 for(const a of doc.accessors){
  const v=doc.bufferViews[a.bufferView],cols=({SCALAR:1,VEC2:2,VEC3:3,VEC4:4})[a.type]
  const width=({5126:4,5123:2,5121:1})[a.componentType],n=a.count
  if(!width||!cols||n<12||v.byteStride)continue
  const at=28+size+(v.byteOffset||0)+(a.byteOffset||0),stride=width*cols,len=n*stride
  if(seen.has(at))continue
  seen.add(at)
  if(at+len>bytes.length)throw Error('模型片段不完整')
  if(scratch.length<len)scratch=new Uint8Array(len)
  scratch.set(bytes.subarray(at,at+len))
  for(let col=0;col<stride;col+=width){
   // Carry extra bits to the next byte plane while integrating the deltas.
   let x=0
   for(let i=0,k=at+col,j=col*n;i<n;i++,k+=stride,j++){
    let d=scratch[j]
    if(width>1)d|=scratch[j+n]<<8
    if(width===4)d|=(scratch[j+2*n]<<16)|(scratch[j+3*n]<<24)
    x=(x+d)|0
    bytes[k]=x
    if(width>1)bytes[k+1]=x>>>8
    if(width===4){bytes[k+2]=x>>>16;bytes[k+3]=x>>>24}
   }
  }
 }
 bytes.set([103,108,84,70])
 return buffer
}

async function unpack(parts){return restore(await inflate(parts))}
async function inflate(parts){
 const blob=new Blob(parts)
 if(typeof DecompressionStream==='function'){
  try{return await new Response(blob.stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer()}catch{}
 }
 const {gunzipSync}=await import('./vendor/fflate.js')
 return gunzipSync(new Uint8Array(await blob.arrayBuffer())).buffer
}
async function group(batch,low){
 const parts=[]
 const received=batch.map(()=>0),total=batch.reduce((a,b)=>a+b[1],0)
 let index=0,last=-1
 async function worker(){
  while(index<batch.length){
   const i=index++
   parts[i]=await read(batch[i],low,low?null:count=>{
    received[i]=count
    const pct=Math.floor(100*received.reduce((a,b)=>a+b,0)/total)
    if(pct<=last)return
    last=pct
    window.campusLoading?.update(pct===100?'正在准备场景':'正在读取道路和建筑 · '+pct+'%',pct*.0078)
   })
  }
 }
 await Promise.all(Array.from({length:low?2:4},worker))
 const data=await unpack(parts)
 for(const [name] of batch)inflight.delete(name)
 return data
}
export function preloadOutdoor(){
 if(document.getElementById('view'))read(extras.walker).catch(()=>{})
 const ready=prepare()
 read(extras.architecture).catch(()=>{})
 return ready
}
export function prepare(){
 if(!corePromise){
  corePromise=group(core,false)
  corePromise.catch(()=>{corePromise=null})
 }
 return corePromise
}
export async function detail(loader,name){
 const raw=await read(extras[name])
 return loader.parseAsync(await unpack([raw]),'')
}
export async function loadCampus(loader){
 const data=await prepare()
 window.campusLoading?.update('正在绘制校园',.86)
 const scene=await loader.parseAsync(data,'./')
 corePromise=null
 return scene
}
export function enrich(loader,scene,redraw){
 const html=document.documentElement
 if(saveData){html.dataset.scenery='economy';return}
 html.dataset.scenery='base'
 async function hd(){
  const raw=await Promise.all(extras.atlas.map(part=>read(part,true)))
  const url=URL.createObjectURL(new Blob(raw,{type:'image/jpeg'}))
  try{
   const img=new Image()
   await new Promise((ok,fail)=>{img.onload=ok;img.onerror=fail;img.src=url})
   scene.traverse(o=>{if(o.isMesh&&o.material.map){
    const t=o.material.map
    // Three.js allocates immutable texture storage at the first upload.
    if(t.image!==img){t.dispose();t.image=img;t.needsUpdate=true}
   }})
   redraw()
  }finally{URL.revokeObjectURL(url)}
 }
 requestAnimationFrame(()=>requestAnimationFrame(async()=>{
  const results=await Promise.allSettled([hd()])
  html.dataset.scenery=results.every(r=>r.status==='fulfilled')?'full':'base'
  if(html.dataset.scenery==='base'){
   const retry=document.createElement('button')
   retry.className='ql-detail-retry';retry.textContent='补载景观'
   retry.onclick=async()=>{
    retry.disabled=true
    const next=await Promise.allSettled(results.map((r,i)=>r.status==='fulfilled'?null:hd()))
    next.forEach((r,i)=>{if(r.status==='fulfilled')results[i]=r})
    if(results.every(r=>r.status==='fulfilled')){html.dataset.scenery='full';retry.remove()}
    else retry.disabled=false
   }
   document.body.append(retry)
  }
 }))
}

