import {createMixFetch} from '@nymproject/mix-fetch'
import {verify,sample,rpc} from './network.mjs'
import {writeFileSync} from 'node:fs'
import {isIP} from 'node:net'
const report={utc:new Date().toISOString(),rpc,sample}
let direct
for(const route of ['direct','nym']){
 const trial=report[route]={trace:[]},start=Date.now()
 try{
  const send=route==='direct'?fetch:await createMixFetch()
  trial.setupMs=Date.now()-start
  trial.data=await verify(sample,send,trial.trace)
  const ip=(await (await send('https://api.ipify.org/',{signal:AbortSignal.timeout(45000)})).text()).trim()
  if(!isIP(ip))throw Error('No echo')
  if(route==='direct')direct=ip
  else if(direct)report.differentExit=direct!==ip
  trial.echo=true
 }catch(e){trial.error=e.message.slice(0,300)}
 writeFileSync(process.argv[2]||'evidence.json',JSON.stringify(report,null,2)+'\n')
}
process.exit(report.nym.data?0:1)
