const open=document.querySelector('#offlineOpen')
const dialog=document.createElement('dialog')
dialog.id='offlinePanel'
dialog.setAttribute('aria-labelledby','offlineTitle')
dialog.innerHTML=`<div class="dialogHead"><h2 id="offlineTitle">离线校园</h2><button aria-label="关闭离线校园">×</button></div>
<div class="offlineCover"><strong>云上青理</strong><span>34 个地点 · 校园漫游与路线规划</span></div>
<p role="status"></p><progress value="0" max="1"></progress>
<div class="offlineControls"><button id="offlineSave">下载离线包</button><button id="offlineClear" hidden>移除离线包</button></div>
<small>仅保存在当前浏览器。请保持页面打开，建议使用 Wi-Fi。清除浏览器数据后需要重新下载。</small>`
document.body.append(dialog)
const label=dialog.querySelector('[role=status]'),bar=dialog.querySelector('progress')
const save=dialog.querySelector('#offlineSave'),clear=dialog.querySelector('#offlineClear')
const supported=false&&isSecureContext&&'serviceWorker' in navigator&&'caches' in window
let busy=false,confirming=false,ready=false
function render({state,bytes=0,total=1,failed}){
 const size=(total/1e6).toFixed(1)+' MB'
 const percent=Math.floor(100*bytes/total)
 const info={
  empty:'约 '+size+'，包括地图、建筑、角色与模拟室内。',
  working:'正在保存校园 · '+percent+'%　'+(bytes/1e6).toFixed(1)+' / '+size,
  partial:(failed?'有 '+failed+' 个文件未能保存。':'上次下载未完成。')+'可以继续下载，已保存的文件会先校验。',
  update:'新版本可用。下载完成前保留原离线包。',
  ready:'已保存 '+size+'。断网后，用同一浏览器打开这个网址即可漫游。',
  unsupported:'当前浏览器或连接不支持离线包。请使用支持离线存储的浏览器打开 HTTPS 网址。',
  error:'无法使用离线存储。请检查网络、可用空间和浏览器权限。'
 }
 ready=state==='ready'
 open.querySelector('span').textContent=ready?'已离线保存':'离线校园'
 label.textContent=info[state];dialog.dataset.state=state
 save.textContent=({partial:'继续下载',update:'更新离线包',error:'重试',working:'正在下载'})[state]||'下载离线包'
 bar.hidden=!['working','ready','partial'].includes(state)
 bar.value=bytes/total
 save.hidden=ready||state==='unsupported'
 save.disabled=state==='working'
 clear.hidden=!['ready','partial','update'].includes(state)
 clear.textContent='移除离线包';confirming=false
}
async function request(action){
 if(busy)return
 if(!supported){render({state:'unsupported'});return}
 busy=true;save.disabled=clear.disabled=true
 label.textContent='正在检查离线包…'
 let timer,channel
 try{
  const script=new URL('./campus-sw.js',import.meta.url)
  const scope=new URL('./',script).href
  let reg=await navigator.serviceWorker.getRegistration(scope)
  if(reg&&reg.scope===scope&&[reg.active,reg.waiting,reg.installing].some(w=>w&&w.scriptURL!==script.href))throw Error('已存在其他应用')
  if(!reg||reg.scope!==scope){
   if(action==='status'){render({state:'empty',total:9052838});return}
   reg=await navigator.serviceWorker.register(script.href,{scope,updateViaCache:'none'})
  }
  const worker=reg.active?.state==='activated'?reg.active:reg.installing||reg.waiting||reg.active
  if(!worker||worker.scriptURL!==script.href)throw Error('不可用')
  await new Promise((ok,fail)=>{
   const watch=()=>{clearTimeout(timer);timer=setTimeout(fail,110000)}
   watch()
   channel=new MessageChannel()
   channel.port1.onmessage=({data})=>{
    render(data)
    if(data.state!=='working')ok()
    else watch()
   }
   function send(){
    if(worker.state==='redundant'){fail();return}
    if(worker.state!=='activated')return
    worker.removeEventListener('statechange',send)
    worker.postMessage(action,[channel.port2])
   }
   worker.addEventListener('statechange',send);send()
  })
 }catch{render({state:'error'})}
 finally{clearTimeout(timer);channel?.port1.close();busy=false;save.disabled=clear.disabled=false}
}
open.onclick=()=>{dialog.showModal();request('status')}
dialog.querySelector('button').onclick=()=>dialog.close()
save.onclick=()=>request('save')
clear.onclick=()=>{
 if(!confirming){confirming=true;clear.textContent='确定移除';label.textContent='仅移除离线包，保留日常漫游缓存和个人设置。';return}
 request('clear')
}
if(supported&&navigator.serviceWorker.controller)request('status')

