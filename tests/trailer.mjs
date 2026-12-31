// Edit the actual game at a fixed 24 Hz. Stop before the last line and
// the new scene. The last insert is from the unlocked walk on the island.
import { mkdirSync, existsSync, writeFileSync } from 'node:fs'
import { strict as assert } from 'node:assert'
import {run} from './harness.mjs'
import {Passage,ease} from '../game/passage.js'
const {DIR='work/take',Q='paper',PROOF='',STRIDE='1',START='0',STOP='99999',RATE='24'}=process.env
const fps=+RATE
const g=new Passage()
const reel=[],cue=[]
const delay=t=>{while(t>1e-7){g.update(Math.min(1,t));t-=1}}
const go=()=>g.skip()
const off=()=>g.up()
const on=()=>g.down()
const act={on,off}
const hold=t=>{on();delay(t);off()}
const snapshot=()=>structuredClone({w:g.w,skin:g.heldImage,g:g.g,walk:g.moving,edge:g.edgeFade,note:g.note})
function roll(name,scene,length,label='',motions={}){
 const n=Math.round(length*fps),start=reel.length
 const keys=new Map(Object.entries(motions).map(([s,op])=>[Math.round(Number(s)*fps),op]))
 cue.push([name,reel.length/fps,length,g.stage,+g.w.t.toFixed(4),+g.w.clock.toFixed(4)])
 for(let j=0;j<n;j++){
  if(keys.has(j))act[keys.get(j)]()
  assert.equal(g.stage,scene,name+' '+g.stage+' t='+g.w.t)
  reel.push({label,name,sec:j/fps,time:(start+j)/fps,length,frame:snapshot()})
  if(name!=='cover'&&name!=='orchard')g.update(1/fps)
 }
}
roll('cover','night',3,'cover')
delay(.57);roll('night','night',4,'words')
go();delay(1.18);roll('fire','fire',3,'all',{'.71':'on'})
off();delay(.124);roll('cast','cast',4,'clean')
go()
g.choose(0);on();delay(.75);roll('causeway','look',2.5,'clean')
off();go();g.choose(1);delay(.11)
roll('glimpse','look',3.5,'all',{'.5':'on'})
off();go()
g.choose(2);on();delay(.284);roll('seed','look',2.5,'clean')
off();go();g.choose(3);hold(2.39);go()
delay(1.5);roll('isle','land',4,'words')
go();on();delay(10.76)
roll('passage','path',3.5,'all')
g.inspect(1)
roll('chime','path',2.5,'clean')
delay(1.146);hold(5.41);assert.equal(g.stage,'greet')
delay(4.68-g.w.t)
roll('guest','greet',4.25,'words')
go();hold(1.27)
roll('wine','sip',2.5,'all',{'.37':'on'})
off();delay(.483);roll('pour','refill',2,'clean')
go();roll('cup','sip',2.5,'clean',{'.187':'on'})
off();go()
roll('three','sip',2.5,'clean',{'.24':'on'})
off();hold(1.176);go();hold(1.216)
delay(6.428);roll('return','part',3,'clean')
go();delay(.094);roll('oar','boatman',3,'words')
roll('orchard','boatman',3.25,'end')
assert.ok(reel.length===fps*55.5)
mkdirSync(DIR,{recursive:true})
writeFileSync(DIR+'/cue.json',JSON.stringify(cue,null,1))
if(process.argv.includes('plan')){console.log(cue);process.exitCode=0}
else await run(async page=>{
 const now=Date.now()
 await page.evaluate(()=>{
  window.__snow.freezeFrame=true
 })
 await page.addStyleTag({content:`
 *,*::before,*::after{transition:none!important;animation:none!important}
 #tools .bar,#next,#quiet,#clean,#restore,#other,#toast,#startup,.garden-link,.home-foot{visibility:hidden!important}
 body[data-reel=clean] #hud,body[data-reel=clean] #tools,body[data-reel=end] #tools,body[data-reel=end] #tour{visibility:hidden}
 body[data-reel=clean] #dusk{opacity:.34}
 body[data-reel=cover] .boarding{visibility:hidden}
 .reel-end{position:fixed;inset:0;z-index:501;background:linear-gradient(transparent 32%,#08162855 52%,#031220dc 100%);display:flex;justify-content:flex-end;align-items:center;flex-direction:column;color:#f8f1dd;letter-spacing:.25em}
 .reel-end h2{font:400 4.64vw/1.42 var(--brush);text-shadow:0 0 .73em #0b1b2a;letter-spacing:.18em;padding-left:.18em}
 .reel-end p{font:400 1.06vw/1.7 var(--serif);margin:1.05em auto 4.06em;color:#edcea0;letter-spacing:.38em}
 .reel-end small{font-size:.76vw;letter-spacing:.046em;color:#bed0d9;margin-bottom:2.7em}
 .screen-dim{position:fixed;inset:0;z-index:502;background:#051220;pointer-events:none}
 `})
 await page.evaluate(()=>{
  document.body.insertAdjacentHTML('beforeend','<aside class="reel-end" style="display:none"><h2>湖心亭看雪</h2><p>第三卷　·　积木西湖</p><small>© OpenStreetMap contributors　 ·　Copernicus DEM　 ·　Blender 3D</small></aside><div class="screen-dim" style="opacity:0"></div>')
 })
 let opened=false
 const capture=async i=>{
  const path=DIR+'/'+String(i).padStart(5,'0')+'.jpg'
  if(existsSync(path)&&!process.env.REDO)return
  const shot=reel[i]
  if(shot.label!=='cover'&&!opened){
   await page.evaluate(async({q,proof})=>{
    const n=window.__snow
    n.set('quality',q)
    await n.start(true)
    const lake=n.lake
    console.log('renderer',lake.device,lake.paper)
    if(proof){
     const w=innerWidth,h=innerHeight;lake.proof=true;lake.level=2
     lake.width=w;lake.height=h;lake.renderer.setSize(w,h,false)
     lake.waterTarget.setSize(Math.ceil(w*.579),Math.ceil(h*.579))
    }
   },{q:Q,proof:!!PROOF})
   opened=true
  }
  await page.evaluate(({shot,dim})=>{
   const {label,name,sec,time,length,frame}=shot
   const n=window.__snow
   const h=document.body
   h.dataset.reel=label
   document.querySelector('.screen-dim').style.opacity=dim
   if(label==='cover'){n.snow.draw(time+1.22,true,false);return}
   const g=n.g,stage=frame.w.scene
   Object.assign(g,{w:frame.w,g:frame.g,note:frame.note,heldImage:frame.skin,moving:frame.walk,edgeFade:frame.edge})
   if(label==='end'){
    if(!n.tour){
     n.tourBegin(1);n.walk.enter();n.walk.select(1)
     for(let k=0;k<182;k++)n.walk.update(.24,()=>0)
     n.still={...n.walk.p}
    }
    n.walk.p.yaw=n.still.yaw-.023+sec*.012
    n.walk.p.pitch=n.still.pitch+.045-sec*.014
    n.tour.age=71.742+sec
    const end=document.querySelector('.reel-end')
    end.style.display='flex'
    end.style.opacity=Math.min(1,Math.max(0,(sec-.12)*1.63))
   }else if(n.shot!==name)n.scene(stage)
   n.shot=name
   n.flash=0
   n.updateUI(true)
   n.snow.draw(4+time,false,false)
   n.render(true)
  },{shot,dim:1-ease(shot.time,0,.721)*ease(shot.time,55.5,54.735)})
  await page.screenshot({path,type:'jpeg',quality:98})
  if(i%48===0||+STRIDE!==1)console.log(i,shot.name,((Date.now()-now)/1000).toFixed(2))
 }
 for(let i=+START;i<Math.min(reel.length,+STOP);i+=+STRIDE)await capture(i)
 console.log('recorded',DIR,Math.round((Date.now()-now)/1000))
})
