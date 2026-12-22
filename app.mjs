import {pack,unpack,newKey,seal,unseal,expired} from './crypto.mjs'
const $=id=>document.getElementById(id)
const icons={
 edit:'M12 4H5Q3 4 3 6V19Q3 21 5 21H18Q20 21 20 19V12M10 14l1-4 9-9 3 3-9 9Z',
 vault:'M3 4h18v17H3ZM7 8v9M18 12a3 3 0 1 1-6 0 3 3 0 1 1 6 0',
 note:'M5 2h10l5 5v15H5ZM14 2v6h6M9 12h7M9 16h5',
 spark:'M10 4Q11 13 19 13Q11 14 10 22Q9 14 1 13Q9 12 10 4ZM19 1v7m-3.5-3.5h7',
 clock:'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M12 6v6l4 2',
 fire:'M12 2Q13 7 8 11L6 8Q0 20 12 22Q25 20 17 7L16 11Q16 6 12 2Z',
 lock:'M5 10h14v11H5ZM8 10V7a4 4 0 0 1 8 0v3M12 15v2',
 arrow:'M3 12h17m-7-7 7 7-7 7',
 info:'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M12 11v6M12 7v.5',
 shield:'M12 2l9 4v6q0 6-9 10-9-4-9-10V6ZM8 12l3 3 5-6'
}
for(const i of document.querySelectorAll('[data-i]')) i.innerHTML='<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="'+icons[i.dataset.i]+'"/></svg>'
const message=$('message'),expiry=$('expiry'),burn=$('burn')
function score(){
 const timed=+expiry.value>0
 $('points').textContent=75+10*timed+15*burn.checked
 $('state').textContent=burn.checked?'On':'Off'
 $('burntext').textContent=burn.checked?'One reveal per browser':'Disabled'
 $('duration').textContent=timed?'Expires in '+expiry.selectedOptions[0].text:'No time limit'
 $('timecheck').classList.toggle('off',!timed)
 $('burncheck').classList.toggle('off',!burn.checked)
}
burn.onchange=expiry.onchange=score
message.oninput=()=>{
 $('count').textContent=message.value.length.toLocaleString('en-US')+' / 2,000'
 say('')
}
$('sample').onclick=()=>{
 if(message.value && !confirm('Replace your draft with a sample?')) return
 $('tx').value='0xc1c7d49278863a4eabfb49262cae8bd881e8dca6d1685453003491028407554c'
 message.value='Meet me at the rooftop garden at 6 PM. Bring the blue notebook. 🔒'
 message.oninput()
 message.focus()
}
$('model').onclick=()=>document.querySelector('dialog').showModal()
const say=text=>$('feedback').textContent=text
const title=$('heading').textContent,subtitle=$('subtitle').textContent
let timer,view=0
function show(page,heading,sub){
 view++
 clearCheck()
 clearInterval(timer)
 $('plain').textContent=$('link').value=''
 $('plain').hidden=true
 $('reveal').onclick=null
 say('')
 for(const id of ['editor','reader','result','list']) $(id).hidden=id!==page
 $('heading').textContent=heading
 $('subtitle').textContent=sub
 $('compose').classList.toggle('active',page==='editor'||page==='result')
 $('vault').classList.toggle('active',page==='list')
 document.querySelector('aside').hidden=page==='reader'||page==='list'
 document.querySelector('.grid').classList.toggle('wide',page==='reader'||page==='list')
}
$('compose').onclick=()=>show('editor',title,subtitle)
for(const b of document.querySelectorAll('.back')) b.onclick=$('compose').onclick
$('create').onclick=async()=>{
 if(!message.value.trim()){message.focus();return say('Write a note first.')}
 const current=view
 try{
  const tx=$('tx').value.trim()
  if(tx&&!/^0x[0-9a-f]{64}$/i.test(tx))return say('Enter a 0x hash with 64 hex digits.')
  const token=await pack(message.value,+expiry.value,burn.checked,tx)
  if(current!==view)return
  show('result','Your link is ready','The note and its key are in the link. No upload was needed.')
  $('link').value=location.href.split('#')[0]+'#'+token
  $('tx').value=message.value=''
  message.oninput()
  $('save').disabled=false
 }catch{say('Encryption failed. Use HTTPS or localhost in a modern browser.')}
}
$('copy').onclick=async()=>{
 try{await navigator.clipboard.writeText($('link').value);say('Link copied.')}
 catch{$('link').select();say('Copy the selected link manually.')}
}

