const el=id=>document.getElementById(id)
const key=location.hash.slice(1)||sessionStorage.getItem('ql-console')
if(key){sessionStorage.setItem('ql-console',key);history.replaceState(null,'',location.pathname)}
const text=(tag,value)=>{const n=document.createElement(tag);n.textContent=value;return n}
const time=s=>new Date(s*1000).toLocaleTimeString('zh-CN',{hour12:false})
function list(id,rows,empty,draw){
 const container=el(id);container.replaceChildren()
 if(!rows.length)container.append(text('small',empty))
 for(const item of rows){const row=document.createElement('div');row.className='line';draw(row,item);container.append(row)}
}
let pending=false
async function refresh(revoke){
 if(pending)return
 pending=true
 try{
  const r=await fetch('/api/insights',{headers:{'X-Console-Key':key||'','Content-Type':'application/json'},method:revoke?'POST':'GET',body:revoke?JSON.stringify(typeof revoke==='object'?revoke:{action:'revoke',id:revoke}):undefined})
  if(!r.ok)throw Error('无法访问，请重新启动本机管理看板。')
  const s=await r.json()
  el('err').textContent=''
  el('stamp').textContent='本机服务 · '+time(s.start)+' 启动 · '+time(Date.now()/1000)+' 更新'
  el('visits').textContent=Object.values(s.views).reduce((a,b)=>a+b,0)
  el('online').textContent=s.online;el('users').textContent=s.total
  el('p95').textContent=s.p95===null?'—':s.p95+' ms'
  el('sample').textContent='最近 '+s.samples+' 次接口 · 异常响应共 '+s.errors+' 次'
  const chart=el('chart');chart.replaceChildren()
  const peak=Math.max(1,...s.hours.map(h=>h[1]))
  for(const [t,count] of s.hours){
   const col=document.createElement('div'),bar=document.createElement('i')
   bar.style.height=Math.max(2,118*count/peak)+'px'
   col.append(text('b',count),bar,text('small',time(t).slice(0,2)+'时'));chart.append(col)
  }
  list('rank',Object.entries(s.views).sort((a,b)=>b[1]-a[1]),'点击右上角「打开校园」开始记录。',(row,[name,n])=>row.append(text('span',name),text('b',n)))
  list('logs',s.recent,'暂时没有操作。',(row,[at,name])=>row.append(text('small',time(at)),text('span',name)))
  list('reports',s.reports||[],'No reports',(row,p)=>{row.append(text('small','#'+p.id+' '+p.state),text('span',p.reason+' / '+p.snapshot));if(p.state==='pending'){for(const [action,label] of [['dismiss-report','Dismiss'],['remove-post','Remove post']]){const b=text('button',label);b.onclick=()=>{if(confirm(label+' #'+p.id+'?'))refresh({action,id:p.id})};row.append(b)}}})
  list('people',s.accounts,'还没有注册账号。',(row,p)=>{
   row.append(text('small','#'+p.id),text('span',p.name||'未设昵称'),text('small',p.online?'联机中':p.signed?'已登录':'已退出'))
   if(p.signed){
    const button=text('button','退出登录')
    button.onclick=()=>{if(confirm('让账号 #'+p.id+' 在所有设备上退出登录？账号和存档会保留。'))refresh(p.id)}
    row.append(button)
   }
  })
 }catch(e){el('err').textContent=e.message}
 finally{pending=false}
}
el('refresh').onclick=()=>refresh()
refresh();setInterval(()=>{if(!document.hidden)refresh()},10000)
