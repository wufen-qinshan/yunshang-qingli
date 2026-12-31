import fs from 'node:fs'
import vm from 'node:vm'
import assert from 'node:assert/strict'
const read=f=>fs.readFileSync(f,'utf8')
const data=JSON.parse(read('src/network.json'))
assert.equal(data.places.length,34)
assert.equal(Object.keys(data.routes).length,1122)
const script='const PLACES='+JSON.stringify(data.places)+',ROADS='+JSON.stringify(data.roads)+';\n'+read('src/client.js')
new vm.Script(script)
const home=read('src/home.html').replace('MAP_IMAGE',fs.readFileSync('src/base.webp').toString('base64')).replace('/*CLIENT*/',()=>script)
const source='const PLACES='+JSON.stringify(data.places)+',ROUTES='+JSON.stringify(data.routes)+',HOME='+JSON.stringify(home)+';\n'+read('src/service.js')
fs.mkdirSync('dist/.openai',{recursive:true})
fs.mkdirSync('dist/server',{recursive:true})
fs.mkdirSync('worker',{recursive:true})
fs.writeFileSync('worker/index.js',source)
fs.writeFileSync('dist/server/index.js',source)
if(fs.existsSync('.openai/hosting.json'))fs.copyFileSync('.openai/hosting.json','dist/.openai/hosting.json')
console.log('Bundled V300',source.length)
