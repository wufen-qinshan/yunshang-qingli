// User-initiated writes only. A single IDB transaction keeps the 24-photo cap atomic across tabs.
const limit=24
async function collection(mode,work){
 const db=await new Promise((ok,fail)=>{
  const req=indexedDB.open('qingli-photos',1)
  req.onupgradeneeded=()=>req.result.createObjectStore('pictures',{keyPath:'id',autoIncrement:true})
  req.onerror=()=>fail(req.error)
  req.onsuccess=()=>ok(req.result)
 })
 try{
  return await new Promise((ok,fail)=>{
   const tx=db.transaction('pictures',mode)
   let result
   tx.oncomplete=()=>ok(result)
   tx.onabort=()=>fail(tx.error)
   work(tx.objectStore('pictures'),value=>{result=value})
  })
 }finally{db.close()}
}
export async function keep(photo){
 return collection('readwrite',(table,set)=>{
  const count=table.count()
  count.onsuccess=()=>{
   if(count.result>=limit){set(false);return}
   table.add(photo);set(true)
  }
 })
}
export async function showAlbum(host,refresh){
 const photos=await collection('readonly',(table,set)=>{
  const list=table.getAll();list.onsuccess=()=>set(list.result.reverse())
 })
 if(!host.isConnected)return
 const note=document.createElement('p'),grid=document.createElement('section')
 note.className='localNote';grid.className='localPrints'
 note.textContent=photos.length+' / '+limit+' 张  ·  仅保存在当前浏览器。清理网站数据会删除照片，喜欢的记得下载。'
 host.replaceChildren(note,grid)
 if(!photos.length){
  grid.innerHTML='<a class="emptyRoll" href="explore.html?place=p29"><b>沿着南门，拍下第一张校园照</b><span>在漫游中点「留影」，选好姿势和画幅，再点「存入相册」。</span><strong>去南门拍照 ↗</strong></a>'
 }
 const seasons={green:'盛夏',plateau:'金秋',snow:'冬雪'}
 for(const row of photos){
  const card=document.createElement('article')
  card.innerHTML='<button class="printView" aria-expanded="false"><img></button><div><b></b><small></small></div><footer><a>下载</a><button type="button">删除</button></footer>'
  const img=card.querySelector('img'),preview=card.querySelector('.printView')
  const download=card.querySelector('a'),remove=card.querySelector('footer button')
  img.src=row.data;img.alt=row.label+' · 点击切换大图';img.loading='lazy'
  card.querySelector('b').textContent=row.label
  card.querySelector('small').textContent=[seasons[row.season],row.date].filter(Boolean).join(' · ')
  download.href=row.data;download.download='云上青理-'+row.label+'-'+row.date+'.jpg'
  preview.onclick=()=>{
   const large=card.classList.toggle('enlarged')
   preview.setAttribute('aria-expanded',String(large));card.scrollIntoView({block:'nearest'})
  }
  remove.onclick=async()=>{
   if(!confirm('从本机相册删除这张「'+row.label+'」照片？'))return
   remove.disabled=true
   try{
    await collection('readwrite',table=>table.delete(row.id))
    if(host.isConnected)refresh()
   }catch{remove.disabled=false;remove.textContent='重试删除'}
  }
  grid.append(card)
 }
}
