import fs from 'node:fs'
import vm from 'node:vm'
import path from 'node:path'
const root=process.argv[2]||'../..'
const read=n=>fs.readFileSync(path.join(root,n),'utf8')
const ctx={window:{}}
vm.runInNewContext(read('shared69.js'),ctx)
const {core}=ctx.window.Qingli69
const places=core.campus.places.map(({id,name,x,y})=>({id,name,x,y}))
const roads=JSON.parse(read('roads77.json')),routes={}
for(const a of places)for(const b of places)if(a.id!==b.id){
 const {meters,minutes,shape,steps}=core.route(a.id,b.id)
 routes[a.id+'-'+b.id]={meters,minutes,shape,steps:steps.map(({road,heading,meters})=>({road,heading,meters}))}
}
fs.writeFileSync('src/network.json',JSON.stringify({places,roads,routes}))

fs.copyFileSync(path.join(root,'gis76-basemap.webp'),'src/base.webp')
