// An editorial cut of five actual tools. Camera movement and the tool
// choices use the interactive controls' view state, rendered at 24 Hz.
// Leave the final mechanism and all its editorial copy out of the film.
import {run} from './harness.mjs'
import {mkdirSync,existsSync} from 'node:fs'
import assert from 'node:assert/strict'
const {DIR='work/opening',START='0',STOP='456',STRIDE='1',REDO}=process.env
mkdirSync(DIR,{recursive:true})
await run(async page=>{
 await page.evaluate(async()=>{
  const app=window.__snow
  app.freezeFrame=true
  app.set('muted',true)
  const b=app.bench
  b.queue=()=>{}
  await b.show()
  if(!b.ready)throw Error('workbench failed')
  b.dialog.insertAdjacentHTML('beforeend','<div id="veil"></div>')
  await document.fonts.ready
 })
 await page.addStyleTag({content:`
   *,*:before,*:after{transition:none!important;animation:none!important;cursor:none!important}
   *:focus{outline:none!important}
   #veil{position:fixed;z-index:8;inset:0;background:#051220;pointer-events:none}
 `})
 const now=Date.now()
 for(let i=+START;i<Math.min(+STOP,456);i+=+STRIDE){
  const path=DIR+'/'+String(i).padStart(5,'0')+'.jpg'
  if(existsSync(path)&&!REDO)continue
  const data=await page.evaluate(i=>{
   const a=window.__snow,b=a.bench,t=i/24
   const phase=i<108?'boat':i<180?'xray':i<300?'timber':i<396?'bell':'guest'
   const ease=x=>x<=0?0:x>=1?1:x*x*(3-2*x)
   const open=(n,pale=false)=>{
    b.select(n);b.light=pale;b.tint()
   }
   if(b.phase!==phase){
    if(phase==='boat')open(0)
    if(phase==='xray'){
     open(1,true)
     b.book.open()
     b.book.layer(3)
    }
    if(phase==='timber'){
     open(1);b.changeMode('auto');b.stopWatch()
    }
    if(phase==='bell'){
     open(4,true);b.changeMode('fine',3)
    }
    if(phase==='guest'){
     open(2)
     b.night.set(true,false)
     const n=b.night
     n.clock=()=>{
      n.ctx.clearRect(0,0,n.paper.width,n.paper.height)
      n.draw(n.ctx,n.paper.width,n.paper.height,1/24)
     }
    }
    b.phase=phase
   }
   let enter=1,step=-1
   const v=b.view
   if(phase==='boat'){
    v.yaw=b.kit.yaw-.168+.107*t
    v.pitch=.336-.104*ease((t-1.3)/2.36)
    v.spread=ease((t-.522)/1.42)*(1-ease((t-2.506)/1.405))
    b.slider()
   }else if(phase==='xray'){
    const f=(i-108)/72
    v.yaw=b.kit.yaw+.073-.648*f
    v.pitch=.271+.097*f
    v.zoom=1+.092*ease(f)
   }else if(phase==='timber'){
    const elapsed=i-180
    step=Math.min(12,Math.floor(elapsed/8))
    const done=elapsed>=104
    b.built=done?13:step
    b.instructions();b.stopWatch()
    v.count=step+1
    b.canvas.classList.remove('tracing')
    if(!done)enter=Math.min(1,(elapsed-8*step+1)/7.789)
    v.yaw=b.kit.yaw-.69+.828*(elapsed/120)
    v.pitch=.344-.131*elapsed/120
   }else if(phase==='bell'){
    const elapsed=i-300,n=Math.min(12,Math.floor(elapsed/7))
    const book=b.fine.plan
    if(n!==b.gold){
     book.visit(n<8?3:n<10?4:5)
     book.record.hand=[3,1,4,Math.min(n,8),Math.min(2,Math.max(0,n-8)),Math.max(0,n-10)]
     b.fine.refresh();b.gold=n
    }
    const j=(elapsed%7)/6
    if(n<12){
     step=book.current
     v.seats=[...book.seated(),step]
     enter=ease(j/.671)
    }
    v.pitch=.133-.081*ease(elapsed/95)
    if(n<8){
     const a=b.fine.facing(step)
     const dest=n<7?b.fine.facing(book.layer[n+1]):b.kit.yaw
     const da=Math.atan2(Math.sin(dest-a),Math.cos(dest-a))
     v.yaw=a+da*ease((j-.328)/.672)
    }else v.yaw=b.kit.yaw-.148*ease((elapsed-59)/36)
   }else{
    const f=(i-396)/60
    b.night.time=f*2.5
    v.yaw=b.kit.yaw-.195+.575*f
    v.pitch=.325+.126*f
    v.wick.x=.162+.687*ease(f)
    v.wick.y=.087+.136*(1-ease(f/.252))+.116*ease((f-.795)/.205)
     +.037*Math.sin(Math.PI*ease((f-.373)/.37))
   }
   b.render(false,enter,step)
   document.getElementById('veil').style.opacity=(1-ease(i/11)*ease((455-i)/13)).toFixed(3)
   return [phase,b.studio.parts.length]
  },i)
  assert.ok(data[0]==='bell'?data[1]===20:data[1]>200)
  await page.screenshot({path,type:'jpeg',quality:98})
  if(i%48===0||+STRIDE>1)console.log(i,...data,Math.round((Date.now()-now)/1000))
 }
 console.log('recorded prelude',Math.round((Date.now()-now)/1000))
})
