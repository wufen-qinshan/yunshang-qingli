const key = new URLSearchParams(location.hash.slice(1)).get('join')
if(key){
 history.replaceState(null,'',location.pathname+location.search)
 try{
  const r=await fetch('/api/unlock',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({key})})
  if(!r.ok)throw Error()
  location.reload()
 }catch{alert('联机邀请已失效，请联系演示组织者。')}
}
