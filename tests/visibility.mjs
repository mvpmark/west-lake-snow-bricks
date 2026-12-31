// Compare final pixels while hands, lamps and the camera move.
import {Lake} from '../game/graphics/lake.js'
import {Passage} from '../game/passage.js'
import {freshTour} from '../game/graphics/camera.js'
import {readFileSync} from 'node:fs'
import assert from 'node:assert/strict'
const {W=578,H=386,REPEAT=2,REFERENCE='static/lake.wasm'}=process.env
const canvas={getContext:()=>({putImageData(){}}),getBoundingClientRect:()=>({width:+W,height:+H})}
globalThis.ImageData=class{constructor(data){this.data=data}}
globalThis.window={innerWidth:+W,innerHeight:+H,devicePixelRatio:1}
globalThis.document={createElement:()=>canvas}
const names=['reference','bounded']
const lakes=[]
for(const fn of names){
 const lake=await Lake.create(canvas,readFileSync('static/huxin.snow'),{quality:'paper',cpu:readFileSync(fn==='reference'?REFERENCE:'static/lake.wasm')})
 const profiles=lake.records.flatMap(batch=>Array.from(new Set(batch),g=>lake.renderer.available.get(g)))
 assert.ok(profiles.filter(p=>p.flag===32).length>10)
 if(fn==='reference')for(const p of profiles)p.flag=0
 lakes.push(lake)
}
const order=process.argv.slice(2)
const labels=order.length?order:['night','greet','boatman','share','garden.0','garden.1','garden.3','look.1','sip.1','path.0.72']
let mismatch=0
for(const label of labels){
 const g=new Passage(),w=g.w
 const [what,id,pc]=label.split('.')
 w.scene=what;w.clock=83;w.t=(pc?+pc/100:.693)*(g.timed||6)
 w.trail=.7;w.flame=.98;w.sight=Number(id)||0
 w.cups=Number(id)||0
 w.boat=['night','fire'].includes(what)?0:what==='look'?.429:1
 w.stove=what==='share'?.5:0
 if(g.timed)g.progress(.61)
 g.heldImage=.426
 const tour=what==='garden'?freshTour(Number(id)):null
 let delta=0,peak=0
 for(let i=-1;i<+REPEAT;i++){
  w.clock+=.051;w.t+=.034
  if(tour)tour.a+=.019
  const pan={x:i<=0?0:i%2?.341:-.18,y:i<=0?0:.017*(i-1)}
  for(let idx=0;idx<lakes.length;idx++){
   const j=(idx+i+1)%lakes.length,l=lakes[j]
   l.renderer.load=61;l.renderer.antialias=false
   l.render(g,pan,tour,true)
   if(tour)assert.equal(l.testRanges,tour.r<72)
  }
  for(let k=1;k<lakes.length;k++){
   const a=lakes[0].renderer.image.data,b=lakes[k].renderer.image.data
   if(!Buffer.from(a.buffer,a.byteOffset,a.length).equals(Buffer.from(b.buffer,b.byteOffset,b.length))){
    let n=0
    for(let l=0;l<a.length;l++){
     let q=Math.abs(a[l]-b[l])
     if(!q)continue
     peak=Math.max(peak,q);delta+=q;n++
    }
    mismatch+=n
   }
  }
 }
 assert.equal(delta,0,label+' peak difference '+peak)
 console.log('identical',label,Number(REPEAT)+1)
}
for(const s of lakes)s.release()
console.log('Differences',mismatch)
assert.equal(mismatch,0)
