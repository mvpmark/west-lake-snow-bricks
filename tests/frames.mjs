// Reproducible camera/budget checks for the Blender archive on headless Chromium.
import {chromium} from 'playwright'
import {build} from 'esbuild'
import {readFileSync,writeFileSync,mkdirSync} from 'node:fs'
import {resolve} from 'node:path'
const {Q='balanced',W=1136,H=672,DIR='work/gpu'}=process.env
mkdirSync(DIR,{recursive:true})
const shots=process.argv.slice(2)
const code=(await build({stdin:{resolveDir:resolve('.'),contents:`
import { Passage, route, time } from './game/passage.js'
import { Lake } from './game/graphics/lake.js'
import { freshTour } from './game/graphics/camera.js'
window.shot=async function(quality){
 const canvas=document.querySelector('canvas')
 const archive=Uint8Array.from(atob(document.querySelector('script[type="asset"]').textContent),c=>c.charCodeAt(0))
 const cpu=Uint8Array.from(atob(document.querySelector('script[type="raster"]').textContent),c=>c.charCodeAt(0))
 const lake=await Lake.create(canvas,archive,{quality,cpu})
 window.capture=(label)=>{
  const [what,arg,pct,value=0]=label.split('.'),g=new Passage(),w=g.w
  const p=isNaN(+pct)?.7:Number(pct)/100
  w.clock=13.743;w.scene=what;w.t=(time[w.scene]||4.724)*p
  w.trail=what==='path'?p:1
  w.boat=['night','cast','fire'].includes(what)?0:what==='look'?.077+.167*(arg|0):what==='glide'?.227:.956
  w.sight=Number(arg)||0
  w.cups=what==='sip'?Number(arg)||0:0
  w.order=what==='glide'?[0]:[0,1,2,3]
  w.flame=1;w.focusAge=3.41
  w.lastLook=0
  g.heldImage=p
  w.stove=what==='share'?p:0
  if(what==='path'&&arg!=='x'&&arg!==undefined)w.spot=Number(arg)
  if(['path','greet','join','sip','go','ask','refill','answer'].includes(what))w.boat=1
  if(g.timed)g.progress(p)
  const tour=what==='garden'?freshTour(+arg):null
  const it=${+(process.env.REPEAT||1)}
  if(it>1){for(let i=0;i<3;i++)lake.render(g,{x:+value*.1,y:0},tour)}
  const start=performance.now()
  const timing=[]
  for(let i=0;i<it;i++){
   w.clock+=.043
   const v=performance.now()
   lake.render(g,{x:+value*.1,y:0},tour,it===1)
   timing.push(Math.round(performance.now()-v)+(lake.paper&&${!!process.env.TRI}?'('+lake.renderer.timing.join('/')+')':''))
  }
  if(it>1)console.log(label,timing.join(','))
  if(${!!process.env.TRI}){
    const tris={}
    for(const m of lake.parts){
     if(m.visible&&(!lake.paper||lake.renderer.frustum.intersectsObject(m)))tris[m.name]=(tris[m.name]||0)+m.geometry.index.count/3
    }
    console.log(Object.entries(tris).sort((a,b)=>b[1]-a[1]).slice(0,12).map(k=>k.join(':')).join(' '))
  }
  const ms=Math.round((performance.now()-start)/it)
  const info=lake.renderer.info.render
  const rgba=canvas.toDataURL('image/jpeg',.92)
  return {stats:[ms,Math.round(performance.now()-start),info.triangles,info.calls,lake.width,lake.height],rgba}
 }
 return [lake.device,lake.paper,lake.info.structures.length,lake.width,lake.height]
}
`},bundle:true,write:false,minify:false,format:'iife'})).outputFiles[0].text
writeFileSync(resolve('work/pass.html'),'<meta charset=utf-8><style>body{margin:0}canvas{width:100vw;height:100vh}</style><canvas></canvas><script type="asset">'+readFileSync('static/huxin.snow').toString('base64')+'</script><script type="raster">'+readFileSync(process.env.BIN||'static/lake.wasm').toString('base64')+'</script><script>'+code+'</script>')
const browser=await chromium.launch({executablePath:process.env.CHROME||'/usr/bin/chromium',args:['--no-sandbox','--enable-unsafe-swiftshader','--disable-dev-shm-usage']})
try{
 const page=await browser.newPage({viewport:{width:+W,height:+H}})
 page.on('console',e=>{if(e.type()!=='warning')console.log(e.text())})
 page.on('pageerror',console.error)
 await page.setContent(readFileSync('work/pass.html','utf8'))
 console.log(await page.evaluate((q)=>window.shot(q),Q))
 for(const name of shots){
  const {stats,rgba}=await page.evaluate((nm)=>window.capture(nm),name)
  console.log(name,stats.join(' '))
  writeFileSync(resolve(DIR,name+'.jpg'),Buffer.from(rgba.split(',')[1],'base64'))
 }
} finally {await browser.close()}
