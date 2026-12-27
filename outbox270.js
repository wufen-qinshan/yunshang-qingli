// One independent draft per channel. Nothing is written to local storage.
export function outbox270({send,show,me,zone,room,online,changed,append}){
 const drafts=new Map()
 let current='',epoch='',roomReady=false
 function select(key){
  current=key
  if(!drafts.has(key))drafts.set(key,{key,text:'',meet:''})
  return drafts.get(key)
 }
 const id=()=>Array.from(crypto.getRandomValues(new Uint8Array(16)),b=>b.toString(16).padStart(2,'0')).join('')
 function fail(d,why){
  clearTimeout(d.timer);d.waiting=false;d.error=why
  if(d.key===current)changed()
 }
 function submit(scope,to){
  const d=drafts.get(current)
  if(!d||d.waiting)return
  if(!online()||!roomReady||!epoch)return show('尚未连入场景，草稿已保留')
  if(scope==='friend'&&!to)return show('请选择聊天对象')
  const text=d.text.trim()||(d.meet?'在这里碰面吧':'')
  if(!text)return
  if(!d.nonce){
   d.nonce=id();d.epoch=epoch;d.created=Date.now()
   d.packet={type:'say',text,scope,epoch,nonce:d.nonce,...(d.meet?{meet:d.meet}:{}),...(scope==='friend'?{to}:{})}
  }
  if(d.epoch!==epoch||Date.now()-d.created>120000){
   if(!confirm('上次发送结果无法核实。作为新消息发送，可能重复。继续吗？'))return
   d.nonce=null;return submit(scope,to)
  }
  if(!send(d.packet)){fail(d,'未连接，草稿已保留');return}
  d.waiting=true;d.error=''
  d.timer=setTimeout(()=>fail(d,'尚未确认，可重试'),6000)
  changed()
 }
 function receive(m){
  if(!m.nonce)return false
  const d=[...drafts.values()].find(x=>x.nonce===m.nonce)
  if(!d)return true
  clearTimeout(d.timer)
  if(m.type==='error'){
   d.nonce=null;fail(d,m.text);return true
  }
  const mine=me()
  const sent={...d.packet,type:'say',name:mine.name,id:mine.id,icon:mine.icon,room,zone:zone(),confirmed:true}
  drafts.set(d.key,{key:d.key,text:'',meet:''})
  if(d.key===current)changed()
  append(sent)
  return true
 }
 function reset(predicate=()=>true){
  for(const [key,d] of drafts)if(predicate(key)){
   clearTimeout(d.timer);drafts.delete(key)
  }
 }
 function disconnect(){
  roomReady=false
  for(const d of drafts.values())if(d.waiting)fail(d,'连接中断，重连后可重试')
  changed()
 }
 return {
  submit,receive,select,reset,disconnect,
  hasDrafts:()=>[...drafts.values()].some(d=>d.text||d.meet||d.waiting),
  get ready(){return roomReady},
  hello(value){epoch=value;roomReady=false;changed()},
  readyForScene(){if(!roomReady){roomReady=true;changed()}},
  edit(text,meet){
   const d=drafts.get(current)
   if(!d||d.waiting||d.text===text&&d.meet===meet)return
   Object.assign(d,{text,meet,nonce:null,error:'',packet:null});changed()
  }
 }
}
