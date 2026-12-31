import {Vector3} from 'three'
import {icon} from './pages.js'
import {clip,heading,route} from './passage.js'
import {Channels} from './channels.js'
import {harbours,rates,sailing,watchAhead,makeWay,drift,remaining,furl} from './sailing.js'
import {openChart} from './chart.js'
import {bindStick} from './wander.js'
const $=id=>document.getElementById(id)
const write=(el,words)=>{if(el.textContent!==words)el.textContent=words}

export class Ferry{
 constructor(host){this.host=host;this.stick=[0,0]}
 get p(){return this.host.tour?.sail}
 mount(){
  const h=this.host,el=$('tour'),t=h.tour,edge=el.querySelector('.edge')
  if(!this.p){
   if(t.index>4)return
   edge.insertAdjacentHTML('beforeend','<button class="simple" id="sail">'+icon('boat')+'泛舟</button>')
   $('sail').onclick=()=>this.enter()
   return
  }
  const p=this.p
  this.last=-1;this.release()
  const dial=el.querySelector('.dial')
  dial.innerHTML=harbours.map(([name],i)=>'<button data-sail="'+i+'">'+name+'</button>').join('')
  dial.classList.add('onfoot','aboard')
  el.querySelector('.tip').classList.add('ontheway','afloat')
  el.insertAdjacentHTML('beforeend',
   '<button class="foot-pad helm" id="stick" aria-label="上下进退，左右转舵"><i>'+icon('boat')+'</i></button>'+
   '<div id="sandal" hidden></div><div class="boat-keys"><button class="simple" id="haul">'+icon('rest')+'收橹</button>'+
   '<button class="simple" id="boat-rate" title="切换行舟速度"></button></div>')
  $('exit-tour').onclick=()=>h.tourBegin(t.index)
  $('exit-tour').innerHTML=icon('back')+'观景'
  edge.classList.add('aboard')
  edge.insertAdjacentHTML('beforeend',
   '<button class="simple" id="lake-chart">'+icon('map')+'舟图</button>'+
   '<button class="simple" id="boat-view">'+icon('boat')+'<span>舟中</span></button>'+
   '<button class="simple" id="ahead">'+icon('seek')+'回正</button>')
  $('ahead').onclick=()=>this.reset()
  $('lake-chart').onclick=()=>h.reader.show('chart')
  $('boat-view').onclick=()=>{
   p.prow=!p.prow;p.dragged=false
   const vista=p.caught&&p.stop>=0
   p.pitch=p.prow?-.051:-.161
   p.zoomGoal=p.zoom=vista?harbours[p.stop][3]:p.prow?51:42
   p.watch=vista?p.look:null
   $('boat-view').querySelector('span').textContent=p.prow?'望舟':'舟中'
   h.flash=.47
  }
  $('boat-rate').onclick=()=>{
   p.scale=rates[(rates.indexOf(p.scale)+1)%rates.length]
   p.byHand=true
   this.message((p.scale===1?'徐行':p.scale===4?'轻舟':'飞渡')+'　·　临近目的地减速')
  }
  $('haul').onclick=()=>this.stop()
  for(const b of el.querySelectorAll('[data-sail]'))b.onclick=()=>this.select(+b.dataset.sail)
  bindStick(this,()=>{furl(p);this.until=0})
  this.message('点水面或下方地名行舟　·　拖动环顾',10)
  this.paint()
 }
 enter(departure=false){
  const host=this.host,t=host.tour
  if(!t)return
  this.channels??=new Channels()
  t.sail=sailing()
  if(departure){
   const [x,y]=route(0)
   if(this.channels.cell([x,y])>=0)Object.assign(t.sail,{x,y,yaw:heading(0),trail:[[x,y]],stop:-1})
  }
  t.name='泛舟'
  host.scene(host.g.stage)
  host.flash=.53
 }
 reset(){watchAhead(this.p)}
 release(){
  this.stick=[0,0];this.pointer=null
  if(this.p&&$('stick'))$('stick').firstElementChild.style.transform=''
 }
 stop(){
  const p=this.p
  this.release()
  furl(p)
  this.message(Math.abs(p.speed)>.16?'收橹　·　且听水声':'停舟　·　点水面继续',3.03)
 }
 message(text,duration=2.52){this.text=text;this.until=this.p.age+duration}
 to(dest,stop=-1){
  this.release()
  const p=this.p
  if(!makeWay(p,this.channels,dest,stop))return false
  this.until=0
  p.bank=false
  return true
 }
 select(i){
  const p=this.p
  if(!p||!harbours[i])return
  if(p.route.length&&p.stop===i){this.stop();return}
  if(!this.to(harbours[i][1],i))this.message('此处水浅，换个方向。')
 }
 look(dx,dy){
  const p=this.p
  p.watch=null;p.dragged=true;p.look+=dx
  p.pitch=clip(p.pitch+dy,-1.357,p.prow?1.31:.853)
  this.host.tour.rush=this.host.tour.age+.29
 }
 zoom(ratio){
  const p=this.p
  p.zoomGoal=p.zoom=clip(p.zoom*ratio,p.prow?7:29,77)
  p.dragged=true
 }
 aim(x,y){
  const p=this.p
  if(p.route.length){this.stop();return}
  const cam=this.host.lake.cam
  const ray=new Vector3(x*2/innerWidth-1,1-y*2/innerHeight,.42).unproject(cam).sub(cam.position).normalize()
  const length=ray.z<-.001?clip(-cam.position.z/ray.z,0,326):326
  const dx=ray.x*length+cam.position.x-p.x,dy=ray.y*length+cam.position.y-p.y
  const minimum=3.51
  if(Math.hypot(dx,dy)<minimum){this.stop();return}
  const point=this.channels.approach([p.x,p.y],[p.x+dx,p.y+dy],minimum)
  if(point&&this.to(point))return
  this.message('近岸水浅　·　转舵或点舟图')
 }
 chart(el){openChart(this,el)}
 update(dt,on){
  const p=this.p,t=this.host.tour
  const steer=this.stick[0]+(on('d')||on('arrowright'))-(on('a')||on('arrowleft'))
  const thrust=this.stick[1]+(on('w')||on('arrowup'))-(on('s')||on('arrowdown'))
  const scan=on('q')-on('e')
  if(scan)this.look(scan*dt*1.65,0)
  const ahead=p.route.length,bank=p.bank
  drift(p,this.channels,dt,steer,thrust)
  if(ahead&&!p.route.length&&p.caught){
   this.message((harbours[p.stop]?.[0]||'停舟')+'　·　拖动环顾',4.6)
   if(p.stop===0)this.host.music.nextChime=0
  }
  if(!bank&&p.bank)this.message('水浅　·　先倒舟，再转舵',4.16)
  if(p.pull>.08||p.watch!=null||Math.abs(p.speed)>.252)t.rush=t.age+.126
 }
 paint(){
  const p=this.p
  if(!p)return
  const tip=$('tour').querySelector('.tip')
  const q=p.route[0]
  let line=p.age<this.until?this.text:''
  if(!line&&q)line=(p.stop<0?'向湖中':'往'+harbours[p.stop][0])+'　约 '+Math.ceil(remaining(p))+' 米　·　轻点收橹'
  write(tip,line)
  write($('boat-rate'),(p.scale===1?'徐行':p.scale===4?'轻舟':'飞渡')+' ×'+p.scale)
  const marker=$('sandal')
  marker.hidden=true
  if(q&&Math.hypot(p.x-q[0],p.y-q[1])>9){
   const [u,v,visible]=this.host.lake.locate([...q,.23])
   if(visible&&u>.13&&u<.865&&v>.227&&v<.7){
    marker.style.left=u*100+'%';marker.style.top=v*100+'%';marker.hidden=false
   }
  }
  if(this.last!==p.stop){
   this.last=p.stop
   for(const b of $('tour').querySelectorAll('[data-sail]'))b.classList.toggle('here',+b.dataset.sail===p.stop)
  }
 }
}
