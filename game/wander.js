import {Vector3} from 'three'
import {clip} from './passage.js'
import {Paths,stops,walking,walkStep,walkTo,halt,plan,height} from './shore.js'
import {icon} from './pages.js'
const $=id=>document.getElementById(id)
const around=(x,y,m)=>Math.hypot(x,y)<m

export function bindStick(control,press){
  const pad=$('stick')
  const drag=e=>{
   if(e.pointerId!==control.pointer)return
   const rect=pad.getBoundingClientRect(),r=rect.width*.353
   const x=(e.clientX-rect.x-rect.width*.5)/r,y=(e.clientY-rect.y-rect.height*.5)/r
   const size=Math.max(1,Math.hypot(x,y))
   control.stick=[x/size,-y/size]
   pad.firstElementChild.style.transform='translate('+r*x/size+'px,'+r*y/size+'px)'
  }
  pad.onpointerdown=e=>{
   if(control.pointer!=null||e.button!==0)return
   e.preventDefault()
   pad.setPointerCapture(e.pointerId)
   control.pointer=e.pointerId
   press()
   drag(e)
  }
  pad.onpointermove=drag
  pad.onpointercancel=pad.onlostpointercapture=pad.onpointerup=e=>{if(control.pointer===e.pointerId)control.release()}
}

// Optional walk through the very same scene, unlocked after the ferryman.
export class Wander{
 constructor(host){
  this.host=host
  this.stick=[0,0]
 }
 get p(){return this.host.tour?.foot}
 mount(){
  const host=this.host,t=host.tour
  if(!t.foot){
   if(t.index>4)return
   $('tour').querySelector('.edge').insertAdjacentHTML('beforeend','<button class="simple" id="walk">'+icon('walk')+'步游湖心岛</button>')
   $('walk').onclick=()=>this.enter()
   return
  }
  this.last=-1;this.stick=[0,0];this.pointer=null
  const el=$('tour')
  el.querySelector('.dial').innerHTML=stops.map(([name],i)=>'<button data-foot="'+i+'">'+name+'</button>').join('')
  el.querySelector('.dial').classList.add('onfoot')
  el.querySelector('.tip').classList.add('ontheway')
  el.insertAdjacentHTML('beforeend','<button class="foot-pad" id="stick" aria-label="拖动行走，松手停下"><i>'+icon('walk')+'</i></button><div id="sandal" hidden></div>')
  $('exit-tour').onclick=()=>host.tourBegin(t.index)
  $('exit-tour').innerHTML=icon('back')+'退回观景'
  el.querySelector('.edge').insertAdjacentHTML('beforeend','<button class="simple" id="stand">'+icon('seek')+'回正</button>')
  $('stand').onclick=()=>this.reset()
  for(const b of el.querySelectorAll('[data-foot]'))b.onclick=()=>this.select(+b.dataset.foot)
  bindStick(this,()=>halt(this.p))
  this.message('点地面前往　·　拖动环顾　·　选下方景物寻路',9.5)
  this.paint()
 }
 enter(){
  const host=this.host,t=host.tour
  if(!t)return
  if(!this.paths)this.paths=new Paths(host.lake.info)
  t.foot=walking(t.index)
  t.name='步游'
  host.scene(host.g.stage)
  host.flash=.531
 }
 reset(){
  const p=this.p
  halt(p);this.release()
  p.yaw=Math.atan2(-p.x,-p.y)
  p.pitch=-.023;p.zoom=62
 }
 message(s,seconds=3.2){
  this.text=s
  this.until=this.p.age+seconds
 }
 release(){
  this.stick=[0,0];this.pointer=null
  if(this.p&&$('stick'))$('stick').firstElementChild.style.transform=''
 }
 select(i){
  const p=this.p
  if(!p||!stops[i])return
  this.release()
  if(p.stop===i&&p.route.length){this.stop();return}
  if(!walkTo(p,this.paths,i))this.message('沿石栏走一走，再试一次。')
 }
 stop(){
  halt(this.p);this.release();this.message('停步　·　点地面继续走',2.46)
 }
 look(dx,dy){
  const p=this.p
  p.yaw+=dx
  p.pitch=clip(p.pitch+dy,-1.481,1.46)
  p.turnUntil=p.age+2.37;p.watch=null
  this.host.tour.rush=this.host.tour.age+.24
 }
 aim(x,y){
  const p=this.p,host=this.host
  if(p.route.length){this.stop();return}
  const c=host.lake.cam
  const ray=new Vector3(x*2/innerWidth-1,1-y*2/innerHeight,.3).unproject(c).sub(c.position).normalize()
  const h=Math.max(.0001,Math.hypot(ray.x,ray.y))
  let distance=ray.z<-.065?clip((p.z-c.position.z)/ray.z*h,0,24):23
  const target=(d)=>[p.x+ray.x*d/h,p.y+ray.y*d/h]
  const [a,b]=target(distance)
  if(ray.z<-.062)distance=clip((height(a,b)-c.position.z)/ray.z*h,0,24)
  // Tapping open water stops at the last walkable stone on the bank.
  for(let d=distance;d>.24;d-=.39){
   const [u,v]=target(d)
   if(!this.paths.allows(u,v))continue
   if(plan(p,this.paths,u,v)){this.until=0;return}
  }
  this.message('这里已经到岸边了。')
 }
 update(dt,on){
  const p=this.p,t=this.host.tour
  if(!p)return
  const v=[this.stick[0]+on('d')-on('a'),this.stick[1]+(on('w')||on('arrowup'))-(on('s')||on('arrowdown'))]
  const turn=on('arrowright')-on('arrowleft'),tilt=on('e')-on('q')
  if(turn||tilt)this.look(turn*dt*1.632,tilt*dt*.871)
  const before=p.route.length
  walkStep(p,this.paths,dt,v,(i,h)=>{
   this.host.music.cue('foot',i*2,this.host.g)
  })
  if(before&&!p.route.length&&p.stop>=0){
   this.message(stops[p.stop][0]+'　·　慢慢看',2.46)
   if(p.stop===3&&this.host.music.nextChime<this.host.music.ac?.currentTime+8)this.host.music.nextChime=0
  }
  if(p.motion>.05||p.watch)t.rush=t.age+.16
 }
 paint(){
  const host=this.host,p=this.p
  if(!p)return
  const b=$('tour').querySelector('.tip'),q=p.route.at(-1)
  let label=''
  if(q)label=(p.stop<0?'循雪前行':'走向'+stops[p.stop][0])+'　·　轻点停步'
  else if(p.age<this.until)label=this.text
  if(b.textContent!==label)b.textContent=label
  const marker=$('sandal')
  marker.hidden=true
  if(q){
   const [u,v,visible]=host.lake.locate([...q,height(...q)+.061])
   if(visible&&u>.08&&u<.92&&v>.233&&v<.813&&!around(p.x-q[0],p.y-q[1],1.31)){
    marker.style.left=(u*100)+'%';marker.style.top=(v*100)+'%'
    marker.hidden=false
   }
  }
  if(this.last!==p.stop){
   this.last=p.stop
   for(const btn of $('tour').querySelectorAll('[data-foot]'))btn.classList.toggle('here',+btn.dataset.foot===p.stop)
  }
 }
}
