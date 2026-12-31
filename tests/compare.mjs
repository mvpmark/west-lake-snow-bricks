// Tests for registration, the swipe control and the distributed coordinates.
import { chromium,firefox,webkit } from 'playwright'
import { readFileSync as read,existsSync,mkdirSync } from 'node:fs'
import { resolve } from 'node:path'
import { pathToFileURL } from 'node:url'
import assert from 'node:assert/strict'
const {WK,FF,DIR='work/map-qa',QUICK,CHROME}=process.env
const input=process.argv[2]||'../Gallery/WestLake.html'
const url=/^https?:/.test(input)?input:pathToFileURL(resolve(input)).href
const offline=url.startsWith('file:')
const browser=await (WK?webkit:FF?firefox:chromium).launch(WK||FF?{}:{
 executablePath:CHROME||(existsSync('/usr/bin/chromium')?'/usr/bin/chromium':undefined),args:['--disable-dev-shm-usage','--no-sandbox']})
const q=JSON.parse(read('docs/plates/checkpoints.json','utf8'))
const errors=[]
mkdirSync(DIR,{recursive:true})
try{
 for(const [width,height] of QUICK?[[1366,808],[390,844]]:[[1366,808],[390,844],[812,375],[320,568],[1440,1024],[1024,768],[768,1024],[908,742]]){
  const touch=width<1000
  const p=await browser.newPage({viewport:{width,height},hasTouch:touch,locale:'zh-CN',acceptDownloads:true})
  const el=s=>p.locator(s)
  const tap=s=>touch?el(s).tap():el(s).click()
  const shot=async id=>{
   const err=await p.evaluate(async()=>{
    const vis=x=>x.getBoundingClientRect().width&&x.getBoundingClientRect().height
    const b=s=>document.querySelector(s).getBoundingClientRect()
    await Promise.all([...document.images].map(i=>i.decode()))
    const notices=[]
    if(document.documentElement.scrollWidth>innerWidth+1)notices.push('horizontal scroll')
    const buttons=[...document.querySelectorAll('button,header a,.links a')].filter(vis)
    const overlap=(a,b)=>a.left<b.right-1&&a.right>b.left+1&&a.top<b.bottom-1&&a.bottom>b.top+1
    for(let i=0;i<buttons.length;i++)for(let j=i+1;j<buttons.length;j++){
     if(overlap(buttons[i].getBoundingClientRect(),buttons[j].getBoundingClientRect()))notices.push(buttons[i].textContent+' / '+buttons[j].textContent)
    }
    const panel=b('#glass')
    if(Math.abs(panel.width-panel.height)>1)notices.push('stretched')
    if(Math.abs(panel.width-b('#edges').width)>.1||Math.abs(panel.height-b('#render').height)>.1)notices.push('layer size')
    if(b('nav').left<b('.brand').right)notices.push('header')
    return notices
   })
   if(err.length)errors.push([width,id,err])
   await p.screenshot({path:DIR+'/'+width+'-'+id+'.jpg',type:'jpeg',quality:93,fullPage:true})
  }
  p.on('pageerror',e=>errors.push(e.stack))
  p.on('request',req=>{if(![url,'blob:','data:'].some(s=>req.url().startsWith(s)))errors.push(req.url())})
  await p.goto(url)
  await p.evaluate(()=>document.fonts.ready)
  assert.equal(await el('#play').getAttribute('href'),offline?'../Huxinting.html':'../')
  assert.equal(await el('a[href="../Snowbook.pdf#page=27"]').count(),1)
  const read=s=>el(s).textContent()
  await shot('island')
  const glass=el('#glass')
  const val=async()=>Number(await glass.getAttribute('aria-valuenow'))
  const bounds=await glass.boundingBox()
  await p.mouse.move(bounds.x+33,bounds.y+42)
  await p.mouse.down()
  await p.mouse.move(bounds.x+bounds.width*.826,bounds.y+bounds.height*.73,{steps:5})
  await p.mouse.up()
  assert.ok(Math.abs(await val()-83)<=1)
  await glass.focus()
  for(const [key,number] of [['Home',0],['ArrowRight',2],['PageUp',12],['End',100],['ArrowLeft',98]]){
   await p.keyboard.press(key)
   assert.equal(await val(),number)
  }
  await tap('[data-at="50"]')
  assert.equal(await val(),50)
  for(const k of ['mapped','observed','modern']){
   await tap('#'+k)
   assert.equal(await el('#'+k).getAttribute('aria-pressed'),'false')
   await tap('#'+k)
  }
  const paths=new Set()
  for(const [i,o] of q.records.entries()){
   await tap('[data-i="'+i+'"]')
   assert.ok((await read('#overlap')).includes((o.intersection*100/o.union).toFixed(1)+'%'))
   paths.add(await el('#trace').getAttribute('d'))
  }
  assert.equal(paths.size,q.records.length)
  await tap('#lake')
  assert.equal(await read('#scale'),'500 m')
  await shot('lake')
  for(const [i,title] of ['阮公墩','压堤桥','小瀛洲'].entries()){
   await tap('[data-find="'+i+'"]')
   assert.equal(await read('#point span'),title)
  }
  await tap('#mapped')
  await tap('[data-at="0"]')
  await shot('panorama')
  await tap('#source')
  assert.ok(await el('#detail').isVisible())
  if(width===1366||width===390)await shot('method')
  await p.keyboard.press('Escape')
  await el('#detail').waitFor({state:'hidden'})
  await tap('#island')
  assert.equal(await read('#scale'),'20 m')
  if(width===1366){
   const payload=p.waitForEvent('download')
   await tap('#dataset')
   const saved=await payload
   const file=JSON.parse(readFile(await saved.path()))
   assert.deepEqual(file.data,q)
   assert.equal(file.layers.island.area,5340.55)
   const accuracy=await p.evaluate(()=>{
    const a=locate([0,0]),b=locate(layers.pavilion.corners[0]),c=locate(layers.pavilion.corners[3])
    return [a,Math.atan2(b[1]-c[1],c[0]-b[0])*180/Math.PI]
   })
   assert.ok(Math.abs(accuracy[0][0]-58/132*1000)<1e-4)
   assert.ok(Math.abs(accuracy[0][1]-60/132*1000)<1e-4)
   assert.ok(Math.abs(accuracy[1]-12.11)<.05)
  }
  console.log(width,height,errors.length,'errors')
  await p.close()
 }
 assert.deepEqual(errors,[])
}finally{
 if(errors.length)console.log(JSON.stringify(errors.slice(0,5)))
 await browser.close()
}
function readFile(name){return read(name,'utf8')}
