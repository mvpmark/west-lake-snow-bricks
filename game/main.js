import { otherBank } from './lastlight.js'
import { Passage, valid, sights, clip, canHush, secretSpots, lines, time, names, tokens, ease, warmEnough } from './passage.js'
import { Lake } from './graphics/lake.js'
import { lakeArchive } from './graphics/read.js'
import { freshTour, excursions } from './graphics/camera.js'
import { from64, Soundstage } from './ambience.js'
import { Snow } from './weather.js'
import { Reader, icon } from './pages.js'
import { Atlas } from './atlas.js'
import { Ferry } from './ferry.js'
import { Wander } from './wander.js'
import { Bench } from './bench.js'
import { lakePart } from './graphics/pick.js'
import { paintHull, lacquers } from './kits.js'
import { Ending } from './ending.js'
import { prefix, storeFile } from './bookmarks.js'

const $=id=>document.getElementById(id)
const setText=(el,text)=>{if(el.textContent!==text)el.textContent=text}
const toggle=(el,yes)=>{if(el.hidden===!!yes)el.hidden=!yes}
const active=document.body
const tabs={
 session:false,
 read(name){try{return JSON.parse(localStorage.getItem(prefix+name))}catch{return null}},
 write(name,data){if(this.session)return false;try{localStorage.setItem(prefix+name,JSON.stringify(data));return true}catch{return false}},
 remove(name){if(this.session)return;try{localStorage.removeItem(prefix+name)}catch{}}
}
const book=['night fire','cast look glide','land path','greet join sip refill','ask answer go','part boatman','unveil mirror','share'].map(s=>s.split(' '))
const letters='壹贰叁肆伍陆柒捌'
const asHTML=k=>icon(k)
const classed=(el,k,on)=>el.classList.toggle(k,!!on)
const iconSwap=(btn,which)=>btn.querySelector('use').setAttribute('href','#ic-'+which)
const twoFrames=()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)))
class Night{
 constructor(){
  this.stamp=0
  this.wasActive=false
  this.starting=false;this.waiting=false
  this.prefs={volume:.64,muted:false,voices:true,reduced:matchMedia('(prefers-reduced-motion: reduce)').matches,quality:'auto',...tabs.read('settings')}
  if(!['auto','high','balanced','paper','soft'].includes(this.prefs.quality))this.prefs.quality='auto'
  this.snow=new Snow()
  this.keySet=new Set()
  this.music=new Soundstage(JSON.parse($('sound-data').textContent),this.prefs)
  this.reader=new Reader(this)
  this.ending=new Ending(this)
  this.atlas=new Atlas(this)
  this.walk=new Wander(this)
  this.ferry=new Ferry(this)
  this.bench=new Bench(this,tabs)
  this.saved=tabs.read('journal')
  if(!valid(this.saved))this.saved=null
  this.unlocked=!!tabs.read('lake')||this.saved?.everUnveiled
  this.down=new Map()
  this.pan={x:0,y:0}
  this.resize=()=>{this.snow.resize();this.lake?.resize();this.ending.resize();this.force=true}
  this.handle=(kind,data)=>this.notice(kind,data)
  this.freeze=()=>{this.save();if(!this.modal&&this.g)this.reader.show()}
  this.keys()
  this.setPrefs()
  this.home()
  active.removeAttribute('aria-busy')
  if(location.hash==='#ending')this.reader.show('ending')
  else if(location.hash==='#relief'){this.reader.show('place');this.reader.show('relief')}
  else this.bench.link(location.hash)
  // Browsers navigate between two fragments of the same document without
  // reloading. A link may open at the cover but never interrupt a crossing.
  window.addEventListener('hashchange',()=>{
   if(!this.g&&!this.modal&&!this.starting&&location.hash==='#ending')this.reader.show('ending')
  })
  requestAnimationFrame(ts=>this.tick(ts))
 }
 get modal(){return this.bench.open||this.reader.open||!!this.ending.dial?.open}
 get current(){return !!this.g&&!this.modal&&!this.waiting&&!this.starting}
 set(name,value){
  this.prefs[name]=value
  if(name==='volume'&&value>0)this.prefs.muted=false
  if(name==='quality'&&this.lake)this.redraw=true
  if(name==='reduced'&&this.lake)this.lake.reduced=value
  this.setPrefs()
  tabs.write('settings',this.prefs)
 }
 setPrefs(){
  const s=this.prefs
  $('cover').dataset.hull=lacquers[s.enamel]?s.enamel:0
  this.music.level()
  iconSwap($('sound'),s.muted?'mute':'audio')
  $('sound').setAttribute('aria-pressed',String(!s.muted))
  $('sound').setAttribute('aria-label',s.muted?'开启声音':'关闭声音')
  classed(document.documentElement,'reduced',s.reduced)
  classed(document.documentElement,'motion',!s.reduced)
 }
 // Changing the bookmark is confined to the title page, before the next
 // passage is instantiated. Existing audio and graphics preferences stay.
 loadProgress(data,{story,sets,undo=false,session=false,previous}){
  if(this.g||this.bench.open||this.waiting||this.starting||!story&&!sets)return false
  const change={}
  if(story){
   change.journal=data.journal
   change.lake=data.lake||(!undo&&this.unlocked)
  }
  if(sets){
   change.bench=data.bench
   change.settings={...this.prefs,enamel:data.enamel}
  }
  const write=undo?previous:change
  if(write&&!session&&!storeFile(write))return false
  tabs.session=session
  if(story){this.saved=change.journal;this.unlocked=change.lake}
  if(sets){
   const b=this.bench,work=change.bench
   b.track=work.steps;b.fine.db=work.detail;b.index=work.at;b.light=work.light
   this.prefs.enamel=data.enamel
   if(this.decoded){
    const hull=paintHull(this.decoded,data.enamel)
    if(this.lake?.paper)this.lake.renderer.repaint(hull)
   }
   this.setPrefs()
  }
  this.home()
  return true
 }
 archive(){
  if(!this.bundle){
   this.bundle=from64($('scene-data').textContent)
   this.cpu=from64($('cpu-data').textContent)
   this.memory=lakeArchive(this.bundle).then(data=>{this.decoded=data;return data})
  }
  return this.memory
 }
 recolour(archive,i){
  if(!lacquers[i])return
  const hull=paintHull(archive,i)
  if(this.lake?.paper)this.lake.renderer.repaint(hull)
  this.set('enamel',i)
 }
 async createLake(force=false){
  if(this.lake&&!force)return
  const archive=await this.archive()
  if(this.prefs.enamel)paintHull(archive,this.prefs.enamel)
  let canvas=document.createElement('canvas')
  canvas.setAttribute('aria-hidden','true')
  $('lake').append(canvas)
  const opts={...this.prefs,archive,cpu:this.cpu}
  let result
  try{
   result=await Lake.create(canvas,this.bundle,opts)
   if(!result.paper&&result.slow&&this.prefs.quality!=='auto')this.toast('当前设备使用软件 WebGL，建议选择轻量立体。',4)
  }catch(e){
   if(opts.quality==='paper')throw e
   canvas.remove();canvas=document.createElement('canvas')
   $('lake').append(canvas)
   result=await Lake.create(canvas,this.bundle,{...opts,quality:'paper'})
   this.toast('已切换到轻量立体画面。')
  }
  if(this.lake){this.lake.release();this.lake.canvas.remove()}
  this.lake=result
  canvas.addEventListener('webglcontextlost',e=>{
   e.preventDefault()
   if(this.lake?.canvas===e.target&&this.g)this.rebuild(true)
  })
  this.force=true
 }
 async rebuild(fallback=false){
  if(this.waiting)return
  this.waiting=true;this.redraw=false
  if(fallback)this.prefs.quality='paper'
  this.toast('正在调整画面…',5)
  try{
   await this.createLake(true)
   this.render(true)
   this.toast(this.lake.paper?'轻量立体画面已就绪':'WebGL 画面已就绪')
  }catch(e){
   console.error(e)
   this.toast('画面未能载入。可以回卷首重试。',5)
  }finally{this.waiting=false;this.stamp=performance.now()}
 }
 home(){
  if(this.g)this.save()
  this.preview=this.sample=false
  this.music.reset()
  this.music.freeze(false)
  this.ending.reset()
  this.g=null;this.tour=null;this.hidden=false;this.waiting=false
  this.fromHome=false;this.starting=false
  active.dataset.view='home'
  for(const k of ['cleared','silent','still'])active.classList.remove(k)
  for(const id of ['frost','shutter'])$(id).style.opacity='0'
  $('cover').style.opacity='1'
  $('home').hidden=false;$('interact').hidden=true
  $('startup').textContent=''
  $('start').disabled=false
  $('bench-open').disabled=false
  $('start').querySelector('span').textContent=this.saved?'续前游':'拏舟入雪'
  $('new').hidden=!this.saved
  $('wander').hidden=!this.unlocked
  $('chapter').hidden=true
  iconSwap($('menu'),'menu')
  this.prevSignature=''
  this.lastSave=0
  this.force=true
  this.snow.draw(performance.now()/1000,true,this.prefs.reduced)
 }
 reprise(){
  if(this.tour||!this.g?.w.everUnveiled||!['mirror','share'].includes(this.g.stage))return
  this.music.reset()
  this.g.w.boat=1
  this.g.to('boatman')
 }
 newRun(){
  if(this.g||this.saved)this.reader.show('reset')
  else this.start(true)
 }
 async start(fresh=false,explore=false,preview=false){
  if(this.starting)return
  this.music.unlock()
  this.starting=true;$('start').disabled=true
  $('new').hidden=true;$('bench-open').disabled=true
  $('startup').textContent='湖上起雾了…'
  document.activeElement?.blur()
  try{
   await twoFrames()
   await this.createLake(this.redraw)
   this.redraw=false
   this.ending.reset()
   this.preview=preview;this.sample=preview&&!this.saved?.everUnveiled
   this.g=new Passage(preview?otherBank(this.saved):fresh?null:this.saved,this.handle)
   this.music.reset()
   this.pan={x:0,y:0};this.tour=null;this.fromHome=false
   if(explore){this.fromHome=true;this.tour=freshTour()}
   this.scene(this.g.stage)
   this.stamp=performance.now();this.flash=1;this.force=true
   this.render(true)
   $('home').hidden=true;$('interact').hidden=false;$('cover').style.opacity='0'
   this.prevSignature=''
   this.updateUI(true)
   this.ending.resize()
   if(fresh&&!explore&&!this.preview){this.saved=this.g.snapshot();tabs.write('journal',this.saved)}
   this.stamp=performance.now()
  }catch(e){
   console.error(e)
   this.home()
   $('startup').textContent='未能载入西湖。请在菜单选用轻量立体后重试。'
   this.prefs.quality='paper';this.redraw=true
  }finally{this.starting=false;$('start').disabled=false}
 }
 notice(kind,data){
  if(!this.g)return
  this.music.cue(kind,data,this.g)
  if(kind==='scene')this.scene(data)
  if(kind==='choose'){
   this.pan={x:0,y:0}
   if(this.g.stage==='look')this.flash=.76
   this.force=true
  }
  if(kind==='down'||kind==='ready'||kind==='up'||kind==='hush'||kind==='note'||kind==='warm')this.prevSignature=''
  if(kind==='ready'&&data!=='handle')this.save()
  if(kind==='warm'){this.save();this.warmTime=this.g.w.clock}
  if(kind==='detail')this.save()
 }
 scene(s){
  this.pan={x:0,y:0};this.down.clear();this.keySet.clear()
  this.g.note=null
  this.flash=['unveil','mirror'].includes(s)?0:['glide','look','path','refill','sip','go','part','share'].includes(s)?.67:.219
  this.force=true;this.prevSignature=''
  active.dataset.view=this.tour?'garden':s
  iconSwap($('menu'),'pause')
  $('postface').hidden=s!=='share'||!!this.tour
  if(s==='share'&&!this.tour){
   $('postface').innerHTML='<div class="epilogue"><em>原文已止　·　余温</em>你有一炉火，舟上有两双手。</div>'+
    '<div class="backto"><button class="simple" id="rejoin">'+icon('back')+'回心图</button><button class="simple" id="to-lake">重游西湖</button></div>'
   $('rejoin').onclick=()=>this.g.to('mirror')
   $('to-lake').onclick=()=>this.tourBegin()
   this.warmTime=-9
  }
  if(s==='mirror'&&!this.tour){
   this.clearWords(false)
   if(!this.preview){this.unlocked=true;tabs.write('lake',true)}
   this.ending.enter()
  }else this.ending.reset(s==='unveil')
  if(s==='boatman'&&!this.tour)this.ending.coda.prelude()
  $('tour').hidden=!this.tour
  if(this.tour)this.tourMenu()
  // A keyboard or pointer skip can advance the scene between animation
  // frames. Publish the matching controls in the same turn as the text.
  this.updateUI()
  if(!this.starting&&!this.tour)this.save()
 }
 save(){
  if(!this.g||this.starting||this.tour||this.preview)return
  this.saved=this.g.snapshot()
  this.lastSave=this.g.w.clock
  if(!tabs.write('journal',this.saved)&&!this.saidStorage){
   this.saidStorage=true
   this.toast('本次行程暂存在此页面，关闭后无法继续。',5)
  }
 }
 pause(on){
  if(on){this.walk.release();this.ferry.release();this.ending.coda.release()}
  this.down.clear();this.keySet.clear();this.actionPointer=null
  if(this.g){
   if(on){this.save();if(this.g.held&&!this.g.g.latch)this.g.up(false,false)}
   else if(this.redraw)this.rebuild()
   this.music.freeze(on)
  }
  this.stamp=performance.now()
 }
 clearWords(v=!this.hidden){
  if(!this.g||this.g.stage==='unveil')return
  if(this.g.stage==='mirror'&&!this.tour&&v)return
  if(this.tour&&this.picking)this.findMode(false)
  this.hidden=v;classed(active,'cleared',v)
  if(v){
   this.restoreTime=performance.now()
   $('restore').hidden=false;$('restore').style.opacity=1
  }else $('restore').hidden=true
 }
 toast(t,s=2.5){
  $('toast').hidden=false;$('toast').textContent=t
  clearTimeout(this.toastTimer)
  this.toastTimer=setTimeout(()=>$('toast').hidden=true,s*1000)
 }
 database(){
  const a=document.createElement('a')
  a.download='Huxinting-ODbL.zip'
  const href=URL.createObjectURL(new Blob([from64($('db-data').textContent)],{type:'application/zip'}))
  a.href=href;a.click();setTimeout(()=>URL.revokeObjectURL(href),2500)
 }
 readFullscreen(){
  const yes=!!document.fullscreenElement
  iconSwap($('full'),yes?'exit':'full')
  $('full').setAttribute('aria-label',yes?'退出全屏':'全屏')
 }
 async fullscreen(){
  try{
   if(document.fullscreenElement)await document.exitFullscreen()
   else if(document.documentElement.requestFullscreen)await document.documentElement.requestFullscreen()
   else this.toast('此浏览器暂不支持全屏。横屏可看更宽的湖面。',4)
  }catch{this.toast('浏览器未允许全屏。打开独立页面后可再试。',4)}
 }
 tourBegin(index=0){
  if(!this.g){this.start(false,true);return}
  if(!this.tour)this.save()
  this.tour=freshTour(index)
  this.scene(this.g.stage)
  this.flash=.462
 }
 tourEnd(){
  this.clearWords(false)
  if(this.fromHome){this.tour=null;this.g=null;this.home();return}
  this.tour=null;this.scene(this.g.stage)
 }
 tourZoom(ratio){
  const q=this.tour
  if(ratio===1)return
  if(q?.sail){this.ferry.zoom(ratio);return}
  if(q?.foot){q.foot.lockZoom=true;q.foot.zoomGoal=q.foot.zoom=clip((q.foot.zoom||62)*ratio,14,80);return}
  if(q&&ratio!==1&&!this.atlas.flow){q.r=clip(q.r*ratio,q.lo,q.hi);q.rush=(q.age||0)+.255}
 }
 tourMenu(){
  const o=this.tour
  $('tour').innerHTML='<div class="dial">'+excursions.map((q,i)=>'<button class="'+(o.index===i?'here':'')+'" data-stop="'+i+'">'+q.name+'</button>').join('')+'</div>'+
  '<div class="tip">拖动旋转　·　滚轮或双指缩放</div><div class="edge"><button id="exit-tour" class="simple">'+icon('back')+'返回</button><button id="quiet-tour" class="simple">'+icon('eye')+'藏字</button></div><div class="adjust"><button id="nearer" aria-label="拉近" class="orb">＋</button><button id="farther" aria-label="拉远" class="orb">−</button><button id="take-picture" aria-label="保存取景" title="保存取景" class="orb">'+icon('frame')+'</button></div><div class="credit">© OpenStreetMap contributors　·　Copernicus DEM</div>'
  for(const b of $('tour').querySelectorAll('[data-stop]'))b.onclick=()=>this.tourBegin(+b.dataset.stop)
  $('exit-tour').onclick=()=>this.tourEnd()
  $('quiet-tour').onclick=()=>this.clearWords()
  $('nearer').onclick=()=>this.tourZoom(.781)
  $('take-picture').onclick=()=>this.reader.show('photo')
  $('farther').onclick=()=>this.tourZoom(1.281)
  this.atlas.add()
  if(!o.sail)this.walk.mount()
  if(!o.foot)this.ferry.mount()
  this.picking=false
  $('tour').classList.remove('finding')
  if(o.index<=4){
   $('tour').querySelector('.adjust').insertAdjacentHTML('afterbegin','<button id="find-brick" class="orb" aria-label="在景中查件" title="在景中查件 · I" aria-pressed="false">'+icon('block')+'<span>查件</span></button>')
   $('tour').insertAdjacentHTML('beforeend','<div id="find-tip" role="status" hidden></div>')
   $('find-brick').onclick=()=>this.findMode(!this.picking)
  }
 }
 findMode(on){
  if(!this.tour||!$('find-brick'))return
  this.picking=on;this.lastTap=null
  if(on){
   $('scene-touch').focus({preventScroll:true})
   if(this.ferry.p)this.ferry.stop()
   if(this.walk.p)this.walk.stop()
  }
  $('find-brick').setAttribute('aria-pressed',String(on))
  $('find-brick').querySelector('span').textContent=on?'收起':'查件'
  $('find-tip').hidden=!on
  $('find-tip').textContent=on?'点一块积木，带到拼搭台':''
  $('tour').classList.toggle('finding',on)
 }
 findAt(x,y){
  if(!this.current||!this.tour||!this.picking)return
  const area=$('scene-touch').getBoundingClientRect()
  const found=lakePart(this.lake,(x-area.left)/area.width,(y-area.top)/area.height)
  if(!found){
   $('find-tip').textContent='这里没有可查件，试试亭、舟、酒席或梅花。'
   return
  }
  this.findMode(false)
  this.down.clear();this.keySet.clear();this.walk.release();this.ferry.release()
  this.bench.show({index:found.index,fromLake:found})
 }
 canPan(){
  return this.current&&(this.tour||(!['unveil','mirror'].includes(this.g.stage)&&!this.g.w.quiet))
 }
 turn(dx,dy){
  if(!this.canPan()||this.tour&&this.atlas.flow)return
  if(this.ferry.p){this.ferry.look(dx,dy);return}
  if(this.walk.p){this.walk.look(dx,dy);return}
  if(this.tour){
   this.tour.rush=(this.tour.age||0)+.255
   this.tour.a+=dx;this.tour.b=clip(this.tour.b+dy,-.48,1.558)
  }else {
   this.pan.x+=dx;this.pan.y=clip(this.pan.y+dy,-1.46,1.46)
   this.g.drift=clip(Math.sin(this.pan.x)*1.66,-1,1)
  }
  this.force=true
 }
 faceForward(){
  if(this.ferry.p){this.ferry.reset();return}
  if(this.walk.p){this.walk.reset();return}
  if(this.tour)this.tourBegin(this.tour.index)
  this.pan={x:0,y:0};this.g.drift=0
  this.force=true
 }
 select(i){
  if(!this.current)return
  if(this.ferry.p){this.ferry.select(i);return}
  if(this.walk.p){this.walk.select(i);return}
  if(this.tour){if(excursions[i])this.tourBegin(i);return}
  if(this.g.stage==='look')this.g.choose(i)
  else if(this.g.stage==='share')this.g.place(i)
 }
 arrow(d){
  if(this.tour)this.tourBegin((this.tour.index+excursions.length+d)%excursions.length)
  else this.g.next(d)
 }
 resume(){
  this.music.unlock()
  if(this.hidden){this.clearWords(false);return false}
  if(this.g.w.quiet){this.g.hush(false);return false}
  return !this.tour
 }
 // Project the usable length of the thwart through the live camera. Grabbing
 // the copper stove directly is an alternative to the three named stops.
 handleAt(x,y){
  const g=this.g
  if(g.stage!=='share'||g.held||this.tour||!this.lake?.lastView)return null
  const screen=v=>{
   const [u,w]=this.lake.locate(this.lake.lastView.boat.place([-.173+.063*v,-.444-1.06*v,.478]))
   return [u*innerWidth,w*innerHeight]
  }
  const [ax,ay]=screen(0),[bx,by]=screen(1),[cx,cy]=screen(g.w.stove)
  const dx=bx-ax,dy=by-ay,d=Math.hypot(dx,dy)
  if(d<21||Math.hypot(cx-x,cy-y)>clip(.318*d,27,74))return null
  return {a:g.w.stove,dx:dx/(d*d),dy:dy/(d*d)}
 }
 // Input events and animation frames have separate clocks. A press and
 // release can straddle a single long frame during decoding or software 3D.
 beginInput(e){
  if(!this.g.down())return false
  this.press={at:e.timeStamp,frame:this.lake.number,action:this.g.g,keyboard:e.type==='keydown'}
  return true
 }
 endInput(e,commit){
  const p=this.press
  this.press=null
  if(!this.current||!p||p.action!==this.g.g||this.g.g.latch)return
  const elapsed=e.timeStamp-p.at
  const frames=this.lake.number-p.frame
  // A key press with no auto-repeat is one strike. This also covers
  // assistive input and keyboards with delayed key repeat.
  const tap=elapsed<275||!p.typematic&&(p.keyboard||frames<=1&&elapsed<1280||frames===2&&elapsed<746)
  this.g.up(commit,commit,tap)
 }
 keys(){
  const area=$('scene-touch'),act=$('action')
  $('start').onclick=()=>this.start()
  $('wander').onclick=()=>this.tourBegin()
  $('new').onclick=()=>this.newRun()
  $('menu').onclick=()=>{if(!this.starting&&!this.waiting)this.reader.show()}
  $('sound').onclick=()=>{this.music.unlock();this.set('muted',!this.prefs.muted)}
  $('full').onclick=()=>this.fullscreen()
  $('quiet').onclick=()=>{if(this.current)this.g.hush()}
  $('next').onclick=()=>{if(this.current)this.g.skip()}
  $('clean').onclick=()=>this.clearWords(true)
  $('other').onclick=()=>{if(this.current){this.g.note=null;this.faceForward();this.g.inspect(this.g.spot)}}
  $('selections').onclick=e=>{
   const b=e.target.closest('[data-choice]')
   if(b)this.select(+b.dataset.choice)
  }
  for(const el of document.querySelectorAll('[data-paper]'))el.onclick=()=>{
   if(!this.starting)this.reader.show(el.dataset.paper)
  }
  document.addEventListener('fullscreenchange',()=>{this.readFullscreen();this.resize()})
  window.addEventListener('resize',this.resize)
  window.addEventListener('pagehide',()=>this.save())
  document.addEventListener('visibilitychange',()=>{
   if(document.hidden&&this.current)this.freeze()
   this.stamp=performance.now()
  })
  window.addEventListener('blur',()=>{
   this.keySet.clear();this.walk.release();this.ferry.release();this.ending.coda.release()
   if(this.current&&this.g.held&&!this.g.g.latch)this.g.up(false,false)
  })
  // The actual button starts immediately. A touch on the scenery waits for
  // motion, so a drag around the island never inadvertently completes a cup.
  act.addEventListener('pointerdown',e=>{
   if(!this.current||e.button!==0||this.actionPointer!=null)return
   e.preventDefault()
   if(!this.resume())return
   act.setPointerCapture(e.pointerId)
   if(this.beginInput(e))this.actionPointer=e.pointerId
  })
  const actUp=e=>{
   if(this.actionPointer!==e.pointerId)return
   this.actionPointer=null
   this.endInput(e,e.type==='pointerup')
  }
  for(const type of ['pointerup','pointercancel','lostpointercapture'])act.addEventListener(type,actUp)
  act.addEventListener('click',e=>{if(!e.detail&&this.current&&this.resume())this.g.down(true)})
  area.addEventListener('pointerdown',e=>{
   if(!this.current||e.button!==0)return
   e.preventDefault()
   const id=e.pointerId
   area.setPointerCapture(id)
   const p={x:e.clientX,y:e.clientY,orgX:e.clientX,orgY:e.clientY,
    t:performance.now(),drag:false,active:false,tour:!!this.tour}
   this.down.set(id,p)
   if(this.down.size>1){
    for(const q of this.down.values()){q.drag=true;clearTimeout(q.timer)}
    return
   }
   if(this.hidden||this.tour||!this.g.current||this.g.w.quiet)return
   p.handle=this.handleAt(p.x,p.y)
   if(p.handle)return
   p.timer=setTimeout(()=>{
    if(!this.current||this.down.get(id)!==p||p.drag||this.tour||this.hidden)return
    p.active=true
    p.started=this.g.down()
   },224)
  })
  area.addEventListener('pointermove',e=>{
   const p=this.down.get(e.pointerId)
   if(!p||!this.current)return
   const x=e.clientX,y=e.clientY,dx=x-p.x,dy=y-p.y
   if(p.handle&&this.g.stage==='share'&&!this.tour&&this.down.size===1){
    if(!p.drag&&Math.hypot(x-p.orgX,y-p.orgY)>4){
     p.started=this.g.down(false,true)
     p.drag=true
    }
    if(p.started){
     const h=p.handle
     this.g.slide(h.a+(x-p.orgX)*h.dx+(y-p.orgY)*h.dy)
    }
   }else if(this.down.size===2&&this.tour){
    const q=[...this.down.values()].find(a=>p!==a)
    const d1=Math.hypot(q.x-p.x,q.y-p.y),d2=Math.hypot(q.x-x,q.y-y)
    if(d1>8&&d2>8)this.tourZoom(d1/d2)
   }else if(!p.active){
    if(!p.drag&&Math.hypot(x-p.orgX,y-p.orgY)>=6){
     p.drag=true;clearTimeout(p.timer)
    }
    if(p.drag){
     const d=Math.max(360,Math.min(innerWidth,innerHeight))
     this.turn((this.tour?-1.88:1.581)*dx/d,(this.tour?1.71:1.453)*dy/d)
    }
   }
   p.x=x;p.y=y
  })
  const release=e=>{
   const p=this.down.get(e.pointerId)
   if(!p)return
   clearTimeout(p.timer)
   this.down.delete(e.pointerId)
   if(!this.current)return
   const yes=e.type==='pointerup'
   if(p.started){this.g.up(yes,yes);return}
   if(!yes||p.active||p.drag||this.down.size>0)return
   if(this.hidden){this.clearWords(false);return}
   if(this.tour&&this.picking){this.findAt(p.x,p.y);return}
   if(this.ferry.p){this.ferry.aim(p.x,p.y);return}
   if(this.walk.p){this.walk.aim(p.x,p.y);return}
   if(this.tour&&this.lastTap&&p.t-this.lastTap.t<312){this.faceForward();this.lastTap=null;return}
   if(!this.tour&&this.g.w.quiet){this.g.hush(false);return}
   if(this.lastTap&&p.t-this.lastTap.t<335&&Math.hypot(p.x-this.lastTap.x,p.y-this.lastTap.y)<34){
    this.faceForward()
    this.lastTap=null
    if(this.tap&&this.tap===this.g.g&&this.g.g.latch)this.g.up(false,false)
    return
   }
   this.lastTap=p
   if(!this.tour&&this.g.current&&this.g.down(true))this.tap=this.g.g
  }
  for(const type of ['pointerup','pointercancel','lostpointercapture'])area.addEventListener(type,release)
  area.addEventListener('wheel',e=>{
   if(!this.current||!this.tour)return
   e.preventDefault();this.tourZoom(Math.exp(clip(e.deltaY*.00147,-.492,.492)))
  },{passive:false})
  for(const el of [area,act])el.addEventListener('contextmenu',e=>e.preventDefault())
  window.addEventListener('keydown',e=>{
   if(this.modal||e.altKey||e.ctrlKey||e.metaKey||e.isComposing||this.waiting||this.starting)return
   const k=e.key.toLowerCase()
   if(k==='escape'){
    e.preventDefault()
    if(e.repeat)return
    if(this.hidden)this.clearWords(false)
    else if(this.tour&&this.picking)this.findMode(false)
    else if(this.g?.w.quiet)this.g.hush(false)
    else this.reader.show()
    return
   }
   if(e.target.closest('select,input,textarea'))return
   if(this.current&&this.tour&&!this.hidden&&$('find-brick')){
    if(k==='i'){e.preventDefault();if(!e.repeat)this.findMode(!this.picking);return}
    if(this.picking&&k==='enter'&&(e.target===$('scene-touch')||!e.target.closest('button:focus-visible'))){
     e.preventDefault();if(!e.repeat)this.findAt(innerWidth/2,innerHeight/2);return
    }
   }
   if(k==='f'||k==='m'){
    if(!e.repeat)$(k==='f'?'full':'sound').click()
    return
   }
   if(this.current&&!this.tour&&this.g.stage==='mirror'&&this.ending.mode==='intro'&&this.ending.coda.keydown(e,k))return
   if(k===' '||k==='enter'){
    if(e.target.closest('input,select,button:focus-visible')&&e.target!==act)return
    e.preventDefault()
    if(e.repeat){if(this.press)this.press.typematic=true;return}
    if(!this.current){$('start').click();return}
    if(this.ferry.p){this.ferry.stop();return}
    if(this.walk.p){this.walk.stop();return}
    if(!this.resume())return
    if(this.g.timed)this.g.skip()
    else if(this.beginInput(e))this.keySet.add(k)
    return
   }
   if(!this.current)return
   if(k==='h'||k==='x'){
    e.preventDefault()
    if(!e.repeat){
     if(k==='h')this.clearWords()
     else if(!this.hidden&&!this.tour)this.g.hush()
    }
    return
   }
   if(/^[1-8]$/.test(k)){if(!e.repeat)this.select(+k-1);return}
   if(this.ferry.p&&['g','v','r','c'].includes(k)){
    e.preventDefault()
    if(!e.repeat)$({g:'lake-chart',v:'boat-view',r:'boat-rate',c:'ahead'}[k]).click()
    return
   }
   if((this.walk.p||this.ferry.p)&&['arrowleft','arrowright','q','e'].includes(k)){e.preventDefault();this.keySet.add(k);return}
   if(k==='arrowleft'||k==='arrowright'){
    e.preventDefault()
    if(!e.repeat)this.arrow(k==='arrowright'?1:-1)
    return
   }
   if(['a','s','w','d','arrowup','arrowdown','+','=','-'].includes(k)){
    e.preventDefault()
    this.keySet.add(k)
   }
  })
  window.addEventListener('keyup',e=>{
   if(this.bench.open||this.ending.dial?.open)return
   const k=e.key.toLowerCase()
   if(this.ending.coda.keyup(e,k))return
   if(this.keySet.delete(k)&&(k===' '||k==='enter'))this.endInput(e,true)
  })
 }
 inputs(dt){
  const on=k=>this.keySet.has(k)?1:0
  const x=on('a')-on('d'),y=(on('w')||on('arrowup'))-(on('s')||on('arrowdown'))
  if(this.ferry.p)this.ferry.update(dt,on)
  else if(this.walk.p)this.walk.update(dt,on)
  else if(x||y)this.turn(x*dt*1.112,y*dt*.956)
  if(this.tour)this.tourZoom(Math.exp((on('-')-(on('+')||on('=')))*dt))
 }
 updateUI(refresh=false){
  const g=this.g,w=g.w,s=g.stage,a=g.current,act=$('action')
  const quiet=w.quiet&&!this.tour,done=g.g.done,latch=g.g.latch,held=g.held
  const special=!this.tour&&(s==='unveil'||s==='mirror')
  const selecting=!quiet&&(s==='look'||s==='share')
  const heldUp=held&&done&&!latch
  const spot=g.spot
  const signature=[s,g.note?.text,quiet,done,latch,held,spot,w.sight,w.place,w.spot,w.cups,w.mind.mode,w.order.length,!!this.tour].join('|')
  if(refresh||signature!==this.prevSignature){
   this.prevSignature=signature
   if(s==='unveil'&&this.hidden){this.hidden=false;active.classList.remove('cleared');$('restore').hidden=true}
   const chapter=book.findIndex(t=>t.includes(s))
   setText($('chapter-glyph'),this.tour?'游':letters[chapter])
   setText($('chapter-text'),this.tour?this.tour.name:names[s])
   toggle($('chapter'),!special&&!quiet)
   classed(active,'silent',s==='unveil'&&!this.tour)
   classed(active,'still',quiet)
   const hud=$('hud')
   toggle(hud,!this.tour&&!special)
   classed(hud,'holding',!!a&&!quiet)
   classed(hud,'selecting',selecting)
   toggle($('next'),g.timed&&s!=='unveil'&&s!=='boatman')
   toggle($('other'),spot>=0)
   if(spot>=0)setText($('other'),secretSpots[spot].label)
   toggle($('holder'),!!a&&!quiet)
   toggle($('selections'),selecting)
   toggle($('quiet'),canHush.includes(s))
   setText($('quiet').querySelector('span'),quiet?'睁眼':'听雪')
   toggle($('clean'),!quiet&&!g.timed)
   if(a&&!quiet){
    const label=heldUp?'松手':latch&&s==='path'&&w.spot===null&&!done?'停步':a.label
    const hint=held?(heldUp?w.mind.mode==='tied'?(tokens[g.present]||'风声起了')+'　·　松手':a.hint:latch?(s==='path'&&w.spot===null?'再点停步　·　拖动环顾':done?'片刻后自动松手':'再点一次可停下'):a.hint):
     (s==='look'?'点选湖景　·　按住或轻点凝望':s==='share'?'拖动铜炉　·　也可选位置再移炉':s==='path'?'按住或轻点前行　·　拖动环顾':'按住至圆满再松手　·　也可轻点')
    setText(act.querySelector('span'),label)
    act.setAttribute('aria-label',label+'，'+hint)
    setText($('instruction'),hint)
    classed(act,'ready',heldUp)
    classed(act,'pressed',held)
    if(selecting){
     const field=$('selections')
     const target=s==='look'?w.sight:w.place
     const choices=s==='look'?sights.map(q=>q.name):['身前','舟中','舟子身边']
     const key=s+'|'+w.order.join(',')+'|'+target
     if(field.dataset.key!==key){
      field.innerHTML=choices.map((q,i)=>{
       const seen=s==='look'&&w.order.includes(i)
       const cl=seen?'complete':target===i?'active':''
       return '<button class="choice '+cl+'" data-choice="'+i+'" aria-pressed="'+(target===i)+'" '+(seen?'disabled':'')+'>'+q+(seen?'<b>'+sights[i].word+'</b>':'')+'</button>'
      }).join('')
      field.dataset.key=key
     }
    }
   }
  }
  if(a&&!quiet)$('fill').style.strokeDashoffset=String(1-g.value)
  if(!special&&!this.tour){
   let [line,who]=lines(g)
   if(s==='share'&&!quiet&&!g.note){
    const last=w.offered.at(-1)
    if(held&&done)line=g.g.direct?'火可以停在这里。':g.present==='shiver'?'握橹的那双手，冻得通红。':g.present==='fingers'?'方才护火的手，指尖还凉。':'手里已经有了热气。'
    else if(!held&&last!==undefined&&warmEnough(w)&&w.clock-this.warmTime>6.2)line='两双手都暖了。雪还在下。'
    else if(!held&&last!==undefined&&w.clock-this.warmTime<7.8)line=[
     '你把手拢在火上，舟子继续摇橹。',
     '火在两人之间。舟子把手伸了过来。',
     '炉已离手，炭火仍暖着舟子。'
    ][last]
   }
   if($('line').textContent!==line){
    const el=$('line')
    setText(el,line)
    el.classList.remove('change')
    if(!this.prefs.reduced&&line){void el.offsetWidth;el.classList.add('change')}
   }
   setText($('speaker'),who)
  }
  if(this.hidden&&performance.now()-this.restoreTime>2190)$('restore').style.opacity=0
  $('frost').style.opacity=String(this.tour?0:g.edgeFade*.836)
  $('shutter').style.opacity=String(Math.max(this.tour?0:g.quietFade*.971,this.prefs.reduced?0:this.flash*.416))
 }
 render(force=false){
  if(!this.g||!this.lake)return
  const s=this.g.stage
  // Once the calibrated plane fully covers the view the renderer can sleep.
  if((s!=='mirror'&&(s!=='unveil'||this.g.w.t<10.38))||this.tour||this.force||force)
   this.lake.render(this.g,this.pan,this.tour,this.force||force)
  if(!this.tour)this.ending.draw(innerWidth,innerHeight)
  else if(this.ferry.p)this.ferry.paint()
  else if(this.walk.p)this.walk.paint()
  else this.atlas.over()
  this.force=false
 }
 advance(dt){
  if(!this.current)return
  if(!this.tour){
   this.g.update(dt)
   if(this.g.w.clock-this.lastSave>4.2&&this.g.stage!=='mirror')this.save()
  }
  if(this.tour)this.atlas.move(dt)
  this.inputs(dt)
  this.music.tick(this.g,this.tour)
  this.flash=Math.max(0,this.flash-dt*2.238)
  this.updateUI()
  this.render()
 }
 tick(ts){
  requestAnimationFrame(t=>this.tick(t))
  if(TEST_BUILD&&this.freezeFrame){this.stamp=ts;return}
  const dt=clip((ts-this.stamp)/1000,0,.321)
  this.stamp=ts
  if(this.modal||document.hidden)return
  if(this.current&&this.lake&&(this.tour||this.g.stage!=='mirror'))this.lake.measure(ts)
  if(this.g)this.advance(dt)
  if(ts-(this.lastSnow||0)>25||this.force){
   this.snow.draw(ts/1000,!this.g,this.prefs.reduced,this.g&&!this.tour&&(this.g.w.quiet||['mirror','unveil'].includes(this.g.stage)))
   this.lastSnow=ts
  }
 }
}

const night=new Night()
if(TEST_BUILD)window.__snow=night
