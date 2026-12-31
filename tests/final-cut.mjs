// Shoot the entire optional #ending route at a fixed 24 Hz, without
// a montage or synthetic intermediate frames. Runs on the instrumented
// offline build, which shares all renderers and choreography with production.
import {existsSync,writeFileSync} from 'node:fs'
import {run} from './harness.mjs'
import {time} from '../game/passage.js'
import {sampleReturn} from '../game/lastlight.js'
const {DIR='work/film',Q='paper',START=0,STOP=1332,STRIDE=1,PROOF='yes',REDO,SELECTION}=process.env
const fps=24,total=1332,secs=total/fps
const opening=time.boatman,atRest=opening+time.unveil,example=sampleReturn()
const timeline={opening,atRest,fps,secs,clock:example.clock}
await run(async p=>{
 const begin=Date.now()
 await p.evaluate(async({q,proof,timeline})=>{
  const n=window.__snow;n.freezeFrame=true
  n.set('quality',q);n.set('muted',true);n.set('voices',true);n.set('reduced',false)
  n.saved=null
  await Promise.all([document.fonts.load('400 44px Iansui'),document.fonts.load('400 72px Writing')])
  await n.start(false,false,true)
  const l=n.lake
  if(proof){
   l.proof=true;l.level=2;l.width=innerWidth;l.height=innerHeight;l.renderer.setSize(l.width,l.height,false)
   l.waterTarget.setSize(Math.ceil(l.width*.58),Math.ceil(l.height*.58))
  }
  window.tape=timeline
  console.log(l.paper?'paper':'webgl',l.width,l.height,n.g.w.clock)
 },{q:Q,proof:PROOF!=='no',timeline})
 await p.addStyleTag({content:`
 *,*::after,*::before {animation:none!important; transition:none!important}
 #tools,#next,#quiet,#restore,#other,#clean,#toast,#startup{visibility:hidden!important}
 #credit,#veil{position:fixed;pointer-events:none;z-index:504}
 #veil{inset:0;background:#010710;opacity:0}
 #credit{bottom:1.93vh;right:2.37vw;font:400 .82vw/1.4 Georgia,serif;color:#ebe8db;letter-spacing:.026em;text-shadow:0 1px 4px #020f21;opacity:0}
 `})
 await p.evaluate(()=>{
  document.body.insertAdjacentHTML('beforeend','<aside id="credit">Contains modified Copernicus Sentinel data 2024　 ·　 © OpenStreetMap contributors</aside><aside id="veil"></aside>')
 })
 const selected=SELECTION?SELECTION.split(',').map(Number):Array.from({length:Math.ceil((Math.min(+STOP,total)-START)/STRIDE)},(_,i)=>+START+i*Number(STRIDE))
 for(const i of selected){
  const path=DIR+'/'+String(i).padStart(5,'0')+'.jpg'
  if(existsSync(path)&&!REDO&&i<atRest*fps-1)continue
  await p.evaluate(i=>{
   const n=window.__snow,g=n.g,c=n.ending.coda
   const {opening,atRest,fps,secs,clock}=window.tape
   const time=i/fps
   const stage=time<opening?'boatman':time<atRest?'unveil':'mirror'
   const age=stage==='boatman'?time:stage==='unveil'?time-opening:time-atRest
   g.w.clock=clock+time
   if(g.stage!==stage)g.to(stage)
   g.w.t=age
   if(g.timed)g.progress(age/g.timed)
   n.flash=0
   if(stage==='mirror'){
    if(i===1085)c.begin('hold')
    if(i===1166)c.release('hold')
    if(i===1200)c.begin('tap')
    if(i===1204)c.release('tap',true)
    if(i===1310&&(!c.hearth.quiet||c.hearth.warm!==1))throw Error('missing held flame')
   }
   n.updateUI(true)
   n.snow.draw(g.w.clock,false,false,stage!=='boatman')
   n.render(time<opening+10.37)
   const f=(a,b)=>{const u=Math.min(1,Math.max(0,(time-a)/(b-a)));return u*u*(3-2*u)}
   document.getElementById('credit').style.opacity=.817*(f(21.98,22.77)*(1-f(25.24,26.469))+f(50.2,51.1))
   document.getElementById('veil').style.opacity=1-f(0,.713)*(1-f(secs-.93,secs-.084))
  },i)
  if(!existsSync(path)||REDO){
   const data=await p.screenshot({quality:97,type:'jpeg',timeout:90000})
   writeFileSync(path,data)
  }
  if(i%48===0||SELECTION||i===+START||i===total-1)console.log('frame',i,((Date.now()-begin)*.001).toFixed(2))
 }
})
