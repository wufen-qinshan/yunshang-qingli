// 1650 × 1521 local survey grid. Each line follows a visible path or plaza.
// Nodes are joined only at repeated coordinates. pNN is the outdoor approach,
// not the point at the centre of the building used by the 3D camera.
const grid = 6237 * 0.2 / 1650
const lines=[
 ["东西主路", "172,506 448,512 525,514 624,518 770,523 908,527 974,529 1100,533 1207,536 1296,541 1373,545 1461,547 1518,548 1608,550"],
 ["西侧主路", "624,518 619,546 615,584 611,666 595,920 591,991 587,1054 580,1205 577,1265"],
 ["南侧主路", "577,1265 775,1272 929,1277 959,1278 1088,1283 1160,1285 1274,1291 1315,1294"],
 ["书院西路", "1377,422 1373,545 1371,570 1360,713 1351,843 1346,910 1338,1012 1334,1114 1328,1187 1324,1241 1315,1294 1307,1440 1307,1465"],
 ["东体育场北侧", "1328,1187 1388,1194 1455,1195 1455,1212"],
 ["体育馆前", "1338,1012 1364,1012"],
 ["球场西侧", "1346,910 1376,911 1434,912 1434,925"],
 ["书院连廊", "1293,710 1360,713 1430,716 1484,717 1534,719"],
 ["书院内路", "1461,547 1460,578 1489,581 1484,717 1478,845"],
 ["书院南侧", "1351,843 1425,845 1478,845 1530,848"],
 ["唐古书院前", "1430,716 1430,702"],
 ["西海书院前", "1534,719 1534,707"],
 ["三江书院前", "1425,845 1425,838"],
 ["河湟书院前", "1530,848 1530,843"],
 ["生活区北路", "1377,422 1441,417 1495,419 1519,421 1541,421 1577,418"],
 ["生活区东路", "1519,421 1518,475 1518,548"],
 ["生活区南路", "1373,480 1428,478 1495,476 1518,475 1577,478"],
 ["生活区西路", "1377,422 1373,480 1373,545"],
 ["松园前", "1441,417 1441,407"],
 ["柳园前", "1428,478 1428,462"],
 ["杨园前", "1495,476 1495,462"],
 ["贤园前", "1577,478 1577,476"],
 ["北区步道", "1377,422 1295,412 1264,409 1155,402 1110,395 1034,389 910,386"],
 ["杉园前", "1295,412 1295,397"],
 ["榆园前", "1155,402 1159,366 1199,361"],
 ["丁香园前", "1207,536 1207,503"],
 ["活动中心前", "974,529 974,492"],
 ["书院前路", "883,326 912,327 913,361 995,365 1034,367 1034,389"],
 ["书院东路", "912,327 947,330 947,359 995,365"],
 ["北区西路", "913,361 910,386 908,453 908,527"],
 ["北区广场", "1110,395 1086,436 1100,473 1100,533"],
 ["西体育场南侧", "525,514 525,491"],
 ["后勤区西路", "448,512 443,538 443,645 508,666 554,666 611,666"],
 ["后勤区内路", "525,514 505,541 505,596 505,644 508,666"],
 ["动力中心前", "505,596 498,596"],
 ["校医院前", "615,584 595,584"],
 ["后勤区北路", "505,541 619,546"],
 ["后勤保障楼前", "554,666 554,655"],
 ["公园步道", "770,523 780,571 807,603 807,637 863,658 882,692 879,753"],
 ["学术中心西路", "879,753 871,854 872,925 872,972 872,995 873,1062"],
 ["学术中心北路", "879,753 940,758 1063,770 1095,771"],
 ["学术中心南广场", "872,925 911,929 940,930 969,930 986,930 1065,928 1093,928"],
 ["中轴西侧步道", "940,930 940,973 940,1023 959,1031"],
 ["中轴东侧步道", "986,930 986,973 986,1023 959,1031"],
 ["广场西路", "872,972 940,973"],
 ["广场东路", "986,973 1091,978"],
 ["校园中轴", "959,1031 959,1065 958,1120 969,1128 975,1143 970,1157 958,1166 958,1217 959,1278"],
 ["南门步道", "959,1278 971,1303 971,1382 945,1400"],
 ["南门步道", "929,1277 921,1303 921,1382 945,1400"],
 ["公园南侧", "591,991 737,993 872,995"],
 ["教学区北路", "587,1054 678,1058 737,1059 825,1061 873,1062 959,1065 1083,1070 1152,1073 1213,1075 1282,1079"],
 ["教学区南路", "580,1205 676,1207 737,1211 775,1212 825,1214 881,1215 958,1217 1024,1219 1081,1220 1152,1223 1215,1227 1260,1229 1275,1217 1282,1079"],
 ["教学区西路", "737,993 737,1059 737,1143 737,1211"],
 ["西南教学楼前", "676,1207 676,1190"],
 ["教学区西侧", "775,1212 775,1272"],
 ["望远楼前", "825,1214 825,1194"],
 ["望远楼东侧", "873,1062 881,1143 881,1215"],
 ["广场横道", "881,1143 935,1143 941,1143"],
 ["校园中轴", "941,1143 947,1128 958,1120"],
 ["广场横道", "975,1143 981,1143 1024,1143"],
 ["校园中轴", "941,1143 947,1157 958,1166"],
 ["卓远楼西侧", "1024,1143 1024,1219"],
 ["卓远楼前", "1081,1220 1081,1201"],
 ["教学区东路", "1152,1073 1152,1157 1152,1223 1160,1285"],
 ["修远楼前", "1213,1075 1213,1113"],
 ["致远楼前", "1215,1227 1215,1219"],
 ["东区步道", "1274,1291 1275,1217"],
 ["东区步道", "1275,1217 1290,1239 1324,1241"],
 ["学思楼西路", "1100,533 1100,570 1098,710 1095,771 1093,864 1093,928 1091,978 1083,1070"],
 ["学思楼北路", "1100,570 1216,574 1294,578 1371,570"],
 ["学思楼东路", "1296,541 1294,578 1293,710 1293,795 1291,872 1289,977 1282,1079"],
 ["学思楼南路", "1098,710 1130,711 1217,711 1293,710"],
 ["学思楼前", "1217,711 1217,704"],
 ["静思楼前", "1093,864 1186,869 1291,872"],
 ["静思楼东侧", "1293,795 1222,795"],
 ["创新设计中心前", "1091,978 1181,979 1289,977"],
 ["创新设计中心前", "1181,979 1181,960"],
 ["体育馆西路", "1289,977 1291,1016 1338,1012"]
]

