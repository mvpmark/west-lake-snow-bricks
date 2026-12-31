import {Passage,sights} from '../game/passage.js'
import {run} from './harness.mjs'
function specimens(){
 const g=new Passage()
 const states={}
 function shot(label){
  states[label]=structuredClone({w:g.w,g:g.g,skin:g.heldImage,note:g.note,quiet:g.quietFade,edge:g.edgeFade})
 }
 const dt=n=>{while(n>0){g.update(Math.min(n,2));n-=2}}
 const at=t=>dt(t-g.w.t)
 dt(2);shot('night');g.skip();shot('fire')
 g.hush(true);dt(1.7);shot('quiet');g.hush(false);dt(1.72)
 g.down();dt(1.77);shot('release');dt(3.45);shot('tie');g.up()
 at(7);shot('cast');g.skip()
 for(const i of [3,1,0,2]){
  g.choose(i);dt(1.8);shot('look'+i);g.down();dt(2.34);shot('read'+i);g.up();at(2.9);shot('glide'+i);g.skip()
 }
 at(4);shot('land');at(9.92);shot('shore');g.skip()
 g.down();dt(4.21);shot('foot')
 g.inspect(0);dt(1.53);shot('feet');dt(2);g.down()
 dt(10.07);shot('bell');g.inspect(1);dt(1.57);shot('listen');dt(2)
 g.down();dt(1.74);shot('pillar');g.inspect(2);dt(1.674);shot('verse');dt(2)
 g.down();dt(4.6);g.up();at(2);shot('meet');at(6.45);shot('surprise');at(8.42);shot('greet');g.skip();shot('join');g.down();dt(1.86);g.up()
 for(let i=0;i<3;i++){dt(1.9);shot('cup'+i);g.down();dt(1.842);shot('sip'+i);dt(.2);g.up();if(i!==2){at(1.42);shot('refill'+i);g.skip()}}
 shot('ask');g.down();dt(1.308);g.up();dt(3.96);shot('answer');g.skip();shot('go');g.down();dt(1.57);g.up();dt(3.1);shot('part');g.skip();dt(3.484);shot('low');at(8.548);shot('boatman');g.advance()
 for(const t of [1.2,4.75,7.7,9.64,10.6,11.29,11.97,12.43,13,13.63,14.28,14.84,15.41,16.8,17.56]){at(t);shot('sky'+Math.round(t*10))}
 g.advance();dt(3.5);shot('mirror');g.to('share');dt(2);shot('share')
 g.down();dt(2.644);shot('warm');g.up();dt(1.33);shot('hands')
 return states
}
const targets=process.argv.slice(2),states=specimens()
await run(async(page,shot)=>{
 const wants=t=>!targets.length||targets.includes(t)
 if(wants('title'))await shot('title')
 await page.evaluate(()=>window.__snow.freezeFrame=true)
 for(const p of ['place','article','play','menu','settings','credit']){
  if(!wants(p))continue
  await page.evaluate(p=>window.__snow.reader.show(p),p)
  await shot(p)
  await page.evaluate(()=>window.__snow.reader.close())
 }
 await page.evaluate(async q=>{
  const n=window.__snow
  if(q)n.set('quality',q)
  await n.start(true)
  console.log('loaded '+n.g?.stage+' '+n.lake?.paper)
 },process.env.Q||null)
 await page.addStyleTag({content:'*,*::before,*::after{transition:none !important;animation:none !important}'})
 if(process.env.BOOK)await page.evaluate(()=>{
  const l=window.__snow.lake,w=innerWidth,h=innerHeight
  l.proof=true;l.level=2;l.width=w;l.height=h;l.renderer.setSize(w,h,false)
  l.waterTarget.setSize(Math.ceil(w*.58),Math.ceil(h*.58))
  document.body.classList.add('proof')
 })
 if(process.env.BOOK)await page.addStyleTag({content:'body.cleanframe #hud,body.cleanframe #tools,body.cleanframe #tour,body.cleanframe #restore{visibility:hidden}body.cleanframe #dusk{opacity:.36}'})
 const labels=targets.length?targets:Object.keys(states).concat(['node','review','counter','meaning','tour0','tour3'])
 for(const label of labels){
  const data=states[label]||(['review','node','counter','trial','trial2','meaning'].includes(label)||label.startsWith('tour')||label.startsWith('walk')||label.startsWith('sail')?states.mirror:null)
  if(!data)continue
  await page.evaluate(({label,data})=>{
   const n=window.__snow,g=n.g
   if(document.body.classList.contains('proof'))document.body.classList.toggle('cleanframe',/^(read|sip|cup|walk|sail|tour|answer|boatman|meet|foot|verse|listen)/.test(label))
   Object.assign(g,{w:data.w,g:data.g,note:data.note,quietFade:data.quiet,edgeFade:data.edge,heldImage:data.skin})
   n.tour=null;n.scene(g.stage)
   if(label.startsWith('tour')){const [j,i,k]=label.slice(4).split('.').map(Number);n.tourBegin(j);if(i>=0){n.atlas.visit(i);n.atlas.move(3);if(k>=0){n.atlas.aim(k);n.atlas.move(3)}}}
   if(label.startsWith('walk')){
    const [j,i]=label.slice(4).split('.').map(Number)
    n.tourBegin(j);n.walk.enter()
    if(i>=0){
     n.walk.select(i)
     for(let k=0;k<177;k++)n.walk.update(.258,()=>0)
     n.tour.age=n.walk.p.age
    }
   }
   if(label.startsWith('sail')){
    const [i,view,chart]=label.slice(4).split('.').map(Number)
    n.tourBegin(0);n.ferry.enter()
    if(view===1)document.getElementById('boat-view').click()
    if(i>0){
     n.ferry.select(i)
     for(let t=0;t<525;t++){
      n.ferry.update(.24,()=>0)
      if(n.ferry.p.age>7.3&&view===2||!n.ferry.p.route.length&&n.ferry.p.idle>3.2)break
     }
     n.tour.age=n.ferry.p.age
    }
    if(chart===1)n.reader.show('chart')
   }
   n.warmTime=g.w.clock;n.flash=0;n.updateUI(true);n.ending.resize()
   if(label==='trial'||label==='trial2')n.ending.experiment()
   if(label==='trial2')n.ending.experiment('call')
   if(label==='node')n.ending.node('tied')
   if(label==='review'||label==='counter')n.ending.review()
   if(label==='counter')n.ending.study(true)
   n.snow.draw(23.2,false,false,g.w.quiet||['mirror','unveil'].includes(g.stage))
   n.render(true)
   if(label==='meaning')n.reader.show('meaning')
  },{label,data})
  await shot(label)
  if(process.env.ART&&(label==='mirror'||label.startsWith('tour')||label.startsWith('walk')||label.startsWith('sail'))){
   const here=label==='mirror'?'letter':'photo'
   const before=await page.evaluate(()=>JSON.stringify([window.__snow.g.w,window.__snow.tour]))
   await page.locator(here==='letter'?'#letter':'#take-picture').click()
   await page.waitForFunction(n=>document.querySelectorAll('.save-links a').length===n,here==='letter'?1:2,{timeout:41000})
   await page.locator('#printable img').evaluate(image=>image.decode())
   await shot(label+'-art')
   for(let i=0;i<(here==='letter'?1:2);i++){
    const [file]=await Promise.all([page.waitForEvent('download'),page.locator('.save-links a').nth(i).click()])
    await file.saveAs((process.env.DIR||'work/ui')+'/'+label+'-'+i+'.png')
   }
   await page.locator('#close').click()
   const after=await page.evaluate(()=>JSON.stringify([window.__snow.g.w,window.__snow.tour]))
   if(before!==after)throw new Error('printing moved a camera or story time')
  }
  await page.evaluate(()=>window.__snow.reader.close())
 }
 console.log('sound',await page.evaluate(()=>Object.keys(window.__snow.music.buffers)))
})
