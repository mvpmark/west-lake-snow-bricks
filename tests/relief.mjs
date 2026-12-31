import {run} from './harness.mjs'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
const {TOUCH,PRODUCTION,QUICK}=process.env
const sites=JSON.parse(readFileSync('art/site/relief.json')).points.map(p=>p.name).concat('一芥舟')
const prefix='westlake.taoan.v3.'
await run(async(page,shot)=>{
 page.setDefaultTimeout(120000)
 const $=s=>page.locator(s)
 const visit=s=>TOUCH?s.tap():s.click()
 const click=s=>visit($(s))
 const frame=page.frameLocator('#land-view')
 const m=k=>frame.locator('#'+k)
 async function enter(){
  await frame.locator('body[data-ready]').waitFor()
  await m('board').evaluate(async board=>{
   await document.fonts.ready
   await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)))
   if(board.width<80||board.height<80)throw Error('undersized board')
  })
  assert.equal(await frame.locator('a[href$=".html"]').count(),0)
  assert.equal(await m('list').locator('option').count(),16)
 }
 async function choose(i){
  await m('list').selectOption(String(i))
  if((await m('measure').getAttribute('aria-pressed'))==='false')assert.equal(await m('place').innerText(),sites[i])
 }
 await click('[data-paper=place]')
 await click('[data-go=relief]')
 await enter()
 await shot('overview')
 await choose(1)
 assert.ok(await m('visit').isHidden())
 await visit(m('home'))
 await visit(m('measure'))
 await choose(0);await choose(6)
 assert.match(await m('text').innerText(),/1540/)
 await shot('pair')
 await visit(m('measure'))
 await m('gain').focus()
 await page.keyboard.press('End')
 assert.equal(await m('magnify').innerText(),'8 倍')
 await m('board').focus()
 await page.keyboard.press('v')
 await visit(m('help'))
 await m('notes').waitFor()
 await page.keyboard.press('Escape')
 await m('notes').waitFor({state:'hidden'})
 await m('board').focus()
 await page.keyboard.press('Escape')
 await $('button[data-go=relief]').waitFor()
 await click('#close')
 assert.equal(await $('body').getAttribute('data-view'),'home')
 // Test the same story gate on a fresh visit with an unlocked local notebook.
 // Never alter the writable game or a real browser profile.
 await page.evaluate(prefix=>{
  localStorage.setItem(prefix+'lake','true')
  localStorage.setItem(prefix+'settings',JSON.stringify({quality:'paper',muted:true,enamel:3,reduced:true}))
  location.hash='relief'
 },prefix)
 await page.reload()
 await enter()
 assert.equal(await frame.locator('body').getAttribute('data-hull'),'ed9b13')
 const order=QUICK?[5,14]:[5,14,0,4,1,2,3,6,7,8,9,10,11,12,13]
 for(const [q,i] of order.entries()){
  if(q){
   await click('#menu')
   await click('[data-go=place]')
   await click('[data-go=relief]')
   await enter()
  }
  await choose(i)
  if(!q||i===14)await shot('model'+i)
  await visit(m('visit'))
  await $('body[data-view=garden]').waitFor({state:'attached'})
  await $('#page').waitFor({state:'hidden'})
  if(i===14)await $('[data-sail="2"]').waitFor({state:'attached'})
  else if(i===0)await $('[data-stop="1"].here').waitFor()
  else{
   const tip=$('#tour .tip')
   const name=sites[i]
   await page.waitForFunction(text=>document.querySelector('#tour .tip')?.innerText.includes(text),name)
   assert.ok((await tip.innerText()).includes(name))
  }
  if(!PRODUCTION){
   const state=await page.evaluate(()=>{
    const {tour,atlas}=window.__snow
    return [tour.index,atlas.selected?.name,atlas.part,tour.sail?.x,tour.sail?.y]
   })
   if(i===5)assert.deepEqual(state.slice(0,3),[7,'小瀛洲',2])
   else if(i===14)assert.deepEqual(state.slice(-2),[412,-586])
   else if(i===0)assert.equal(state[0],1)
   else assert.equal(state[1],sites[i])
  }
  console.log('entered',i,sites[i])
  if(!(q%7)||i===14)await shot('tour'+i)
 }
 if(order.at(-1)===14){
  assert.match(await $('#exit-tour').innerText(),/观景/)
  await click('#exit-tour')
  await $('[data-stop="4"].here').waitFor()
 }
 await click('#exit-tour')
 await $('body[data-view=home]').waitFor({state:'attached'})
 assert.equal(await page.evaluate(k=>localStorage.getItem(k+'journal'),prefix),null)
 assert.equal(await page.evaluate(k=>localStorage.getItem(k+'lake'),prefix),'true')
 console.log('Relief verified',order.length)
},{reducedMotion:'reduce'})
