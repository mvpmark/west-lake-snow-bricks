import {run} from './harness.mjs'
import {prefix,lastTurn} from './last-turn.mjs'
import {Passage} from '../game/passage.js'
import assert from 'node:assert/strict'
const {TOUCH,PLAYED,PRODUCTION,QUICK,CALM,HEAR,Q}=process.env
const saved=new Passage();saved.update(2.31)
const current=PLAYED?lastTurn():saved.snapshot()
await run(async(p,shot,url)=>{
 const node=s=>p.locator(s)
 const click=s=>TOUCH?node(s).tap():node(s).click()
 const text=s=>node(s).textContent()
 const wait=async s=>node(s).waitFor({timeout:85000})
 const mode=async s=>p.waitForFunction(s=>document.getElementById('hearth-mode')?.textContent===s,s,{timeout:5100})
 const fast=QUICK&&!PRODUCTION
 const update=async t=>p.evaluate(t=>{
  const n=window.__snow
  while(t>.0001){const f=Math.min(.1,t);n.advance(f);t-=f}
 },t)
 const verify=async()=>assert.deepEqual(await p.evaluate(prefix=>[JSON.parse(localStorage.getItem(prefix+'journal')),localStorage.getItem(prefix+'lake')],prefix),[current,null])
 assert.equal(await p.title(),'湖心亭看雪 · 积木西湖')
 assert.equal(await node('#home h1').textContent(),'湖心亭看雪')
 await p.evaluate(({prefix,current,Q,CALM,HEAR})=>{
  localStorage.setItem(prefix+'settings',JSON.stringify({quality:Q||'paper',muted:!HEAR,voices:!!HEAR,reduced:!!CALM}))
  localStorage.setItem(prefix+'journal',JSON.stringify(current))
  location.hash='ending'
 },{prefix,current,Q,CALM,HEAR})
 await wait('[data-go=screen]')
 await p.reload({waitUntil:'load'})
 await p.evaluate(()=>document.fonts.ready)
 await wait('[data-go=screen]')
 const intro=await text('#paper')
 assert.match(intro,PLAYED?/你的归舟/:/示例行程/)
 await shot('intro')
 if(fast)await p.evaluate(()=>window.__snow.freezeFrame=true)
 const now=Date.now()
 await click('[data-go=screen]')
 await wait('body[data-view=boatman]')
 if(fast){
  await p.evaluate(()=>{const n=window.__snow;n.g.advance();n.g.w.clock+=30;n.g.w.t=30;n.render(true)})
  await update(1.29)
 }else{
  await p.waitForFunction(()=>document.getElementById('line').textContent.includes('更有痴似相公者'))
  assert.equal(await node('#end').isVisible(),false)
  await shot('speaker')
  await wait('body[data-view=unveil]')
  await p.evaluate(()=>{
   const o=window.framesSeen=[]
   const f=()=>{if(document.body.dataset.view!=='unveil')return;o.push(performance.now());requestAnimationFrame(f)}
   requestAnimationFrame(f)
  })
 }
 await wait('body[data-view=mirror]')
 await wait('#kindle')
 console.log('Actual elapsed',Date.now()-now,await p.evaluate(()=>{const d=window.framesSeen||[];return [d.length,(d.at(-1)-d[0])/1000]}))
 assert.equal((await text('.wordmark h2')).slice(0,8),'应无所住而生其心')
 assert.equal(await node('.mem-key').count(),4)
 await verify()
 await shot('hub')
 for(let i=0;i<4;i++){
  await click('[data-memory="'+i+'"]')
  if(fast)await update(.67)
  assert.match(await text('#hearth-situation'),new RegExp(['长堤','亭','舟一芥','两三粒'][i]))
 }
 if(fast){await update(.47);await shot('tape')}
 await click('#muffle')
 if(fast)await update(.974)
 await mode('守白')
 await shot('blank')
 await click('#kindle')
 await mode('照见')
 await click('#axis')
 if(fast)await update(.729)
 await mode('应缘')
 if(fast)await update(1.6)
 await mode('照见')
 assert.match(await text('#breath'),/火还亮/)
 await shot('lit')
 await click('#kindle')
 if(fast)await update(2.5)
 await mode('照见')
 assert.match(await text('#breath'),/都暖/)
 await shot('warm')
 await click('#kindle')
 if(!TOUCH){
  await p.evaluate(()=>document.activeElement.blur())
  await p.keyboard.down('Space')
  await mode('应缘')
  if(fast)await update(2.94)
  await mode('系于相')
  await shot('tied')
  await p.keyboard.up('Space')
  await mode('照见')
  await p.keyboard.press('x')
  await mode('守白')
  await p.keyboard.press('x')
  await mode('照见')
 }
 for(const id of ['open','tied','attend','blank']){
  await click('[data-note="node.'+id+'"]')
  if(fast)await update(.11)
  assert.equal(await node('#end').getAttribute('data-place'),'node')
  await click('[data-note="back"]')
  if(fast)await update(.11)
 }
 await click('[data-note="review"]')
 await wait('#history')
 await click('[data-note="back"]')
 await click('[data-note="trial"]')
 await wait('[data-note="dial"]')
 await click('[data-note="back"]')
 await click('[data-note="read"]')
 assert.match(await text('#paper'),/从两三粒看回去/)
 await click('#close')
 await click('[data-note=share]')
 await wait('body[data-view="share"]')
 if(fast)await update(.3)
 await verify()
 await click('#menu')
 await click('[data-go=home]')
 await wait('body[data-view="home"]')
 await verify()
 assert.equal(await node('#wander').isVisible(),!!PLAYED)
 console.log('Verified preview, memory, four states, sharing and return without overwriting the journal')
})
