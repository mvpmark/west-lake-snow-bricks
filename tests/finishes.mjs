import {run} from './harness.mjs'
import assert from 'node:assert/strict'
import {prefix,lastTurn} from './last-turn.mjs'
import {lacquers} from '../game/kits.js'
import {readFileSync} from 'node:fs'
const {TOUCH,QUICK,DIR='work/ui',TINT='3'}=process.env
const chosen=+TINT
await run(async(p,shot)=>{
 p.setDefaultTimeout(180000)
 const click=s=>p.locator(s)[TOUCH?'tap':'click']()
 const hue=()=>p.evaluate(()=>Number(document.getElementById('cover').dataset.hull))
 const paper=()=>p.evaluate(()=>document.fonts.ready)
 const cover=async(t,i)=>{
  assert.equal(await hue(),i)
  const box=await p.evaluate(()=>{
   const css=getComputedStyle(document.getElementById('cover'))
   return [css.backgroundImage.startsWith('url'),css.getPropertyValue('--rail').length,css.getPropertyValue('--rail-p').length,
    css.backgroundImage.length,matchMedia('(max-aspect-ratio:4/5)').matches]
  })
  assert.equal(box[0],!!i)
  if(i)assert.ok(box[1]>10000&&box[2]>10000)
  assert.equal(box[4],t==='scroll')
  await p.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve))))
  await shot(t+i)
 }
 await p.evaluate(k=>localStorage.setItem(k,JSON.stringify({muted:true,reduced:true,quality:'paper'})),prefix+'settings')
 await p.reload({waitUntil:'load'});await paper()
 const ids=QUICK?[chosen]:[...lacquers.keys()].filter(i=>i!==chosen).concat(chosen)
 for(const i of ids){
  await p.setViewportSize({width:1360,height:828})
  await click('#bench-open')
  await p.waitForFunction(()=>document.getElementById('bb-load').hidden&&document.getElementById('bb-model').width>40)
  await click('[data-hue="'+i+'"]')
  assert.equal(await hue(),i)
  await shot('paint'+i)
  await click('#bb-close')
  await cover('front',i)
  await p.setViewportSize({width:390,height:844})
  await cover('scroll',i)
 }
 await p.evaluate(({k,d})=>localStorage.setItem(k,JSON.stringify(d)),{k:prefix+'journal',d:lastTurn()})
 await p.reload({waitUntil:'load'});await paper()
 assert.equal(await hue(),chosen)
 await shot('again')
 await click('#start')
 await click('#letter')
 const pic=p.locator('#printable img')
 await pic.waitFor()
 assert.deepEqual(await pic.evaluate(async el=>{await el.decode();return [el.naturalWidth,el.naturalHeight]}),[1360,2400])
 await shot('post')
 const dl=p.waitForEvent('download')
 await p.locator('.save-links a').evaluate(e=>e.click())
 const file=await dl
 const dest=DIR+'/receipt-'+chosen+'.png'
 await file.saveAs(dest)
 const data=readFileSync(dest)
 assert.deepEqual([data.readUInt32BE(16),data.readUInt32BE(20)],[1360,2400])
 console.log(lacquers[chosen][0],file.suggestedFilename(),data.length)
})
