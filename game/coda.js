import {Skyglass,script,glow,flare,stroke,canvas,circle,printShore} from './skyglass.js'
import {GoldBrush,setting} from './goldbrush.js'
import {beat,projected,flight,echo,loom,landed,verse,orbit,local} from './zenith.js'
import {movement,crystal,corner} from './armillary.js'
import {memory,travel,idle,Hearth,ideograms,couplets} from './echo.js'
import {sights,clip,ease,lerp,TAU,PI} from './passage.js'
import {labels,modes} from './heart.js'
import {icon} from './pages.js'

const $=id=>document.getElementById(id)
const headline='一念的状态机'
const memoryStart=19.647,memoryEnd=25.45
const blank=()=>({angle:0,pose:idle(),hover:''})
export class Coda{
 constructor(stage){
  this.stage=stage;this.c=stage.ctx;this.app=stage.host
  this.sky=new Skyglass(stage)
  this.poem=new GoldBrush(this.c)
  this.reset()
 }
 prelude(){
  const app=this.app
  const slice=window.requestIdleCallback||((f)=>setTimeout(f,48))
  const prepare=()=>{
   if(!['boatman','unveil'].includes(app.g?.stage)||app.tour)return
   if(!this.sky.photo)this.sky.prepare()
   else if(this.poem.warm()){
    if(!app.prefs.reduced&&!this.sky.relief)this.sky.buildPlate()
    return
   }
   slice(prepare,{timeout:495})
  }
  slice(prepare,{timeout:495})
 }
 releasePlates(){
  if(this.sky.backs)delete this.sky.backs.centre
  this.sky.relief=null;this.poem.stroke=null;this.poem.dots=null;this.poem.brush=null
 }
 reset(continueShot=false){
  this.stop()
  // Retain only the two small plates used by both the film and the dial.
  this.sky.backs=null
  if(!continueShot)this.releasePlates()
  this.lastT=null;this.previous=null;this.hoverAt=null;this.destination=null;this.layout=null
  this.live=blank();this.sources=null
  this.hearth=new Hearth()
 }
 stop(){
  if(this.hearth?.hand)this.hearth.drop()
  this.press=null;this.play=null
 }
 read(){
  const w=this.app.g.w
  if(this.sources!==w.events){
   this.sources=w.events
   this.memories=sights.map((_,i)=>memory(this.sources,i))
   this.first=w.order.at(-1)??0
  }
 }
 // Dim the city around the working dial, keeping north and the real water
 // underneath its spindle. Pause the animation clock with the notebook.
 ambience(w,h,p,t,still,alpha=1){
  const c=this.c
  c.save();c.globalAlpha*=alpha
  this.sky.backing(w,h,p)
  this.sky.cosmos(w,h,t,p.x,p.y,p.u*4.052,1,still,false)
  c.restore()
 }
 draw(w,h,t,still){
  this.read()
  const sky=this.sky,c=this.c
  const room=loom(w,h)
  const u=Math.min(w,h)
  if(t>25.11&&!this.poem.stroke)this.poem.prepare()
  else if(!this.poem.stroke)this.poem.warm()
  if(t>6.14&&t<19.347&&!still&&!sky.relief)sky.buildPlate()
  if(t>=19.347&&sky.relief)sky.relief=null
  if(t<landed)sky.scenery(w,h,t,still)
  if(t>18.164)this.ambience(w,h,room,t,still,ease(t,18.164,landed))
  if(t>15.4&&t<27.07){
   const v=projected(w,h,t,still)
   const d={x:v.x,y:v.y,u:v.px*1200}
   const active=travel(this.memories[this.first],this.first,(t-memoryStart)/(memoryEnd-memoryStart))
   const pose=t>=memoryStart?active:idle()
   if(still)pose.angle=idle(pose.mode).angle
   const retreat=flight(t,25.473,26.634)
   const phase=still?lerp(15.4,19.714,ease(t,16.81,19.187)):t
   c.save()
   c.globalAlpha*=1-ease(t,25.52,26.614)
   crystal(c,sky,d,ease(t,17.38,18.47))
   movement(c,d,t,pose,{phase,still,scale:still?1:1-.969*retreat,dissolve:still?0:retreat,gloss:1})
   c.restore()
   // Characters leave the printed lines in front of the brass. Their
   // landing and the inscription on each key use the same timing.
   if(t<18.804)sky.inscription(w,h,t,still)
   if(t>18.352){
    const on=echo(t,18.35,25.834,.981)
    const size=clip(Math.min(w*.0294,h*.0271),13,28)
    const titleHeight=h<441?17:h*(w/h<.927?.116:.061)
    const rule=clip(w*.058,18,76)
    c.save();c.globalAlpha*=on
    c.strokeStyle='#efc68a92';c.lineWidth=.746
    for(const sign of [-1,1]){
     const x=w*.5+sign*(size*4.43)
     c.beginPath();c.moveTo(x,titleHeight);c.lineTo(x+sign*rule,titleHeight);c.stroke()
    }
    script(c,headline.split('').join(' '),w*.5,titleHeight,size,'#f4d19a',1,'Snow',500,4)
    c.restore()
    if(t>=memoryStart&&t<25.834){
     const offset=h*(w/h<.927?.802:.908)
     const sub=clip(Math.min(w*.041,h*.026),12,23.3)
     script(c,active.phrase,w*.5,offset,sub*.865,'#f9d493',on,'Snow',500,6)
     script(c,active.line,w*.5,offset+sub*1.761,sub,'#fff4dc',on,'Snow',500,5)
    }
   }
  }
  if(t>25.31){
   const darkness=echo(t,25.315,28.648,1.017)
   c.save()
   c.globalAlpha=.987*darkness
   c.fillStyle='#01050b';c.fillRect(0,0,w,h)
   c.restore()
   const p=setting(w,h)
   // The photographed lake can still be seen in the empty middle of the
   // gilded circle. It does not vanish when the pieces slip their axles.
   if(sky.night&&t>27.3){
    const q={x:p.x,y:p.y,px:p.r/2250},d=orbit.width*q.px
    const v=echo(t,27.371,34.786,1.428)
    c.save();c.globalAlpha=v*.449
    c.drawImage(sky.night,p.x-d*.5,p.y-d*.5,d,d)
    printShore(c,sky.shore,q,'#9ac6ce',.439,.844)
    c.restore()
   }
   if(t>31.918&&this.stage.pane.hidden)this.stage.enter(true)
   if(t>32.848)this.ambience(w,h,loom(w,h,true),t,still,flight(t,32.866,35.55))
   this.poem.draw(w,h,t,still,this.destination)
   if(t>32.848){
    const p=loom(w,h,true),f=flight(t,34.116,35.578)
    c.save();c.globalAlpha=f
    crystal(c,sky,p,f)
    movement(c,p,t,idle(),{still,scale:still?1:.172+.828*f})
    c.restore()
   }
  }
  this.impacts(t)
 }
 impacts(t){
  const a=this.lastT
  this.lastT=t
  if(a===null||a>=t||t-a>1.1||this.app.prefs.muted)return
  const m=this.app.music
  // A small number of seating sounds, aligned to the real clicks. Scrubbing
  // a bookmark or resuming a suspended tab can never play a backlog.
  for(const b of [17.436,17.806,18.169,18.53,18.833,19.119,19.582,20.512,24.709]){
   if(a<b&&t>=b){m.snap(b===19.582||b===24.709);break}
  }
 }
 keys(){
  const words=Array.from(ideograms,(s,i)=>'<button class="mem-key" data-memory="'+i+'" title="回看'+sights[i].clause+'" aria-label="回看'+sights[i].clause+'">'+s+'</button>').join('')
  return '<div class="orbital">'+words+
   '<button id="axis" aria-label="试拨小舟，轻点或按住" title="轻点船灯，试拨一念"></button>'+
   '<div id="wheel-legend">点字钉回看四景　·　点心印细读</div></div>'
 }
 card(){
  const link=(...a)=>this.stage.link(...a)
  const line=t=>'<span>'+Array.from(t,x=>'<span>'+x+'</span>').join('')+'</span>'
  return `<div class="wordmark">
   <div class="attrib">金刚般若波罗蜜经</div>
   <h2 aria-label="应无所住而生其心">${line('应无所住')}${line('而生其心')}<small class="chop">一念</small></h2>
  </div>
  <section id="spark" aria-label="积木机芯试拨">
   <div class="hearth-label"><i></i><span id="hearth-mode">照见</span><b></b><span id="hearth-situation">试拨船灯</span></div>
   <p id="breath" aria-live="polite">这么远了，舟子还在雪里。炉火将熄。</p>
   <div class="hearth-line">
    <button class="primary" id="kindle" aria-describedby="fire-help">${icon('lamp')}<span>拢火</span><i></i></button>
    <button class="simple" id="muffle">${icon('rest')}<span>合眼</span></button>
    <small id="fire-help">轻点或按住</small>
   </div>
  </section>
  <div class="lake-steps">
    <div class="dual">${link('回看这一念','review','right','primary')}${link('再会舟子','share','right','primary')}</div>
    <div class="dual low">${link('试拼一念','trial','block')}${link('经与游戏之间','read','book')}${link('重游西湖','tour','map')}</div>
  </div>`
 }
 reflow(){
  const layout=this.layout=loom(innerWidth,innerHeight,true)
  const {x,y,u}=layout
  const g=$('grapharea')
  if(!g)return
  g.style.setProperty('--mx',x+'px');g.style.setProperty('--my',y+'px')
  g.style.setProperty('--unit',u+'px')
  for(const [k,selector] of ['.star','.mem-key'].entries()){
   Array.from(g.querySelectorAll(selector)).forEach((el,i)=>{
    const [sx,sy]=corner(layout,i,!!k)
    el.style.setProperty('--cx',sx+'px')
    el.style.setProperty('--cy',sy+'px')
   })
  }
  this.destination=Array.from(this.stage.pane.querySelectorAll('.wordmark h2>span>span'),el=>{
   const {x,y,width,height}=el.getBoundingClientRect()
   return {x:x+width/2,y:y+height*.49,size:parseFloat(getComputedStyle(el).fontSize)}
  })
  if(this.destination.length!==8)this.destination=null
  this.viewKey='';this.hoverAt=null
  this.controls()
 }
 controls(){
  const fire=this.hearth,el=$('kindle')
  if(!el)return
  const memory=this.play?.pose
  const pct=fire.hand?Math.round(fire.value*100):0
  const label=memory?labels[memory.mode]:labels[fire.state.mode]
  const key=[label,fire.action,memory?.line,fire.prompt,this.play?.index,pct].join('|')
  if(key===this.viewKey)return
  this.viewKey=key
  const write=(e,v)=>{if(e.textContent!==v)e.textContent=v}
  const status=memory?(this.app.sample?'示例':'这一程')+' · '+sights[this.play.index].clause:fire.hand?'试拨中':'试拨船灯'
  write($('hearth-mode'),label)
  write($('hearth-situation'),status)
  write($('breath'),memory?.line||fire.prompt)
  write(el.querySelector('span'),fire.action)
  write($('fire-help'),fire.hand?(fire.auto?'轻点可停':fire.done?'松开看一看':'按住或松手'):fire.dark?'仍可回应':fire.quiet?'无事可歇手':'轻点或按住')
  write($('muffle').querySelector('span'),fire.dark?'睁眼':'合眼')
  $('muffle').hidden=fire.dark
  $('muffle').disabled=!!fire.hand
  el.style.setProperty('--heat',pct+'%')
  el.classList.toggle('in-hand',!!fire.hand)
  $('axis').setAttribute('aria-label',fire.action+' · 试拨船灯')
  for(const key of this.stage.pane.querySelectorAll('.mem-key')){
   key.setAttribute('aria-pressed',String(Number(key.dataset.memory)===this.play?.index))
  }
 }
 ready(){
  return this.app.current&&!this.app.tour&&this.app.g?.stage==='mirror'&&this.stage.mode==='intro'
 }
 recall(index){
  if(!this.ready()||this.press)return
  this.read()
  const fire=this.hearth
  if(fire.hand)fire.drop()
  const memory=this.memories[index]
  if(!memory?.length){this.app.toast('这一景没有留下完整的动作。');return}
  this.play={at:this.app.g.w.clock,index,last:-1,pose:travel(memory,index,0)}
  this.controls()
 }
 toggle(){
  if(this.press||!this.ready())return
  this.play=null
  this.hearth.hush()
  this.app.music.snap(false);this.controls()
 }
 begin(id){
  if(this.press||!this.ready())return
  this.play=null
  const f=this.hearth
  if(f.hand){f.drop();this.controls();return}
  const active=f.take()
  if(active){
   this.previous=this.app.g.w.clock
   this.press={id,at:this.previous}
  }
  this.app.music.snap(false)
  this.controls()
 }
 release(id,tap=false){
  if(!this.press||id!==undefined&&this.press.id!==id)return false
  const elapsed=this.app.g.w.clock-this.press.at
  this.press=null
  this.hearth.drop(tap&&elapsed<.342)
  this.controls()
  return true
 }
 keydown(e,k){
  if(e.target.closest('button:focus-visible:not(#kindle,#axis)'))return false
  if(k===' '||k==='enter'||k==='x'||/^[1234]$/.test(k)){
   e.preventDefault()
   if(e.repeat)return true
   if(k==='x')this.toggle()
   else if(k===' '||k==='enter')this.begin(k)
   else this.recall(Number(k)-1)
   return true
  }
  return false
 }
 keyup(e,k){
  if((k===' '||k==='enter')&&this.release(k,true)){e.preventDefault();return true}
  return false
 }
 attach(){
  const el=this.stage.pane
  el.addEventListener('pointerdown',e=>{
   if(!e.target.closest('#axis,#kindle')||!e.isPrimary||e.button!==0||!this.ready())return
   e.preventDefault()
   try{e.target.setPointerCapture(e.pointerId)}catch{}
   this.begin(e.pointerId)
  })
  for(const event of ['pointerup','lostpointercapture','pointercancel']){
   el.addEventListener(event,e=>this.release(e.pointerId,event==='pointerup'))
  }
  el.addEventListener('click',e=>{
   if(!this.ready())return
   if(e.target.closest('#muffle'))this.toggle()
   const b=e.target.closest('[data-memory]')
   if(b)this.recall(Number(b.dataset.memory))
   // Synthetic keyboard or assistive click, without a pointer sequence.
   if(e.detail===0&&e.target.closest('#axis,#kindle')){
    this.begin('tap');this.release('tap',true)
   }
  })
  const on=e=>{
   const n=e.target.closest('[data-memory],.star')
   if(!n)return
   const i=Array.from(el.querySelectorAll('.star')).indexOf(n)
   this.live.hover=i>=0?'state.'+i:'mark.'+n.dataset.memory
  }
  const off=()=>{this.live.hover=''}
  for(const k of ['focusin','pointerover'])el.addEventListener(k,on)
  for(const k of ['focusout','pointerout'])el.addEventListener(k,off)
 }
 repaint(t){
  const f=this.hearth
  const key=[this.live.hover,this.viewKey,this.app.prefs.reduced].join(',')
  // Keep the simulation and inputs at full rate. Only throttle the quiet,
  // decorative dust after the hand and the dial have both come to rest.
  if(!this.play&&!f.hand&&(!f.edge||f.clock-f.changed>2.16)&&
      this.hoverAt===key&&this.previous!==null&&t>=this.previous&&
      (this.app.prefs.reduced||t-this.previous<1/26))return false
  this.hoverAt=key
  return true
 }
 mirror(w,h,t){
  const c=this.c,still=this.app.prefs.reduced
  const p=this.layout||loom(w,h,true),fire=this.hearth
  this.read()
  this.sky.prepare()
  const dt=clip(t-(this.previous??t),0,.35)
  this.previous=t
  const mode=fire.state.mode,hand=fire.hand
  fire.update(dt)
  if((hand&&!fire.hand)||fire.state.mode!==mode)this.app.music.snap(mode==='attend')
  let current
  if(this.play){
   const r=this.play,v=(t-r.at)/5.423
   current=r.pose=travel(this.memories[r.index],r.index,v)
   if(current.at!==r.last){
    this.app.music.snap(current.at===0);r.last=current.at
   }
   if(v>1.187)this.play=null
  }
  if(!current)current=fire.pose
  const pose=still?{...current,...idle(current.mode)}:current
  const calm=still?1:1-Math.exp(-dt*3.41)
  const shade=fire.dark&&!this.play
  this.live.white=lerp(this.live.white||0,shade?1:0,calm)
  const white=this.live.white
  this.ambience(w,h,p,t,still)
  if(white>.001){
   c.save();c.globalAlpha=.924*white
   const g=c.createRadialGradient(p.x,p.y,0,p.x,p.y,p.u*5.643)
   g.addColorStop(0,'#fffff7');g.addColorStop(.494,'#f4f4e9d9');g.addColorStop(1,'#deebe500')
   c.fillStyle=g;c.fillRect(0,0,w,h);c.restore()
  }
  crystal(c,this.sky,p,1,white)
  movement(c,p,t,pose,{still,gloss:1,live:true,heat:fire.light,warm:fire.warm,hover:this.live.hover})
  this.controls()
 }
}
