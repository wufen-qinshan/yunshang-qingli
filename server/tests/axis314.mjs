import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {promenadePath} from '../../promenade314.js'
import {saplings314} from '../../axis314.js'
import {forecourt313} from '../../arrival313.js'
import {canWalk,unit,elevation} from '../../terrain.js'
import {sample as roadSample,spans} from '../../circuit49.js'
import {crossings64} from '../../street64.js'
import {Scene} from '../../vendor/three.module.js'

// The replay must progress on a software renderer even below two fps.
let visibilityChanged
globalThis.document = {
 hidden:false, documentElement:{dataset:{}},
 addEventListener(name,fn){if(name==='visibilitychange')visibilityChanged=fn}
}
const {walkTime}=await import('../../pace300.js')
assert.equal(walkTime(16),.016)
assert.equal(walkTime(3000),0)
assert.equal(walkTime(1000),.25)
assert.equal(walkTime(2500),.25)
document.hidden=true
visibilityChanged()
assert.equal(walkTime(1200),0)
document.hidden=false
visibilityChanged()
assert.equal(walkTime(15000),0)
assert.equal(walkTime(33),.033)
delete globalThis.document

const terrain=JSON.parse(readFileSync(new URL('../../terrain.json',import.meta.url),'utf8'))
for(const [x,y] of saplings314)terrain.ellipses.push([x,y,.39,.39])
forecourt313(new Scene(),terrain)
const {path,meters,stops,sample}=promenadePath()
assert.equal(stops.length,6)
assert.equal(stops[0].at,0)
assert.ok(meters>440&&meters<450)
assert.ok(stops.every(({at},i)=>at<meters&&(!i||at>stops[i-1].at)))
assert.equal(crossings64(0,spans[0])[2],278)
const crossing=roadSample(0,crossings64(0,spans[0],true)[2])
const center=crossing.at()
const tangent=crossing.at(0,0,1).sub(center)
const flag=sample(stops.find(s=>s.id==='flag').at)
assert.ok(Math.abs(Math.atan2(951-flag.x,flag.y-1257)-flag.yaw)<.15)
let prev=sample(0),turn=0
const count=Math.ceil(meters/.1)
for(let n=1;n<=count;n++){
 const d=n*meters/count,p=sample(d)
 assert.ok(Object.values(p).every(Number.isFinite))
 assert.ok(canWalk(terrain,p.x,p.y),'Collision at '+d)
 assert.ok(Math.hypot(p.x-prev.x,p.y-prev.y)*unit<.101)
 assert.ok(p.y<=prev.y)
 if(Math.abs(p.y-1278)<9.6){
  const along=((p.x-825)*unit-center.x)*tangent.x+((p.y-760.5)*unit-center.z)*tangent.z
  assert.ok(Math.abs(along)<1.1,'off crossing at '+d)
 }
 turn=Math.max(turn,Math.abs(p.yaw-prev.yaw)*180/Math.PI*3.55*count/meters)
 prev=p
}
assert.ok(turn<50)
assert.ok(elevation(...path(meters))>2)
console.log('PASS', {meters,count,turn,door:path(meters)})
