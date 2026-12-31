// Interact through the production controls even on the QA build; the latter
// additionally compares exact camera and story state across the modal.
import assert from 'node:assert/strict'
import {run} from './harness.mjs'
const {TOUCH,QUICK,PRODUCTION,Q='paper'}=process.env
const prefix='westlake.taoan.v3.'
await run(async(page,shot)=>{
 page.setDefaultTimeout(120000)
 await page.evaluate(([p,q])=>{
  localStorage.setItem(p+'lake','true')
  localStorage.setItem(p+'settings',JSON.stringify({quality:q,reduced:true,muted:true}))
 },[prefix,Q])
 await page.reload()
 const $=s=>page.locator(s)
 const go=async s=>TOUCH?$(s).tap():$(s).click()
 const look=async(i)=>{
  await go('[data-stop="'+i+'"]')
  await $('[data-stop="'+i+'"].here').waitFor()
  await page.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))))
 }
 const at=async(u,v)=>{
  const {width,height}=page.viewportSize()
  await (TOUCH?page.touchscreen.tap(width*u,height*v):page.mouse.click(width*u,height*v))
 }
 const trace=async()=>PRODUCTION?'':page.evaluate(()=>{
  const {tour:t,g}=window.__snow
  return JSON.stringify({g:g.w,a:t.a,b:t.b,index:t.index,r:t.r})
 })
 await go('#wander')
 await $('body[data-view="garden"]').waitFor({state:'attached'})
 await look(2)
 await shot('orbit')
 await go('#find-brick')
 await $('#find-tip').waitFor()
 await shot('search')
 await page.keyboard.press('Escape')
 await $('#find-tip').waitFor({state:'hidden'})
 assert.ok(await $('#page').isHidden())
 async function pick(u,v,kit,name,part){
  const before=await trace()
  if(TOUCH)await go('#find-brick')
  else await page.keyboard.press('i')
  await $('#find-tip').waitFor()
  if(!TOUCH&&name==='traveller'){
   assert.equal(await page.evaluate(()=>document.activeElement.id),'scene-touch')
   await page.keyboard.press('Enter')
  }else await at(u,v)
  await $('#bench[open] #bb-number').waitFor()
  const actual=Number(await $('#bb-number').inputValue())
  assert.equal(Number(await $('[data-kit][aria-pressed="true"]').getAttribute('data-kit')),kit,name)
  if(part)assert.equal(actual,part,name)
  assert.equal(await $('#bb-close').getAttribute('aria-label'),'回湖上')
  await page.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))))
  await shot(name)
  console.log(name,actual)
  await go('[data-arrange="2"]')
  if(name==='chime')await shot('alone')
  await go('#bb-close')
  await $('#bench').waitFor({state:'hidden'})
  assert.equal(await trace(),before)
  assert.equal(await $('#find-brick').getAttribute('aria-pressed'),'false')
  assert.equal(await $('#find-tip').isVisible(),false)
 }
 await pick(.5,TOUCH?.441:.39,4,'chime',4)
 if(!QUICK){
  if(!TOUCH)await pick(.5,.72,4,'tongue',20)
  await look(1)
  await pick(.5,.36,1,'roof')
  await look(3)
  await pick(.5,.5,2,'wine')
 }
 await look(4)
 await pick(.5,.5,0,'traveller')
 if(!PRODUCTION&&!QUICK){
  await go('#walk')
  await page.evaluate(()=>{
   const n=window.__snow
   n.walk.select(1)
   for(let k=0;k<177;k++)n.walk.update(.258,()=>0)
   n.tour.age=n.walk.p.age
   n.render(true)
  })
  await shot('branch')
  await pick(.5,.5,3,'flower')
  await go('#exit-tour')
 }
 await look(7)
 assert.equal(await $('#find-brick').count(),0)
 await go('#exit-tour')
 await $('body[data-view=home]').waitFor({state:'attached'})
 await go('#bench-open')
 assert.equal(await $('#bb-close').getAttribute('aria-label'),'回卷首')
 await go('#bb-close')
 assert.equal(await page.evaluate(k=>localStorage.getItem(k+'journal'),prefix),null)
 console.log('Location to brick verified')
},{reducedMotion:'reduce'})
