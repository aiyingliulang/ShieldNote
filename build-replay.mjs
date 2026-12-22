import {readFileSync,writeFileSync} from 'node:fs'
const read=p=>readFileSync(p,'utf8')
const rpc=read('network.mjs').split('export const rpc=')[1].split('export async function mixed')[0]
const code=(read('crypto.mjs')+'\nconst rpc='+rpc).replaceAll('export ','')
const html=read('replay.html.in').replace('/*shield*/',()=>read('shield.svg'))
 .replace('/*logic*/',()=>code).replace('/*record*/',()=>read('evidence.json').replaceAll('<','\\u003c'))
writeFileSync('judge/index.html',html)
