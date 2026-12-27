export const stories=[
 {name:'风里的一页',area:'唐古书院 · 西海书院',from:'p02',to:'p03',mode:1,trim:true,
 intro:'“底片袋被吹开了！” 摄影社的阿澜在西海书院等你。沿着路面箭头骑行，拾起三张金色底片。',
 item:'底片',count:3,end:'三张底片拼出了一条山脊线。阿澜在背面发现了第二封信。'},
 {name:'追上阿澜',area:'学思楼 · 唐古书院',from:'p19',to:'p02',mode:1,trim:true,
 intro:'“想知道信里藏着什么？先追上我！” 阿澜会提前出发。沿路收齐四枚信标，抢在粉色标记的骑手前面到达唐古书院。',
 item:'信标',count:4,speed:6.57,lead:8,end:'你在路口追上了阿澜。她递来一张地图，上面圈出了两处书院。'},
 {name:'岔路口的信',area:'唐古书院 · 两封回信',from:'p02',to:'p04',mode:2,trim:true,fork:true,
 intro:'信封里有两张没有署名的照片。一张是三江书院的合影，一张是河湟书院的夕阳。到第二个路口，决定先把哪一张送回去。',
 item:'路标',end:'三江书院的同学认出了合影里的老师。大家约好在学思楼再拍一张。',other:'河湟书院的同学翻出当年的日记。原来那是摄影社成立的第一天。'},
 {name:'夜幕下的约定',area:'智慧学术中心 · 学思楼',from:'p22',to:'p19',mode:2,trim:true,night:true,
 intro:'最后一卷胶片，要在星空放映会前送到学思楼。跟随蓝色路标，到终点后在金圈里刹停一秒，保护底片。',
 item:'路标',end:'教学楼外亮起第一束投影。银幕上，西海书院的窗户一扇扇亮起，画面里最后一个骑车经过的人，正是你。'}
]
export function record(i){
 try{const row=JSON.parse(localStorage.getItem('wind-best-'+i))
 if(row&&Number.isFinite(row.time)&&row.time>0&&[1,2,3].includes(row.stars))return row}catch{}
}
export function save(i,time,stars){
 const old=record(i)
 const row={time:Math.min(old?.time??Infinity,time),stars:Math.max(old?.stars||0,stars)}
 try{localStorage.setItem('wind-best-'+i,JSON.stringify(row));return true}catch{return false}
}
export const link=i=>'explore.html?place='+stories[i].from+'&wind='+i+'&time='+(stories[i].night?'night':'sunset')
