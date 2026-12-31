// Through the normal replay controls. Check that refocusing a photograph
// updates *both* printable files, keeps the label and never writes volume.
import {run} from './harness.mjs'
import {strict as assert} from 'node:assert'
import {readFileSync} from 'node:fs'
const {DIR='work/iris',Q='paper',PRODUCTION,TOUCH,STOP='4',QUICK}=process.env
await run(async(page,shot)=>{
 page.setDefaultTimeout(300000)
 const $=s=>page.locator(s),choose=s=>TOUCH?$(s).tap():$(s).click()
 const picture='#printable img'
 const focus='#focal'
 const save=async name=>{
  const res=[]
  let i=0
  for(const selector of ['.save-links a:first-child','.save-links a:last-child']){
   const wait=page.waitForEvent('download')
   await $(selector).evaluate(e=>e.click())
   const file=await wait
   const path=DIR+'/'+name+(i++?'-scene':'-label')+'.png'
   await file.saveAs(path)
   const blob=readFileSync(path)
   res.push([blob.readUInt32BE(16),blob.readUInt32BE(20),blob.byteLength])
  }
  assert.equal(res[0][0],res[1][0])
  assert.ok(res[0][1]>res[1][1])
  assert.ok(res[1][2]>20000)
  return res
 }
 await page.evaluate(q=>{
  localStorage.setItem('westlake.taoan.v3.lake','true')
  localStorage.setItem('westlake.taoan.v3.settings',JSON.stringify({muted:true,reduced:true,quality:q,volume:.212}))
 },Q)
 await page.reload()
 if(!PRODUCTION&&Q!=='paper')await page.evaluate(()=>{window.__snow.freezeFrame=true})
 await choose('#wander')
 console.log('opened',Q)
 const select='[data-stop="'+STOP+'"]'
 await choose(select);await $(select+'.here').waitFor()
 console.log('view',STOP)
 await choose('#take-picture')
 console.log('photograph')
 await $(focus).waitFor()
 await $(picture).evaluate(e=>e.decode())
 await shot('natural')
 const before=await save('before')
 const value=()=>page.evaluate(()=>JSON.parse(localStorage.getItem('westlake.taoan.v3.settings')).volume)
 const volume=await value()
 const check=async name=>{
  await page.waitForFunction(()=>document.getElementById('iris-use')?.disabled===false)
  await page.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))))
  const state=await page.evaluate(()=>{
   const box=document.querySelector('.iris-panel')
   const inner=document.getElementById('paper'),page=document.getElementById('page')
   const canvas=box.querySelector('canvas')
   const limit=inner.getBoundingClientRect().bottom
   return {height:canvas.clientHeight,width:canvas.clientWidth,bottom:Math.round(limit-box.getBoundingClientRect().bottom),
    excess:page.scrollWidth-page.clientWidth,read:document.getElementById('iris-read').textContent}
  })
  console.log(name,state)
  await shot(name)
  assert.ok(state.height>79&&state.width>98&&state.bottom>=-1&&state.excess<=1)
 }
 const at=async(u,v)=>{
  const a=await $('.iris-panel canvas').boundingBox(),x=a.x+a.width*u,y=a.y+a.height*v
  if(TOUCH)await page.touchscreen.tap(x,y)
  else await page.mouse.click(x,y)
  await page.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))))
 }
 const show=async()=>{
  await choose(focus)
  await page.waitForFunction(()=>document.getElementById('iris-use')?.disabled===false)
 }
 await show()
 await check('central')
 if(!PRODUCTION){
  const sample=await page.evaluate(()=>{
   const n=window.__snow,lab=n.reader.lens
   return {cpu:n.lake.paper,metres:1/lab.distance,stamp:n.tour.age,neg:lab.input.negative.inv.length}
  })
  assert.equal(sample.cpu,Q==='paper')
  assert.ok(sample.metres>.28&&sample.metres<128)
  assert.ok(sample.neg>480000)
  console.log(sample)
 }
 const narrow=page.viewportSize().width<page.viewportSize().height
 const coords=STOP==='2'?[[.506,.419],[.762,.634]]:narrow?[[.272,.504],[.743,.487]]:[[.253,.42],[.612,.44]]
 await at(...coords[0]);await check('hat')
 const r=await $('#iris-read').textContent()
 await $('#iris-radius').focus()
 await page.keyboard.press('End')
 assert.equal(await value(),volume)
 if(process.env.PAIR){
  await choose('#iris-use')
  await $(focus).waitFor()
  await $(picture).evaluate(e=>e.decode())
  await save('near')
  await show()
  assert.equal(await $('#iris-read').textContent(),r)
  await $('#iris-radius').focus()
  await page.keyboard.press('End')
 }
 await at(...coords[1]);await check('wick')
 assert.notEqual(await $('#iris-read').textContent(),r)
 await $('.iris-panel canvas').focus()
 await page.keyboard.press('Shift+ArrowLeft')
 await page.keyboard.press('Enter')
 await $(focus).waitFor()
 await $(picture).evaluate(e=>e.decode())
 assert.match(await $('#printable .fine').textContent().catch(()=>''),/虚化|放大/)
 await shot('chosen')
 const after=await save('chosen')
 assert.notEqual(before[1][2],after[1][2])
 assert.deepEqual(before.map(p=>p.slice(0,2)),after.map(p=>p.slice(0,2)))
 if(!QUICK){
  await show()
  await choose('#iris-zero')
  await $(focus).waitFor()
  const second=await save('restored')
  assert.equal(before[1][2],second[1][2])
  for(const kind of ['scene','label']){
   const bytes=key=>readFileSync(DIR+'/'+key+'-'+kind+'.png')
   assert.ok(bytes('before').equals(bytes('restored')))
  }
  await show()
  await page.keyboard.press('Escape')
  assert.ok(await $(focus).isVisible())
  await show()
  await choose('#iris-use');await choose('#iris-out')
  await $(focus).waitFor()
 }
 assert.equal(await value(),volume)
 await choose('#close')
 await $('#page').waitFor({state:'hidden'})
 assert.equal(await $(focus).count(),0)
 if(!PRODUCTION)assert.equal(await page.evaluate(()=>window.__snow.reader.lens),null)
 console.log('Matched images',before[0],after[1])
})
