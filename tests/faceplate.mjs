import {run} from './harness.mjs'
import {lastTurn,prefix} from './last-turn.mjs'
import assert from 'node:assert/strict'
const sizes=(process.argv.slice(2).join(' ')||'320x568 360x640 375x812 390x844 430x932 640x740 768x1024 900x900 1020x989 1024x940 1133x824 1218x825 1440x900 1920x1080 2266x960 568x320 667x375 740x360 844x390 915x412 1024x600 1280x640').split(' ')
await run(async(page,shot)=>{
 const d=lastTurn()
 await page.evaluate(async d=>{
  const n=window.__snow;n.freezeFrame=true;n.set('quality','paper');n.set('muted',true)
  n.saved=d;await n.start(false)
  await Promise.all([document.fonts.load('400 50px Iansui'),document.fonts.load('400 50px Writing')])
 },d)
 await page.addStyleTag({content:'*,*::before,*::after{transition:none!important;animation:none!important}'})
 const misses=[]
 for(const size of sizes){
  const [width,height]=size.split('x').map(Number)
  await page.setViewportSize({width,height})
  const note=await page.evaluate(async()=>{
   const n=window.__snow
   n.resize()
   n.ending.draw(innerWidth,innerHeight)
   const c=n.ending.coda
   const $=id=>document.querySelector(id)
   const errors=[]
   const all=s=>Array.from(document.querySelectorAll(s))
   const rect=s=>$(s).getBoundingClientRect()
   const overlaps=(a,b)=>Math.min(a.right,b.right)-Math.max(a.x,b.x)>.5&&Math.min(a.bottom,b.bottom)-Math.max(a.y,b.y)>.5
   const list=all('#end button, #tools .orb,.model-title,#wheel-legend,#breath,.wordmark h2,.attrib,.hearth-label')
   for(const b of list){
    const r=b.getBoundingClientRect()
    if(r.width===0||r.height===0)continue
    const name=b.id||b.textContent.slice(0,7)
    if(r.x<-.5||r.y<-.5||r.right>innerWidth+.5||r.bottom>innerHeight+.5)errors.push([name,'clip',Math.round(r.right),Math.round(r.bottom)])
    if(b.matches('button')&&document.elementFromPoint(r.x+r.width/2,r.y+r.height/2)?.closest('button')!==b)errors.push([name,'blocked'])
    for(const a of list.slice(0,list.indexOf(b))){
     if(overlaps(r,a.getBoundingClientRect()))errors.push([name,'overlap',a.id||a.textContent.slice(0,8)])
    }
   }
   const card=$('.reflection')
   if(card.scrollWidth>card.clientWidth+2||card.scrollHeight>card.clientHeight+2)errors.push(['scroll',card.scrollWidth-card.clientWidth,card.scrollHeight-card.clientHeight])
   return errors
  })
  if(note?.length){console.log('MISMATCH',size,JSON.stringify(note));misses.push(size)}
  await shot('frame'+size)
 }
 assert.deepEqual(misses,[])
})
