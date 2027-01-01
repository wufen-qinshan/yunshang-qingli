// Distances are in model metres. Keep V300's original stride as a selectable preset.
const speeds={walk:1.48, brisk:2.35, run:3.55}
const key='qingli.walk.pace'
let preset='brisk'
function select(value){
 if(!Object.hasOwn(speeds,value))return
 preset=value
 document.documentElement.dataset.pace=value
}
try{select(localStorage.getItem(key))}catch{}
select(preset)
export function setPace(value){
 select(value)
 try{localStorage.setItem(key,preset)}catch{}
}
export const getPace=()=>preset
export const footSpeed=(sprint=false)=>sprint?speeds.run:speeds[preset]
// Ignore an isolated loading stall. Repeated slow frames must still advance
// the walker without replaying the full wall time after a pause.
let previousSlow=false
document.addEventListener('visibilitychange',()=>{previousSlow=false})
export function walkTime(ms){
 const visible=!document.hidden&&Number.isFinite(ms)&&ms>0
 const slow=visible&&ms>500
 const dt=!visible?0:slow?(previousSlow ? .25 : 0):ms/1000
 previousSlow=slow
 return dt
}
