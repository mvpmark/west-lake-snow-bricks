import {Lake} from '../game/graphics/lake.js'
import {Passage} from '../game/passage.js'
import {landmarks} from '../game/atlas.js'
import {freshTour} from '../game/graphics/camera.js'
import {readFileSync} from 'node:fs'
import {strict as assert} from 'node:assert'
const {W=850,H=512,REPEAT=6,BIN='static/lake.wasm'}=process.env
const canvas={getContext:()=>({putImageData(){}}),getBoundingClientRect:()=>({width:+W,height:+H})}
globalThis.ImageData=class{constructor(data){this.data=data}}
globalThis.window={innerWidth:+W,innerHeight:+H,devicePixelRatio:1}
globalThis.document={createElement:()=>canvas}
const lake=await Lake.create(canvas,readFileSync('static/huxin.snow'),{quality:'paper',cpu:readFileSync(BIN)})
const keys=process.argv.slice(2)
const q=keys.length?keys:['night','look.2','path.0.72','sip.1','greet','boatman','unveil.0.89','share','garden.3']
const median=a=>a.slice().sort((a,b)=>a-b)[Math.floor(a.length*.5)]
const results=[]
for(const label of q){
 const g=new Passage(),w=g.w
 const [what,id,pc]=label.split('.')
 const p=pc?+pc/100:.64
 w.scene=what
 w.clock=79
 w.t=p*(g.timed||6)
 w.trail=p
 w.flame=.98
 w.sight=Number(id)||0
 w.cups=Number(id)||0
 w.boat=['night','fire'].includes(what)?0:what==='look'?.429:1
 w.stove=what==='share'?p:0
 if(g.timed)g.progress(p)
 g.heldImage=.426
 const tour=what==='garden'?freshTour(Number(id)):null
 if(tour&&pc){
  const poi=landmarks(lake,+id)[+pc]
  const where=label.split('.')[3],d=where?poi.stops[+where-1]:poi
  Object.assign(tour,{center:d.p,r:d.r,a:d.dir,b:d.b})
 }
 const time=[],model=[],water=[],air=[],tris=[]
 for(let i=-2;i<+REPEAT;i++){
  w.clock+=.052
  w.t+=.013
  if(process.env.ORBIT&&tour){tour.a+=.041;tour.rush=10}
  const start=performance.now()
  lake.render(g,{x:0,y:0},tour,i<0)
  let dt=performance.now()-start
  if(i<0)continue
  time.push(Math.round(dt))
  tris.push(lake.renderer.info.render.triangles)
  const [t0,t1,t2]=lake.renderer.timing
  model.push(t0);water.push(t1);air.push(t2)
 }
 const pixels=lake.renderer.image.data
 for(let i=3;i<pixels.length;i+=16324)assert.equal(pixels[i],255)
 const ms=median(time)
 results.push(ms)
 console.log(label,ms+'ms',median(model)+' mesh',median(water)+' lake',median(air)+' air',Math.round(median(tris)/1000)+'k',time.join(','))
}
console.log(lake.width,lake.height, 'mean',Math.round(results.reduce((a,b)=>a+b)/q.length)+'ms')
lake.release()
