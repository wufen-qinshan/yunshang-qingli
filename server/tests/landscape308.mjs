// Run from the public checkout with Node, without a network connection.
import assert from 'node:assert/strict'
import {planBeds} from '../../verge308.js'
import {planted,lamps63} from '../../tree-anchors.js'
import {clear} from '../../clearance63.js'
import {unit} from '../../terrain.js'
import {yieldToWalker} from '../../mobility.js'

const {plants,bedsides}=planBeds()
assert.deepEqual(planBeds(),{plants,bedsides})
assert.ok(bedsides.length>=30)
assert.ok(plants.length>4000)
for(const p of plants){
 assert.ok(clear(p.x,p.y,.85),'flower in road buffer')
 assert.ok(p.h>.1 && p.h<.8 && [0,1,2].includes(p.kind))
}
for(const b of bedsides){
 for(const [x,y] of [...planted,...lamps63]){
  const side=Math.abs((x-b.x)*b.dy-(y-b.y)*b.dx)
  const along=Math.abs((x-b.x)*b.dx+(y-b.y)*b.dy)
  assert.ok(side>=1.12||along>=b.len*.5+.25,'border overlaps tree or lamp')
 }
 for(let i=0;i<=b.len*2;i++){
  const d=(i-b.len)/2
  assert.ok(clear(b.x+d*b.dx,b.y+d*b.dy,.74),'border in road')
 }
}
// Bound the population for any camera position. Round to the closest 4-unit
// grid node and include the diagonal rounding error in the search radius.
const cells=new Map()
for(const {x,y} of plants){
 for(let i=Math.ceil((x-57)/4);i<=(x+57)/4;i++)for(let j=Math.ceil((y-57)/4);j<=(y+57)/4;j++){
  if((x-4*i)**2+(y-4*j)**2>57**2)continue
  const id=i*1024+j
  cells.set(id,(cells.get(id)||0)+1)
 }
}
const bound=Math.max(...cells.values())
assert.ok(bound<=1024,bound)
console.log('PASS landscape',{plants:plants.length,sections:bedsides.length,bound})

// A head-on encounter, an off-centre pass and an adjacent route at three tick rates.
for(const hz of [12,30,60])for(const mode of [0,1])for(const x of [0,-.28,.31,2.1]){
 const a={mode,speed:mode?4.15:1.32}
 let nearest=Infinity,last=0
 for(let j=0;j<14/a.speed*hz;j++){
  const p={x:0,y:(a.speed*j/hz-7)/unit,heading:0}
  yieldToWalker(a,p,x/unit,0,1/hz)
  nearest=Math.min(nearest,Math.hypot(p.x*unit-x,p.y*unit))
  assert.ok(Math.abs(p.x-last)*unit<=2.57/hz)
  assert.ok(Number.isFinite(p.heading))
  if(x===2.1)assert.equal(p.x,0)
  last=p.x
 }
 assert.ok(nearest>.79,JSON.stringify({mode,hz,x,nearest}))
 assert.ok(Math.abs(last)<.012)
}
console.log('PASS pedestrian and bicycle passing')
