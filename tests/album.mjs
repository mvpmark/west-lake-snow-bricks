// Open the finished gallery like the reader will, with or without a server.
// node tests/album.mjs ../Gallery/index.html
import { chromium,webkit,firefox } from 'playwright'
import { pathToFileURL,fileURLToPath } from 'node:url'
import { resolve } from 'node:path'
import { existsSync,mkdirSync,readFileSync } from 'node:fs'
import assert from 'node:assert/strict'

const input=process.argv[2]||'../Gallery/index.html'
const url=/^https?:/.test(input)?input:pathToFileURL(resolve(input)).href
const offline=url.startsWith('file:')
const { WK,FF,DIR='work/album-qa',CHROME,QUICK,MOBILE }=process.env
const engine=WK?webkit:FF?firefox:chromium
const browser=await engine.launch(WK||FF?{}:{executablePath:CHROME||(existsSync('/usr/bin/chromium')?'/usr/bin/chromium':undefined),args:['--no-sandbox','--disable-dev-shm-usage']})
const errors=[]
mkdirSync(DIR,{recursive:true})
try{
 for (const [width,height] of MOBILE?[[390,844],[812,375],[320,568],[896,414]]:QUICK?[[1280,800],[390,844]]:[[1280,800],[390,844],[812,375],[320,568],[1440,794],[896,414],[1024,768],[768,1024]]){
  const touch=width<1024
  const page=await browser.newPage({viewport:{width,height},hasTouch:touch,locale:'zh-CN',acceptDownloads:true,reducedMotion:'reduce'})
  const el=s=>page.locator(s)
  const click=s=>touch?el(s).tap():el(s).click()
  const shot=async name=>{
   await page.evaluate(async()=>{
    await document.querySelector('#photo').decode()
    await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(()=>r())))
   })
   await page.screenshot({type:'jpeg',quality:91,fullPage:true,path:DIR+'/'+width+'-'+name+'.jpg'})
  }
  page.setDefaultTimeout(74000)
  page.on('pageerror',e=>errors.push(e.stack))
  page.on('request',res=>{if(![new URL('.',url).href,'data:','blob:'].some(x=>res.url().startsWith(x)))errors.push(res.url())})
  await page.goto(url+'#01')
  await page.evaluate(()=>document.fonts.ready)
  const ready=async n=>{
   await page.waitForFunction(n=>{
    const img=document.querySelector('#photo')
    return Number(document.querySelector('#page').textContent)===n&&img.src.endsWith('.png')&&img.complete&&img.naturalWidth>300&&!img.classList.contains('low')
   },n)
   const state=await page.evaluate(()=>{
    const a=s=>document.querySelector(s)
    const box=s=>a(s).getBoundingClientRect()
    const real=s=>a(s).offsetWidth>0&&a(s).offsetHeight>0
    const overlap=(a,b)=>a.x<b.right&&a.right>b.x&&a.y<b.bottom&&a.bottom>b.y
    const problems=[]
    for(const [first,second] of [['.actions','#title'],['.actions','#note'],['#note','.provenance'],['.tools','#title'],['#store','#next'],['#store','.count'],['.tools','#note'],['#next','footer'],['#store','footer'],['#prev','footer'],['footer','.shelf'],['article','footer']]){
     if(real(first)&&real(second)&&overlap(box(first),box(second)))problems.push(first+' / '+second)
    }
    if(document.documentElement.scrollWidth>innerWidth+1)problems.push('width')
    if(Math.abs(box('h1').top+box('h1').height/2-box('.destinations').top-box('.destinations').height/2)>6)problems.push('header')
    if(a('article').scrollHeight>a('article').clientHeight+2)problems.push('caption height')
    const p=a('#photo')
    if(a('#dimensions').textContent!==p.naturalWidth+' × '+p.naturalHeight)problems.push('size')
    if(a('nav a.here')?.textContent!==a('.caption-top').textContent.slice(2))problems.push('chapter')
    if(a('.shelf a.here')?.getAttribute('href')!=='#'+a('#page').textContent)problems.push('thumbnail')
    return {problems,src:p.src,title:a('#title').textContent}
   })
   if(state.problems.length)errors.push([width,n,state.problems])
   return state
  }
  const first=await ready(1)
  await shot('start')
  assert.equal(await el('.shelf a').count(),30)
  assert.equal(first.title,'更定')
  assert.equal(await el('#map-table').getAttribute('href'),'./Relief.html')
  assert.equal(await el('a[href="../Snowbook.pdf#page=27"]').count(),1)
  assert.equal(await el('.play').getAttribute('href'),offline?'../Huxinting.html':'../')
  await click('#prev')
  assert.equal((await ready(30)).title,'余舟一芥')
  await shot('end')
  await click('#next');await ready(1)
  await click('nav a[href="#05"]')
  assert.equal((await ready(5)).title,'清喜阁')
  await shot('study')
  await click('#view')
  await page.waitForSelector('body.immersed')
  const viewport=await el('#view').boundingBox()
  assert.ok(viewport.height>=height-1&&viewport.width>=width-1,JSON.stringify(viewport))
  const box=()=>el('#photo').boundingBox()
  const b=await box()
  if(width===390&&!WK&&!FF){
   const input=await page.context().newCDPSession(page)
   const pinch=(type,dist)=>input.send('Input.dispatchTouchEvent',{type,touchPoints:!dist?[]:[-1,1].map((k,i)=>({id:i+3,x:width*.5+dist*k,y:height*.5}))})
   await pinch('touchStart',41)
   for(const d of [62,81,116])await pinch('touchMove',d)
   await pinch('touchEnd')
   assert.ok((await box()).width>2.4*b.width)
   await input.detach()
   await click('#view')
   assert.ok(Math.abs((await box()).width-b.width)<2)
  }
  await click('#plus')
  assert.ok((await box()).width>b.width*1.4)
  await page.keyboard.press('+')
  const before=await box()
  await page.mouse.move(width*.49,height*.5)
  await page.mouse.down()
  await page.mouse.move(width*.68,height*.52,{steps:8})
  await page.mouse.up()
  assert.ok((await box()).x>before.x+40)
  await shot('detail')
  await page.keyboard.press('Escape')
  assert.equal(await el('.immersed').count(),0)
  await page.keyboard.press('ArrowRight')
  await ready(6)
  if(width===1280||width===390){
   const where=await el('#view').boundingBox()
   await page.mouse.move(where.x+where.width*.8,where.y+where.height*.5)
   await page.mouse.down()
   await page.mouse.move(where.x+where.width*.2,where.y+where.height*.5,{steps:6})
   await page.mouse.up()
   const ref=await ready(7)
   assert.equal(ref.title,'帐前柱联')
   if(!WK&&!FF){
    const save=page.waitForEvent('download')
    await click('#store')
    const download=await save
    const local=readFileSync(await download.path())
    const original=offline?readFileSync(fileURLToPath(ref.src)):Buffer.from(await (await fetch(ref.src)).arrayBuffer())
    assert.equal(local.equals(original),true)
   }
   await click('.shelf a[href="#19"]')
   await ready(19)
   await shot('set')
   assert.equal(await el('.play').getAttribute('href'),(offline?'../Huxinting.html':'../')+'#kit=boat')
   await click('.shelf a[href="#22"]')
   await ready(22)
   assert.ok((await el('.play').getAttribute('href')).endsWith('#kit=hall&split=1'))
   await click('.shelf a[href="#25"]')
   await ready(25)
   assert.ok((await el('.play').getAttribute('href')).endsWith('#kit=bell&fine=1'))
   await click('.shelf a[href="#28"]')
   await ready(28)
   await shot('map')
  }
  if(!QUICK||width===1280){
   for(const i of width===1280||width===390?Array.from({length:30},(_,i)=>i+1):[3,4,7,11,12,15,16,19]){
    await page.evaluate(n=>location.hash=String(n).padStart(2,'0'),i)
    await ready(i)
   }
  }
  console.log(width,height,errors.length,'errors')
  await page.close()
 }
 assert.deepEqual(errors,[])
}finally{
 if(errors.length)console.log('Layout or runtime errors',JSON.stringify(errors.slice(0,12)))
 await browser.close()
}
