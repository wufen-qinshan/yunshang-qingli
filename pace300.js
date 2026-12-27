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
export function walkTime(ms){
 // Never replay a hidden tab, debugger pause or a long loading stall.
 return document.hidden||!(ms>0)||ms>500?0:ms/1000
}
