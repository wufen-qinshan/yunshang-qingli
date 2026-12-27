import {aliases} from './guide.js'
const live=/实时|现在.*(?:开门|开放|营业|人数|座位|价格)|今天.*(?:课表|开放|营业)|电话|宿舍分配|学费|收费|校车时刻/
const route=/路线|导航|怎么(?:走|去)|带我去|前往|^去|从.+到|距离|多远|最近/
const near=/最近|附近|周围/
const grams=s=>{const a=Array.from(s.toLowerCase().replace(/[^\p{L}\p{N}]/gu,''));return a.length===1?a:a.slice(1).map((b,i)=>a[i]+b)}
const words=r=>[r.title,...r.tags,...(aliases[r.id]||[])]
const ref=r=>({id:r.id,title:r.title,href:r.href,source:r.source})
export function answerLocal(records,q,current){
 const terms=new Set(grams(q)),rank=records.map(r=>{const ts=new Set(grams([r.title,r.text,...words(r)].join(' ')));return [r,words(r).filter(w=>w.length>=2&&q.includes(w)).length*6+[...terms].filter(w=>ts.has(w)).length]}).filter(([,v])=>v>=2).sort((a,b)=>b[1]-a[1])
 const hits=records.filter(r=>r.id.startsWith('p')&&words(r).filter(w=>w.length>=2).some(w=>q.includes(w))).sort((a,b)=>Math.min(...words(a).filter(w=>q.includes(w)&&w.length>=2).map(w=>q.indexOf(w)))-Math.min(...words(b).filter(w=>q.includes(w)&&w.length>=2).map(w=>q.indexOf(w))))
 if(live.test(q)){const r=records.find(r=>r.id==='safety');return {intent:'unknown_live',answer:'知识库没有可信实时校园数据，请参考学校通知。',citations:[ref(r)],tools:['knowledge.search','boundary.check']}}
 if(route.test(q)){
  if(near.test(q)){const rows=hits.length?hits:rank.map(([r])=>r).filter(r=>r.id.startsWith('p')).slice(0,6);return {intent:'nearby',answer:'按校园步道计算候选设施距离。',citations:rows.slice(0,3).map(ref),tools:['knowledge.search','route.rank'],action:{kind:'nearby',from:current,candidates:rows.map(r=>r.id)}}}
  if(hits.length)return {intent:'route',answer:'已识别地点，调用校园步道图计算路线。',citations:hits.map(ref),tools:['place.resolve','route.plan'],action:{kind:'route',from:hits.length>1?hits[0].id:current,to:hits.at(-1).id,stops:hits.map(r=>r.id)}}
 }
 const top=rank[0]?.[0]
 return top?{intent:'knowledge',answer:top.title+'：'+top.text,citations:[ref(top)],tools:['knowledge.search']}:{intent:'unknown',answer:'知识库中没有足够依据，请换成校园地点、导航、任务或玩法问题。',citations:[],tools:['knowledge.search']}
}
