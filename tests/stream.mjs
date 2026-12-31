// Block the response after the cover and interface, before the scene bytes.
// No fixed delay. Verify the pending HTML, then allow the rest of the file.
import { chromium,firefox,webkit } from 'playwright'
import { readFileSync,existsSync,mkdirSync } from 'node:fs'
import { createServer } from 'node:http'
import assert from 'node:assert/strict'
const {FF,WK,CHROME,DIR='work/launch'}=process.env
const bytes=readFileSync('dist/index.html')
const offset=bytes.indexOf('<script id="scene-data"')
assert.ok(offset>0&&offset<bytes.length/2)
let release
const hold=new Promise(r=>release=r)
const server=createServer(async(req,res)=>{
 if(req.url!=='/v3/'){res.writeHead(204);res.end();return}
 res.writeHead(200,{'Content-Type':'text/html; charset=utf-8','Content-Length':bytes.length})
 res.write(bytes.subarray(0,offset))
 await hold
 res.end(bytes.subarray(offset))
})
await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve))
const engine=WK?webkit:FF?firefox:chromium
mkdirSync(DIR,{recursive:true})
const browser=await engine.launch(FF||WK?{}:{executablePath:CHROME||(existsSync('/usr/bin/chromium')?'/usr/bin/chromium':undefined),args:['--no-sandbox','--disable-dev-shm-usage']})
try{
 const page=await browser.newPage({viewport:{width:1240,height:748}})
 const errors=[]
 page.setDefaultTimeout(96000)
 page.on('pageerror',e=>errors.push(String(e)))
 const response=await page.goto('http://127.0.0.1:'+server.address().port+'/v3/',{waitUntil:'commit'})
 assert.equal(response.status(),200)
 const el=s=>page.locator(s)
 await el('#start').waitFor()
 assert.equal(await el('#start').isDisabled(),true)
 assert.equal(await el('#bench-open').isDisabled(),true)
 assert.match(await el('#start').textContent(),/正在备舟/)
 assert.equal(await el('#tools').isVisible(),false)
 assert.equal(await el('.home-foot').isVisible(),false)
 assert.equal(await el('body').getAttribute('aria-busy'),'true')
 // document.fonts.ready can wait for the very end of the response.
 await page.evaluate(()=>Promise.all([document.fonts.load('36px Writing','湖心亭'),document.fonts.load('16px Snow','正在备舟')]))
 process.env.PW_TEST_SCREENSHOT_NO_FONTS_READY='1'
 await page.screenshot({path:DIR+'/moored.jpg',type:'jpeg',quality:91})
 delete process.env.PW_TEST_SCREENSHOT_NO_FONTS_READY
 console.log(offset,'of',bytes.length,'bytes, controls not yet available')
 release()
 await el('#start:enabled').waitFor()
 await el('#bench-open:enabled').waitFor()
 await page.waitForLoadState('load')
 assert.match(await el('#start').textContent(),/拏舟入雪/)
 assert.equal(await el('#tools').isVisible(),true)
 assert.equal(await el('.home-foot').isVisible(),true)
 assert.equal(await el('body').getAttribute('aria-busy'),null)
 await page.screenshot({path:DIR+'/ready.jpg',type:'jpeg',quality:91})
 await el('[data-paper=place]').click()
 assert.equal(await el('[data-go=survey]').isVisible(),true)
 assert.deepEqual(errors,[])
 console.log('RESPONSE AND BOARDING VERIFIED')
}finally{
 release()
 await browser.close()
 server.close()
}
