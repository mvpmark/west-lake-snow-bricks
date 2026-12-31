// Check the approved V3 opening against a new release on a fresh profile.
// Hide just the continuously moving snow layer and stop CSS animations.
import { chromium } from 'playwright'
import { mkdirSync,existsSync,writeFileSync,readFileSync } from 'node:fs'
import { createServer } from 'node:http'
import { createHash } from 'node:crypto'
import assert from 'node:assert/strict'
const [base,latest='dist/index.html']=process.argv.slice(2)
if(!base)throw Error('Supply original V3 HTML and optionally the new release')
const out=process.env.DIR||'work/covers'
mkdirSync(out,{recursive:true})
const browser=await chromium.launch({executablePath:process.env.CHROME||(existsSync('/usr/bin/chromium')?'/usr/bin/chromium':undefined),args:['--no-sandbox','--disable-dev-shm-usage']})
const server=createServer((request,response)=>{
 const src={'/base':base,'/latest':latest}[request.url]
 if(!src){response.writeHead(204);response.end();return}
 response.setHeader('Content-Type','text/html; charset=utf-8')
 response.end(readFileSync(src))
})
await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve))
const address='http://127.0.0.1:'+server.address().port
try{
 const results=[]
 for(const item of [base,latest]){
  const page=await browser.newPage({viewport:{width:1366,height:800},locale:'zh-CN',reducedMotion:'reduce'})
  const errors=[]
  page.on('pageerror',e=>errors.push(e))
  await page.goto(address+(item===base?'/base':'/latest'),{waitUntil:'load',timeout:110000})
  await page.addStyleTag({content:'*,*::before,*::after{transition:none!important;animation:none!important} #weather{visibility:hidden!important}'})
  await page.locator('#start').waitFor({state:'visible'})
  const result={title:await page.title(),root:await page.locator('#home').evaluate(n=>n.outerHTML),shots:[]}
  for(const [width,height]of [[1366,800],[390,844],[844,390]]){
   await page.setViewportSize({width,height})
   await page.evaluate(()=>document.fonts.ready)
   const shot=await page.screenshot({type:'png',animations:'disabled'})
   writeFileSync(out+'/'+results.length+'-'+width+'.png',shot)
   result.shots.push(createHash('sha256').update(shot).digest('hex'))
  }
  console.log(item,result.title,result.shots.map(h=>h.slice(0,12)))
  await page.close()
  assert.deepEqual(errors,[])
  results.push(result)
 }
 assert.equal(results[0].title,'湖心亭看雪 · 积木西湖')
 assert.deepEqual(results[0],results[1])
 console.log('The three opening frames and title are identical.')
}finally{await browser.close();server.closeAllConnections();server.close()}
