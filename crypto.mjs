const encode = bytes => btoa(String.fromCharCode(...new Uint8Array(bytes))).replaceAll('+','-').replaceAll('/','_').replace(/=+$/,'')
function decode(str) {
  if (!/^[A-Za-z0-9_-]+$/.test(str)) throw Error('Invalid encoding')
  const bytes = Uint8Array.from(atob(str.replaceAll('-','+').replaceAll('_','/')), c=>c.charCodeAt(0))
  if (encode(bytes)!==str) throw Error('Invalid encoding')
  return bytes
}
export const newKey = (extractable=false) => crypto.subtle.generateKey({name:'AES-GCM',length:256},extractable,['encrypt','decrypt'])
export async function seal(text,key) {
  const iv=crypto.getRandomValues(new Uint8Array(12))
  const data=await crypto.subtle.encrypt({name:'AES-GCM',iv},key,new TextEncoder().encode(text))
  return encode(iv)+'.'+encode(data)
}
export async function unseal(value,key) {
  const [iv,data]=value.split('.')
  return new TextDecoder().decode(await crypto.subtle.decrypt({name:'AES-GCM',iv:decode(iv)},key,decode(data)))
}
export async function pack(text,ttl,burn,tx='') {
  if(tx&&!/^0x[0-9a-f]{64}$/i.test(tx))throw Error('Invalid hash')
  const key=await newKey(true)
  const data=await seal(JSON.stringify({text,tx,expires:ttl?Date.now()+ttl:0,burn}),key)
  return 'v1.'+data+'.'+encode(await crypto.subtle.exportKey('raw',key))
}
export async function unpack(token) {
  const [version,iv,data,raw,...rest]=token.split('.')
  if(token.length>14000 || version!=='v1'||rest.length||raw?.length!==43||iv.length!==16) throw Error('Invalid link')
  const key=await crypto.subtle.importKey('raw',decode(raw),'AES-GCM',false,['decrypt'])
  const note=JSON.parse(await unseal(iv+'.'+data,key))
  if(typeof note.text!=='string'||typeof note.burn!=='boolean'||!Number.isSafeInteger(note.expires)) throw Error('Invalid note')
  if(note.tx!==undefined && (typeof note.tx!=='string'||(note.tx&&!/^0x[0-9a-f]{64}$/i.test(note.tx))))throw Error('Invalid hash')
  return {...note,id:encode(await crypto.subtle.digest('SHA-256',decode(data)))}
}
export const expired = note => !!note.expires && Date.now()>=note.expires
