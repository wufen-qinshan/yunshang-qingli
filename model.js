// The first four parts are a self-contained glTF. Full resolution
// textures are separate so a failed background transfer cannot block navigation.
const saveData=new URLSearchParams(location.search).get('save')==='1'
const [originalCore]=[[["campus.bin", 250276, "3f9e4e13df4e9671d6a9fca055cbcb6b4ed9052fd5ee9256f6508b7936044d63"], ["campus-01.bin", 250277, "1b1354e345b59cb268abc3e94e7731de6a7763018d6e0618f375bdf03aae4d66"], ["campus-02.bin", 250277, "2d22fce45fdd225cf39b6ec6d218f79f39e69467126c22d445797b526ed4060f"], ["campus-03.bin", 250277, "050d2c7b0583c5d365f47d302422556434d51c1ae6fe0863122f9fe5cf10eaaa"]]],extras={"atlas": [["ground-0.mesh", 466875, "4055d97b8b20a028145c206f6233f520d6f63553b56d00299855d735621120ea"], ["ground-1.mesh", 466875, "b8f25879ef2036b4859b47bc9382a0a03d7b77c75e5fb2e4a0bf7aecf1332e88"], ["ground-2.mesh", 466875, "d3eaf8e1bf393d1354b32bc65e5d31f939dcd9e4e41c78d2bd696ac9eb444e07"]], "walker": ["walker.mesh", 990583, "9a70c5e0b969ebfe671b48a1e09f264fc54a6483af32128b7cd52a81773844af"], "architecture": ["architecture.mesh", 622742, "6d831e9c55721ab14cb52fdaa2f66d791d6731fa2d05015959aaac71b9f1e1df"]}
const compact={"walker":["eco180-walker-0.mesh",519600,"852773e9847ab49c7b48856282afe878426abe8ef2b9464eefa4ac1a7f8affb2"],"architecture":["eco180-architecture-0.mesh",226814,"387e782720ba47e523b896c12a4ed3ab36ce79d5f83900a9e6abddf068c03446"],"campus":[["eco180-campus-0.mesh",194945,"5b7ef4e247565279c02d2f766615edb157192beacce6103e1a4f3b22d6e3a8b7"],["eco180-campus-1.mesh",194945,"39c553ce5a21c1cd4bcfa26df737a91fd311abd12bd1c86bae9f1338173aec75"],["eco180-campus-2.mesh",194946,"3da918971928cf218f31da7a298db7c1f733a630fad957a7bdb8df95a6fdc62b"]]}
const core=saveData?[["hotfix301-campus-lite.mesh", 584836, "dac63064181eb495a74cdd15a8c8e8bb2ff9b584bb232523f8253af16aba30f8"]]:[["hotfix301-campus-full.mesh", 1001107, "e067ebe7aacb1bded8ae65eee5b88772edebecb94e207fbc6c57d6f50451843c"]]
extras.atlas=[["hotfix301-ground.mesh", 1400625, "2a1d44aeee90ebe08c097094b2bad0cbc32b6c2a4e8030b6740b5667079db154"]]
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
    timer=setTimeout(()=>controller.abort(),low?45000:12000)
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
     timer=setTimeout(()=>controller.abort(),low?90000:30000)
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
// Start alongside the main mesh. A delayed or missing facade never holds up input.
export function streamArchitecture(loader){
 const html=document.documentElement
 html.dataset.architecture='loading'
 const fetchDetail=()=>detail(loader,'architecture').catch(()=>null)
 const first=fetchDetail()
 return async attach=>{
  let retry
  async function finish(task){
   const parts=await task
   if(parts){
    attach(parts)
    html.dataset.architecture='ready'
    retry?.remove()
    return
   }
   html.dataset.architecture='missing'
   if(!retry){
    retry=document.createElement('button')
    retry.className='ql-detail-retry'
    retry.style.top='42%'
    retry.textContent='补载建筑'
    retry.onclick=()=>{retry.disabled=true;finish(fetchDetail())}
    document.body.append(retry)
   }
   retry.disabled=false
  }
  await finish(first)
 }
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

