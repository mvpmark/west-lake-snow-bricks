// Verify the visible DOM and the rendered image from a production page.
import {run} from './harness.mjs'
import assert from 'node:assert/strict'
const {TOUCH,SIZES,ALL}=process.env
await run(async(p,shot)=>{
 p.setDefaultTimeout(100000)
 const $=s=>p.locator(s.startsWith('#')?s:'#bb-'+s)
 const press=async s=>$(s)[TOUCH?'tap':'click']()
 const wait=()=>p.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(()=>r()))))
 const photo=async name=>{await wait();await shot(name)}
 const check=async (id,s='')=>{
  const value=await $('number').inputValue()
  assert.equal(Number(value),id,String(value)+' != '+id)
  assert.match(await $('shape').locator('option:checked').textContent(),new RegExp(s))
 }
 const search=async id=>{await $('number').fill(String(id));await press('find')}
 const fits=async ()=>{
  const errors=await p.evaluate(()=>{
   const bad=[]
   for(const node of document.querySelectorAll('#bb-cabinet button,#bb-cabinet select,#bb-cabinet input,#bb-model')){
    const {x,y,width,height}=node.getBoundingClientRect()
    if(x<-.5||y<-.5||x+width>innerWidth+.5||y+height>innerHeight+.5||Math.min(width,height)<22)bad.push([node.id||node.textContent,x,y,width,height])
    const target=document.elementFromPoint(x+width*.5,y+height*.5)
    if(!node.contains(target))bad.push([node.id,'covered',target?.outerHTML?.slice(0,80)])
   }
   return bad
  })
  if(errors.length)console.log('CHECK SIZE',errors)
  return errors.length
 }
 const active=i=>'layouts [data-arrange="'+i+'"]'
 await press('#bench-open')
 await $('lookup').waitFor({state:'visible'})
 await photo('open')
 await press('lookup')
 await photo('index')
 let issues=await fits()
 await check(1)
 await search(0)
 assert.match(await $('tip').innerText(),/469/)
 await search(351);await check(351)
 await photo('found')
 await press(active(2));await photo('solo')
 await press(active(1));await photo('layer')
 await press('next-course');await press('next-part')
 await press('back')
 assert.ok(await $('discover').isVisible())
 await press('rack [data-kit="1"]')
 await press('lookup')
 await search(6179);await check(6179)
 await $('course').selectOption('3')
 await photo('hall')
 await check(3890,'平板')
 await press(active(2));await photo('stud')
 await press(active(0));await press('sun')
 await photo('rice')
 await press(active(1));await photo('corbel')
 if(SIZES){
  for(const d of SIZES.split(',')){
   const [width,height]=d.split('x').map(Number)
   await p.setViewportSize({width,height});await wait()
   await photo('device'+width);issues+=await fits()
  }
 }
 await press('back')
 if(ALL)for(const [i,n] of [469,6179,342,99,20,1302].entries()){
  await press('rack [data-kit="'+i+'"]')
  await press('lookup')
  await search(n);await check(n)
  await press(active(2));await photo('last'+i)
  await press('back')
 }
 await press('close')
 assert.ok(!(await $('#bench').isVisible()))
 assert.equal(issues,0)
 console.log('INDEX VERIFIED')
})
