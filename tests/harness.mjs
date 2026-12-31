import {chromium,firefox,webkit} from 'playwright'
import {readFileSync,existsSync,mkdirSync} from 'node:fs'
import {createServer} from 'node:http'
import {resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
const {W=1366,H=824,DIR='work/ui',FF,WK,LOCAL,PRODUCTION,TOUCH}=process.env
export async function run(fn,options={}){
 const errors=[]
 const target=resolve(PRODUCTION?'dist/index.html':'work/preview/index.html')
 mkdirSync(DIR,{recursive:true})
 const body=readFileSync(target)
 const server=createServer((req,res)=>{
  if(['/','/v3/'].includes(req.url)){res.setHeader('Content-Type','text/html; charset=utf-8');res.end(body)}
  else if(req.url==='/favicon.ico'){res.writeHead(204);res.end()}
  else{res.writeHead(404);res.end()}
 })
 await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve))
 const app=FF?firefox:WK?webkit:chromium
 const opts=FF||WK?{}:{executablePath:process.env.CHROME|| (existsSync('/usr/bin/chromium')?'/usr/bin/chromium':undefined),
  args:['--no-sandbox','--enable-unsafe-swiftshader','--disable-dev-shm-usage']}
 let browser
 try{
  browser=await app.launch({headless:true,timeout:120000,...opts})
  const page=await browser.newPage({viewport:{width:+W,height:+H},locale:'zh-CN',hasTouch:!!TOUCH,...options})
  page.setDefaultNavigationTimeout(120000)
  const address=LOCAL?pathToFileURL(target).href:'http://127.0.0.1:'+server.address().port+'/v3/'
  page.on('pageerror',err=>{if(errors.length<3)console.error('PAGE ERROR',err.stack);errors.push(err)})
  page.on('console',e=>{if(e.type()==='error'){console.error('ERROR',e.text());errors.push(e.text())}else if(e.type()==='warning'||e.type()==='log')console.log(e.type(),e.text().slice(0,222))})
  page.on('request',r=>{if(![address,'data:','blob:'].some(x=>r.url().startsWith(x)))errors.push('unexpected remote dependency '+r.url().slice(0,60))})
  await page.goto(address,{waitUntil:'load'})
  await page.evaluate(()=>document.fonts.ready)
  await fn(page,async name=>{
   await page.evaluate(()=>{for(const an of document.getAnimations())if(an.effect?.getTiming().iterations===1)an.finish()})
   await page.screenshot({path:DIR+'/'+name+'.jpg',quality:92,type:'jpeg'})
   console.log(name,errors.length)
  },address)
  if(errors.length)throw new Error(errors.length+' browser errors')
 } finally {
  if(browser)await browser.close()
  server.closeAllConnections();server.close()
 }
}
