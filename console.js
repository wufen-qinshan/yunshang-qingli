import {getPace,setPace} from './pace300.js'
// One gesture-driven sound bus shared by the atlas, home and the walking scene.
const $=id=>document.getElementById(id)
const walk=!!$('view'),atlas=!!$('map'),home=!!$('welcome')
const get=(k,d)=>{try{return localStorage.getItem('ql27-'+k)??d}catch{return d}}
const put=(k,v)=>{try{localStorage.setItem('ql27-'+k,v)}catch{}}
let context
let volume=get('quiet151','0')==='1'?0:Number(get('sound',35))
function cue(notes=[660],hold=.065){
 if(!volume||!window.AudioContext||get('quiet151','0')==='1')return
 try{
  context??=new AudioContext()
  if(context.state==='suspended')context.resume().catch(()=>{})
  notes.forEach((f,i)=>{
   const at=context.currentTime+i*.088,osc=context.createOscillator(),gain=context.createGain()
   osc.type='sine';osc.frequency.setValueAtTime(f,at);osc.frequency.exponentialRampToValueAtTime(.93*f,at+hold)
   gain.gain.setValueAtTime(.0001,at);gain.gain.exponentialRampToValueAtTime(.00105*volume,at+.006);gain.gain.exponentialRampToValueAtTime(.0001,at+hold)
   osc.connect(gain);gain.connect(context.destination);osc.start(at);osc.stop(at+hold+.01)
  })
 }catch{}
}
document.addEventListener('click',e=>{
 const target=e.target.closest('button,a,select')
 if(!e.isTrusted||!target||target.disabled||target.id==='sound'||target.id==='mute27')return
 cue(target.closest('[data-open],#hikeCreate,#send27')?[420]:target.closest('[data-close]')?[260]:[350],.042)
},true)
window.addEventListener('ql-chime',e=>cue(e.detail==='dash'?[330,494,660]:e.detail==='tick'?[392]:e.detail==='chat'?[523,659]:e.detail==='win'?[523,659,784,1047]:[784,988],.23))
const icons={
 tune:'M3 6h6m4 0h8M3 18h10m4 0h4M3 12h2m4 0h12M13 6a2 2 0 1 1-4 0 2 2 0 1 1 4 0M9 12a2 2 0 1 1-4 0 2 2 0 1 1 4 0M17 18a2 2 0 1 1-4 0 2 2 0 1 1 4 0',
 grid:'M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z',
 chat:'M3 4h18v13H9l-5 4v-4H3zM7 9h10M7 13h6',
 flag:'M5 22V3m0 1c5-5 9 4 15 0v10c-6 4-10-5-15 0',
 camera:'M3 7h4l2-3h6l2 3h4v13H3zM16 13a4 4 0 1 1-8 0 4 4 0 1 1 8 0',
 map:'M3 5l6-2 6 2 6-2v16l-6 2-6-2-6 2zM9 3v16m6-14v16',
 shirt:'M8 3a4 4 0 0 0 8 0l6 3-2 5-3-1v11H7V10l-3 1-2-5z',
 face:'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M8 10v1m8-1v1m-8 4q4 5 8 0',
 home:'M2 11l10-9 10 9M5 10v11h14V10M10 21v-7h4v7',
 eye:'M2 12Q12-4 22 12Q12 28 2 12M15 12a3 3 0 1 1-6 0 3 3 0 1 1 6 0',
 pin:'M12 22S4 14 4 10a8 8 0 0 1 16 0c0 4-8 12-8 12M15 10a3 3 0 1 1-6 0 3 3 0 1 1 6 0',
 star:'M12 2l2.6 7.4L22 12l-7.4 2.6L12 22l-2.6-7.4L2 12l7.4-2.6z',
 back:'M20 12H4m7-7-7 7 7 7',
 info:'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M12 11v6m0-10v.5'
}
const icon=k=>'<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="'+icons[k]+'"/></svg>'
const btn=(id,k,label,attr='')=>'<button id="'+id+'" '+attr+' title="'+label+'" aria-label="'+label+'">'+icon(k)+'<span>'+label+'</span></button>'
function make(tag,id,html,parent=document.body){
 const el=document.createElement(tag);el.id=id;el.innerHTML=html;parent.append(el);return el
}
const bar=make('div','hud27', (walk?btn('tools27','grid','菜单','data-open')+btn('missions27','flag','打卡','data-open')+btn('pals27','chat','同行','data-open'):home?btn('more27','grid','更多','data-open'):'')+btn('settings27','tune','设置','data-open'),home?document.querySelector('.hero>header .tools'):atlas?document.querySelector('.mapTools'):document.body)
function panel(id,title,inner){
 const d=make('dialog',id,'<div class="qHead"><h2>'+title+'</h2><button aria-label="关闭" data-close>×</button></div>'+inner)
 d.className='qPanel'
 d.querySelector('[data-close]').onclick=()=>d.close()
 d.addEventListener('click',e=>{if(e.target===d){const r=d.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)d.close()}})
 return d
}
function show(dialog){
 dispatchEvent(new Event('portalopen'))
 dialog.showModal()
}
const settings=panel('prefs27','设置','<div class="prefList"><div><label for="volume27">按键音效</label><input id="volume27" type="range" min="0" max="100" step="5"><button id="mute27"></button></div><div><span>减少动效</span><button role="switch" id="motion27"></button></div>'+
(walk?'<div><label for="pace300">步行速度</label><select id="pace300" style="font:inherit;color:inherit;background:transparent;padding:7px;border:1px solid #849999;border-radius:8px"><option value="walk">散步</option><option value="brisk">快走</option><option value="run">跑步</option></select></div><div><label for="sense27">转向灵敏度</label><input id="sense27" type="range" min="5" max="20"><output id="sensValue"></output></div><div class="yardOnly"><span>行人与接驳车</span><button role="switch" id="crowd27"></button></div><div class="yardOnly"><span>第三人称近景跟随</span><button role="switch" id="chase41"></button></div><div class="yardOnly"><span>小地图</span><button role="switch" id="mini27"></button></div><div class="yardOnly"><span>画质、季节与日程</span><button id="video27">调整 ↗</button></div>':'')+
((atlas||walk)?'<div class="yardOnly"><span>天空</span><div id="day27"></div></div>':'')+
'<p>个人偏好保存在当前浏览器。'+(walk?'按 M 打开菜单，按 / 查看操作。':'')+'</p></div>')
const root=document.documentElement
function toggle(id,key,initial,apply){
 const b=$(id)
 function set(on){b.setAttribute('aria-checked',String(on));b.textContent=on?'开启':'关闭';apply(on)}
 set(get(key,String(initial))==='true')
 b.onclick=()=>{const on=b.getAttribute('aria-checked')!=='true';put(key,on);set(on)}
}
toggle('motion27','quiet',matchMedia('(prefers-reduced-motion: reduce)').matches,v=>{
 root.classList.toggle('quiet27',v)
 if(home&&v!==document.body.classList.contains('calm')&&$('windPause').onclick)$('windPause').click()
})
function updateVol(v){
 volume=Math.max(0,Math.min(100,Number(v)||0));put('quiet151',volume?'0':'1');$('volume27').value=volume
 $('mute27').textContent=volume?volume+'%':'静音'
 $('mute27').title=volume?'点击静音':'开启音效';put('sound',volume)
}
updateVol(volume)
$('volume27').oninput=e=>updateVol(e.target.value)
$('volume27').onchange=()=>cue()
$('mute27').onclick=()=>{updateVol(volume?0:35);cue()}
function resync(){
 if(walk){
  const on=$('life').getAttribute('aria-pressed')==='true'
  $('crowd27').setAttribute('aria-checked',String(on));$('crowd27').textContent=on?'开启':'关闭'
 }
 if($('day27')){
  $('day27').replaceChildren()
  for(const item of document.querySelectorAll('#lightModes button')){
   const b=make('button','',item.textContent,$('day27'))
   b.setAttribute('aria-pressed',String(item.getAttribute('aria-pressed')==='true'||item.classList.contains('active')||item.classList.contains('on')))
   b.onclick=()=>{item.click();resync()}
  }
 }
}
$('settings27').onclick=()=>{resync();show(settings)}
if(atlas)document.body.classList.add('atlas27')
if(home||walk){
 const entries=walk?[
 ['pin','校园足迹','passport151.html'],['face','近看角色','inspect39'],['flag','环校试驾','explore.html?drive=1'],['pin','切换地点','jump27'],['eye','切换视角','pov'],['back','回到起点','reset'],
 ['camera','校园留影','campusSnap'],['shirt','角色换装','closet'],['face','角色动作','emote'],
 ['chat',document.querySelector('script[src^="together300.js"]')?'外部文字房间':'联机与动态','liveBadge'],['star','校园助手','assistant'],['map','路线总览','radar'],['info','按键说明','keysHelp'],
 ['home','回到首页','./'],['map','三维地图','back'],['camera','采风相册','album']
 ]:[['shirt','角色换装','closet'],['camera','我的相册','album'],['pin','全部地点','directory'],['map','多站路线','lite.html'],['chat','邀请同行','explore.html?place=p29&friends=1'],['star','校园活动','events.html'],['eye','光影画廊','postcard'],['info','学校概况','about'],['home','我的校园','member.html'],['map','路线规划','map.html?route=1'],['pin','学生宿舍','explore.html?place=p02&inside=1'],['star','离线校园','offlineOpen']]
 const menu=panel('menu27',walk?'漫游菜单':'校园服务','<section class="qGrid">'+entries.map(([k,label,id])=>btn('go-'+id,k,label,'data-cmd="'+id+'"')).join('')+'</section>'+(walk?'<div id="locations27" hidden><label for="jump">前往校园地点</label></div>':''))
 if(walk){
  const groups=[
   ['漫游',['jump27','radar','explore.html?drive=1','pov','reset','back']],
   ['角色',['inspect39','closet','emote','campusSnap','album','passport151.html']],
   ['服务',['assistant','liveBadge','keysHelp','./']]
  ]
  const grid=menu.querySelector('.qGrid')
  const pick=document.createElement('nav');pick.className='modePicker';pick.setAttribute('aria-label','漫游菜单分组')
  grid.before(pick)
  function chooseGroup(n){
   menu.dataset.group=String(n)
   const cmds=groups[n][1]
   for(const b of grid.querySelectorAll('[data-cmd]')){
    const order=cmds.indexOf(b.dataset.cmd)
    b.hidden=order<0;b.style.order=order
   }
   for(const [i,b] of [...pick.children].entries())b.setAttribute('aria-pressed',String(i===n))
   $('locations27').hidden=true
  }
  groups.forEach(([name],i)=>{
   const b=document.createElement('button');b.textContent=name;b.onclick=()=>chooseGroup(i);pick.append(b)
  })
  chooseGroup(0)
 }
 if(walk){
  $('locations27').append($('jump'))
  $('jump').addEventListener('change',()=>menu.close())
 }
 function openMenu(){
  if(walk){
   $('locations27').hidden=true
   for(const cmd of ['inspect39','jump27','reset','keysHelp','radar'])$('go-'+cmd).disabled=document.body.classList.contains('indoors')||!!window.racing27
   $('go-liveBadge').disabled=!$('liveBadge')
   $('go-emote').disabled=!!window.racing27
   $('go-pov').querySelector('span').textContent=$('pov').textContent
  }
  if(home&&!$('offlineOpen'))$('go-offlineOpen').hidden=true
  show(menu)
 }
 $(walk?'tools27':'more27').onclick=openMenu
 menu.querySelector('.qGrid').onclick=e=>{
  const cmd=e.target.closest('[data-cmd]')?.dataset.cmd
  if(!cmd)return
  if(cmd==='offlineOpen'&&!$('offlineOpen'))return
  if(cmd==='jump27'){$('locations27').hidden=false;$('jump').focus();return}
  menu.close()
  if(cmd.includes('.')){location.assign(cmd);return}
  if(cmd==='album'||cmd==='closet'||cmd==='directory'){
   const b=make('button','', '');b.hidden=true;b.dataset.portal=cmd;b.click();b.remove();return
  }
  if(cmd==='assistant'||cmd==='about'){document.querySelector(cmd==='assistant'?'[data-chat]':'[data-panel="about"]').click();return}
  $(cmd)?.click()
 }
 if(walk){
  document.body.classList.add('walk27')
  $('sense27').value=get('sense','10')
  const sense=()=>{window.turn27=Number($('sense27').value)/10;$('sensValue').textContent=window.turn27.toFixed(1)+'×';put('sense',$('sense27').value)}
  $('sense27').oninput=sense;sense()
  $('crowd27').onclick=()=>{$('life').click();resync()}
  $('pace300').value=getPace()
  $('pace300').onchange=e=>setPace(e.target.value)
  $('video27').onclick=()=>{settings.close();$('quality').click()}
  toggle('chase41','chase',true,v=>{root.classList.toggle('wide41',!v);dispatchEvent(new Event('ql-draw'))})
  toggle('mini27','mini',true,v=>root.classList.toggle('noMini',!v))
  const friends=()=>($('companions')||$('liveBadge'))?.click()
  $('pals27').onclick=friends
  $('missions27').onclick=()=>window.checkIn151?.()
  window.addEventListener('keydown',e=>{
   if(e.repeat||e.ctrlKey||e.altKey||e.metaKey||e.isComposing||e.target.closest('textarea,input,select,dialog,#socialPanel')||document.querySelector('dialog[open]'))return
   if(document.body.classList.contains('motor43'))return
   if(e.code==='KeyM')openMenu()
   if(e.code==='KeyT')friends()
   if(e.code==='KeyJ')$('missions27').click()
  })
  const sync=()=>{
   const indoor=document.body.classList.contains('indoors')
   $('missions27').hidden=indoor
   $('missions27').disabled=!window.checkIn151
   $('pals27').hidden=!$('companions')&&!$('liveBadge')
   const source=$('companions')||$('liveBadge')
   if(source)$('pals27').querySelector('span').textContent=source.textContent
  }
  new MutationObserver(sync).observe(document.querySelector('.travelTools'),{childList:true,subtree:true})
  new MutationObserver(sync).observe(document.body,{attributes:true,attributeFilter:['class']})
  addEventListener('game-ready',sync)
  sync()
  if(new URLSearchParams(location.search).has('friends'))window.challenge27?friends():window.addEventListener('game-ready',()=>setTimeout(friends,0),{once:true})
 }
}
