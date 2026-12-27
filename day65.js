// Interactive simulated campus day, independent of real school timetables.
export const periods65=[[420,'晨间出门','宿舍区','dawn'],[480,'上午上课','教学区','day'],[600,'课间活动','广场','day'],[720,'午间用餐','生活区','day'],[840,'下午上课','教学区','day'],[1020,'运动休息','运动区','sunset'],[1140,'晚间自习','智慧学术中心','night'],[1320,'返回书院','宿舍区','night']]
export function period65(minute){const m=((Math.floor(minute)%1440)+1440)%1440;let i=7;for(let j=0;j<periods65.length;j++)if(m>=periods65[j][0])i=j;return i}
export function clock65(invalidate){
 const root=document.documentElement,container=document.createElement('fieldset')
 container.id='day65';container.innerHTML='<legend>模拟校园日程</legend><div><select aria-label="校园时间"></select><button type="button" aria-pressed="false">自动推进</button></div><output aria-live="polite"></output><small>模拟一天，不代表学校实际作息。</small>'
 document.getElementById('qualityMenu').append(container)
 const select=container.querySelector('select'),button=container.querySelector('button'),out=container.querySelector('output')
 periods65.forEach(([m,label])=>select.add(new Option(String(Math.floor(m/60)).padStart(2,'0')+':00 · '+label,String(m))))
 let minute=480,auto=false,last=-1
 try{const raw=sessionStorage.getItem('ql.minute65');if(raw!==null&&Number.isFinite(+raw))minute=((+raw%1440)+1440)%1440}catch{}
 const initial=new URLSearchParams(location.search).get('hour')
 if(initial!==null&&Number.isFinite(+initial))minute=((+initial*60%1440)+1440)%1440
 function refresh(light=false){
  const rounded=Math.floor(minute)%1440,index=period65(rounded),[m,label,area,lighting]=periods65[index]
  root.dataset.campusPhase=String(index);root.dataset.campusMinute=String(rounded)
  select.value=String(m);out.textContent=String(Math.floor(rounded/60)).padStart(2,'0')+':'+String(rounded%60).padStart(2,'0')+' · '+label+' / '+area
  if(light){const labels={dawn:'晨曦',day:'晴昼',sunset:'晚霞',night:'星夜'};document.querySelector('#lightModes button[aria-label="'+labels[lighting]+'"]')?.click()}
  try{sessionStorage.setItem('ql.minute65',String(rounded))}catch{}
  if(index!==last||light){last=index;invalidate()}
 }
 select.onchange=()=>{minute=+select.value;refresh(true)}
 button.onclick=()=>{auto=!auto;button.setAttribute('aria-pressed',String(auto));button.textContent=auto?'暂停推进':'自动推进';invalidate()}
 refresh()
 return {step(dt){
  if(!auto||document.hidden||document.querySelector('dialog[open]')||dt<=0)return false
  const before=Math.floor(minute),prev=period65(minute);minute=(minute+dt*2)%1440
  if(Math.floor(minute)!==before){refresh(prev!==period65(minute));return true}
  return false
 }}
}