export const edges=new Map()
export const closures=new Map()
export const edgeKey=(a,b)=>a<b?a+' '+b:b+' '+a
export function setClosures(rows){
 closures.clear()
 for(const row of rows)if(edges.has(row.segment))closures.set(row.segment,row)
}
const entrances=["883,326", "995,365", "1430,702", "1534,707", "1425,838", "1530,843", "1199,361", "1295,397", "1441,407", "1428,462", "1495,462", "1577,476", "1207,503", "974,492", "1081,1201", "825,1194", "676,1190", "1213,1113", "1215,1219", "1217,704", "1222,795", "1181,960", "969,930", "1364,1012", "525,491", "1455,1212", "498,596", "595,584", "554,655", "945,1400", "1307,1465", "1608,550", "172,506", "958,1166"]
export {entrances}
const graph=new Map()
const xy=k=>k.split(',').map(Number)
function connect(a,b,road){
 const [x,y]=xy(a),[u,v]=xy(b)
 if(!graph.has(a))graph.set(a,[])
 const key=edgeKey(a,b)
 const edge={a,b,key,road,meters:Math.hypot(u-x,v-y)*grid}
 if(!edges.has(key))edges.set(key,edge)
 graph.get(a).push(edge)
}
for(const [road,coords] of lines){
 const chain=coords.split(' ')
 for(let i=1;i<chain.length;i++){
   connect(chain[i-1],chain[i],road)
   connect(chain[i],chain[i-1],road)
 }
}
export const networkSize=graph.size
function directions(edges){
 const compass=['东','东南','南','西南','西','西北','北','东北']
 const out=[]
 for(const edge of edges){
   const last=out.at(-1)
   if(last?.road===edge.road){
     last.meters+=edge.meters;last.end=edge.b
   }else out.push({road:edge.road,meters:edge.meters,start:edge.a,end:edge.b})
 }
 return out.map(s=>{
   const [x,y]=xy(s.start),[u,v]=xy(s.end)
   const heading=compass[(Math.round(Math.atan2(v-y,u-x)*4/Math.PI)+8)%8]
   return {...s,heading}
 })
}
// Dijkstra on a small, undirected pedestrian graph, edge cost in metres.
export function plan(from,to,blocked=closures,skip=null,link=null){
 const point=id=>/^p\d\d$/.test(id)?entrances[Number(id.slice(1))]:null
 const a=link?.start??point(from),b=point(to)
 if((!graph.has(a)&&!link?.route.has(a))||!graph.has(b)||a===b)return null
 const dist=new Map([[a,0]]),prev=new Map(),open=new Set([a])
 while(open.size){
   let best=null
   for(const k of open)if(best===null||dist.get(k)<dist.get(best))best=k
   if(best===b)break
   open.delete(best)
   for(const edge of link?.route.get(best)??graph.get(best)){
     if(blocked.has(edge.key)||edge.key===skip)continue
     const cost=dist.get(best)+edge.meters
     if(cost>=(dist.get(edge.b)??Infinity))continue
     dist.set(edge.b,cost);prev.set(edge.b,edge);open.add(edge.b)
   }
 }
 if(!prev.has(b))return null
 const edges=[]
 for(let k=b;k!==a;k=prev.get(k).a)edges.unshift(prev.get(k))
 const meters=dist.get(b)
 const keys=edges.map(e=>e.key)
 // Stable in both directions so a bookmark can be reversed.
 let hash=2166136261
 for(const c of [...keys].sort().join('|'))hash=Math.imul(hash^c.charCodeAt(0),16777619)
 return {from,to,keys,via:(hash>>>0).toString(36),points:[xy(a),...edges.map(e=>xy(e.b))],meters,minutes:Math.max(1,Math.ceil(meters/75)),steps:directions(edges)}
}

// Each deviation excludes one undirected edge of the best route.
// Keep meaningful, bounded detours, not every permutation of a junction.
export function options(from,to){
 const best=plan(from,to)
 if(!best)return []
 const candidates=new Map()
 for(const key of best.keys){
  const other=plan(from,to,closures,key)
  if(other&&other.meters<=best.meters*1.65)candidates.set(other.via,other)
 }
 const selected=[best]
 for(const route of [...candidates.values()].sort((a,b)=>a.meters-b.meters)){
  if(selected.some(r=>{
   const common=route.keys.reduce((n,k)=>n+(r.keys.includes(k)?edges.get(k).meters:0),0)
   return common/Math.min(route.meters,r.meters)>.9
  }))continue
  selected.push(route)
  if(selected.length===3)break
 }
 return selected
}
export function choose(from,to,via){
 if(!via)return plan(from,to)
 const trips=options(from,to)
 return trips.find(r=>r.via===via)||trips[0]||null
}
export function affected(from,to){
 if(!closures.size)return []
 const normal=plan(from,to,new Set())
 return normal?normal.keys.filter(key=>closures.has(key)).map(key=>closures.get(key)):[]
}
export function tripParams(route){
 return new URLSearchParams({from:route.from,to:route.to,via:route.via})
}
