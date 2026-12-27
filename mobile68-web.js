const $=id=>document.getElementById(id);
async function post(action){const r=await fetch('/api/'+action,{method:'POST',headers:{'Content-Type':'application/json'},body:'{}'});if(!r.ok)throw Error('请确认账号已登录及演示访问权限');return r.json()}
async function init(){try{const r=await fetch('/api/me');if(!r.ok)throw Error();const a=await r.json();$('account').textContent=a.email?'已登录：'+a.email:'请先在账号页登录';$('pair').disabled=$('revoke').disabled=!a.email}catch(e){$('account').textContent='尚未解锁演示，请从首页进入'}}
$('pair').onclick=async()=>{try{const x=await post('mobile68-pair');$('code').value=x.code;$('copy').disabled=false;$('note').textContent='连接码已生成，5 分钟内使用';}catch(e){$('note').textContent=e.message}};
$('copy').onclick=async()=>{try{await navigator.clipboard.writeText($('code').value);$('note').textContent='已复制，请在小程序粘贴'}catch(e){$('code').select();$('note').textContent='请手动复制选中的连接码'}};
$('revoke').onclick=async()=>{if(!confirm('解除此账号全部移动端设备？'))return;try{await post('mobile68-revoke');$('code').value='';$('copy').disabled=true;$('note').textContent='已解除所有手机端连接'}catch(e){$('note').textContent=e.message}};init();
