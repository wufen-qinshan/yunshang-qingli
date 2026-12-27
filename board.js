export const $=id=>document.getElementById(id)
export const node=(tag,text,cls)=>{
 const e=document.createElement(tag)
 if(text)e.textContent=text
 if(cls)e.className=cls
 return e
}
let timer
export function status(text='',error=false){
 clearTimeout(timer)
 $('status').textContent=text
 $('status').classList.toggle('error',error)
 if(text&&!error)timer=setTimeout(()=>status(),4000)
}
export async function request(path,data,key){
 const headers={}
 if(key)headers.Authorization='Bearer '+key
 if(data)headers['Content-Type']='application/json'
 const r=await fetch(path,{method:data?'POST':'GET',headers,body:data?JSON.stringify(data):undefined})
 if(!r.headers.get('Content-Type')?.includes('application/json'))throw Error('服务版本过旧，请重新启动校园服务')
 const result=await r.json()
 if(!r.ok)throw Error(result.error||'请求失败')
 return result
}
export function dateTime(t){
 return new Intl.DateTimeFormat('zh-CN',{timeZone:'Asia/Shanghai',month:'short',day:'numeric',weekday:'short',hour:'2-digit',minute:'2-digit',hourCycle:'h23'}).format(t*1000)
}
export function fillSelect(select,places,initial){
 for(const p of places)select.add(new Option(p.name,p.id))
 select.value=initial
}

