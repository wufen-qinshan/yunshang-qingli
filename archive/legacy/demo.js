const samples=[
 ['从卫星影像到三维校园','p22','了解校园建模过程，体验三维地图与多站行程。',1,16,30,19],
 ['羽毛球双打体验课','p23','面向初学者的双打体验，模拟满员后的候补流程。',3,15,12,12],
 ['前端开发结对工作坊','p19','用 JavaScript 编写一个可交互的校园地点搜索框。',5,10,18,11]
]
const today=()=>Math.floor((Date.now()/1000+28800)/86400)*86400-28800
let day=today()
try{const key='qingli.demo.day',old=Number(localStorage.getItem(key))
 if(old>0&&old<=day&&day-old<6*86400)day=old
 else localStorage.setItem(key,day)
}catch{}
const prefix='qingli.demo.signup.'+day+'.'
export function join(id,yes){
 try{if(yes)localStorage.setItem(prefix+id,'1');else localStorage.removeItem(prefix+id)}
 catch{throw Error('浏览器限制本机存储，无法保存模拟报名。')}
}
export function demoBoard(){
 const items=samples.map(([title,place,detail,days,hour,capacity,base],i)=>{
  const id=i+1
  let rank=0
  try{if(localStorage.getItem(prefix+id))rank=base+1}catch{}
  const total=base+(rank?1:0)
  return {title,place,detail,capacity,id,starts:day+days*86400+hour*3600,demo:true,total,rank,confirmed:Math.min(total,capacity),waiting:Math.max(0,total-capacity)}
 })
 return {signedIn:true,items,now:Date.now()/1000}
}
