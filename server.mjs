import {createServer} from 'node:http'
import {fork} from 'node:child_process'
import {readFile} from 'node:fs/promises'
import {valid} from './network.mjs'
const host='127.0.0.1:8092'
const files={'/':'index.html','/index.html':'index.html','/app.mjs':'app.mjs','/crypto.mjs':'crypto.mjs','/style.css':'style.css','/shield.svg':'shield.svg'}
let busy=false
createServer(async(req,res)=>{
 const end=(code,body='',type='text/plain')=>{
  res.writeHead(code,{'Content-Type':type,'Cache-Control':'no-store','Referrer-Policy':'no-referrer'})
  res.end(body)
 }
 if(req.headers.host!==host)return end(403)
 if(req.method==='GET'&&Object.hasOwn(files,req.url)){
  const file=files[req.url]
  return end(200,await readFile(new URL(file,import.meta.url)),{html:'text/html',css:'text/css',svg:'image/svg+xml',mjs:'text/javascript'}[file.split('.')[1]])
 }
 if(req.method!=='POST'||req.url!=='/verify')return end(404)
 if(req.headers.origin!=='http://'+host||req.headers['content-type']!=='text/plain')return end(403)
 if(req.headers['content-length']!=='66')return end(400)
 let hash=''
 for await(const chunk of req) hash+=chunk
 if(!valid(hash))return end(400)
 if(busy)return end(429)
 busy=true
 const child=fork(new URL('lookup.mjs',import.meta.url),[hash],{silent:true,timeout:150000})
 child.stdout.resume();child.stderr.resume()
 child.once('message',data=>end(200,JSON.stringify(data),'application/json'))
 child.once('close',()=>{busy=false;if(!res.writableEnded)end(503)})
 res.on('close',()=>{if(!res.writableEnded)child.kill()})
}).listen(8092,'127.0.0.1')
