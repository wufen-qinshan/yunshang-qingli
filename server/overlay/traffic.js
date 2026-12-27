import {setClosures,closures} from './walk.js'
let signature='',busy=false,pending=false
const listeners=new Set()
export let stale=false
export function onTraffic(listener){listeners.add(listener)}
export const channel=typeof BroadcastChannel==='function'?new BroadcastChannel('qhit-roads'):null
async function sync(){
 if(busy){pending=true;return}
 if(document.hidden&&signature)return
 busy=true
 let changed=false
 try{
  const response=await fetch('/api/traffic',{cache:'no-cache',signal:typeof AbortSignal.timeout==='function'?AbortSignal.timeout(4500):undefined})
  if(!response.ok)throw Error()
  const blocks=await response.json(),next=JSON.stringify(blocks)
  changed=signature!==next||stale
  if(changed){setClosures(blocks);signature=next}
  stale=false
 }catch{
  changed=!stale;stale=true
 }finally{busy=false}
 if(changed)for(const notify of listeners)notify(closures)
 if(pending){pending=false;sync()}
}
await sync()
if(channel)channel.onmessage=sync
setInterval(sync,12000)
document.addEventListener('visibilitychange',sync)
window.addEventListener('pageshow',e=>{if(e.persisted)sync()})
window.addEventListener('online',sync)

