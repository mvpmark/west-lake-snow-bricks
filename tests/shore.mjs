// QA-only simulation of the closing passage. UI interactions use real pointer events.
import { run } from './harness.mjs'
import { Passage } from '../game/passage.js'
import { replay, resting } from '../game/heart.js'
import assert from 'node:assert/strict'
const g=new Passage()
for(let i=0;g.stage!=='mirror'&&i<83;i++){
 if(g.timed)g.advance()
 else {
  if(g.w.scene==='look')g.choose([3,2,0,1][g.w.order.length])
  if(!g.held)g.down(true)
  const length=g.current.duration
  for(let t=0;t<length+1.8;t++)g.update(1)
 }
}
assert.equal(g.stage,'mirror')
const key=process.env.Q||'paper'
await run(async(page,picture)=>{
 const query=s=>page.locator(s)
 const click=s=>query(s).click()
 const command=s=>click('[data-note="'+s+'"]')
 await page.evaluate(async({w,key})=>{
  const n=window.__snow
  n.freezeFrame=true
  n.set('quality',key)
  await n.start(true)
  n.g.w=w;n.scene('mirror');n.advance(.1)
 },{w:g.snapshot(),key})
 await page.addStyleTag({content:'*,*::before,*::after{transition:none!important;animation:none!important}'})
 const tick=t=>page.evaluate(t=>{
  const n=window.__snow
  n.advance(t)
  n.ending.resize()
  n.snow.draw(n.g.w.clock,false,n.prefs.reduced,['mirror','unveil'].includes(n.g.stage))
 },t)
 await command('review')
 const index=async()=>+(await query('#history').inputValue())
 const first=await index()
 await command('run')
 await tick(1.48);await tick(1.12)
 assert.equal(await index(),first+1)
 await command('run')
 await tick(1.85);await tick(1.38)
 assert.equal(await index(),first+1)
 await query('#history').focus();await page.keyboard.press('ArrowDown')
 assert.equal(await index(),first+2)
 await command('back');await command('node.blank')
 assert.match(await query('.reflection').innerText(),/没走过/)
 await command('review')
 assert.match(await query('.math').innerText(),/守白/)
 await command('share');await tick(.71)
 await picture('fresh')
 const stove=async p=>page.evaluate(p=>{
  const n=window.__snow
  const [x,y]=n.lake.locate(n.lake.lastView.boat.place([-.173+.063*p,-.444-1.06*p,.478]))
  return [x*innerWidth,y*innerHeight]
 },p)
 const move=async p=>page.mouse.move(...await stove(p),{steps:11})
 const start=await stove(0)
 console.log('stove',start,await stove(1),await page.evaluate(([x,y])=>document.elementFromPoint(x,y)?.id,start))
 await page.mouse.move(...start)
 await page.mouse.down()
 await move(.153)
 await tick(1.44)
 await picture('moving')
 await move(.983)
 await tick(.531)
 await page.mouse.up()
 await tick(.13)
 await picture('far')
 let w=await page.evaluate(()=>window.__snow.g.w)
 assert.ok(w.stove>.915,w.stove)
 assert.equal(w.offered.at(-1),2)
 assert.deepEqual(replay(w.events),resting)
 await move(w.stove);await page.mouse.down()
 await move(.496);await tick(.752)
 await page.mouse.up()
 for(let i=0;i<5;i++)await tick(1.86)
 await picture('middle')
 w=await page.evaluate(()=>window.__snow.g.w)
 assert.ok(Math.abs(w.stove-.5)<.063,w.stove)
 assert.ok(w.temperature.every(x=>x>=.813))
 await click('#quiet');await tick(.317);await click('#quiet')
 await click('#rejoin');await tick(.1);await command('review')
 await query('#history').selectOption(String(w.events.length))
 assert.match(await query('.math').innerText(),/照见.*\s*照见/s)
 await command('back')
 await click('#menu');await click('[data-go=reprise]');await tick(1.48)
 assert.equal(await query('body').getAttribute('data-view'),'boatman')
 assert(!await query('#end').isVisible())
 console.log('journal / draggable stove / coda verified',w.stove,w.temperature)
})
