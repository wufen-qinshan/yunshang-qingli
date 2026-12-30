import {gym} from './court307.js'
import {glazing,roomFinish} from './room-light306.js'
import {footSpeed} from './pace300.js'
import * as T from './vendor/three.module.js'
import {student,follow,defaults} from './student.js'

const $=id=>document.getElementById(id)
import {profile,types,indoors,available,doorFor,palettes,readSaved,saveLocal} from './campus.js'
import {furnish} from './venues.js'
import {actions,activity} from './activities.js'
export {indoors}
const wall=0xf4f3ec,light=0xfffef5,wood=0xc79d6c,oak=0xebcca0,metal=0x778d90,frame=0x486173,ink=0x123753
const questions=[
 ['校园地图里，从起点找最短路线可以用哪种算法？','Dijkstra 算法','冒泡排序','路段长度非负。每次优先访问累计距离最短的地点，更新相邻地点的最短距离。'],
 ['哪个浏览器接口能缓存已下载的校园模型分片？','Geolocation','Cache Storage','将通过校验的分片写入 Cache Storage，切换场景时可以直接读取。'],
 ['植被一般在哪个波段反射率较高？','近红外','红光','健康植被在近红外波段反射较强，在红光波段吸收较强。']
]
// From the corridor, both sides have doors that can be approached on foot.
const sideRoom=(id,side,index)=>{
 const choices=profile(id).rooms.filter(t=>t!=='hall')
 return choices[(index+(side>0?1:0))%choices.length]
}
// Both boards share a canvas per side, repainted only on lesson changes.
function board62(left,right){
 const labels=['校园里的最短路','离线校园地图','高原植被光谱']
 const topics=['图与路径','浏览器缓存','遥感基础']
 function pen(map){
  const g=map.image.getContext('2d')
  g.textAlign='left';g.textBaseline='middle'
  g.fillStyle='#102f44';g.fillRect(0,0,768,400)
  g.fillStyle='#235066'
  for(let y=21;y<400;y+=25)for(let x=14;x<768;x+=25)g.fillRect(x,y,2,2)
  map.needsUpdate=true
  return g
 }
 return index=>{
  const l=pen(left),g=pen(right)
  function label(c,str,x,y,size,color='#f3fcfa'){
   c.font='600 '+size+'px "Microsoft YaHei",sans-serif'
   c.fillStyle=color;c.fillText(str,x,y)
  }
  function line(points,color='#85dbc5',width=7){
   g.beginPath();g.strokeStyle=color;g.lineWidth=width;g.lineJoin='round'
   for(const [x,y] of points)g.lineTo(x,y)
   g.stroke()
  }
  label(l,'青海理工学院    /    计算机基础',52,66,33,'#88ddcf')
  label(l,labels[index],51,164,77)
  l.fillStyle='#79e2cd';l.fillRect(54,245,63,7)
  label(l,'0'+(index+1)+'    '+topics[index],52,286,37,'#ffd891')
  if(index===0){
   const pts=[[84,223],[305,94],[414,305],[679,160]]
   for(const [a,b,n] of [[0,2,7],[1,2,4],[2,3,3],[0,1,2],[1,3,5]]){
    const p=pts[a],q=pts[b]
    line([p,q],b===2||a===2?'#477891':'#ffc470')
    label(g,n,(p[0]+q[0])/2+7,(p[1]+q[1])/2-29,36)
   }
   pts.forEach(([x,y],j)=>{
    g.beginPath();g.arc(x,y,39,0,Math.PI*2);g.fillStyle='#83dec5';g.fill()
    label(g,'ABCD'[j],x-16,y+2,43,'#0e374b')
   })
  }else if(index===1){
   for(const [x,y,s] of [[38,139,'浏览器'],[472,44,'本机缓存'],[472,230,'网络请求']]){
    g.fillStyle='#1f5567';g.fillRect(x,y,247,110)
    label(g,s,x+31,y+55,43)
   }
   line([[285,194],[369,194],[369,99],[473,99]])
   line([[369,194],[369,285],[473,285]],'#fcc874')
  }else{
   line([[65,54],[65,313],[710,313]],'#83adb9',4)
   line([[70,282],[180,275],[260,237],[350,286],[414,287],[474,122],[535,101],[696,117]],'#a1e89b',9)
   label(g,'反射率',87,78,33)
   label(g,'可见光',143,354,35,'#ffd891')
   label(g,'近红外',485,354,35,'#ffd891')
  }
 }
}
// Direct links enter before the outdoor lighting / life controllers initialise.
function period62(){
 const period=document.documentElement.dataset.light||new URLSearchParams(location.search).get('time')
 if(period)return period
 try{return sessionStorage.getItem('light-preview')||localStorage.getItem('campus-light')||'day'}catch{return 'day'}
}
function active62(){
 if(document.documentElement.dataset.light)return $('life')?.getAttribute('aria-pressed')!=='false'
 let active=!matchMedia('(prefers-reduced-motion: reduce)').matches
 try{active=(localStorage.getItem('campus-life')??String(active))==='true'}catch{}
 return active
}
function makeRoom(type,floor,place,accent){
 let slide
 const name=place.name,decor=readSaved('decor.'+place.id,{})
 const scene=new T.Scene(),blocks=[],boxes=[],cylinders=[],panes=[],spots=[]
 const isHall=type==='hall',bed=type==='bed',wash=type==='wash',study=type==='study'
 const half=isHall?2.03:bed?2.59:wash?3.2:5.8,end=isHall?8:bed?5.6:6.7,H=3.52
 scene.background=new T.Color(0xb9e4ff)
 const sky=new T.HemisphereLight(0xfff9ec,0xd3dbf6,1.89),sun=new T.DirectionalLight(0xfff4db,1.46)
 sun.position.set(-5,9,-5);scene.add(sky,sun)
 const sky312=document.documentElement.dataset.weather||new URLSearchParams(location.search).get('weather')||'clear'
 const storm=sky312==='rain'
 const night=period62()==='night'
 if(night){
  sky.color.setHex(0xffedcd);sky.groundColor.setHex(0xa6b6d6);sky.intensity=1.62
  sun.color.setHex(0xa6c6ff);sun.intensity=.87
 }else if(period62()==='sunset'){
  sun.color.setHex(0xffbc8b);sky.color.setHex(0xffdfa9)
 }
 if(storm&&!night){
  sky.color.setHex(0xdde6ef);sun.color.setHex(0xc8d8e7);sun.intensity=.62
 }
 if(bed&&decor.dim){sky.intensity=.68;sun.color.set(0xffb879);sun.intensity=.71}
 function box(c,x,y,z,w,h,d,solid=false){
  if(night&&[0x9fcfe3,0xb7def4,0xb3d9e4].includes(c))c=0x203950
  boxes.push([c,x,y,z,w,h,d])
  if(solid)blocks.push([x-w/2,z-d/2,x+w/2,z+d/2])
 }
 function circle(c,x,y,z,r,d){cylinders.push([c,x,y,z,r*2,r*2,d])}
 function sign(text,x,y,z,w,h,bg='#113f5d',fg='#fff',angle=0){
  const c=document.createElement('canvas');c.width=768;c.height=Math.round(768*h/w)
  const g=c.getContext('2d');g.fillStyle=bg;g.fillRect(0,0,c.width,c.height);g.fillStyle=fg;g.textAlign='center';g.textBaseline='middle'
  const lines=text.split('|'),size=Math.min(102,c.height*.62/lines.length,680/Math.max(...lines.map(l=>l.length)))
  g.font='bold '+size+'px "Microsoft YaHei",sans-serif'
  lines.forEach((line,i)=>g.fillText(line,384,c.height/2+(i-(lines.length-1)/2)*size*1.62))
  const tex=new T.CanvasTexture(c);tex.colorSpace=T.SRGBColorSpace
  const m=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({map:tex}))
  m.position.set(x,y,z);m.rotation.y=angle;scene.add(m);return tex
 }
 function win(x,z,w){
  box(frame,x,1.94,z,w,2.55,.13);box(0xb7def4,x,1.94,z+.075,w-.14,2.39,.06)
  panes.push([x,1.94,z+.112,w-.14,2.38,0])
  for(const u of [-.295,0,.295])box(light,x+u*w,1.92,z+.16,.068,2.43,.108)
  box(light,x,2.59,z+.16,w,.07,.11);box(light,x,.67,z+.16,w+.2,.09,.36)
  for(const s of [-1,1])for(let i=0;i<5;i++)box(i%2?0x477d99:0x6296a9,x+s*(w/2-i*.11),1.8,z+.19+.05*(i%2),.135,2.93,.135)
 }
 function chair(x,z,c=0x92ab88){
  box(c,x,.46,z,.52,.085,.48)
  box(c,x,.69,z+.22,.53,.46,.074)
  for(const a of [-1,1])for(const b of [-1,1])box(metal,x+.209*a,.221,z+.19*b,.032,.445,.032)
 }
 function desk(x,z,w,c=light){
  box(c,x,.779,z,w,.071,.56,true)
  for(const s of [-1,1])box(metal,x+s*(w/2-.11),.381,z,.057,.76,.48)
  box(c,x,.615,z-.24,w-.13,.25,.03)
 }
 box(0xdedbd2,0,-.069,0,half*2,.13,end*2)
 for(let j=-Math.floor(end);j<=end;j++)box(0xbcbcb5,0,.001,j,2*half,.005,.013)
 for(let i=-Math.floor(half);i<=half;i++)box(0xbcbcb5,i,.001,0,.013,.005,2*end)
 for(const s of [-1,1]){
  box(wall,s*half,H/2,0,.13,H,end*2);box(wall,0,H/2,s*end,half*2,H,.13)
  box(0xb5b6b1,s*(half-.078),.09,0,.05,.18,end*2)
 }
 box(wall,0,H,0,half*2,.12,end*2)
 for(let i=-Math.floor(end);i<=end;i++){
  box(0xbdc3cb,0,H-.071,i,2*half,.015,.022)
  if(i%3===0)for(const s of [-1,1])box(0xffffff,s*half*.39,H-.103,i,.47,.078,1.2)
 }
 // Distinct floor and building identifiers; no new blocking geometry in the aisle.
 const marker=type==='bed'?'模拟寝室':type==='hall'?'楼层指引':types[type]||'模拟室内'
 for(const side of [-1,1]){
  box(accent,side*(half-.083),1.86,end-1.12,.035,.52,1.08)
  sign(name+' | '+floor+'F · '+marker,side*(half-.11),1.86,end-1.12,.99,.47,'#1a4c56','#fff9e8',-side*Math.PI/2)
 }
 // A door behind the visitor leads back to the corridor or outside.
 const hasHall=profile(place.id).rooms.includes('hall')
 box(frame,0,1.26,end-.104,1.63,2.52,.07)
 box(wood,0,1.2,end-.153,1.47,2.4,.06)
 box(metal,.56,1.04,end-.22,.19,.05,.1)
 sign(!isHall&&hasHall?'返回走廊':'出口',0,1.66,end-.19,1.08,.37,'#116659','#fff',Math.PI)
 spots.push({box:[0,1.29,end-.18,1.58,2.58,.22],to:!isHall&&hasHall?'hall':'exit',label:!isHall&&hasHall?'返回走廊':'离开建筑'})
 function action(box,seat){
  spots.push({box,to:'action',seat,label:type==='classroom'?'在这里入座':actions[type]})
 }
 if(isHall){
  for(const s of [-1,1])for(let j=0;j<5;j++){
   const z=-5.7+j*2.83
   const to=sideRoom(place.id,s,j)
   spots.push({box:[s*(half-.17),1.23,z,.17,2.46,1.39],to,label:'进入'+types[to],landing:{x:s*.75,z}})
   box(frame,s*(half-.095),1.23,z,.11,2.46,1.43)
   box(wood,s*(half-.16),1.16,z,.065,2.32,1.3)
   sign(types[sideRoom(place.id,s,j)],s*(half-.23),1.63,z,.94,.31,'#184863','#fff',-s*Math.PI/2)
   box(metal,s*(half-.24),1.08,z+.41,.125,.06,.23)
   box(accent,s*(half-.117),1.39,z+.98,.096,.25,.29)
  }
  // Recessed umbrella stand beside the end door, outside the landing zone.
  if(storm||sky312==='after'){
   const x=1.48,z=-end+.42
   box(0x315458,x,.066,z,.61,.117,.38,true)
   for(const s of [-1,1]){
    box(metal,x+s*.282,.3,z,.036,.48,.31)
    box(0xb99457,x,.507,z+s*.149,.56,.064,.029)
   }
   for(const [i,color] of [0x277f92,0xc35543,0xe6a441].entries()){
    const u=x+.175*(i-1),h=.94-.083*i
    box(metal,u,h/2,z,.026,h,.026)
    box(color,u,h*.49,z,.106,h*.56,.12)
    box(0x203541,u,h*.51,z,.114,.04,.129)
    box(wood,u+.039,h,z,.109,.036,.036)
    box(wood,u+.084,h-.04,z,.031,.083,.036)
   }
   box(0x2b494e,0,.012,-end+1.01,1.82,.016,1.09)
   for(let i=-8;i<=8;i++)box(0x537879,i*.1,.022,-end+1.01,.044,.005,.96)
  }
  const to=doorFor(place.id,floor)
  spots.push({box:[0,1.27,-end+.22,1.92,2.58,.17],to,label:'进入'+types[to],landing:{x:0,z:-6.42}})
  box(accent,0,1.34,-end+.09,2.2,2.68,.18)
  box(wood,0,1.22,-end+.216,1.87,2.44,.12)
  sign(name+'   '+floor+'F',0,2.99,-end+.25,3,.55)
  sign(types[doorFor(place.id,floor)],0,1.58,-end+.29,1.41,.39)
  for(const s of [-1,1]){
   for(let j=0;j<6;j++){
    const z=-7.11+j*2.83
    box(0x537879,s*(half-.083),.68,z,.04,1.15,1.42)
    box(0xcaa165,s*(half-.108),1.26,z,.064,.047,1.44)
    for(let k=0;k<7;k++)box(0x486869,s*(half-.109),.68,z-.61+k*.202,.016,1.1,.012)
   }
   for(let j=0;j<5;j++){
    const z=-5.7+j*2.83
    box(0x355665,s*(half-.12),2.64,z,.11,.49,1.43)
    for(const a of [-1,1])box(night?0x948576:0xb5cfce,s*(half-.18),2.64,z+.34*a,.04,.37,.61)
    box(0xc8b290,s*(half-.202),1.08,z+.41,.023,.34,.099)
    box(0xf3d497,s*(half-.17),1.43,z+.98,.012,.041,.19)
   }
   box(0x32515e,s*1.75,3.26,0,.29,.35,end*2)
   box(0xfff4cd,s*1.58,3.16,0,.074,.039,end*2)
   for(let j=-6;j<=6;j+=3)box(0xb2b4ae,0,3.355,j,3.2,.21,.15)
  }
  for(let j=0;j<3;j++)box(0xf4c065,0,.009,-4.52+j*.5,1.05,.01,.095)
 }else if(bed){
  const dormColor=place.id==='p03'?0x6785ad:place.id==='p02'?0x29665a:0x86679d
  sign(place.name+'   /   '+floor+'F',0,3.01,-end+.14,2.14,.35,'#22445a','#fff4d4')
  for(const side of [-1,1])for(let i=0;i<6;i++){
   box(i%2?dormColor:0xf3e5bd,side*(1.44+i*.095),1.86,-end+.24, .096,2.16,.09+i%2*.045)
  }
  for(let j=0;j<8;j++)box(j%2?0x567e85:0xe0b272,0,.018,4.26+j*.082,1.4,.023,.082)
  win(0,-end+.08,2.88)
  if(decor.rug){
   box(0x9d4837,0,.012,1.8,1.04,.015,3.8)
   for(let j=0;j<7;j++){
    const z=.31+j*.49
    for(let i=-3;i<=3;i++)box(i%2?0xedd3a4:0xcb8652,0,.022,z+i*.062,.85-.2*Math.abs(i),.006,.063)
    box(0x194c50,0,.027,z,.15,.008,.088)
   }
  }
  if(decor.plant)for(const s of [-1,1]){
   const x=s*.66,z=-end+.35
   box(0xa8593a,x,.827,z,.192,.24,.191)
   box(0xe4b67a,x,.924,z,.222,.056,.22)
   for(let j=0;j<5;j++)box(j%2?0x4a9860:0x295940,x+.051*(j-2),1.06,z+.035*(j%2),.058,.44-.101*Math.abs(j-2),.101)
  }
  for(let j=0;j<16;j++)box(0xf1f0eb,-.82+j*.11,.328,-end+.24,.091,.59,.17)
  for(const s of [-1,1])for(let i=0;i<2;i++){
   const x=s*1.85,z=-2.78+i*2.65
   action([x,1.35,z,1.51,2.31,2.37])
   if(decor.curtain){
    box(metal,x-s*.65,3.14,z,.047,.048,2.37)
    for(let j=0;j<15;j++)box(j%2?0x73999c:0x597c86,x-s*(.65+j%2*.027),2.51,z-1.08+j*.108,.04,1.2,.11)
    box(0xe9bc81,x-s*.692,1.98,z-.32,.016,.034,1.61)
   }
   box(wood,x,.79,z,1.16,1.56,2.34,true)
   box(oak,x-s*.59,.97,z,.043,1.26,2.06)
   box(0x907451,x-s*.63,1.04,z,.06,.94,1.57)
   box(oak,x-s*.52,.79,z,.94,.071,1.82)
   for(let k=0;k<5;k++)box([0xddd7ad,accent,ink,0xeb835e,0xb8c99e][k],x-s*.696,1.308,z-.57+k*.114,.187,.38,.097)
   box(oak,x-s*.69,1.105,z,.247,.041,1.6)
   // Reading lamp, screen, storage, cup and layered bed linen.
   box(0x293c4c,x-s*.74,1,z+.32,.09,.335,.49)
   box(i?0x59829c:0x3d6a79,x-s*.788,1,z+.32,.01,.291,.445)
   for(let t=0;t<4;t++)box(0xf9db91,x-s*.798,1.068-t*.033,z+.27,.008,.011,.18+.09*Math.sin(t))
   box(dormColor,x-s*.604,1.654,z,.041,.151,2.1)
   box(0xfff6d8,x-s*.705,1.69,z,.161,.045,.82)
   box(i?0xc96c43:0x729386,x-s*.84,.905,z-.39,.107,.173,.115)
   for(let p=0;p<3;p++)box([ink,0xdda953,0xe2ebe6][p],x-s*.84,1,z-.423+p*.032,.013,.24+.065*Math.sin(p),.014)
   for(let p=0;p<3;p++)box(0xe7dbc3,x,2.173,z+.44+p*.052,1.203,.017,.019)
   box(ink,x-s*.681,2.247,z-.66,.022,.178,.243)
   box(0xeac477,x-s*.695,2.247,z-.66,.012,.023,.142)
   box(0xeee9da,x-s*.909,.835,z+.3,.21,.021,.41)
   box(metal,x,1.82,z,1.32,.135,2.44)
   box(i?0x91b1c9:0x87a6a1,x,1.975,z,1.24,.19,2.29)
   box(light,x,2.109,z-.78,.82,.132,.5)
   box(palettes[decor.color]??(i?0x5a82a9:accent),x,2.112,z+.68,1.2,.11,.81)
   for(const a of [-1,1])for(const b of [-1,1])box(metal,x+.61*a,1.2,z+1.18*b,.065,2.4,.069)
   for(let k=0;k<6;k++)box(metal,x-s*.62,2.18,z-.97+k*.27,.04,.47,.033)
   box(metal,x-s*.62,2.39,z-.245,.05,.054,1.82)
   for(let k=0;k<6;k++)box(metal,x-s*.714,.265+k*.282,z+.89,.09,.05,.47)
   for(let k of [.654,1.13])box(metal,x-s*.714,1,z+k,.06,2,.055)
   box(0x446471,s*.83,.45,z,.43,.08,.5,true);box(frame,s*.68,.7,z,.065,.435,.51)
   for(let k of [-1,1])box(metal,s*.83,.22,z+.192*k,.38,.43,.044)
  }
  for(const s of [-1,1]){
   box(dormColor,s*2.51,.54,0,.037,.91,10.94)
   box(oak,s*2.48,1,0,.06,.051,10.94)
   // The panel sits flush on the bunk end, clear of the ladder.
   box(dormColor,s*1.91,1.09,1.064,.87,.57,.024)
   box(oak,s*1.91,1.383,1.082,.91,.04,.035)
   for(let k=0;k<3;k++){
    const x=s*(1.66+k*.248)
    box([0xf1e3cd,0xbcd7d4,0xeeb788][k],x,1.1,1.084,.204,.277,.014)
    for(let j=0;j<4;j++)box(0x7e8075,x,1.16-.046*j,1.094,.137-.015*(j%2),.008,.005)
    box(0xdf6740,x,1.233,1.1,.021,.024,.012)
   }
  }
  // Two sinks and a separate washroom door, without using real room numbers.
  box(0xcac4b8,1.74,1.62,3.4,1.51,3.24,3.92,true)
  box(oak,.96,1.18,3.8,.09,2.36,1.06);box(metal,.89,1.16,3.49,.08,.065,.22)
  box(oak,-1.993,.421,3.2,.89,.842,2.34,true)
  box(light,-1.974,.886,3.2,.95,.1,2.43)
  for(let i=0;i<4;i++){
   const z=2.1+i*.102
   box([0xe9d7ba,0x47736b,0x65869d,0xd19259][i],-2.21,1.066,z,.086,.235+.04*(i%2),.078)
   box(light,-2.21,1.203+.02*(i%2),z,.043,.052,.048)
  }
  box(frame,.938,2.06,3.8,.06,.31,.95)
  box(0x8eafb5,.9,2.06,3.8,.031,.25,.88)
  for(const z of [2.64,3.76]){
   box(0x9dbfca,-2,1.6,z,.09,.84,1.04)
   box(0xd7dfda,-1.893,.94,z,.56,.06,.71)
   box(metal,-2.27,1.05,z,.066,.32,.068);box(metal,-2.17,1.18,z,.26,.05,.058)
  }
 }else if(wash){
  win(0,-end+.08,3.99)
  for(const s of [-1,1])for(let j=0;j<5;j++){
   const x=1.98*s,z=3.5-j*1.95
   action([x,.62,z,1.3,1.25,1.31])
   box(light,x,.61,z,1.28,1.22,1.15,true)
   circle(0x778588,x,.53,z+.59,.441,.08);circle(ink,x,.53,z+.64,.35,.04)
   box(0x516775,x,1.038,z+.585,.96,.134,.041)
  }
 }else if(!study&&type!=='classroom'){
  furnish(type,place,floor,{box,circle,sign,desk,chair,win,accent,blocks,action,panes})
 }else{
  for(const s of [-1,1]){
   box(0x486872,s*4.89,1.18,-end+.104,1.48,2.33,.08)
   for(let i=0;i<11;i++)box(0xc7905b,s*(4.26+i*.128),1.53,-end+.161,.064,2.91,.079)
   box(0x4a6064,s*2.67,3.33,0,.28,.087,12.36)
   box(0xfffdec,s*2.67,3.275,0,.187,.032,12.21)
   if(!study)box(oak,s*2.57,.003,-5.66,4.81,.006,1.61)
  }
  if(study)for(const s of [-1,1])win(s*2.75,-end+.08,4.49)
  else{
   box(ink,0,2.09,-end+.151,8.65,2.35,.19)
   slide=board62(...[-1,1].map(s=>sign('',s*2.114,2.09,-end+.255,4.12,2.11)))
   slide(0)
   action([0,2.09,-end+.25,8.66,2.36,.17])
   box(wood,-1.96,.562,-5.09,2.08,1.125,.83,true)
   box(frame,-1.96,1.146,-5.09,2.13,.064,.85)
   box(ink,-1.96,1.342,-5.12,.654,.376,.072)
  }
  for(const s of [-1,1])for(let j=0;j<4;j++){
   const z=-4.8+j*3.2
   box(0x9fcfe3,s*5.701,1.89,z,.08,2.39,2.9)
   panes.push([s*5.652,1.89,z,2.89,2.38,-s*Math.PI/2])
   for(const t of [-1.42,0,1.42])box(frame,s*5.64,1.89,z+t,.066,2.42,.044)
   for(const y of [.68,2.51,3.08])box(frame,s*5.62,y,z,.104,.063,2.92)
   box(oak,s*5.55,.64,z,.32,.081,2.94)
   for(let k=0;k<5;k++)box(k%2?0x428597:0x3c718d,s*(5.56+.061*(k%2)),1.81,z-1.44+.1*k,.173,3.31,.127)
  }
  for(let j=0;j<4;j++)for(const s of [-1,1]){
   const z=-2.85+j*1.839
   desk(2.636*s,z,3.674,study?oak:light)
   for(let i=0;i<3;i++){
    const u=(1.51+i*1.12)*s
    chair(u,z+.55,study?wood:0x92af82)
    action([u,.715,z+.26,1.08,.5,1.06],[u,z+.55])
   }
   blocks.push([s<0?-4.3:1,z+.303,s<0?-1:4.3,z+.85])
   for(const i of [0,1]){
    const x=(1.51+i*1.12)*s
    box(0xece7da,x,.822,z,.395,.014,.261)
    box(0x698595,x,.831,z,.009,.006,.26)
    for(let n=0;n<4;n++)box(0xb1b5b9,x+.092,.831,z-.076+.041*n,.131,.004,.006)
   }
   if(j%2===0)box(accent,s*3.4,.863,z,.41,.09,.29)
  }
 }
 const rainWindow=glazing(scene,panes,floor,period62(),sky312)
 for(const [records,shape] of [[boxes,new T.BoxGeometry()],[cylinders,new T.CylinderGeometry(.5,.5,1,24).rotateX(Math.PI/2)]]){
  if(!records.length){shape.dispose();continue}
  const mesh=new T.InstancedMesh(shape,new T.MeshStandardMaterial({roughness:.83}),records.length),o=new T.Object3D()
  if(records===boxes)roomFinish(mesh.material,records,half,end,type,period62(),bed&&decor.dim,storm)
  records.forEach(([color,x,y,z,w,h,d],i)=>{
   o.position.set(x,y,z);o.scale.set(w,h,d);o.updateMatrix();mesh.setMatrixAt(i,o.matrix);mesh.setColorAt(i,new T.Color(color))
  });scene.add(mesh)
 }
 return {scene,end,slide,spots,rainWindow,sky312,panes:panes.length,can(x,z,r=.24){
  return Math.abs(x)<half-r-(isHall?.28:.07)&&Math.abs(z)<end-r-.07&&!blocks.some(([a,b,c,d])=>x>a-r&&x<c+r&&z>b-r&&z<d+r)
 },dispose(){
  scene.traverse(o=>{if(o.isMesh){o.geometry.dispose();o.material.map?.dispose();o.material.dispose();if(o.isInstancedMesh)o.dispose()}})
 }}
}

