import assert from 'node:assert/strict'
import {sample311,track311,markers311,stops311} from '../../path311.js'
import {readFileSync} from 'node:fs'

const places=JSON.parse(readFileSync(new URL('../../places.json',import.meta.url),'utf8'))
assert.equal(stops311.length,markers311.length)
for(const [i,id] of stops311.entries()){
 assert.ok(places.some(p=>p.id===id))
 assert.equal(Math.min(4,Math.floor(markers311[i]/6)),i)
}
for(const [t,...pose] of track311)assert.ok(sample311(t,[]).every((x,i)=>Math.abs(x-pose[i])<1e-9))
const heading=a=>a.slice(3).map((x,i)=>x-a[i])
let peakTurn=0,peakSpeed=0,previous=sample311(0,[])
for(let f=1;f<=1800;f++){
 const pose=sample311(f/60,[])
 assert.ok(pose.every(Number.isFinite)&&pose[1]>=3)
 const dir=heading(pose),last=heading(previous)
 const cosine=dir.reduce((s,x,i)=>s+x*last[i],0)/(Math.hypot(...dir)*Math.hypot(...last))
 peakTurn=Math.max(peakTurn,Math.acos(Math.min(1,cosine))*180/Math.PI*60)
 peakSpeed=Math.max(peakSpeed,60*Math.hypot(...pose.slice(0,3).map((x,i)=>x-previous[i])))
 assert.ok(Math.hypot(...dir)>40)
 previous=pose
}
assert.ok(peakTurn<60&&peakSpeed<250)
console.log('PASS 1800 camera intervals', {peakTurn,peakSpeed})
