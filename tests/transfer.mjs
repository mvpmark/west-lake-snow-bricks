// Move a real end-of-voyage journal between two browser storage states.
// Use the downloaded bytes and the same file picker a visitor would use.
import {run} from './harness.mjs'
import {readFileSync} from 'node:fs'
import assert from 'node:assert/strict'
import {lastTurn,prefix} from './last-turn.mjs'
import {readFile,capacity} from '../game/bookmarks.js'
import {Passage} from '../game/passage.js'
const {DIR='work/ui',TOUCH,QUICK,QUOTA}=process.env
await run(async(p,shot)=>{
 p.setDefaultTimeout(140000)
 const $=s=>p.locator(s)
 const click=s=>$(s)[TOUCH?'tap':'click']()
 const text=s=>$(s).innerText()
 const idle=()=>p.evaluate(()=>new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(done))))
 const block=()=>p.evaluate(()=>Object.fromEntries(Object.entries(localStorage).sort()))
 const read=key=>p.evaluate(k=>JSON.parse(localStorage.getItem(k)),prefix+key)
 const start=async contents=>{
  await p.evaluate(({prefix,contents})=>{
   for(const [k,v]of Object.entries(contents))localStorage.setItem(prefix+k,JSON.stringify(v))
   localStorage.setItem('untethered.v1.game','first')
   localStorage.setItem('westlake.taoan.v2.journal','second')
  },{prefix,contents})
  await p.reload({waitUntil:'load'})
  await p.evaluate(()=>document.fonts.ready)
 }
 const open=async()=>{await click('#menu');await click('[data-go="transfer"]');await $('#file-save').waitFor()}
 const prefs={reduced:true,quality:'paper',muted:true,enamel:3,volume:.75}
 const hall=capacity.hall
 const bell=capacity.bell
 const db={
  hall:{hand:hall.map((n,i)=>Math.min(n,i*9)),fill:hall.map((_,i)=>i===4),level:3},
  bell:{hand:bell.map((_,i)=>i?0:1),fill:bell.map((_,i)=>i===0),level:0}
 }
 const works={at:4,steps:{bell:5,boat:4},light:false,detail:db}
 const paper=lastTurn()
 await start({journal:paper,lake:true,bench:works,settings:prefs})
 await open()
 assert.match(await text('#file-here'),/已看 4 景/)
 assert.match(await text('#file-here'),/647 件/)
 await shot('file')
 const download=p.waitForEvent('download')
 await click('#file-save')
 const transfer=await download
 const path=DIR+'/night.json'
 await transfer.saveAs(path)
 const bytes=readFileSync(path,'utf-8')
 const data=readFile(bytes)
 assert.deepEqual(data.bench,works)
 assert.deepEqual(data.journal,paper)
 assert.equal(data.enamel,3)
 assert.equal(data.settings,undefined)
 const small={...prefs,voices:false,volume:.283,enamel:1}
 const old={settings:small,lake:false,journal:new Passage().snapshot(),bench:{at:0,steps:{},light:true,detail:{}}}
 await start(old)
 const warm=!!process.env.WARM
 const pigments=()=>p.evaluate(async()=>{
  const lake=await window.__snow.archive()
  const index=lake.info.structures.findIndex(x=>x.key==='Skiff rail')
  return Array.from(lake.records[index][0].attributes.pigment.array)
 })
 let red
 if(warm){
  await click('#start')
  await $('body[data-view="night"],body[data-view="fire"]').waitFor({state:'attached'})
  await click('#menu')
  await click('[data-go="home"]')
  old.journal=await read('journal')
  if(!process.env.PRODUCTION)red=await pigments()
 }
 const previous=await block()
 await open()
 const source=$('#file-source')
 const upload=async()=>{await source.setInputFiles(path);await $('#file-use').waitFor();await idle()}
 await source.setInputFiles({name:'other.json',mimeType:'application/json',buffer:Buffer.from(bytes.replace('westlake.taoan.v3','westlake.taoan.v2'))})
 await p.waitForFunction(()=>document.getElementById('file-status').innerText.includes('未读到'))
 assert.deepEqual(await block(),previous)
 await shot('decline')
 await upload()
 await shot('preview')
 assert.deepEqual(await block(),previous)
 await click('#file-cancel')
 assert.deepEqual(await block(),previous)
 if(QUOTA){
  await p.evaluate(()=>{
   const save=Storage.prototype.setItem
   Storage.prototype.setItem=function(id,value){
    if(id.endsWith('.journal')&&value.length>1500)throw new DOMException('Full','QuotaExceededError')
    return save.call(this,id,value)
   }
  })
  await upload()
  await click('#file-use')
  assert.match(await text('#file-use'),/仅本页/)
  assert.deepEqual(await block(),previous)
  await click('#file-use')
  assert.match(await text('#file-status'),/只在本页/)
  assert.equal(await $('#cover').getAttribute('data-hull'),'3')
  assert.deepEqual(await block(),previous)
  await shot('temporary')
  await click('#file-undo');assert.deepEqual(await block(),previous)
  assert.equal(await $('#cover').getAttribute('data-hull'),'1')
  console.log('TEMPORARY TRANSFER VERIFIED')
  return
 }
 for(const choose of ['story','sets']){
  await upload()
  await click('#file-'+choose)
  await click('#file-use')
  const onlyBench=choose==='story'
  assert.deepEqual(await read('bench'),onlyBench?works:old.bench)
  assert.deepEqual(await read('journal'),onlyBench?old.journal:paper)
  assert.equal(await read('lake'),!onlyBench)
  if(red){
   if(onlyBench)assert.notDeepEqual(await pigments(),red)
   else assert.deepEqual(await pigments(),red)
  }
  assert.deepEqual(await read('settings'),{...small,enamel:onlyBench?3:1})
  await click('#file-undo')
  assert.deepEqual(await block(),previous)
  if(red)assert.deepEqual(await pigments(),red)
  assert.equal(await $('#cover').getAttribute('data-hull'),'1')
 }
 await upload();await click('#file-use')
 await shot('applied')
 await click('#file-end')
 assert.deepEqual(await read('bench'),works)
 assert.deepEqual(await read('journal'),paper)
 assert.deepEqual(await read('settings'),{...small,enamel:3})
 assert.equal(await read('lake'),true)
 const restored=await block()
 assert.equal(restored['untethered.v1.game'],'first')
 assert.equal(restored['westlake.taoan.v2.journal'],'second')
 assert.equal(await $('#cover').getAttribute('data-hull'),'3')
 if(!QUICK){
  await click('#bench-open')
  await p.waitForFunction(()=>document.getElementById('bb-load').hidden&&document.getElementById('bb-model').width>40)
  await shot('bell')
  assert.match(await text('#bb-build'),/接着拼/)
  assert.equal(await $('[data-kit="4"]').getAttribute('aria-pressed'),'true')
  await click('#bb-close')
 }
 await p.reload()
 await click('#start')
 await $('[data-note="trial"]').waitFor()
 await open()
 assert.equal(await $('#file-source').count(),0)
 assert.match(await text('#file-here'),/647 件/)
 await shot('resumed')
 console.log('TRANSFER VERIFIED',bytes.length,transfer.suggestedFilename())
})
