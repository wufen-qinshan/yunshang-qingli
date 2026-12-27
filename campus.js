// One registry for the front page, POI detail card and walking mode.
export const types={
 hall:'楼层走廊',bed:'四人寝室',study:'自习室',wash:'洗衣房',classroom:'智慧教室',
 lounge:'会客厅',dining:'学生食堂',staff:'教工餐厅',market:'生活超市',club:'社团剧场',studio:'设计工坊',
 library:'图书馆',court:'篮球馆',stand:'看台休息厅',energy:'能源展厅',clinic:'候诊大厅',
 service:'服务大厅',guest:'访客中心',square:'露天广场',computer:'计算机房'
}
const registry=new Map()
function add(ids,group,rooms,floors=[1],words=''){
 for(const n of ids){
  const id='p'+String(n).padStart(2,'0')
  registry.set(id,{id,group,rooms,floors,words,first:rooms[0]})
 }
}
add([0,1,2,3,4,5],'书院',['bed','hall','study','wash'],[1,2,3,4,5,6],'公寓 寝室 宿舍')
add([6,7,8,9,10,11],'生活',['lounge','study','wash'],[1,2,3,4,5],'公寓 生活区')
add([12],'生活',['dining','staff','market'],[1,2,3,4,-1],'餐厅 食堂 吃饭 美食 超市')
add([13],'生活',['club','lounge'],[1],'社团 剧场')
add([14,15,16,17,18,19,20],'教学',['classroom','hall','computer','study'],[1,2,3,4,5],'上课 教学楼 课堂')
add([21],'教学',['studio','computer','study'],[1,2,3],'工坊 创客')
add([22],'教学',['library','study','computer'],[1,2,3,4,5],'阅读 图书馆 书籍 借书')
add([23],'运动',['court','lounge'],[1],'体育馆 篮球馆')
add([24,25],'运动',['stand','lounge'],[1],'操场 田径场')
add([26],'服务',['energy'],[1],'能源')
add([27],'服务',['clinic'],[1],'医院')
add([28],'服务',['service'],[1],'后勤')
add([29,30,31,32],'校门',['guest'],[1],'访客 门厅')
add([33],'广场',['square'])
export const profile=id=>registry.get(id)
export const indoors=id=>registry.has(id)&&profile(id).first!=='square'
export function visitURL(id){
 return 'explore.html?place='+encodeURIComponent(id)+(indoors(id)?'&inside=1':'')
}
export function visitLabel(id){
 const entry=profile(id)
 if(!entry||!indoors(id))return '走进广场'
 return ({bed:'参观寝室',classroom:'进入教室',library:'进入图书馆',dining:'去食堂'})[entry.first]||'进入'+types[entry.first]
}
export function doorFor(id,floor){
 return id==='p12'?(floor<0?'market':floor===4?'staff':'dining'):profile(id).first
}
export function available(id,floor){
 return id==='p12'?[doorFor(id,floor)]:profile(id).rooms
}
export const palettes=[0x276977,0x9e5535,0x39665c,0x3b6293,0x8d526c,0x95632b]
export function readSaved(key,fallback){
 try{return JSON.parse(localStorage.getItem('qingli.'+key))??fallback}catch{return fallback}
}
export function saveLocal(key,value){
 try{localStorage.setItem('qingli.'+key,JSON.stringify(value));return true}catch{return false}
}

