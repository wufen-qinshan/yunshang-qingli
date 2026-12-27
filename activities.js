import {readSaved,saveLocal,types,visitURL} from './campus.js'
export const actions={
 dining:'模拟点餐',staff:'模拟点餐',market:'选购商品',library:'借阅书籍',bed:'布置寝室',study:'专注自习',wash:'洗衣计时',
 guest:'访客导览',stand:'运动导览',lounge:'休闲去处',service:'生活指南',club:'社团活动',
 court:'投篮挑战',computer:'算法练习',studio:'建模小测',energy:'能源问答',clinic:'服务指引'
}
const books=['算法图解','JavaScript 高级程序设计','三体','乡土中国','遥感数字图像处理']
const quizzes={
 computer:['在校园路网中，如何表示两地间可以通行的道路？','图中的边','数组的长度','地点是顶点，道路是边，距离可以作为边的权重。'],
 studio:['想高效绘制数百把相同的椅子，可以用什么？','实例化渲染','每把椅子单独加载一次','同一份网格可以配合多组变换矩阵，减少绘制调用。'],
 energy:['屋顶太阳能光伏板将光能转化为什么？','电能','风能','光伏电池利用光生伏特效应发电。']
}
const destinations={
 guest:[['去食堂','p12'],['参观智慧教室','p19'],['逛图书馆','p22']],
 lounge:[['去打篮球','p23'],['去社团剧场','p13'],['一起吃饭','p12']],
 service:[['丁香园 · 生活服务在 B1','p12'],['校医院','p27'],['学生活动中心','p13']],
 stand:[['去篮球馆','p23'],['去圆形广场','p33']],
 clinic:[['返回校园地图','map.html?place=p27'],['去后勤楼','p28']],
 club:[['查看校园活动','events.html'],['去设计工坊','p21']]
}
export function activity(kind,place,floor,refresh){
 const panel=document.createElement('dialog')
 panel.id='activity';panel.setAttribute('aria-labelledby','actTitle')
 panel.innerHTML='<div class="portalTop"><h2 id="actTitle"></h2><button class="closeAct" aria-label="关闭">×</button></div><p id="actNote"></p><div id="actList"></div><p role="status" id="actFoot"></p>'
 document.body.append(panel)
 const [title,close,note,list,foot]=panel.querySelectorAll('h2,button,p,#actList')
 title.textContent=types[kind]+' · '+actions[kind]
 let interval,frame
 close.onclick=()=>panel.close()
 panel.onclose=()=>{clearInterval(interval);cancelAnimationFrame(frame);panel.remove()}
 function row(label,hint,fn){
  const b=document.createElement('button'),small=document.createElement('span')
  small.textContent=hint;b.append(label,small);b.onclick=()=>fn(small);list.append(b)
  return b
 }
 function write(key,value){
  if(saveLocal(key,value))return true
  foot.textContent='当前浏览器无法保存，请检查存储权限。';return false
 }
 if(['dining','staff','market'].includes(kind)){
  const shop=kind==='market'
  note.textContent='丁香园 · '+(floor<0?'B1':floor+'F')+'　仅供模拟，价格为示例，无实际支付。'
  const menu=shop?[['牛奶',4],['面包',5],['笔记本',6],['矿泉水',2]]:kind==='staff'?[['家常小炒',12],['素包子',2],['米饭',1],['紫菜汤',2]]:[['牛肉面',10],['青海酿皮',7],['酸奶',4],['鸡蛋',2]]
  const cart=new Set()
  function summary(){
   const total=[...cart].reduce((s,i)=>s+menu[i][1],0)
   foot.textContent='已选 '+cart.size+' 项　合计 ¥'+total
   take.disabled=!cart.size
  }
  menu.forEach(([name,price],i)=>row(name+'　¥'+price,'＋ 选择',tag=>{
   if(cart.has(i))cart.delete(i);else cart.add(i)
   tag.textContent=cart.has(i)?'✓ 已选，点此移除':'＋ 选择';summary()
  }))
  const take=row(shop?'完成选购':'模拟取餐','→',()=>{
   list.replaceChildren();note.textContent=[...cart].map(i=>menu[i][0]).join('、')
   if(!shop)dispatchEvent(new CustomEvent('campus-task',{detail:'meal'}))
   foot.textContent+=(shop?'　选购完成':'　用餐愉快！')
  });take.className='actGo';summary()
 }else if(kind==='library'){
  note.textContent='模拟借阅 · 书架保存在当前浏览器，最多同时借 3 本。'
  const saved=readSaved('books',[]),shelf=new Set(books.filter(x=>Array.isArray(saved)&&saved.includes(x)))
  const label=b=>shelf.has(b)?'归还':'借阅'
  function count(){foot.textContent='我的书架　'+shelf.size+' / 3'}
  for(const book of books)row(book,label(book),tag=>{
   const returning=shelf.has(book)
   if(!returning&&shelf.size===3){foot.textContent='书架满了，请先归还一本。';return}
   const next=new Set(shelf);if(returning)next.delete(book);else next.add(book)
   if(!write('books',[...next]))return
   if(returning)shelf.delete(book);else{ shelf.add(book);dispatchEvent(new CustomEvent('campus-task',{detail:'book'})) }
   tag.textContent=label(book);count()
  })
  count()
 }else if(kind==='bed'){
  const key='decor.'+place.id,state=readSaved(key,{})
  note.textContent='定制这座书院的灯光、床品和摆件，布置保存在本机。'
  function paint(){
   list.replaceChildren()
   row('室内灯光',state.dim?'切换为明亮':'调为暖光',()=>update({dim:!state.dim}))
   for(const [key,title] of [['rug','高原织毯'],['plant','窗台盆栽'],['curtain','床帘']]){
    row(title,state[key]?'收起':'布置',()=>update({[key]:!state[key]}))
   }
   ;['海蓝','陶红','松绿','晴蓝','藕紫','秋栗'].forEach((name,i)=>row(name+'床品',state.color===i?'✓ 已使用':'换上',()=>update({color:i})))
  }
  function update(value){
   if(!write(key,{...state,...value}))return
   Object.assign(state,value);refresh();paint();foot.textContent='已保存到'+place.name
  }
  paint()
 }else if(kind==='study'||kind==='wash'){
  const key='timer.'+kind
  let end=Number(readSaved(key,0))
  note.textContent='关闭后仍可回来查看倒计时。仅本机计时，不连接真实设备。'
  function tick(){
   const left=Math.ceil((end-Date.now())/1000)
   foot.textContent=!end?'选择时长开始':left<=0?'时间到啦！':Math.floor(left/60)+' 分 '+String(left%60).padStart(2,'0')+' 秒'
  }
  function start(t){if(write(key,t)){end=t;tick()}}
  for(const m of kind==='wash'?[15,30,45]:[5,15,25])row(m+' 分钟','开始计时',()=>start(Date.now()+m*60000))
  row('清除计时','×',()=>start(0));tick();interval=setInterval(tick,500)
 }else if(kind==='court'){
  note.textContent='在圆点进入金色区域时投篮，试试五投全中。'
  const bar=document.createElement('div');bar.className='shotMeter';bar.innerHTML='<i></i>';list.append(bar)
  let n=0,hits=0,t=0
  function animate(now){
   t=.5+.48*Math.sin(now*.0035);bar.firstChild.style.left=t*100+'%';frame=requestAnimationFrame(animate)
  }
  animate(performance.now())
  const shot=row('投篮','●',()=>{
   if(n===5){n=hits=0;shot.firstChild.textContent='投篮';foot.textContent='新一轮开始';return}
   n++;if(Math.abs(t-.5)<=.13)hits++
   foot.textContent=n+' 投 '+hits+' 中';if(n===5)shot.firstChild.textContent='再来一轮'
  })
 }else if(quizzes[kind]){
  const [question,good,bad,why]=quizzes[kind];note.textContent=question
  for(const a of Math.random()<.5?[good,bad]:[bad,good])row(a,'选择',()=>{foot.textContent=a===good?'答对了！'+why:'再想一想。'})
 }else{
  note.textContent='从这里直接前往下一站。场景为示意，请以学校公布的信息为准。'
  for(const [name,id] of destinations[kind])row(name,'↗',()=>location.href=id.startsWith('p')?visitURL(id):id)
 }
 window.dispatchEvent(new Event('portalopen'));panel.showModal()
}

