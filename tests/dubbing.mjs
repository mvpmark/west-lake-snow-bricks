// Switch just the dialogue through the actual settings UI, reload, then
// resume a paused conversation. QA inspects the Web Audio graph directly.
import {run} from './harness.mjs'
import {prefix} from './last-turn.mjs'
import {Passage,valid} from '../game/passage.js'
import assert from 'node:assert/strict'
const {TOUCH,PRODUCTION}=process.env
const g=new Passage()
for(let n=0;g.stage!=='greet'&&n<48;n++){
 if(g.stage==='look')g.choose(g.w.order.length)
 if(g.timed)g.advance()
 else{
  let left=g.current.duration+2.42
  g.down(true)
  while(left>0){g.update(Math.min(.82,left));left-=.82}
 }
}
assert.equal(g.stage,'greet')
while(g.w.t<6.41999)g.update(Math.min(6.42-g.w.t,.81))
const snapshot=g.snapshot()
assert.ok(valid(snapshot))
await run(async(page,shot)=>{
 page.setDefaultTimeout(150000)
 const $=sel=>page.locator(sel)
 const hit=sel=>$(sel)[TOUCH?'tap':'click']()
 const settings=async()=>{
  await hit('#menu')
  await hit('[data-go=settings]')
  await $('input[name=voices]').waitFor({state:'attached'})
 }
 const prefs=()=>page.evaluate(k=>JSON.parse(localStorage.getItem(k)),prefix+'settings')
 const switchTo=async on=>{
  const box=$('input[name=voices]')
  const label=$('label.setting:has(input[name=voices])')
  assert.match(await label.innerText(),/对白配音/)
  if(await box.isChecked()!==on)await label[TOUCH?'tap':'click']()
  assert.equal(await box.isChecked(),on)
  assert.equal((await prefs()).voices,on)
  assert.equal((await prefs()).muted,false)
  assert.equal((await prefs()).volume,.64)
 }
 await settings()
 assert.equal(await $('input[name=voices]').isChecked(),true)
 await switchTo(false)
 await $('select[name=quality]').selectOption('paper')
 await shot('without')
 await hit('#close')
 await page.evaluate(({k,s})=>localStorage.setItem(k,JSON.stringify(s)),{k:prefix+'journal',s:snapshot})
 await page.reload({waitUntil:'load'})
 await page.evaluate(()=>document.fonts.ready)
 await settings()
 assert.equal(await $('input[name=voices]').isChecked(),false)
 await hit('#close')
 if(!PRODUCTION)await page.evaluate(()=>window.__snow.freezeFrame=true)
 await hit('#start')
 await $('#line').filter({hasText:'湖中焉得更有此人'}).waitFor()
 if(PRODUCTION){
  await settings()
  await switchTo(true)
  await shot('with')
  await hit('#close')
 }else{
  const info=()=>page.evaluate(async()=>{
   const n=window.__snow,m=n.music
   await m.ready
   m.tick(n.g,null)
   n.updateUI(true)
   return {key:m.spoken?.key||null,ice:!!m.channels.iceair,fire:!!m.channels.ember,
    frozen:m.frozen,volume:m.out.gain.value,caption:document.querySelector('#line').textContent,
    buffers:Object.keys(m.buffers).length}
  })
  let x=await info()
  assert.ok(!x.key&&x.ice&&x.fire&&!x.frozen&&x.volume>0&&x.buffers===12)
  assert.match(x.caption,/湖中焉得更有此人/)
  await shot('guest')
  for(const [role,y]of [['jinling',/湖中焉得/],['duzhou',/更有痴似相公者/]]){
   if(role==='duzhou'){
    await page.evaluate(()=>{
     const n=window.__snow,g=n.g
     g.to('boatman')
     for(let j=0;j<9;j++)g.update(.823)
     n.render(true)
    })
    x=await info()
    assert.ok(!x.key&&x.ice&&x.fire)
    await shot('boatman')
   }
   assert.match(x.caption,y)
   await settings()
   await switchTo(true)
   await shot('with-'+role)
   await hit('#close')
   const next=await info()
   assert.equal(next.key,role)
   assert.equal(next.caption,x.caption)
   await settings()
   assert.equal((await info()).frozen,true)
   await switchTo(false)
   assert.equal((await info()).key,null)
   await hit('#close')
   const quiet=await info()
   assert.ok(!quiet.key&&quiet.ice&&quiet.fire&&quiet.volume>.1&&!quiet.frozen)
   assert.equal(quiet.caption,x.caption)
   console.log('caption, music and sounds retained',role)
  }
 }
 assert.equal((await prefs()).voices,!!PRODUCTION)
 console.log('VOICE SWITCH VERIFIED')
},{reducedMotion:'reduce'})
