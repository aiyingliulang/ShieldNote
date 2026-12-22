import test from 'node:test'
import assert from 'node:assert/strict'
import {verify,mixed,sample} from './network.mjs'
import {pack,unpack} from './crypto.mjs'
import evidence from './evidence.json' with {type:'json'}
test('encrypted attachment round trip',async()=>{
 const token=await pack('private',0,false,sample)
 assert(!token.includes(sample))
 assert.equal((await unpack(token)).tx,sample)
 await assert.rejects(pack('private',0,true,'bad'))
})
test('no setup on malformed hash, no direct fallback on outage',async()=>{
 let calls=0
 const offline=async()=>{calls++;throw Error('offline')}
 await assert.rejects(mixed('bad',[],offline),/Invalid hash/)
 await assert.rejects(mixed(sample,[],offline),/offline/)
 assert.equal(calls,1)
})
function replay(edit=()=>{}){
 const data=structuredClone(evidence.nym.trace)
 edit(data)
 return async(url,{body})=>{
  assert.equal(url,'https://bsc-testnet-rpc.publicnode.com/')
  const {method,id,params}=JSON.parse(body)
  const entry=data.shift()
  assert.equal(method,['eth_chainId','eth_getTransactionByHash','eth_getTransactionReceipt','eth_blockNumber'][id-1])
  assert.equal(method,entry.method)
  assert.deepEqual(params,[2,3].includes(id)?[sample]:[])
  return Response.json({jsonrpc:'2.0',id,result:entry.result})
 }
}
test('replay observed RPC sequence',async()=>assert.deepEqual(await verify(sample,replay()),evidence.nym.data))
test('wrong network and inconsistent receipt refused',async()=>{
 await assert.rejects(verify(sample,replay(d=>d[0].result='0x38')),/Wrong chain/)
 await assert.rejects(verify(sample,replay(d=>d[2].result.blockHash=sample)),/Inconsistent/)
})
test('reject a non-testnet chain before sending the hash',async()=>{
 const requests=[]
 await assert.rejects(verify(sample,async(_,opts)=>{
  const request=JSON.parse(opts.body)
  requests.push(request)
  return Response.json({jsonrpc:'2.0',id:request.id,result:'0x38'})
 }),/Wrong chain/)
 assert.deepEqual(requests,[{jsonrpc:'2.0',id:1,method:'eth_chainId',params:[]}])
})
