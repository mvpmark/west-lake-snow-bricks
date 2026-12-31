// Cross-browser tests for the actual trial. Each session starts with
// the journal from a valid, complete voyage using ordinary inputs.
import assert from 'node:assert/strict'
import {run} from './harness.mjs'
import {resume,prefix} from './last-turn.mjs'
const {TOUCH,MOTION,PRODUCTION,QUICK}=process.env
await run(async(page,shot)=>{
 page.setDefaultTimeout(64000)
 const press=s=>page.locator(s)[TOUCH?'tap':'click']()
 const text=s=>page.locator(s).textContent()
 const state=()=>page.evaluate(k=>JSON.parse(localStorage.getItem(k)).events,prefix+'journal')
 const journal=await resume(page,{reduced:!MOTION})
 assert.equal(await page.locator('#mechanism').count(),0)
 await press('[data-note="trial"]')
 const show=async()=>{
  await press('[data-note="dial"]')
  await page.waitForFunction(()=>document.querySelector('#mechanism[open]:not([aria-busy]) #pin-view')?.width>170)
 }
 const wait=async()=>{
  if(!PRODUCTION)await page.waitForFunction(()=>{
   const m=window.__snow.ending.dial
   return !m.motion&&!m.tween&&!m.raf&&m.ready
  })
  else await page.waitForTimeout(MOTION?1440:355)
 }
 const key=async name=>{await press('[data-pin="'+name+'"]');await wait()}
 const check=async(from,to)=>{
  assert.equal(await text('#pin-from'),from)
  assert.equal(await text('#pin-to'),to)
 }
 const live=async()=>{
  const clipped=await page.evaluate(()=>{
   const m=document.querySelector('#mechanism')
   const out=[]
   const box=node=>{
    const r=node.getBoundingClientRect()
    if(!r.width)return
    if(r.top<-.51||r.left<-.51||r.bottom>innerHeight+.51||r.right>innerWidth+.51||
      node.scrollWidth-node.clientWidth>3||node.scrollHeight-node.clientHeight>3)
     out.push([node.id||node.className,node.scrollWidth-node.clientWidth,node.scrollHeight-node.clientHeight,r.bottom,innerHeight])
   }
   m.querySelectorAll('button,#pin-view,#pin-palm,#pin-line,#pin-step,.pin-turn,.pin-answer').forEach(box)
   return out
  })
  if(clipped.length)console.log('clipping',JSON.stringify(clipped))
  return clipped
 }
 const hit=async(x,y,z,id,drag=0)=>{
  const p=await page.evaluate(({x,y,z})=>{
   const m=window.__snow.ending.dial
   const [u,v]=m.studio.project(x,y,z)
   const r=m.canvas.getBoundingClientRect()
   return {x:r.x+r.width*u,y:r.y+r.height*v,id:m.studio.hit(u,v),s:Math.min(r.width,r.height)}
  },{x,y,z})
  assert.ok(id.includes(p.id),JSON.stringify(p)+' expected '+id)
  if(drag){
   await page.mouse.move(p.x,p.y);await page.mouse.down()
   await page.mouse.move(p.x-p.s*drag,p.y+4,{steps:4});await page.mouse.up()
  }
  else if(TOUCH)await page.touchscreen.tap(p.x,p.y)
  else await page.mouse.click(p.x,p.y)
  await wait()
 }
 await shot('trial')
 await show()
 await wait()
 await check('应缘','应缘')
 await shot('case')
 const clipped=await live()
 await key('call');await check('应缘','系于相')
 assert.equal(await text('#pin-call strong'),'舟子搓了搓手')
 await shot('shiver')
 clipped.push(...await live())
 if(process.env.VIEWS){
  const first=page.viewportSize()
  for(const [width,height] of [[320,568],[360,700],[430,932],[768,1024],[643,731],[844,390],[667,375],[568,320],[1280,680],[1024,768],[2560,1080],[first.width,first.height]]){
   await page.setViewportSize({width,height})
   await page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve))))
   await wait()
   const issues=await live()
   await shot('gear-'+width)
   clipped.push(...issues.map(out=>[width,...out]))
  }
 }
 await key('keep')
 await check('系于相','系于相')
 if(!PRODUCTION)await hit(-2.59,2.59,1.54,[1,21])
 else await key('op')
 await check('系于相','照见')
 await shot('untie')
 assert.equal(await text('#pin-op strong'),'松手')
 if(!QUICK){
  await key('done');await shot('done')
  assert.equal(await text('#pin-badge'),'手松开，事情留下来')
  await key('lift')
  assert.equal(await page.locator('#pin-lift').getAttribute('aria-pressed'),'true')
  await shot('explode')
  await key('above');await shot('above')
  await key('fit')
 }
 await key('keep')
 await check('照见','应缘')
 assert.equal(await page.locator('#pin-done').isDisabled(),true)
 if(!QUICK){
  if(!PRODUCTION){
   await hit(2.59,-2.59,1.54,[3,23]);await check('照见','应缘')
   await page.locator('#pin-tip').waitFor()
   await shot('pending')
   const a=await page.evaluate(()=>Math.PI/16-window.__snow.ending.dial.phase*3.5)
   await hit(2.88+.515*Math.cos(a),.515*Math.sin(a),1.72,[6],.17)
  }
  else await key('keep')
  await check('应缘','应缘')
  await page.locator('#pin-view').focus()
  await page.keyboard.press('z');await wait()
  await check('照见','应缘')
  await key('op');await check('照见','守白')
  await key('keep');await check('守白','照见')
  await key('back');await check('照见','守白')
  await key('reset');await check('应缘','应缘')
  await key('call');await key('keep');await check('系于相','系于相')
 }
 await press('#pin-leave')
 assert.match(await text('.trial-name'),QUICK?/第 3 步/:/第 2 步/)
 await shot('resume')
 await show();await wait()
 await page.keyboard.press('Escape')
 await page.locator('#mechanism').waitFor({state:'hidden'})
 assert.equal(await page.locator('dialog[open]').count(),0)
 await press('[data-note="back"]')
 assert.deepEqual(await state(),journal.events)
 assert.deepEqual(clipped,[])
 console.log('MECHANISM VERIFIED',journal.events.length)
})