// Store only wrapped links and a non-exportable device key in IndexedDB.
const database=new Promise((resolve,reject)=>{
 const req=indexedDB.open('shieldnote',1)
 req.onupgradeneeded=()=>req.result.createObjectStore('local')
 req.onerror=()=>reject(req.error)
 req.onsuccess=()=>resolve(req.result)
})
async function db(method,...args){
 const conn=await database
 return new Promise((resolve,reject)=>{
  const tx=conn.transaction('local','readwrite')
  const req=tx.objectStore('local')[method](...args)
  tx.oncomplete=()=>resolve(req.result)
  tx.onabort=()=>reject(tx.error)
 })
}
async function keys(){
 const ids=(await db('getAllKeys')).filter(id=>id.startsWith('link-')).reverse()
 $('num').textContent=ids.length
 return ids
}
keys().catch(()=>$('num').textContent='–')
$('save').onclick=async()=>{
 const link=$('link').value
 $('save').disabled=true
 try{
  if(!await db('get','key')){
   try{await db('add',await newKey(),'key')}catch(e){if(e.name!=='ConstraintError')throw e}
  }
  await db('add',await seal(link,await db('get','key')),'link-'+Date.now())
  await keys()
  say('Saved in this browser.')
 }catch{say('Unable to save. Check browser storage permissions.');$('save').disabled=false}
}
$('vault').onclick=async()=>{
 show('list','Local vault','Encrypted links on this browser profile. Anyone using this profile can open them.')
 const list=$('list')
 list.replaceChildren()
 try{
  const ids=await keys()
  if(!ids.length)list.textContent='Your vault is empty. Create a link and save it here.'
  for(const id of ids){
   const row=document.createElement('div'),label=document.createElement('span')
   row.className='row'
   label.textContent=new Date(+id.slice(5)).toLocaleString('en-US')
   row.append(label)
   for(const action of ['Open','Delete']){
    const button=document.createElement('button')
    button.textContent=action
    button.className='soft'
    button.onclick=async()=>{
     try{
      if(action==='Delete'){
       if(confirm('Remove this link from your vault? Shared copies will still work.')){
        await db('delete',id)
        $('vault').click()
       }
      }else{
       const url=await unseal(await db('get',id),await db('get','key'))
       read(url.split('#')[1])
      }
     }catch{say('Vault entry unavailable.')}
    }
    row.append(button)
   }
   list.append(row)
  }
 }catch{list.textContent='Vault unavailable. Check site storage permissions.'}
}
async function read(token){
 show('reader','Private note','Decryption happens in this browser.')
 const current=view,button=$('reveal')
 button.hidden=true
 $('details').textContent='Checking link…'
 function close(reason){
  clearCheck()
  clearInterval(timer)
  $('details').textContent=reason
  button.hidden=$('plain').hidden=true
  button.onclick=null
  $('plain').textContent=''
 }
 try{
  const note=await unpack(token)
  if(current!==view)return
  if(expired(note))return close('This note has expired.')
  const marker='burn-'+note.id
  if(note.burn){
   try{
    const used=await db('get',marker)
    if(current!==view)return
    if(used)return close('Already read in this browser.')
   }catch{return close('Burn simulation requires browser storage.')}
  }
  $('details').textContent=(note.expires?'Expires '+new Date(note.expires).toLocaleString('en-US')+'. ':'No expiry. ')+(note.burn?'One reveal in this browser. Other browsers can still open the link.':'You can reopen this link.')
  button.hidden=button.disabled=false
  if(note.expires)timer=setInterval(()=>{if(expired(note))close('This note has expired.')},500)
  button.onclick=async()=>{
   button.disabled=true
   if(note.burn){
    try{await db('add',true,marker)}
    catch(e){if(current===view)close(e.name==='ConstraintError'?'Already read in this browser.':'Storage unavailable.');return}
   }
   if(current!==view)return
   if(expired(note))return close('This note has expired.')
   button.hidden=true
   $('plain').textContent=note.text
   $('plain').hidden=false
   if(note.tx)offerCheck(note.tx)
  }
 }catch{if(current===view)close('Invalid or damaged link. Ask for the complete link.')}
}
function incoming(){
 const token=location.hash.slice(1)
 if(token){
  history.replaceState(null,'',location.pathname+location.search)
  read(token)
 }
}
window.onhashchange=incoming
window.onpageshow=()=>{score();message.oninput()}
incoming()
function clearCheck(){
 $('check').hidden=true
 $('verify').onclick=null
 $('receipt').textContent=$('hash').textContent=''
}
function offerCheck(hash){
 $('check').hidden=false
 $('hash').textContent=hash
 const button=$('verify')
 button.disabled=false
 button.onclick=async function check(){
  button.disabled=true
  $('receipt').textContent='Connecting through Nym… Allow up to 150 seconds.'
  try{
   const r=await fetch('/verify',{method:'POST',headers:{'Content-Type':'text/plain'},body:hash,redirect:'error',credentials:'omit'})
   if(!r.ok)throw Error()
   const data=await r.json()
   if(button.onclick===check)$('receipt').textContent=Object.entries(data).map(([k,v])=>k+' · '+v).join('\n')
  }catch{
   if(button.onclick===check)$('receipt').textContent='Verification unavailable. Check the local bridge or retry. No direct fallback.'
  }finally{if(button.onclick===check)button.disabled=false}
 }
}
