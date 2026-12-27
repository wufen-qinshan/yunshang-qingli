export function lookSlots65(options,defaults,storage=localStorage){
 const key='qingli.lookSlots65'
 const valid=look=>Object.fromEntries(Object.entries(options).map(([k,items])=>[k,Number.isInteger(look?.[k])&&look[k]>=0&&look[k]<items.length?look[k]:defaults[k]]))
 let slots=[null,null,null]
 try{const raw=JSON.parse(storage.getItem(key));if(Array.isArray(raw))slots=slots.map((_,i)=>raw[i]&&typeof raw[i]==='object'?valid(raw[i]):null)}catch{}
 return {get(i){return slots[i]?{...slots[i]}:null},save(i,look){
  if(!Number.isInteger(i)||i<0||i>=3)return false
  const next=slots.slice();next[i]=valid(look)
  try{storage.setItem(key,JSON.stringify(next));slots=next;return true}catch{return false}
 }}
}
