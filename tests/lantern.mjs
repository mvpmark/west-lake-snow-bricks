// Exercise the temporary carry-light, the scene shadow and the photographic
// export without changing any progress counters or narrative data.
import {run} from './harness.mjs'
import {strict as assert} from 'node:assert'
const {PRODUCTION,TOUCH,DIR='work/ui',QUICK,ALL,MOTION}=process.env
await run(async(p,snap,base)=>{
 p.setDefaultTimeout(120000)
 const target=base+'#kit=hall&lamp=1'
 await p.evaluate(flag=>{
  const prefix='westlake.taoan.v3.'
  localStorage.setItem(prefix+'settings',JSON.stringify({muted:true,reduced:!flag}))
  localStorage.setItem(prefix+'bench',JSON.stringify({steps:{boat:2,hall:8,pine:1},light:true}))
 },!!MOTION)
 await p.goto(target)
 await p.reload()
 await p.evaluate(()=>document.fonts.ready)
 const $=name=>p.locator(name.startsWith('!')?name.slice(1):'#bb-'+name)
 const use=async name=>TOUCH?$(name).tap():$(name).click()
 const clean=()=>p.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(()=>requestAnimationFrame(r)))))
 async function shot(name){
  await clean()
  await snap(name)
 }
 async function lit(on){
  const el=$('weather')
  await el.waitFor({state:on?'visible':'hidden'})
  assert.equal(await $('carry').getAttribute('aria-pressed'),String(on))
  assert.equal(await p.locator('#bench.lit').count(),on?1:0)
  if(on)await p.waitForFunction(()=>document.querySelector('#bb-weather').width>80)
 }
 await lit(true)
 await shot('eaves')
 const dims=await $('model').boundingBox()
 const point=(u,v)=>[dims.x+dims.width*u,dims.y+dims.height*v]
 const at=(x,y)=>TOUCH?p.touchscreen.tap(...point(x,y)):p.mouse.click(...point(x,y))
 await at(.829,.587)
 await shot('right')
 const testLamp=async(u,v)=>{
  if(PRODUCTION)return
  const result=await p.evaluate(()=>{
   const b=window.__snow.bench,h=b.studio.hand
   return {on:b.night.on,init:b.view.wick,n:h.parts.length,
    high:h.chart?.values.some(x=>x>-1000),f:b.night.flock.length,
    stuck:b.night.flock.filter(p=>p.caught).length}
  })
  assert.equal(result.n,25)
  assert.ok(result.on&&result.high&&result.f>399)
  assert.ok(Math.abs(result.init.x-u)<.008&&Math.abs(result.init.y-v)<.008)
  console.log('LIGHT',JSON.stringify(result))
 }
 await testLamp(.829,.587)
 if(!TOUCH){
  await p.mouse.move(...point(.829,.587));await p.mouse.down()
  await p.mouse.move(...point(.648,.336),{steps:4});await p.mouse.up()
  await p.keyboard.press('Shift+ArrowLeft')
  await p.waitForTimeout(450)
  await clean();await testLamp(.601,.336)
 }
 if(!QUICK){
  await use('photo')
  await p.locator('#plates img').waitFor()
  const [download]=await Promise.all([p.waitForEvent('download'),p.locator('#plates a').click()])
  await download.saveAs(DIR+'/light.png')
  await shot('postcard')
  await p.locator('#plates button').click()
  await lit(true)
 }
 await use('toggle')
 await p.waitForFunction(()=>document.querySelector('#bb-spread').value==='100')
 await shot('open')
 for(const i of (ALL?[0,1,2,3,4,5]:[3])){
  await use('![data-kit="'+i+'"]')
  await lit(true)
  await shot('model'+i)
 }
 await use('lookup')
 await $('number').waitFor()
 await lit(false)
 await use('back')
 await $('carry').waitFor()
 await lit(false)
 assert.ok(await p.locator('#bench.porcelain').isVisible())
 if(TOUCH)await use('carry');else await p.keyboard.press('l')
 await lit(true)
 await p.keyboard.press('Escape')
 await lit(false)
 await use('carry')
 await lit(true)
 await use('fine')
 await lit(false)
 await $('carry').waitFor({state:'hidden'})
 await use('close')
 await $('!#bench').waitFor({state:'hidden'})
 assert.equal(p.url(),base)
 const [steps,journal]=await p.evaluate(()=>[JSON.parse(localStorage.getItem('westlake.taoan.v3.bench')).steps,localStorage.getItem('westlake.taoan.v3.journal')])
 assert.deepEqual(steps,{boat:2,hall:8,pine:1});assert.equal(journal,null)
 console.log('MOVEABLE LANTERN VERIFIED')
},{reducedMotion:MOTION?'no-preference':'reduce'})