export function interior(renderer,cam,leave){
 const actor=student(true)
 // Keep a small cast between rooms. Detach it before room disposal so
 // changing floors never destroys shared student geometry or shadow textures.
 const residents=[],cast=new T.Group()
 let seats=[],campusTime=0
 function populate(){
  seats=[]
  const enabled=active62()
  const night=period62()==='night'
  if(enabled){
   if(kind==='classroom'||kind==='study'){
    seats=[[-1.51,-.461,0],[2.63,1.378,0],[-2.63,3.217,0],[3.75,-2.3,0],[-3.75,1.378,0]]
    if(kind==='classroom'&&!night)seats.unshift([-.15,-5.04,Math.PI,'teach'])
    if(night)seats.length=2
   }else if(kind==='library')seats=[[-3.01,3.59,0],[4.07,3.59,0],[1.95,3.59,0]]
   else if(kind==='dining'||kind==='staff'){
    seats=[[-2.38,-.74,0],[2.38,.13,Math.PI],[-3.48,1.95,0],[3.48,-.74,0],[2.38,4.64,0]]
    if(night)seats.length=2
   }
  }
  if(cam.aspect<1)seats.length=Math.min(4,seats.length)
  cast.clear();room.scene.add(cast)
  for(const [i,[x,z,a,job]] of seats.entries()){
   if(!residents[i])residents[i]=student(true)
   const guest=residents[i],teacher=job==='teach'
   guest.dress({...defaults,bag:3,role:i%2,hair:[0,1,0,2,3,0][i],top:teacher?1:[2,7,0,1,7,3][i],coat:teacher?1:[3,9,2,1,4,10][i],tone:i%2,specs:teacher?2:0})
   guest.root.position.set(x,teacher?.01:.092,z)
   guest.root.rotation.y=-a
   cast.add(guest.root)
  }
  $('rooms').dataset.residents=String(seats.length)
  $('rooms').dataset.activity=!seats.length?'empty':kind==='classroom'?'lecture':kind==='dining'||kind==='staff'?'meal':'reading'
 }
 function animateResidents(dt){
  campusTime+=dt
  for(const [i,[,,a,job]] of seats.entries()){
   const guest=residents[i],t=campusTime+i*2.39
   const teaching=job==='teach',meal=kind==='dining'||kind==='staff'
   guest.pose(dt,0,a,!teaching,t)
   guest.activity(teaching?'teach':meal?'meal':'read',t)
  }
 }
 // Only test semantic volumes on input. Furniture remains instanced and
 // never needs a per-frame raycast against all of its triangles.
 const canvas=renderer.domElement,ray=new T.Raycaster(),ndc=new T.Vector2(),hit=new T.Vector3()
 let targets=[],hallReturn=null,pointer=null,hover=null,originalHint='',seatX=1.51,seatZ=3.217
 function pick(e){
  if(!room||room.game?.active||!$('lesson').hidden||document.querySelector('dialog[open]'))return null
  const r=canvas.getBoundingClientRect()
  ndc.set(2*(e.clientX-r.left)/r.width-1,1-2*(e.clientY-r.top)/r.height)
  ray.setFromCamera(ndc,cam)
  let first=null,nearest=Infinity
  for(const target of targets){
   if(!ray.ray.intersectBox(target.bounds,hit))continue
   const d=hit.distanceToSquared(ray.ray.origin)
   if(d<nearest){first=target;nearest=d}
  }
  return first
 }
 function show(target){
  if(hover===target)return
  if(hover&&$('roomHint').textContent===hover.label)$('roomHint').textContent=originalHint
  hover=target
  if(target){
   originalHint=$('roomHint').textContent
   canvas.dataset.hit307=target.to
   $('roomHint').textContent=target.label
  }else delete canvas.dataset.hit307
 }
 function connect(){
  show(null);pointer=null
  targets=room.spots.map(t=>{
   const [x,y,z,w,h,d]=t.box
   return {...t,bounds:new T.Box3().setFromCenterAndSize(new T.Vector3(x,y,z),new T.Vector3(w,h,d))}
  })
 }
 function transition(to,landing){
  const back=to==='hall'&&hallReturn?.floor===floor?hallReturn:null
  if(kind==='hall'&&to!=='hall')hallReturn={floor,x:landing?.x??x,z:landing?.z??z}
  if(to==='exit'){exit();return}
  open(to)
  if(back){
   x=T.MathUtils.clamp(back.x,-.86,.86);z=T.MathUtils.clamp(back.z,-6.45,6.3)
   yaw=heading=z< -5.9?Math.PI:0
   hallReturn=null
  }
 }
 function trigger(target){
  if(target.to==='practice'){room.game.start();return}
  if(target.to==='action'){
   if(kind==='classroom'){
    if(target.seat&&seats.some(([a,b])=>Math.hypot(a-target.seat[0],b-target.seat[1])<.32)){
     $('roomHint').textContent='这里有人，试试旁边的座位';return
    }
    startLesson(target.seat);return
   }
   activity(kind,place,floor,()=>open(kind,true));return
  }
  transition(target.to,target.landing)
 }
 canvas.addEventListener('pointerdown',e=>{
  if(!room||!e.isPrimary||e.button!==0)return
  const target=pick(e)
  pointer=target?{id:e.pointerId,x:e.clientX,y:e.clientY,target}:null
 })
 canvas.addEventListener('pointermove',e=>{
  if(!room)return
  if(pointer&&Math.hypot(e.clientX-pointer.x,e.clientY-pointer.y)>8)pointer=null
  if(e.pointerType==='mouse')show(e.buttons?null:pick(e))
 })
 canvas.addEventListener('pointerup',e=>{
  if(e.pointerId!==pointer?.id)return
  const {target,x,y}=pointer;pointer=null;show(null)
  if(Math.hypot(e.clientX-x,e.clientY-y)>8||pick(e)!==target)return
  dispatchEvent(new Event('portalopen'));trigger(target)
 })
 canvas.addEventListener('pointercancel',()=>{pointer=null;show(null)})
 canvas.addEventListener('pointerleave',()=>show(null))
 let restAt=0
 let room,place,floor,kind,x,z,yaw,pitch,heading,dirty,question,door
 const floorBox=$('floor'),select=$('roomSelect')
 function closeQuiz(){$('lesson').hidden=true;dirty=true}
 addEventListener('wear',e=>{actor.dress(e.detail);dirty=true})
 function open(type,keepPosition=false){
  if(room){window.campusLive?.clear();room.scene.remove(actor.root,cast);room.dispose()}
  kind=type;door=null;closeQuiz()
  select.replaceChildren(...available(place.id,floor).map(k=>new Option(types[k],k)))
  select.value=type;select.hidden=select.options.length===1
  room=kind==='court'?gym(period62(),renderer,cam,()=>{dirty=true}):makeRoom(kind,floor,place,palettes[Number(place.id.slice(1))%palettes.length])
  $('rooms').dataset.weather312=room.sky312||'indoor'
  $('rooms').dataset.panes312=String(room.panes||0)
  room.scene.add(actor.root);populate();connect()
  if(!keepPosition){x=0;z=room.end-3.39;yaw=heading=0;pitch=kind==='court'?.245:0}
  $('roomTitle').textContent=place.name+' · '+(floor<0?'B1':floor+'F')
  $('roomHint').textContent=({hall:'点击房门进入',bed:'点击床铺布置',classroom:'点击空座上课',court:'点击篮筐练习',library:'点击书架借阅',dining:'点击窗口点餐',study:'点击课桌自习',computer:'点击屏幕练习',wash:'点击洗衣机计时',energy:'点击展台答题',club:'点击舞台看活动',studio:'点击展品练习',market:'点击货架选购',staff:'点击窗口点餐'})[kind]||types[kind]
  $('lessonStart').hidden=!(kind==='hall'||kind==='classroom'||actions[kind])
  $('lessonStart').textContent=kind==='hall'?'进入'+types[doorFor(place.id,floor)]:kind==='classroom'?'入座上课':actions[kind]||''
  dirty=true
 }
 function ask(){
  const q=questions[question]
  room.slide?.(question);dirty=true
  $('ask').textContent=q[0]
  $('choicesRoom').replaceChildren()
  for(let i=1;i<=2;i++){
   const b=document.createElement('button');b.textContent=q[i]
   b.onclick=()=>{
    if(i!==(question===1?2:1)){$('answer').textContent='再想想，换一个答案试试。';return}
    $('choicesRoom').replaceChildren();$('answer').textContent='答对了！'+q[3]
    const next=document.createElement('button');next.textContent=question===2?'下课':'下一题'
    next.onclick=()=>{if(question===2){closeQuiz();$('roomHint').textContent='课程完成 · 3 / 3';dispatchEvent(new CustomEvent('campus-task',{detail:'class'}));return}question++;ask()}
    $('choicesRoom').append(next)
   };$('choicesRoom').append(b)
  }
  $('answer').textContent='随堂练习　'+(question+1)+' / 3'
 }
 function startLesson(seat){
  ;[seatX,seatZ]=seat||[1.51,3.217]
  question=0;$('lesson').hidden=false;ask();dirty=true
 }
 $('lessonStart').onclick=()=>{
  if(door==='exit'){exit();return}
  if(door){transition(door);return}
  if(kind==='hall'){transition(doorFor(place.id,floor));return}
  if(room.game){room.game.start();return}
  if(kind!=='classroom'){activity(kind,place,floor,()=>open(kind,true));return}
  startLesson()
 }
 $('lessonLeave').onclick=closeQuiz
 select.onchange=()=>{transition(select.value);select.blur()}
 floorBox.onchange=()=>{hallReturn=null;floor=Number(floorBox.value);open(available(place.id,floor).includes(kind)?kind:doorFor(place.id,floor));floorBox.blur()}
 function exit(){
  show(null);pointer=hallReturn=null;targets=[]
  window.campusLive?.clear();room.scene.remove(actor.root,cast);room.dispose();room=null;closeQuiz()
  $('rooms').hidden=true;document.body.classList.remove('indoors');leave()
 }
 $('outdoors').onclick=exit
 return {
  get active(){return !!room},
  portrait(){return room&&{scene:room.scene,actor,yaw,label:place.name+' · '+types[kind]}}, 
  enter(p,quick,args){
   place=p;floor=1;hallReturn=null
   const visited=readSaved('visited',[])
   saveLocal('visited',[...new Set([...(Array.isArray(visited)?visited:[]),p.id])])
   document.body.classList.add('indoors');$('rooms').hidden=false;$('rooms').dataset.place=place.id
   const {floors,rooms}=profile(place.id)
   floorBox.replaceChildren(...floors.map(i=>new Option(i<0?'B1':i+' 层',i)))
   floorBox.hidden=floors.length===1
   const requested=Number(args?.get('floor')),target=args?.get('room')
   if(quick&&floors.includes(requested))floor=requested
   floorBox.value=String(floor)
   open(quick&&available(place.id,floor).includes(target)?target:!quick&&rooms.includes('hall')?'hall':doorFor(place.id,floor))
  },
  exit,reset(){open(kind)},turn(dx,dy){yaw+=dx;pitch=T.MathUtils.clamp(pitch+dy,-.56,.45);dirty=true},
  tick(dt,a,b,turn,third,refresh){
   if(room.game?.active){actor.root.visible=false;room.game.frame(dt);return}
   const seat=!$('lesson').hidden,oldX=x,oldZ=z
   // Keep both boards inside the horizontal field on narrow phones.
   const seatDistance=Math.hypot(seatX,seatZ+6.445)
   const fit=2*Math.atan(4.59/Math.max(1,seatDistance*cam.aspect))*180/Math.PI
   const fov=seat?Math.min(112,Math.max(51,fit)):cam.aspect<1?79:64
   if(cam.fov!==fov){cam.fov=fov;cam.updateProjectionMatrix();dirty=true}
   const length=dt*(footSpeed()*1.38/1.48),parts=Math.max(1,Math.ceil(length/.13))
   const step=length/parts/Math.max(1,Math.hypot(a,b))
   if(!seat){
    yaw+=turn*dt*1.85
    for(let part=0;part<parts;part++){
    const u=x+(Math.sin(yaw)*a+Math.cos(yaw)*b)*step,v=z+(Math.sin(yaw)*b-Math.cos(yaw)*a)*step
    const clear=(u,v)=>room.can(u,v)&&!seats.some(([px,pz])=>Math.hypot(u-px,v-pz)<.49)
    if(clear(u,z))x=u
    if(clear(x,v))z=v
    }
    if(kind==='hall'&&z< -room.end+1.25&&Math.abs(x)<1.13){transition(doorFor(place.id,floor));return}
   }
   let next=null
   if(z>room.end-1.26&&Math.abs(x)<1.02)next=kind!=='hall'&&profile(place.id).rooms.includes('hall')?'hall':'exit'
   else if(kind==='hall'&&Math.abs(x)>1.02){
    const index=Math.round((z+5.7)/2.83)
    if(index>=0&&index<5&&Math.abs(z+5.7-index*2.83)<.95)next=sideRoom(place.id,Math.sign(x),index)
   }
   if(next!==door){
    door=next
    $('lessonStart').textContent=door==='exit'?'离开建筑':door?'进入'+types[door]:kind==='hall'?'进入'+types[doorFor(place.id,floor)]:kind==='classroom'?'入座上课':actions[kind]
   }
   const meters=Math.hypot(oldX-x,oldZ-z)
   if(meters>.00001)heading=Math.atan2(x-oldX,oldZ-z)
   else if(turn||dirty)heading=yaw
   const remote=window.campusLive?.frame(room.scene,cam,dt,place.id+':'+floor+':'+kind,seat?seatX:x,.011,seat?seatZ:z,seat?0:heading,seat)
   const now=performance.now()
   if(!remote&&!dirty&&!turn&&!refresh&&meters<.00001&&((seat&&!seats.length)||document.hidden||now-restAt<130||document.querySelector('dialog[open]')))return
   animateResidents(document.hidden?0:Math.min(.2,(now-restAt)/1000))
   restAt=now
   actor.root.position.set(seat?seatX:x,.011,seat?seatZ:z)
   dirty=actor.pose(dt,meters,seat?0:heading,seat,now/1000)
   follow(cam,actor.root,seat?0:yaw,seat?.085:pitch,third,true,(x,z)=>room.can(x,z,.08))

   if(seat){cam.position.set(seatX,1.29,seatZ);cam.lookAt(0,2.03,-6.44);actor.root.visible=false}
   window.campusLive?.labels()
   room.rainWindow?.(now)
   renderer.render(room.scene,cam)
  }
 }
}


