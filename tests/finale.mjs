import {lastTurn} from './last-turn.mjs'
import {time} from '../game/passage.js'
import {run} from './harness.mjs'
const view=process.argv.slice(2)
const saved=lastTurn()
await run(async(page,shot)=>{
 await page.evaluate(async({saved,q,reduced,book})=>{
  const n=window.__snow;n.freezeFrame=true
  n.set('quality',q);n.set('reduced',reduced);n.set('muted',true)
  await Promise.all([document.fonts.load('400 40px Iansui'),document.fonts.load('400 72px Writing')])
  await n.start(true)
  if(!n.g)throw Error('Lake did not start')
  n.g.w=saved;n.g.to('boatman')
  const l=n.lake
  if(book){
   l.proof=true;l.level=2;l.width=innerWidth;l.height=innerHeight;l.renderer.setSize(l.width,l.height,false)
   l.waterTarget.setSize(Math.ceil(l.width*.58),Math.ceil(l.height*.58))
  }
  console.log('Opening the ending',l.paper?'CPU':'GPU',l.width,l.height)
 },{saved,q:process.env.Q||'paper',reduced:!!process.env.CALM,book:!!process.env.BOOK})
 await page.addStyleTag({content:'*,*::before,*::after{transition:none !important;animation:none !important}'})
 for(const name of view){
  await page.evaluate(({t,s,time})=>{
   const n=window.__snow,g=n.g
   if(g.stage!==s)g.to(s)
   g.w.clock=(s==='boatman'?152:164.9)+t
   g.w.t=t;if(g.timed)g.progress(g.w.t/time[s])
   n.flash=0;n.updateUI(true);n.ending.resize()
   n.snow.draw(g.w.clock,false,n.prefs.reduced,s!=='boatman')
   n.render(true)
  },{t:name==='hub'?2.694:+name<0?time.boatman+Number(name):+name*time.unveil/35.6,s:name==='hub'?'mirror':+name<0?'boatman':'unveil',time})
  await shot(name)
 }
})
