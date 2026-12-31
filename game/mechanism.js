// Optional tactile projection of the reversible trial after the ferryman.
// Movement reads the actual From/To pair. No input here is sent to Passage.
import {Movement,home,states,wheel,handAngle,unwrap} from './graphics/instrument.js'
import {tokens} from './passage.js'
import {effectText,labels,opText} from './heart.js'
import {from64} from './ambience.js'
import {icon} from './pages.js'
const get=name=>document.getElementById('pin-'+name)
const clamp=(x,a=0,b=1)=>Math.max(a,Math.min(b,x))
const ease=t=>t*t*(3-2*t)
const mix=(a,b,t)=>a+(b-a)*t
const inputKeys=['call','op','done','keep']
const caption=['眼前','动作','手上']
const symbol=(s,id)=>'<button class="simple" data-pin="'+id+'">'+s+'</button>'
const row=(id,i)=>'<button data-pin="'+id+'" id="pin-'+id+'"><i>'+(i+1)+'</i><span>'+caption[i]+'</span><strong></strong>'+icon('cycle')+'</button>'
function design(){
 return `<header><button id="pin-leave" class="simple" data-pin="exit">${icon('back')}回试拼</button>
  <div><span class="chop">一念</span><h2 id="pin-title">积木机芯</h2></div>
  <button id="pin-sound" class="orb" data-pin="mute" aria-label="切换声音"></button></header>
  <div class="pin-turn">
   <canvas id="pin-view" tabindex="0" role="application" aria-label="积木机关。方向键转动，数字键一二三换条件，空格拨动。"></canvas>
   <div id="pin-tip" role="status" hidden></div>
   <div class="pin-legend"><span>舟头指向此刻</span><i></i><span>金环指向下一刻</span></div>
   <div class="pin-tools">
    <button data-pin="lift" id="pin-lift" class="simple">${icon('stack')}<span>拆开</span></button>
    ${symbol(icon('eye')+'俯看','above')}
    ${symbol(icon('cycle')+'回正','fit')}
   </div>
  </div>
  <section><div class="pin-inner">
    <div class="pin-meter"><span id="pin-step"></span>${symbol('退一步','back')}${symbol('重置','reset')}</div>
    <div class="pin-answer"><span id="pin-from"></span>${icon('right')}<span id="pin-to"></span></div>
    <div id="pin-palm"></div>
    <div id="pin-inputs">${inputKeys.slice(0,3).map(row).join('')}</div>
    <div class="pin-output" aria-live="polite"><b id="pin-badge"></b><p id="pin-line"></p></div>
    <button data-pin="keep" class="primary" id="pin-keep">${icon('gears')}拨一次</button>
    <div class="pin-explain">点条件换一换。也可以点一枚印，<br>看看下一步能否到那里。</div>
  </div></section>`
}
export class Dial{
 constructor(owner){
  this.owner=owner
  this.host=owner.host
  const el=this.el=document.createElement('dialog')
  el.id='mechanism'
  el.setAttribute('aria-labelledby','pin-title')
  el.innerHTML=design()
  document.body.append(el)
  this.canvas=get('view')
  this.ctx=this.canvas.getContext('2d')
  this.pointers=new Map()
  this.attach()
 }
 get open(){return this.el.open}
 get quiet(){return this.host.prefs.reduced}
 async show(test){
  if(this.open||this.host.g?.stage!=='mirror'||this.owner.mode!=='trial')return
  this.ready=false
  const app=this.host
  this.test=test
  this.motion=null;this.pull=0;this.tween=null;this.phase=wheel(test.from.mode)
  this.view=home();this.settle=0;this.track=null
  this.el.querySelector('section').scrollTop=0
  this.el.showModal()
  this.el.setAttribute('aria-busy','true')
  get('lift').querySelector('span').textContent='拆开'
  get('lift').setAttribute('aria-pressed','false')
  this.host.keySet.clear();this.host.down.clear()
  this.volume()
  this.update()
  this.tip('正在装配…',0)
  try{
   const api=await Movement.create(app.cpu,from64(document.getElementById('gear-data').textContent))
   if(this.test!==test||!this.open)return
   this.studio=api
   this.ready=true
   this.el.removeAttribute('aria-busy')
   this.redraw()
   this.tip('')
   get('view').focus({preventScroll:true})
  }catch{
   if(this.open)this.tip('本次未能打开机芯。点「回试拼」可接着推演。',0)
  }
 }
 close(){
  if(!this.open)return
  this.el.close()
  this.ready=false
  this.studio=this.test=this.motion=this.tween=null
  this.pointers.clear()
  if(this.raf)cancelAnimationFrame(this.raf)
  this.raf=0
  this.canvas.width=this.canvas.height=1
  clearTimeout(this.timer)
  this.host.stamp=performance.now()
  this.owner.experiment('resume')
  this.owner.pane.querySelector('[data-note="dial"]')?.focus({preventScroll:true})
 }
 volume(){
  const muted=this.host.prefs.muted
  get('sound').innerHTML=icon(muted?'mute':'audio')
  get('sound').setAttribute('aria-label',muted?'开启声音':'静音')
 }
 tip(message,duration=2955){
  clearTimeout(this.timer)
  const el=get('tip')
  el.hidden=!message;el.textContent=message
  if(message&&duration)this.timer=setTimeout(()=>{el.hidden=true},duration)
 }
 update(){
  const t=this.test,e=t.edge,op=e.input.op
  get('step').textContent='试拼　'+String(t.steps.length+1).padStart(2,'0')
  this.el.querySelector('[data-pin="back"]').disabled=!t.steps.length
  get('from').textContent=labels[e.from.mode]
  get('to').textContent=labels[e.to.mode]
  get('palm').textContent=e.from.hand?'手上正有一件事　·　'+tokens[e.from.hand]:'手上无事'
  get('call').querySelector('strong').textContent=tokens[e.input.call]||'四下无事'
  get('op').querySelector('strong').textContent=opText[op]
  get('done').querySelector('strong').textContent=e.from.hand?e.input.done?'已做完':'未做完':'空'
  get('done').disabled=!e.from.hand||op==='hush'
  get('badge').textContent=effectText[e.effect]
  get('line').textContent=t.explain()
  const same=e.from.mode===e.to.mode
  this.el.querySelector('.pin-legend span:last-child').textContent=same?'下一刻仍在这里':'金环指向下一刻'
 }
 select(i){
  if(!this.ready)return
  const mode=states[i]
  const ok=this.test.aim(mode)
  if(ok){
   this.update()
   this.host.music.snap()
   this.tip('试试这组条件，拨一次到「'+labels[mode]+'」。')
   this.redraw(false)
  }else if(this.test.from.mode==='blank'){
   this.tip('还合着眼。先睁眼，再看看有什么事要应。')
  }else if(mode==='tied'){
   this.tip('此刻手上还空着。先伸手，再试试眼前换了别的事。')
  }else if(mode==='blank'){
   this.tip('无事时，合眼也只是歇一歇。')
  }else{
   this.tip('眼前若无事，可以先换一个条件。')
  }
 }
 act(key){
  if(key==='exit'){this.close();return}
  if(key==='mute'){this.host.music.unlock();this.host.set('muted',!this.host.prefs.muted);this.volume();return}
  if(!this.ready)return
  const t=this.test,v=this.view
  if(key==='fit'||key==='above'||key==='lift'){
   const to=key==='fit'?home():key==='above'?{...home(),open:v.open,yaw:0,pitch:Math.PI*.5-.001}:
     {...v,open:v.open>.5?0:1,pitch:v.open>.5?1.053:.602,zoom:1,x:0,y:0}
   if(key==='lift'&&to.open)this.tip('中心轮五十六齿。大轮转两圈，小轮反向转七圈。',3700)
   else this.tip('')
   this.tween=this.quiet?null:{from:{...v},to,at:performance.now()}
   if(!this.tween)this.view=to
   get('lift').querySelector('span').textContent=to.open?'合拢':'拆开'
   get('lift').setAttribute('aria-pressed',String(!!to.open))
   this.redraw(false)
   return
  }
  const index=inputKeys.indexOf(key)
  if(!this.can(key))return
  this.tip('')
  const from=t.from.mode
  if(key==='reset')t.clear()
  else if(key==='back')t.back()
  else if(key==='keep')t.commit()
  else if(index>=0)t.change(key)
  else return
  const to=t.from.mode,clock=performance.now()
  const press=index===-1?0:index+12
  const advance=key==='keep'||key==='back'||key==='reset'
  // The turn already belongs to the tape when the wheel starts. The user
  // can change the next input immediately, or undo during the rotation.
  const moving=!!this.motion?.advance
  const initial=moving&&advance?this.pose(clock).angle:this.phase
  this.phase=unwrap(initial,wheel(to))
  if(advance||!moving)this.motion=this.quiet?null:{from,to,at:clock,initial,advance,key:press,duration:advance?984:252}
  this.update()
  if(!this.motion||!advance)this.host.music.snap(advance)
  this.redraw(false)
 }
 can(key){
  return !(key==='back'&&!this.test.steps.length||key==='done'&&get('done').disabled)
 }
 pose(now){
  const m=this.motion
  let origin=this.test.from.mode,dest=origin,f=1,advance=false,depth=0,key=0
  if(m){
   f=clamp((now-m.at)/m.duration)
   origin=m.from;dest=m.to;key=m.key;advance=m.advance
   depth=Math.sin(Math.PI*clamp(f*(advance?2.73:1)))
   if(advance&&!m.struck&&f>=.237){this.host.music.snap(true);m.struck=true}
   if(advance&&!m.landed&&f>=.89){if(!this.quiet)this.host.music.snap(false);m.landed=true}
   if(f>=1){this.motion=null;depth=0;key=0}
  }else if(this.pull>0){
   key=15;depth=this.pull
  }
  const angle=advance?handAngle(m.initial,this.phase,f):this.phase
  const heights=states.map(id=>advance?(origin===id?1-ease(clamp(f*4)):0)+(dest===id?ease(clamp((f-.74)/.26)):0):Number(id===dest))
  return {angle,key,depth,open:this.view.open,heights}
 }
 moveCamera(now){
  if(!this.tween)return
  const {at,from,to}=this.tween
  const f=clamp((now-at)/804)
  for(const k of Object.keys(to))this.view[k]=mix(from[k],to[k],ease(f))
  if(f>=1){this.tween=null;this.host.music.snap(false)}
 }
 redraw(active=true){
  if(!this.ready||!this.open)return
  if(active)this.settle=performance.now()+137
  if(this.raf)return
  this.raf=requestAnimationFrame(()=>{
   this.raf=0
   if(!this.ready||!this.open)return
   const now=performance.now()
   this.moveCamera(now)
   const pose=this.pose(now),fast=!!(now<this.settle||this.motion||this.tween)
   const c=this.canvas,x=c.clientWidth,y=c.clientHeight
   if(x<1||y<1)return
   const scale=Math.min(fast?1.11:2.21,Math.sqrt((fast?237000:1655000)/(x*y)))
   const w=Math.round(x*scale),h=Math.round(y*scale)
   const surface=this.studio.draw(w,h,this.view,pose,fast)
   if(c.width!==w||c.height!==h){c.width=w;c.height=h}
   this.ctx.putImageData(new ImageData(surface,w,h),0,0)
   this.highlights(pose,w,h)
   if(fast)this.redraw(false)
  })
 }
 highlights(turn,w,h){
  const c=this.ctx,scale=Math.min(w,h),studio=this.studio
  c.save();c.globalCompositeOperation='lighter'
  const [a,b]=studio.indicator(turn)
  const r=scale*.045*this.view.zoom
  const light=c.createRadialGradient(a*w,b*h,0,a*w,b*h,r)
  light.addColorStop(0,'#ff9921ba');light.addColorStop(.24,'#ff94065e');light.addColorStop(1,'#ff720000')
  c.fillStyle=light;c.fillRect(a*w-r,b*h-r,r*2,r*2)
  if(!this.motion?.advance){
   const edge=this.test.edge,i=states.indexOf(edge.to.mode)
   const x=i===0||i===3?-2.59:2.59,y=i<2?2.59:-2.59,z=1.547+turn.heights[i]*.157+turn.open*2.15
   const ring=()=>{
    c.beginPath()
    for(let j=0;j<=64;j++){
     const t=2*Math.PI*j/64,p=studio.project(x+.736*Math.cos(t),y+.736*Math.sin(t),z)
     c.lineTo(p[0]*w,p[1]*h)
    }
    c.closePath();c.stroke()
   }
   c.strokeStyle='#ffb04150';c.lineWidth=Math.max(1.93,scale*.008);ring()
   c.strokeStyle='#ffde91c7';c.lineWidth=Math.max(1,scale*.0021);ring()
  }
  c.restore()
 }
 zoom(r){
  if(!this.ready)return
  this.tween=null
  const v=this.view
  v.zoom=clamp(v.zoom*r,.81,3.71)
  this.redraw()
 }
 rotate(a,b){
  this.tween=null
  this.view.yaw+=a
  this.view.pitch=clamp(this.view.pitch+b,.127,Math.PI*.5-.0004)
  this.redraw()
 }
 pick(id){
  if(id>=21&&id<=24)id-=20
  if(id>=25&&id<=28)id-=13
  if(id>=1&&id<=4)this.select(id-1)
  else if(id>=12&&id<=15)this.act(inputKeys[id-12])
  else if(id>=5&&id<=10)this.act('keep')
  else if(id)this.tip('点轮、舟或「拨」走一步，拖动底盘可以换个角度。')
 }
 attach(){
  this.el.addEventListener('click',e=>{
   const b=e.target.closest('button[data-pin]')
   if(b&&this.open)this.act(b.dataset.pin)
  })
  this.el.addEventListener('cancel',e=>{e.preventDefault();this.close()})
  this.el.addEventListener('keydown',e=>{
   if(!this.open||e.ctrlKey||e.metaKey||e.altKey)return
   const k=e.key.toLowerCase()
   if(k==='escape'){e.preventDefault();e.stopPropagation();this.close();return}
   if(!this.ready)return
   if(e.target.closest('button')&&[' ','enter'].includes(k))return
   const name=({'1':'call','2':'op','3':'done',' ':'keep',enter:'keep',z:'back','0':'fit',r:'reset',v:'above',l:'lift',m:'mute'})[k]
   if(name){e.preventDefault();if(!e.repeat)this.act(name);return}
   const dir={arrowup:[0,.097],arrowdown:[0,-.097],arrowleft:[.154,0],arrowright:[-.154,0]}[k]
   if(dir){this.rotate(...dir);e.preventDefault()}
   if(['=','+','-'].includes(k)){this.zoom(k==='-'?.876:1.142);e.preventDefault()}
  })
  const canvas=this.canvas,pts=this.pointers
  const point=e=>[e.clientX,e.clientY],scale=()=>Math.min(canvas.clientWidth,canvas.clientHeight)
  const pair=()=>{
   const [[x,y],[a,b]]=[...pts.values()]
   return {x:(x+a)*.5,y:(y+b)*.5,d:Math.max(2,Math.hypot(x-a,y-b))}
  }
  const hit=e=>{
   const r=canvas.getBoundingClientRect()
   return this.studio.hit((e.clientX-r.left)/r.width,(e.clientY-r.top)/r.height)
  }
  canvas.addEventListener('contextmenu',e=>e.preventDefault())
  canvas.addEventListener('wheel',e=>{e.preventDefault();this.zoom(Math.exp(clamp(-e.deltaY*.0017,-.289,.289)))},{passive:false})
  canvas.onpointerdown=e=>{
   if(!this.ready||pts.size>=2)return
   canvas.focus({preventScroll:true});canvas.setPointerCapture(e.pointerId)
   pts.set(e.pointerId,point(e))
   const id=hit(e)
   if(pts.size===1)this.track={id,down:point(e),pan:e.button===2||e.shiftKey,moved:false,turn:[6,15,28].includes(id)}
   else{
    if(this.track.turn)this.tip('')
    this.track.moved=true;this.track.turn=false
    this.pull=0
   }
  }
  const pan=(x,y)=>{
   const v=this.view
   this.tween=null
   v.x=clamp(v.x-x/canvas.clientWidth,-.591,.591)
   v.y=clamp(v.y+y/canvas.clientHeight,-.591,.591)
   this.redraw()
  }
  canvas.onpointermove=e=>{
   if(!this.ready)return
   if(!pts.has(e.pointerId)){
    const id=hit(e)
    canvas.style.cursor=id>0&&id!==31?'pointer':'grab'
    return
   }
   const move=this.track
   if(pts.size===2){
    const before=pair()
    pts.set(e.pointerId,point(e))
    const after=pair()
    pan(after.x-before.x,after.y-before.y)
    this.zoom(after.d/before.d)
    return
   }
   const [u,v]=pts.get(e.pointerId)
   const x=e.clientX-u,y=e.clientY-v
   const d=Math.hypot(e.clientX-move.down[0],e.clientY-move.down[1])
   if(d<5&&!move.moved)return
   move.moved=true
   pts.set(e.pointerId,point(e))
   if(move.pan){pan(x,y);return}
   if(move.turn){
    this.pull=clamp(d/(scale()*.208))
    this.tip(this.pull>=.55?'松手拨下':'再拉一点',0)
    this.redraw()
    return
   }
   this.rotate(-x/scale()*4.179,y/scale()*3.216)
  }
  const up=e=>{
   if(!pts.delete(e.pointerId)||pts.size)return
   const move=this.track
   if(e.type==='pointerup'&&!move.pan&&(!move.moved||move.turn&&this.pull>=.55))this.pick(move.id)
   else if(move.turn)this.tip('')
   this.pull=0;this.redraw(false)
   this.track=null
  }
  for(const type of ['pointerup','pointercancel','lostpointercapture'])canvas.addEventListener(type,up)
  this.observer=new ResizeObserver(()=>{if(this.open)this.redraw()})
  this.observer.observe(canvas)
 }
}
