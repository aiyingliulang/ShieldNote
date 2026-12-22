import {createMixFetch} from '@nymproject/mix-fetch'
export const rpc='https://bsc-testnet-rpc.publicnode.com/'
export const sample='0xc1c7d49278863a4eabfb49262cae8bd881e8dca6d1685453003491028407554c'
export const valid=h=>typeof h==='string' && /^0x[0-9a-fA-F]{64}$/.test(h)
export async function verify(hash,send,trace=[]){
 if(!valid(hash)) throw Error('Invalid hash')
 hash=hash.toLowerCase()
 let id=0
 async function call(method,params=[]){
  const request={jsonrpc:'2.0',id:++id,method,params}
  const start=Date.now()
  const r=await send(rpc,{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify(request),redirect:'error',signal:AbortSignal.timeout(60000)})
  if(!r.ok)throw Error(method+' HTTP '+r.status)
  const {result,id:reply,jsonrpc}=await r.json()
  if(reply!==request.id||jsonrpc!=='2.0'||result==null)throw Error(method+' unavailable')
  trace.push({method,ms:Date.now()-start,result:typeof result==='string'?result:Object.fromEntries(['hash','transactionHash','blockHash','blockNumber','status','from','to','value'].filter(k=>k in result).map(k=>[k,result[k]]))})
  return result
 }
 if(await call('eth_chainId')!=='0x61')throw Error('Wrong chain')
 const tx=await call('eth_getTransactionByHash',[hash])
 const receipt=await call('eth_getTransactionReceipt',[hash])
 const head=await call('eth_blockNumber')
 if(tx.hash!==hash||receipt.transactionHash!==hash||!valid(tx.blockHash)||tx.blockHash!==receipt.blockHash||tx.blockNumber!==receipt.blockNumber||!['0x0','0x1'].includes(receipt.status)||![head,tx.blockNumber,tx.value].every(v=>/^0x[0-9a-f]+$/i.test(v))||BigInt(head)<BigInt(tx.blockNumber))throw Error('Inconsistent RPC data')
 return {chain:97,hash,from:tx.from,to:tx.to??'Contract creation',wei:BigInt(tx.value).toString(),status:receipt.status==='0x1'?'Success':'Reverted',block:Number(tx.blockNumber),confirmations:Number(BigInt(head)-BigInt(tx.blockNumber)+1n)}
}
export async function mixed(hash,trace=[],setup=createMixFetch){
 if(!valid(hash))throw Error('Invalid hash')
 return verify(hash,await setup(),trace)
}
