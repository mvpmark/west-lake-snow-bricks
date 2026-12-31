// Refocus the paused, full-resolution exposure without stepping the story,
// drawing a second pose or mutating the live camera. A small contact print
// is interactive. Commit a fresh full-resolution print only on confirmation.
import {from64} from './ambience.js'
import {Iris, focalDepth} from './graphics/iris.js'
const $=id=>document.getElementById(id)
const next=()=>new Promise(done=>requestAnimationFrame(done))
const bound=v=>Math.min(1,Math.max(0,v))
const label=d=>d>.000136?(1/d).toFixed(d>.0476?2:d>.0028?1:0)+' 米':'天际'
const surface=(w,h)=>{
 const item=document.createElement('canvas')
 item.width=w;item.height=h
 return item.getContext('2d',{alpha:false,willReadFrequently:true})
}
function develop(target,band,w){
 const [y,pixels]=band
 target.putImageData(new ImageData(pixels,w),0,y)
}
function sharper(input){
 const {clean,negative}=input
 const {width:w,height:h}=clean
 if(!negative.sharp)return clean
 const source=surface(w,h)
 source.putImageData(new ImageData(negative.sharp,w,h),0,0)
 return source.canvas
}
export class Darkroom{
 constructor(reader,input,picture,note,links,png){
  this.reader=reader
  this.input=input
  this.picture=picture
  this.note=note
  this.links=links
  this.png=png
  this.natural={x:.5,y:.5,amount:57}
  this.status=0
  this.key=document.createElement('button')
  this.key.id='focal'
  this.key.innerHTML='<svg aria-hidden="true"><use href="#ic-frame"/></svg>调焦'
  this.key.title='点选焦点，调节景深'
  this.key.onclick=()=>this.open()
  $('close').before(this.key)
  reader.el.classList.add('has-iris')
 }
 get live(){return this.reader.open&&this.key.isConnected&&this.reader.lens===this}
 async open(){
  const job=++this.status
  this.active=true
  this.ready=false
  this.key.hidden=true
  this.picture.hidden=this.note.hidden=true
  this.home=[...$('spine').children]
  this.reader.el.classList.add('focusing')
  $('page-title').textContent='取景调焦'
  $('paper').scrollTop=0
  const panel=this.panel=document.createElement('div')
  panel.className='iris-panel'
  panel.innerHTML=`<div class="iris-glass">
    <canvas tabindex="0" role="button" aria-label="轻点或用方向键移动焦点，按回车使用"></canvas>
    <i class="iris-mark" aria-hidden="true"></i>
   </div>
   <div class="iris-line"><output id="iris-read" aria-live="polite">正在测距…</output>
    <label>虚化<input id="iris-radius" aria-label="景深虚化" type="range" min="0" max="100" step="1"><output></output></label></div>`
  this.picture.parentElement.append(panel)
  this.canvas=panel.querySelector('canvas')
  this.mark=panel.querySelector('i')
  this.read=$('iris-read')
  this.value=$('iris-radius')
  this.settings={...(this.saved||this.natural)}
  this.value.value=this.settings.amount
  this.value.disabled=true
  this.value.oninput=e=>{
   this.settings.amount=+e.target.value
   this.request()
  }
  const bar=this.bar=document.createElement('div')
  bar.className='iris-bar'
  bar.innerHTML=`<button id="iris-out" class="simple">取消</button>
   <button id="iris-zero" class="simple">原片</button>
   <span>点画面选焦点</span><button id="iris-use" class="simple" disabled>用这张</button>`
  $('spine').replaceChildren(bar)
  $('iris-out').onclick=()=>this.cancel()
  $('iris-zero').onclick=()=>this.restore()
  this.accept=$('iris-use')
  this.accept.onclick=()=>this.apply()
  this.canvas.focus({preventScroll:true})
  this.install()
  try{
   if(!this.lab)this.lab=await Iris.open(from64($('iris-data').textContent))
   if(this.status!==job||!this.live)return
   const {clean,negative}=this.input
   const w=clean.width,h=clean.height
   const f=Math.min(1,Math.sqrt(257000/(w*h))),u=Math.max(1,Math.round(w*f)),v=Math.max(1,Math.round(h*f))
   const thumb=surface(u,v),sharp=sharper(this.input)
   thumb.imageSmoothingQuality='high'
   thumb.drawImage(sharp,0,0,u,v)
   if(sharp!==clean)sharp.width=sharp.height=1
   const depth=new Float32Array(u*v)
   for(let y=0;y<v;y++){
    const start=Math.floor((y+.5)*h/v)*w
    for(let x=0;x<u;x++)depth[y*u+x]=negative.inv[start+Math.floor((x+.5)*w/u)]
   }
   this.lab.load(u,v,thumb.getImageData(0,0,u,v).data,depth)
   this.plane={w,h,z:negative.inv}
   this.canvas.width=u;this.canvas.height=v
   this.preview=this.canvas.getContext('2d',{alpha:false})
   this.panel.style.setProperty('--ratio',String(u/v))
   this.accept.disabled=this.value.disabled=false
   this.ready=true
   this.request()
  }catch{this.failed(job)}
 }
 install(){
  const canvas=this.canvas
  const position=e=>{
   if(!this.ready)return
   const rect=canvas.getBoundingClientRect()
   this.settings.x=bound((e.clientX-rect.left)/rect.width)
   this.settings.y=bound((e.clientY-rect.top)/rect.height)
   this.request()
  }
  canvas.onpointerdown=e=>{
   if(!e.isPrimary||e.button!==0)return
   canvas.setPointerCapture(e.pointerId)
   position(e)
  }
  canvas.onpointermove=e=>{if(canvas.hasPointerCapture(e.pointerId))position(e)}
  canvas.onkeydown=e=>{
   if(!this.ready)return
   const dir={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,-1],ArrowDown:[0,1]}[e.key]
   if(dir){
    e.preventDefault()
    let t=e.shiftKey?1:13
    this.settings.x=bound(this.settings.x+dir[0]*t/this.canvas.width)
    this.settings.y=bound(this.settings.y+dir[1]*t/this.canvas.height)
    this.request()
   }else if(e.key==='Enter'||e.key===' '){
    e.preventDefault()
    this.apply()
   }
  }
 }
 request(){
  const {x,y,amount}=this.settings
  this.mark.style.left=(x*100)+'%'
  this.mark.style.top=(y*100)+'%'
  this.value.nextElementSibling.textContent=amount+'%'
  this.distance=focalDepth(this.plane,x,y)
  this.read.textContent='焦面约 '+label(this.distance)
  if(!this.frame)this.frame=requestAnimationFrame(()=>{
   this.frame=0
   if(!this.ready)return
   try{
    for(const band of this.lab.bands(this.distance,this.settings.amount*.01))develop(this.preview,band,this.canvas.width)
   }catch{this.failed(this.status)}
  })
 }
 lock(){
  this.ready=false
  this.accept.disabled=this.value.disabled=true
  this.bar.querySelector('#iris-zero').disabled=true
  this.mark.hidden=true
  this.bar.setAttribute('aria-busy','true')
  this.read.textContent='正在冲印…'
 }
 async restore(){
  if(!this.active)return
  const job=++this.status
  this.lock()
  try{await this.print(job,this.input.clean,null)}catch{this.failed(job)}
 }
 async apply(){
  if(!this.ready)return
  const job=++this.status
  this.lock()
  await next()
  if(this.status!==job||!this.live)return
  try{
   const {w,h,z}=this.plane,ctx=surface(w,h)
   const {clean,negative}=this.input
   negative.sharp??=clean.getContext('2d').getImageData(0,0,w,h).data
   const lab=this.lab.load(w,h,negative.sharp,z)
   let last=performance.now()
   for(const band of lab.bands(this.distance,this.settings.amount*.01)){
    develop(ctx,band,w)
    if(performance.now()-last<34)continue
    this.read.textContent='冲印 '+Math.floor((band[0]*94)/h)+'%'
    await next()
    if(this.status!==job||!this.live){ctx.canvas.width=1;return}
    last=performance.now()
   }
   this.read.textContent='正在装裱…'
   await this.print(job,ctx.canvas,this.settings)
   ctx.canvas.width=1
  }catch{this.failed(job)}
 }
 async print(job,clean,settings){
  const {art}=this.input
  const c=surface(art.width,art.height)
  c.drawImage(art,0,0);c.drawImage(clean,0,0)
  const pair=await Promise.all([this.png(c.canvas),this.png(clean)])
  c.canvas.width=1
  if(this.status!==job||!this.live)return
  const next=pair.map(b=>URL.createObjectURL(b))
  const old=this.reader.urls
  this.reader.urls=next
  this.picture.src=next[0]
  this.picture.classList.remove('large')
  this.links.querySelectorAll('a').forEach((a,i)=>{a.href=next[i]})
  setTimeout(()=>old.forEach(href=>URL.revokeObjectURL(href)),60000)
  this.saved=settings
  this.note.textContent=settings?'焦面约 '+label(this.distance)+'　·　虚化 '+settings.amount+'%　·　点图放大':'点图放大。净景保留此刻画面，省去题字。'
  this.cancel()
 }
 failed(job){
  if(!this.live||job!==this.status)return
  this.note.textContent='这次没能调焦，原图还在。可先保存，再试一次。'
  this.cancel()
 }
 cancel(moveFocus=true){
  if(!this.active)return
  this.status++
  if(this.frame)cancelAnimationFrame(this.frame)
  this.frame=0
  this.active=this.ready=false
  this.key.hidden=this.picture.hidden=this.note.hidden=false
  this.reader.el.classList.remove('focusing')
  this.panel.remove()
  this.canvas.width=this.canvas.height=1
  this.lab=this.plane=this.preview=null
  $('page-title').textContent='此刻西湖'
  $('spine').replaceChildren(...this.home)
  if(moveFocus)this.key.focus({preventScroll:true})
 }
 dispose(){
  this.cancel(false)
  this.reader.el.classList.remove('has-iris')
  this.key.remove()
 }
}
