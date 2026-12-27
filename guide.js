// The same local lookup powers both the home page and the 3D map.
export const aliases={
 p00:['昆仑'],p01:['祁连'],p02:['唐古','唐古宿舍'],p03:['西海','西海宿舍'],p04:['三江'],p05:['河湟'],
 p29:['南门','大门','学校正门'],p22:['图书馆','借书','学术中心','智慧中心'],p12:['学生食堂','教工餐厅','生活超市','吃饭','干饭','食堂','餐厅','超市'],p23:['篮球馆','打篮球','体育馆','运动中心'],
 p24:['西操场','西田径场'],p25:['东操场','东田径场'],p27:['医院','医务室'],
 p13:['活动中心'],p21:['设计中心'],p33:['中心广场','圆广场']
}
function normalize(text){
 return text.trim().replace(/[？?，,。！!\s]/g,'').replace(/^(我想知道|请问|请带我|我要|我想|我在|我从|带我|请|去|找|从)+/,'').replace(/(怎么走|怎么去|在哪儿|在哪里|在哪|的路线|有多远|多远|要多久|走多久|需要多久|怎么到达|怎么去的|吗|呢)+$/,'')
}
export function matches(places,query){
 const q=normalize(query)
 if(!q)return places
 const ranked=places.map(p=>{
   const words=[p.name,...(p.aliases||[]),...(aliases[p.id]||[])]
   let rank=words.includes(q)?0:words.some(w=>w.includes(q))?1:p.cat.includes(q)?2:3
   return {p,rank}
 }).filter(i=>i.rank<3).sort((a,b)=>a.rank-b.rank)
 return ranked.map(i=>i.p)
}
export function parseWalk(places,query){
 const q=normalize(query)
 const parts=q.split(/怎么到|怎么去|走到|去往|前往|到|去|→|->|至/)
 if(parts.length!==2||!parts[0]||!parts[1])return null
 const pick=part=>{
   const possible=matches(places,part)
   return possible.find(p=>p.name===part||p.aliases?.includes(part)||aliases[p.id]?.includes(part))||(possible.length===1?possible[0]:null)
 }
 const a=pick(parts[0]),b=pick(parts[1])
 return a&&b&&a!==b?{from:a,to:b}:null
}
export function routeUrl(a,b){
 return 'map.html?'+new URLSearchParams({from:a,to:b})
}

// Rank the four known campus entrances by network distance, not line of sight.
export function nearestGates(places,query,plan){
 const text=query.replace(/[\s？?，,]/g,'')
 if(!/(哪个门|哪个校门|哪座门|最近的门|最近的校门|哪个大门|哪个入口|最近校门)/.test(text))return []
 const targets=[]
 for(const p of places){
   if(p.cat==='校门')continue
   for(const word of [p.name,...(p.aliases||[]),...(aliases[p.id]||[])]){
     if(text.includes(word))targets.push({p,size:word.length})
   }
 }
 targets.sort((a,b)=>b.size-a.size)
 if(!targets.length)return []
 const to=targets[0].p
 return places.filter(p=>['p29','p30','p31','p32'].includes(p.id)&&p.id!==to.id)
   .map(from=>({from,to,trip:plan(from.id,to.id)})).sort((a,b)=>(a.trip?.meters??Infinity)-(b.trip?.meters??Infinity))
}


