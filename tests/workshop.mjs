// A real browser interaction test. Works on the production build, with no
// internal access to the game. Set TOUCH=1 to use touchscreen taps.
import {run} from './harness.mjs'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {cabinets} from '../game/kits.js'

const {TOUCH,ALL,QUICK,DIR='work/ui',RELOAD='1',WK}=process.env
const tour=ALL?cabinets.map((s,i)=>i):[0,4]
const prefix='westlake.taoan.v3.'
await run(async(p,shot)=>{
 p.setDefaultTimeout(65000)
 const locate=s=>p.locator(s.startsWith('#')?s:'#bb-'+s)
 const press=async s=>locate(s)[TOUCH?'tap':'click']()
 const see=s=>locate(s).waitFor({state:'visible'})
 const state=async name=>p.evaluate(k=>JSON.parse(localStorage.getItem(k)),prefix+name)
 const label=async s=>locate(s).innerText()
 const stable=async()=>p.waitForFunction(()=>{
  const canvas=document.getElementById('bb-model')
  return document.getElementById('bb-load').hidden&&canvas.width>60&&
    !document.getElementById('bb-tray').classList.contains('inserting')
 })
 const open=async()=>{
  await press('#bench-open')
  await see('model');await stable()
 }
 const inBounds=async selector=>{
  const bb=await locate(selector).boundingBox()
  const v=p.viewportSize()
  assert.ok(bb&&bb.x>=-1&&bb.y>=-1&&bb.x+bb.width<=v.width+1&&bb.y+bb.height<=v.height+1,selector+JSON.stringify(bb))
 }
 await open()
 for(const selector of ['close','rack','build','photo','spread','paint'])await inBounds(selector)
 assert.match(await label('total'),/469/)
 await shot('bench')
 await press('paint [data-hue="1"]')
 assert.equal((await state('settings')).enamel,1)
 await press('toggle')
 await p.waitForFunction(()=>document.querySelector('#bb-spread').value==='100')
 await shot('expanded')
 await press('toggle')
 await p.waitForFunction(()=>document.querySelector('#bb-spread').value==='0')
 const c=await locate('model').boundingBox()
 const point=(x,y)=>({x:c.x+c.width*x,y:c.y+c.height*y})
 const from=point(.48,.49),to=point(.48,.13)
 await p.mouse.move(from.x,from.y);await p.mouse.down()
 await p.mouse.move(to.x,to.y,{steps:7});await p.mouse.up()
 await shot('under')
 await press('in');await press('out');await press('fit')
 await press('sun')
 await shot('light')
 for(const [x,y] of [[.52,.603],[.55,.637],[.383,.584],[.51,.544],[.4,.55],[.4,.639],[.63,.58],[.45,.5]]){
  if(await locate('solo').isVisible())break
  const q=point(x,y)
  if(TOUCH)await p.touchscreen.tap(q.x,q.y);else await p.mouse.click(q.x,q.y)
 }
 await see('solo')
 await press('solo')
 await p.waitForFunction(()=>document.querySelector('#bb-solo').textContent.includes('整体'))
 await shot('single')
 await press('photo')
 await see('#plates img')
 const [download]=await Promise.all([p.waitForEvent('download'),press('#plates a')])
 await download.saveAs(DIR+'/piece.png')
 const data=readFileSync(DIR+'/piece.png')
 assert.equal(data.readUInt32BE(0),0x89504e47)
 assert(data.length>36000)
 await press('#plates button')
 await press('unpick');await press('sun')
 await press('build');await stable()
 await inBounds('tray');await inBounds('help')
 const row=i=>'tray [data-group="'+i+'"]'
 await press('tray button:not([data-group="0"]) >> nth=0')
 await see('tray .later')
 await press('help');await see('tray .suggest')
 const first=await locate(row(0)).boundingBox()
 await p.mouse.move(first.x+first.width*.5,first.y+first.height*.5);await p.mouse.down()
 await p.mouse.move(from.x,from.y,{steps:6})
 await see('float')
 await p.mouse.up();await see(row(1));await stable()
 await press('undo');await see(row(0))
 await press(row(0));await see(row(1));await stable()
 await press('close')
 assert.equal((await state('bench')).steps.boat,1)
 assert.equal(await state('journal'),null)
 if(RELOAD==='1'){
  await p.reload({waitUntil:'load'})
  await p.evaluate(()=>document.fonts.ready)
 }
 await open()
 assert.match(await label('build'),/接着拼/)
 assert.match(await label('color'),/胭脂红/)
 if(!QUICK){
  await press('film')
  await press('hold')
  await see('skip')
  await press('skip')
  await press('browse')
  assert.equal((await state('bench')).steps.boat,1)
 }
 for(const index of tour){
  const kit=cabinets[index]
  if(index!==0)await press('rack [data-kit="'+index+'"]')
  await press('build')
  for(let i=index===0?1:0;i<kit.steps.length;i++){
   await stable()
   const expected=String(i+1).padStart(2,'0')
   await p.waitForFunction(token=>document.getElementById('bb-step').textContent.includes(token+' / '),expected,{timeout:8200})
   await see(row(i))
   console.log(kit.key,expected,await label('step'))
   if(i===2)await shot('step-'+kit.key)
   if(!TOUCH&&i%2){
    const order=await locate(row(i)).evaluate(el=>Array.from(el.parentElement.children).indexOf(el)+1)
    await p.keyboard.press(String(order))
   }else await press(row(i))
  }
  await see('finish')
  await stable()
  assert.equal((await state('bench')).steps[kit.key],kit.steps.length)
  await shot('built-'+kit.key)
  await press('browse')
 }
 await press('close')
 if(!QUICK){
  await press('#start')
  await see('#next')
  await p.waitForSelector('body[data-view=night]')
  await press('#next')
  await p.waitForSelector('body[data-view=fire]')
  await shot('lacquer')
  await press('#menu')
  assert((await state('journal')).v===3)
 }
 console.log('WORKSHOP VERIFIED',JSON.stringify(await state('bench')))
},{reducedMotion:'reduce'})
