const key=new URLSearchParams(location.hash.slice(1)).get('join')
if(key){
 history.replaceState(null,'',location.pathname+location.search)
 const button=document.querySelector('#welcome .primary')
 button.inert=true
 try{
  throw Error('公网账号暂未部署');const r=await fetch('./api/unlock',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({key})})
  if(!r.ok)throw Error()
 }catch{alert('联机邀请已失效，请重新扫描电脑上本次生成的二维码。')}
 finally{button.inert=false}
}
