import test from 'node:test'
import assert from 'node:assert/strict'
import {pack, unpack, expired, seal, unseal, newKey} from './crypto.mjs'

test('Unicode and policy survive a fragment round trip', async () => {
  const text='秘密 🔐\n# & <script>'
  const start=Date.now()
  const url=new URL('https://example.invalid/#'+await pack(text,60000,true))
  const note=await unpack(url.hash.slice(1))
  assert.equal(note.text,text)
  assert.equal(note.burn,true)
  assert.ok(note.expires>=start+60000 && !expired(note))
  assert.ok(!url.search)
})
test('fresh key and IV per link, including repeated text', async () => {
  const a=(await pack('same',0,false)).split('.')
  const b=(await pack('same',0,false)).split('.')
  assert.notEqual(a[1],b[1])
  assert.notEqual(a[3],b[3])
  assert.equal(Buffer.from(a[1],'base64url').length,12)
  assert.equal(Buffer.from(a[3],'base64url').length,32)
})
test('reject changes to IV, ciphertext, key and format',async()=>{
  const token=await pack('sample',0,false)
  for(const index of [0,1,2,3]){
    const parts=token.split('.')
    parts[index]=(parts[index][0]==='A'?'B':'A')+parts[index].slice(1)
    await assert.rejects(unpack(parts.join('.')))
  }
  await assert.rejects(unpack(token+'.extra'))
})
test('expiry boundary and unlimited lifetime',async()=>{
  assert.ok(expired({expires:Date.now()}))
  assert.ok(!expired(await unpack(await pack('sample',0,false))))
})
test('vault wraps links with a non-exportable key',async()=>{
  const key=await newKey()
  assert.equal(key.extractable,false)
  const value=await seal('private link',key)
  assert.equal(await unseal(value,key),'private link')
  await assert.rejects(unseal(value,await newKey()))
})
