const {chromium}=require('playwright'), assert=require('node:assert/strict')
;(async()=>{
const b=await chromium.launch()
try{
for(const width of [1440,390]){
 const p=await b.newPage({offline:true,viewport:{width,height:810}})
 const errors=[]
 p.on('request',r=>{if(!r.url().startsWith('file:'))errors.push(r.url())})
 p.on('pageerror',e=>errors.push(e.message))
 await p.goto(require('node:url').pathToFileURL(__dirname+'/judge/index.html').href)
 assert.deepEqual(JSON.parse(await p.textContent('pre')),require('./evidence.json'))
 await p.fill('#note','Sample <test> 🔒')
 for(const needle of ['Send a testnet','One link','A note is waiting','Sample <test> 🔒','110','9985']){
  await p.waitForFunction(s=>document.querySelector('section').innerText.includes(s),needle,{timeout:3000})
  assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),needle)
  if(needle==='One link')assert(!(await p.innerText('code')).includes('Sample'))
  await p.click('#go')
 }
 assert(await p.isVisible('#live p'))
 await p.click('#reset')
 assert(await p.isVisible('#note'))
 assert.deepEqual(errors,[])
 console.log(width,'offline replay, evidence, layout, restart OK. No network requests.')
}
}finally{await b.close()}
})()
