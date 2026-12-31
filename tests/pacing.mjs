// Run against the public JS (PRODUCTION=1) with the default renderer,
// recording frame intervals without ever pausing for screenshots.
import {run} from './harness.mjs'
import assert from 'node:assert/strict'
const {LITE,TOUCH}=process.env
await run(async(p,shot)=>{
 await p.evaluate(lite=>{
  if(lite)localStorage.setItem('westlake.taoan.v3.settings',JSON.stringify({quality:'paper'}))
  location.hash='ending'
 },!!LITE)
 await p.reload()
 await p.evaluate(()=>document.fonts.ready)
 const start=Date.now()
 const b=p.locator('[data-go=screen]')
 if(TOUCH)await b.tap()
 else await b.click()
 await p.waitForSelector('body[data-view="boatman"]',{timeout:100000})
 console.log('loaded in',Date.now()-start)
 const times=await p.evaluate(()=>new Promise(resolve=>{
  const d={}
  function count(clock){
   const scene=document.body.dataset.view
   ;(d[scene]??=[]).push(clock)
   if(scene==='mirror'&&clock-d[scene][0]>2000)return resolve(d)
   requestAnimationFrame(count)
  }
  requestAnimationFrame(count)
 }))
 const measure=(name,seq)=>{
  const tl=seq.map((t,i)=>i?t-seq[i-1]:0).slice(1).sort((a,b)=>a-b)
  const q=n=>Math.round(tl[Math.floor(n*(tl.length-1))])
  const span=(seq.at(-1)-seq[0])*.001
  console.log(name,span.toFixed(3)+'s',(tl.length/span).toFixed(1)+' fps','median p90 p99 max',q(.5),q(.9),q(.99),q(1))
 }
 for(const [s,seq] of Object.entries(times))measure(s,seq)
 const all=times.unveil
 assert.ok(all?.length)
 const at=[0,9.65,16.6,23.21,28.91,100]
 for(let i=0;i<5;i++)measure(['ascent','satellite','escapement','sutra','landing'][i],all.filter(t=>(t-all[0])/1000>=at[i]&&(t-all[0])/1000<at[i+1]))
 await shot('end')
 assert.equal(await p.locator('#home h1').textContent(),'湖心亭看雪')
})
