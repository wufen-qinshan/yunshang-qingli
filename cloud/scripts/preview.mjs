import http from 'node:http'
import worker from '../dist/server/index.js'
import {sandbox} from './db-local.mjs'
const DB=sandbox(),host='127.0.0.1:18763'
http.createServer(async(req,res)=>{
 if(req.headers.host!==host){res.writeHead(403);res.end();return}
 const h=new Headers(req.headers);h.delete('oai-authenticated-user-id')
 const data=[]
 for await(const b of req)data.push(b)
 const result=await worker.fetch(new Request('http://'+host+req.url,{method:req.method,headers:h,body:data.length?Buffer.concat(data):undefined}),{DB})
 res.writeHead(result.status,Object.fromEntries(result.headers));res.end(Buffer.from(await result.arrayBuffer()))
}).listen(18763,'127.0.0.1',()=>console.log('http://'+host+'/'))
