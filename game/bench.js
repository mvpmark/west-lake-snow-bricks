import {SnowLantern} from './handlight.js'
import {icon} from './pages.js'
import {identify} from './graphics/pick.js'
import {cabinets,lacquers,paintHull} from './kits.js'
import {Studio,cleanView} from './graphics/studio.js'
import {postcard} from './postcard.js'
import {Fitting,fitting} from './fitting.js'
import {Catalogue,cabinet} from './catalogue.js'

const $=id=>document.getElementById('bb-'+id)
const clamp=(n,a,b)=>Math.max(a,Math.min(b,n))
const two=n=>String(n).padStart(2,'0')
const fmt=n=>n.toLocaleString('en-US')
const touch=()=>navigator.maxTouchPoints>0||matchMedia('(pointer: coarse)').matches
const waitFrame=()=>new Promise(r=>requestAnimationFrame(r))
const next=(a,n)=>(a+n)%n
const ease=t=>t*t*(3-2*t)
const iconBtn=(id,label,symbol,desc=label)=>'<button type="button" class="round-key" id="bb-'+id+'" title="'+desc+'" aria-label="'+label+'">'+icon(symbol)+'</button>'
const rack=cabinets.map((b,i)=>'<button class="shelf-key" data-kit="'+i+'" aria-pressed="false">'+b.name+'</button>').join('')
const paint=lacquers.map(([name,hex],i)=>'<button aria-label="'+name+'船漆" title="'+name+'" class="paint-key" data-hue="'+i+'" style="--paint:#'+hex+'"></button>').join('')
const layout=`
 <header class="bb-header">
  <button id="bb-close" aria-label="回卷首">${icon('back')}<span>回卷首</span></button>
  <div class="bb-head"><i class="red-brick" aria-hidden="true"></i>拼搭台</div>
  <nav id="bb-rack" aria-label="选一套积木">${rack}</nav>
  <div class="bb-icons">${iconBtn('mute','关闭声音','audio')}${iconBtn('sun','换背景','lamp')}${iconBtn('photo','制作明信片','lens')}</div>
 </header>
 <div class="bb-worktop" id="bb-worktop">
  <div class="bb-studio" id="bb-studio">
   <div class="bb-display">
    <div id="bb-scale" aria-hidden="true"><span></span></div>
    <canvas id="bb-model" width="4" height="4" aria-label="积木模型，方向键转动，加减号缩放，数字零复原" tabindex="0"></canvas>
    <canvas id="bb-weather" width="1" height="1" hidden aria-hidden="true"></canvas>
    <button id="bb-carry" aria-pressed="false" aria-label="提灯看雪" title="提灯看雪 · L">${icon('handlight')}<span>提灯</span></button>
    <div id="bb-socket" aria-hidden="true" hidden></div>
    <div id="bb-serial" aria-hidden="true"></div>
    <div id="bb-tip" role="status" hidden></div>
   </div>
   <div class="bb-camera">
    <span class="bb-hints" id="bb-hint"></span>
    <div class="bb-rail">
     ${iconBtn('spin','自动转动','spin')}${iconBtn('fit','复原视角','frame')}
     <i></i>${iconBtn('out','缩小','out')}${iconBtn('in','放大','zoom')}
    </div>
   </div>
  </div>
  <aside id="bb-panel">
   <div id="bb-discover">
    <div class="bb-number"><span id="bb-no"></span><i></i><button id="bb-lookup" title="按层、种类或编号查件"><span id="bb-total"></span><span>查件</span>${icon('right')}</button></div>
    <h2 id="bb-name"></h2>
    <p id="bb-verse"></p>
    <div id="bb-more">
     <div class="bb-row">
      <label for="bb-spread">${icon('stack')}拆分层次</label>
      <button id="bb-toggle"></button>
     </div>
     <input id="bb-spread" type="range" min="0" max="100" value="0" aria-label="分层距离">
    </div>
    <div id="bb-ref" hidden>
     <div class="bb-row"><span id="bb-index"></span>${iconBtn('unpick','放回零件','close')}</div>
     <div id="bb-part"></div><button id="bb-solo"></button>
    </div>
    <div id="bb-colors">
     <div id="bb-paint">${paint}</div>
     <span id="bb-color"></span>
    </div>
    <div class="bb-buttons bb-actions">
     <button id="bb-build" class="bb-major"></button>
     <button id="bb-fine">逐件拼</button>
     <button id="bb-film">${icon('go')}演示</button>
    </div>
   </div>
   ${fitting}
   ${cabinet}
   <div id="bb-assembly" hidden>
    <div class="bb-row"><button id="bb-browse">${icon('back')}看全貌</button><span id="bb-step"></span></div>
    <div id="bb-meter" aria-hidden="true"></div>
    <h3 id="bb-wanted"></h3>
    <p id="bb-riddle" aria-live="polite"></p>
    <div id="bb-tray"></div>
    <div class="bb-buttons" id="bb-hand">
     <button id="bb-undo">${icon('cycle')}退一步</button>
     <button id="bb-help">看提示</button>
    </div>
    <div class="bb-buttons" id="bb-reel" hidden>
     <button id="bb-hold" class="bb-major"></button>
     <button id="bb-skip">${icon('next')}下一步</button>
    </div>
    <div class="bb-buttons" id="bb-finish" hidden>
     <button id="bb-card" class="bb-major">${icon('lens')}存张合影</button>
     <button id="bb-repeat">${icon('cycle')}再拼一次</button>
    </div>
   </div>
  </aside>
 </div>
 <div id="bb-load" role="status">整理零件中</div>
 <div id="bb-float" aria-hidden="true" hidden></div>
`

export class Bench{
 constructor(app,tabs){
  this.app=app;this.tabs=tabs
  this.dialog=document.getElementById('bench')
  this.card=document.getElementById('plates')
  this.dialog.innerHTML=layout
  this.canvas=$('model')
  this.ctx=this.canvas.getContext('2d')
  this.down=new Map()
  this.onLoad=tabs.read('bench')||{}
  this.track=this.onLoad.steps&&typeof this.onLoad.steps==='object'?this.onLoad.steps:{}
  this.index=cabinets[this.onLoad.at]?Number(this.onLoad.at):0
  this.light=this.onLoad.light===true
  this.ready=false
  this.night=new SnowLantern(this)
  this.book=new Catalogue(this)
  this.fine=new Fitting(this)
  this.bind()
 }
 get open(){return this.dialog.open}
 get reduced(){return !!this.app.prefs.reduced}
 get assembled(){return this.studio.groups.length}
 get prefs(){return this.app.prefs}
 get choice(){return lacquers[this.prefs.enamel]?Number(this.prefs.enamel):0}
 save(){
  this.tabs.write('bench',{steps:this.track,at:this.index,light:this.light,detail:this.fine.db})
 }
 // The local gallery can open a specific set without resuming a story or
 // touching its journal. A link must wait for a gesture before starting sound.
 link(fragment){
  if(!fragment.startsWith('#kit='))return
  const q=new URLSearchParams(fragment.slice(1))
  const index=cabinets.findIndex(k=>k.key===q.get('kit'))
  if(index>=0)this.show({index,split:q.get('split')==='1',lamp:q.get('lamp')==='1',part:Number(q.get('part')),fine:q.get('fine')==='1',layer:Number(q.get('layer'))-1})
 }
 async show(entry=null){
  const fromLake=entry?.fromLake
  if(this.app.g&&(!fromLake||!this.app.tour)||this.app.starting||this.open||this.app.reader.open)return
  this.returnToLake=!!fromLake
  this.direct=!!entry&&!fromLake;this.needsGesture=this.direct
  if(!this.direct)this.app.music.unlock()
  const back=this.returnToLake?'回湖上':'回卷首'
  $('close').querySelector('span').textContent=back
  $('close').setAttribute('aria-label',back)
  this.ready=false;this.down.clear()
  const version=this.version=(this.version||0)+1
  this.dialog.showModal()
  this.tint()
  $('worktop').style.visibility='hidden'
  $('load').textContent='整理零件中';$('load').hidden=false
  this.volume()
  try{
   await waitFrame()
   const archive=await this.app.archive()
   if(!this.open||version!==this.version)return
   const {instance}=await WebAssembly.instantiate(this.app.cpu,{})
   if(!this.open||version!==this.version)return
   if(this.choice)paintHull(archive,this.choice)
   this.studio=new Studio(instance.exports,archive)
   this.ready=true
   this.select(entry?.index??this.index)
   if(entry?.split){
    this.view.spread=1;this.slider();this.invalidate()
   }
   $('worktop').style.visibility='';$('load').hidden=true
   $('close').focus({preventScroll:true})
   const number=fromLake?identify(this.studio,fromLake)?.id:entry?.part
   if(Number.isSafeInteger(number)&&this.studio.parts[number-1]){
    this.view.focus=number;this.book.open()
   }else if(entry?.fine)this.changeMode('fine',entry.layer)
   else if(entry?.lamp)this.night.set(true,false)
  }catch(error){
   this.ready=false
   $('load').textContent='零件未能载入，请合卷后重试。'
   console.error(error)
  }
 }
 close(){
  this.version++;this.ready=false
  if(this.night.on)this.night.set(false,false)
  this.fine.clear()
  this.cancelDrop()
  this.down.clear();clearTimeout(this.advanceTimer);clearTimeout(this.tipTimer)
  this.spin=false;this.animation=null
  cancelAnimationFrame(this.job);this.job=0
  this.book.clear();this.cache=null
  this.studio=null;this.ctx.clearRect(0,0,this.canvas.width,this.canvas.height)
  this.canvas.width=4;this.canvas.height=4
  $('tray').replaceChildren()
  this.dialog.close()
  if(this.returnToLake){
   this.returnToLake=false
   this.app.stamp=performance.now()
   document.getElementById('find-brick')?.focus({preventScroll:true})
  }
  if(this.direct){
   this.direct=false;this.needsGesture=false
   try{history.replaceState(history.state,'',location.href.split('#')[0])}catch{}
   document.getElementById('bench-open').focus({preventScroll:true})
  }
  this.app.force=true
 }
 volume(){
  const el=$('mute'),on=!this.prefs.muted
  el.innerHTML=icon(on?'audio':'mute')
  el.setAttribute('aria-label',el.title=on?'关闭声音':'开启声音')
  el.setAttribute('aria-pressed',String(on))
 }
 tint(){
  this.dialog.classList.toggle('porcelain',this.light&&!this.night.on)
  if(this.ready&&(this.mode==='catalogue'||this.mode==='fine')){this.view.porcelain=this.light;this.invalidate()}
  $('sun').setAttribute('aria-pressed',String(this.light&&!this.night.on))
  $('sun').setAttribute('aria-label',$('sun').title=this.light&&!this.night.on?'换为黛色背景':'换为月白背景')
 }
 tip(text,life=2000){
  clearTimeout(this.tipTimer)
  $('tip').hidden=!text
  $('tip').textContent=text
  if(text)this.tipTimer=setTimeout(()=>$('tip').hidden=true,life)
 }
 select(which){
  const lit=this.night.on
  this.book.clear()
  this.index=which
  this.kit=cabinets[which]
  this.studio.loadKit(this.kit)
  this.cache=new Map()
  this.changeMode('view')
  if(lit)this.night.set(true,false)
  this.save()
 }
 changeMode(mode,layer){
  if(this.night.on)this.night.set(false,false)
  this.fine.clear()
  this.mode=mode;this.tip('');this.cancelDrop()
  this.auto=mode==='auto'
  this.pause=false
  this.animation=null;this.play(false)
  this.canvas.classList.remove('tracing');$('tray').classList.remove('inserting')
  this.view=cleanView(this.kit)
  this.original=null;this.down.clear()
  $('panel').scrollTop=0
  this.stopWatch()
  this.won=false
  this.help=false;this.missed=new Set()
  this.built=this.auto?0:this.progress()
  this.dialog.dataset.mode=mode
  const viewing=mode==='view'
  $('cabinet').hidden=true
  $('discover').hidden=!viewing;$('assembly').hidden=viewing||mode==='fine'
  $('serial').innerHTML='<b>'+two(this.index+1)+'</b> / '+two(cabinets.length)
  if(viewing){
   $('no').textContent='图录　'+two(this.index+1)
   $('total').innerHTML=fmt(this.studio.parts.length)+' 件<span>　·　'+this.assembled+' 层</span>'
   $('name').textContent=this.kit.name
   $('verse').textContent=this.kit.quote
   this.slider()
   this.inspect()
   this.enamel()
   this.relax()
  }else if(mode==='fine')this.fine.open(layer)
  else this.instructions()
  this.rack()
  this.invalidate()
 }
 progress(kit=this.kit){
  const n=this.track[kit.key]
  return Number.isInteger(n)&&n>0?Math.min(n,kit.steps.length):0
 }
 rack(){
  Array.from($('rack').children).forEach((e,i)=>{
   const selected=this.index===i,n=this.progress(cabinets[i])
   e.setAttribute('aria-pressed',String(selected))
   e.classList.toggle('done',n===cabinets[i].steps.length)
   e.title=cabinets[i].name+' · '+n+' / '+cabinets[i].steps.length
  })
 }
 enamel(){
  const show=this.kit.key==='boat'&&!this.view.focus
  $('colors').hidden=!show
  if(!show)return
  for(const b of $('paint').children)b.setAttribute('aria-pressed',String(+b.dataset.hue===this.choice))
  $('color').textContent=lacquers[this.choice][0]+' · 船漆'
 }
 repaint(i){
  if(!this.ready||this.choice===i)return
  const {archive}=this.studio
  this.app.recolour(archive,i)
  this.studio.repaint(archive.records[archive.info.structures.findIndex(x=>x.key==='Skiff rail')][0])
  this.cache.clear()
  this.app.music.snap()
  this.enamel()
  this.tip('已选'+lacquers[i][0]+'，入雪时乘这只船。')
  this.invalidate()
 }
 inspect(){
  const v=this.view,piece=this.studio.parts[v.focus-1]
  $('ref').hidden=!piece;$('more').hidden=!!v.alone
  $('verse').hidden=!!piece
  if(piece){
   const step=this.kit.steps[piece.layer]
   $('index').textContent='第 '+two(piece.layer+1)+' 层　·　'+step[0]
   $('part').textContent=piece.label+'　№ '+String(piece.id).padStart(4,'0')
   $('solo').innerHTML=icon(v.alone?'stack':'eye')+(v.alone?'看回整体':'单看这件')
  }
  if(this.night.on)v.wick=this.night.wick
  else delete v.wick
  $('hint').textContent=this.night.on?(touch()?'轻点移灯，拖动旋转。':'轻点移灯　·　拖动旋转　·　L 收灯'):piece?'点空白处放回':touch()?'拖动旋转，双指缩放。轻点查看零件。':'拖动旋转　·　点选零件　·　滚轮缩放'
  this.enamel()
 }
 slider(){
  const t=Math.round(100*this.view.spread)
  $('spread').value=t
  $('spread').style.setProperty('--value',t+'%')
  $('toggle').textContent=t>0?'合拢':'展开'
  $('spread').setAttribute('aria-valuetext',t+'%')
 }
 relax(){
  const n=this.progress()
  $('build').innerHTML=icon('block')+(n===this.assembled?'再拼一次':n?'接着拼 · '+(n+1):'按层拼')
 }
 startBuild(){
  if(this.progress()===this.assembled){this.track[this.kit.key]=0;this.save()}
  this.changeMode('build')
  $('tray').firstElementChild?.focus({preventScroll:true})
 }
 stopWatch(){clearTimeout(this.advanceTimer)}
 schedule(){
  this.stopWatch()
  if(!this.auto||this.pause||this.built>=this.assembled||this.animation)return
  this.advanceTimer=setTimeout(()=>{
   if(document.hidden||this.card.open)return this.schedule()
   this.land(this.built)
  },this.reduced?2290:this.built===0?1190:1604)
 }
 instructions(){
  const n=this.built,total=this.assembled,done=n===total
  const label=done?this.kit.name:this.auto?this.kit.steps[n][0]:'接下来，拼哪一组？'
  this.view.count=n||1
  this.won=done
  this.canvas.classList.toggle('tracing',!n)
  $('step').textContent=(this.auto?'演示':'手拼')+'　'+two(Math.min(n+1,total))+' / '+two(total)
  $('meter').innerHTML=this.kit.steps.map((s,i)=>'<i class="'+(i<n?'lit':i===n?'next':'')+'"></i>').join('')
  $('wanted').textContent=label
  $('riddle').textContent=done?this.auto?'演示结束。手拼进度保留在原处。':fmt(this.studio.parts.length)+' 件积木都扣好了。试着转动它，挑个角度留影。':this.kit.steps[n][1]
  $('hint').textContent=done?(touch()?'拖动旋转　·　双指缩放':'拖动旋转　·　滚轮缩放'):this.auto?'逐层演示　·　可随时暂停':'点选一组，或拖进画面'
  $('tray').replaceChildren()
  $('tray').hidden=this.auto||done
  $('hand').hidden=this.auto||done;$('reel').hidden=!this.auto||done
  $('finish').hidden=!done
  $('undo').disabled=n===0
  $('help').textContent='看提示'
  this.help=false;this.missed.clear()
  if(this.auto)this.autoLabels()
  if(!done&&!this.auto)this.options()
  if(done)$('repeat').innerHTML=icon('cycle')+(this.auto?'再演一次':'再拼一次')
  this.rack();this.invalidate()
  this.schedule()
 }
 autoLabels(){
  $('hold').innerHTML=this.pause?icon('go')+'继续':icon('pause')+'暂停'
 }
 pauseToggle(){
  if(!this.auto||this.won)return
  this.pause=!this.pause
  this.autoLabels();this.schedule()
 }
 illustration(index){
  const c=document.createElement('canvas')
  if(!this.cache.has(index)){
   const g=this.studio.groups[index]
   const view={...cleanView(this.kit),group:index,pitch:Math.max(.34,this.kit.pitch),zoom:1.04}
   if(this.kit.key==='bell')view.pitch=.17
   if(this.kit.key==='hall')view.pitch=.361
   if(g.length===1)view.zoom=.967
   const t=this.studio.draw(view,320,219,{preview:true,fast:g.length>271})
   const store=document.createElement('canvas')
   store.width=t.width;store.height=t.height
   store.getContext('2d').drawImage(t,0,0)
   this.cache.set(index,store)
  }
  const source=this.cache.get(index)
  c.width=source.width;c.height=source.height
  c.getContext('2d').drawImage(source,0,0)
  return c
 }
 options(){
  const n=this.built,last=this.assembled
  // First prefer unused layers. For the last two challenges mix back earlier
  // silhouettes so there is still a genuine choice at the end.
  const row=[n]
  const roll=()=>Math.floor(Math.random()*last)
  const possible=[]
  for(let i=n+1;i<last;i++)possible.push(i)
  while(row.length<3&&possible.length)row.push(possible.splice(roll()%possible.length,1)[0])
  for(let i=0;i<n;i++)possible.push(i)
  while(row.length<3)row.push(possible.splice(roll()%possible.length,1)[0])
  const first=roll()%3
  row.unshift(...row.splice(first))
  for(const [order,index] of row.entries()){
   const b=document.createElement('button')
   const name=this.kit.steps[index][0]
   b.type='button';b.className='tray-choice'
   b.dataset.group=index
   b.setAttribute('aria-label',String(order+1)+'，'+name)
   b.append(this.illustration(index))
   const text=document.createElement('span');text.textContent=name;b.append(text)
   $('tray').append(b)
  }
 }
 hint(){
  if(this.won||this.mode!=='build')return
  this.help=!this.help
  $('help').textContent=this.help?'收起提示':'看提示'
  const b=$('tray').querySelector('[data-group="'+this.built+'"]')
  if(b)b.classList.toggle('suggest',this.help)
  this.tip(this.help?'找一找「'+this.kit.steps[this.built][0]+'」':'')
 }
 choose(index,b){
  if(this.mode!=='build'||this.won||this.animation||!this.ready)return
  if(index!==this.built){
   this.missed.add(index)
   b?.classList.add('later')
   this.tip(index<this.built?'这一组已经装上了。':'这一组稍后再用。')
   if(this.missed.size===2&&!this.help)this.hint()
   return
  }
  this.land(index)
 }
 land(index){
  if(this.won||!this.ready||this.mode==='view'||index!==this.built||this.animation)return
  this.stopWatch()
  this.cancelDrop()
  this.built=index+1
  this.view.count=this.built
  this.canvas.classList.remove('tracing')
  this.tip('')
  const focusWasInTray=$('tray').contains(document.activeElement)
  if(!this.auto){
   this.track[this.kit.key]=this.built;this.save()
  }
  const name=this.kit.steps[index][0]
  $('tray').classList.add('inserting')
  this.animate('place',this.reduced?0:618,index,()=>{
   this.app.music.snap(true)
   $('tray').classList.remove('inserting')
   this.instructions()
   this.tip(name+'　·　'+this.studio.groups[index].length+' 件就位',1040)
   if(focusWasInTray)(this.won?$('card'):$('tray').children[0])?.focus({preventScroll:true})
  })
 }
 undo(){
  if(!this.built||this.mode!=='build'||this.animation)return
  this.built--
  this.track[this.kit.key]=this.built
  this.save();this.tip('');this.instructions()
 }
 animate(type,ms,value,done){
  this.animation={type,ms,value,from:this.view.spread,start:performance.now(),done}
  this.invalidate()
 }
 invalidate(fast=false){
  if(!this.open||!this.ready)return
  if(fast)this.fastUntil=performance.now()+126
  this.dirty=true
  this.queue()
 }
 queue(){
  if(!this.job)this.job=requestAnimationFrame(ts=>this.tick(ts))
 }
 tick(ts){
  this.job=0
  if(!this.open||!this.ready)return
  if(this.spin){
   if(this.rotated)this.view.yaw+=Math.min(.128,(ts-this.rotated)*.001)*.428
   this.rotated=ts
  }
  const motion=this.animation
  let t=1
  if(motion){
   t=motion.ms===0?1:clamp((ts-motion.start)/motion.ms,0,1)
   if(motion.turn){
    const {start,angle}=motion.turn
    this.view.yaw=start+angle*ease(clamp((t-.364)/.636,0,1))
   }
   if(motion.type==='spread'){
    this.view.spread=motion.from+(motion.value-motion.from)*ease(t)
    this.slider()
   }
  }
  const fast=this.spin||t<1||ts<this.fastUntil
  if(this.dirty||this.spin||motion||(!fast&&this.blurred)){
   this.dirty=false
   this.render(fast,motion?.type==='place'?t:1,motion?.value)
   this.blurred=fast
  }
  if(motion&&t===1){
   this.animation=null
   motion.done?.()
  }
  if(this.spin||this.animation||fast)this.queue()
 }
 render(fast,enter=1,step=-1){
  const width=this.canvas.clientWidth,height=this.canvas.clientHeight
  if(!width||!height)return
  const area=width*height,retina=Math.max(1,Math.min(2,window.devicePixelRatio||1))
  const limit=fast?(this.index===1?288000:354000):2550000
  const factor=Math.min(fast?retina:Math.max(1.736,retina),Math.sqrt(limit/area))
  const w=Math.max(4,Math.round(width*factor)),h=Math.max(4,Math.round(height*factor))
  const image=this.studio.draw(this.view,w,h,{fast,enter,step})
  if(this.canvas.width!==w||this.canvas.height!==h){
   this.canvas.width=w;this.canvas.height=h
  }
  this.ctx.globalCompositeOperation='copy'
  this.ctx.drawImage(image,0,0)
  if(this.mode==='fine')this.fine.present()
  if(this.night.on)this.night.present()
  $('scale').style.setProperty('--angle',(-this.view.yaw+this.kit.yaw)+'rad')
 }
 play(flag){
  this.spin=flag;this.rotated=0
  $('spin').setAttribute('aria-pressed',String(flag))
  $('spin').setAttribute('aria-label',$('spin').title=flag?'停止转动':'自动转动')
  this.invalidate(flag)
 }
 zoom(amount){
  const v=this.view
  v.zoom=clamp(v.zoom*amount,.54,v.alone?2.3:5.4)
  this.invalidate(true)
 }
 rotate(dx,dy){
  const v=this.view
  v.yaw=(v.yaw+dx)%(Math.PI*2)
  v.pitch=clamp(v.pitch+dy,-1.547,1.547)
  this.invalidate(true)
 }
 move(dx,dy){
  const v=this.view
  v.x=clamp(v.x-dx/this.canvas.clientWidth,-1.81,1.81)
  v.y=clamp(v.y+dy/this.canvas.clientHeight,-1.81,1.81)
  this.invalidate(true)
 }
 focus(id=0){
  if(this.mode!=='view')return
  const v=this.view
  if(v.alone){
   Object.assign(v,this.original)
   this.original=null
  }
  v.focus=id
  this.inspect()
  this.invalidate()
 }
 pick(x,y){
  if(this.night.on)return this.night.move(x,y)
  if(this.mode==='fine')return this.fine.aim(x,y)
  if((this.mode!=='view'&&this.mode!=='catalogue')||!this.ready)return
  const rect=this.canvas.getBoundingClientRect()
  const p=this.studio.pick((x-rect.left)/rect.width,(y-rect.top)/rect.height)
  if(this.mode==='catalogue')return this.book.pick(p)
  if(p&&this.view.focus===p.id&&!this.view.alone)this.alone()
  else if(!p||!this.view.alone)this.focus(p?.id||0)
 }
 alone(){
  if(!this.view.focus)return
  if(this.view.alone)this.focus(this.view.focus)
  else{
   this.original={...this.view}
   Object.assign(this.view,{x:0,y:0,zoom:.938,alone:true})
   this.inspect()
   this.invalidate()
  }
 }
 fit(){
  if(this.mode==='fine')this.fine.resetView()
  const v=this.view
  this.play(false)
  Object.assign(v,{x:0,y:0,zoom:1,yaw:this.kit.yaw,pitch:this.kit.pitch})
  this.invalidate()
 }
 cancelDrop(){
  $('float').hidden=true;$('float').replaceChildren()
  $('studio').classList.remove('receive')
  this.drag=null
 }
 bind(){
  const click=(k,fn)=>$(k).addEventListener('click',e=>{if(this.ready)fn(e)})
  const sound=()=>{
   if(!this.needsGesture)return
   this.needsGesture=false
   this.app.music.unlock()
  }
  for(const type of ['click','keydown'])this.dialog.addEventListener(type,sound,true)
  document.getElementById('bench-open').onclick=()=>this.show()
  $('close').onclick=()=>this.close()
  this.dialog.oncancel=e=>{
   e.preventDefault()
   if(this.ready&&this.night.on)this.night.set(false,false)
   else if(this.ready&&this.mode==='catalogue')this.book.close()
   else if(this.ready&&this.view.focus)this.focus()
   else if(this.ready&&this.mode!=='view')this.changeMode('view')
   else this.close()
  }
  click('rack',e=>{
   const t=e.target.closest('[data-kit]')
   if(t&&+t.dataset.kit!==this.index)this.select(+t.dataset.kit)
  })
  click('build',()=>this.startBuild())
  click('film',()=>this.changeMode('auto'))
  click('hold',()=>this.pauseToggle())
  click('skip',()=>this.land(this.built))
  click('browse',()=>this.changeMode('view'))
  click('repeat',()=>this.auto?this.changeMode('auto'):this.startBuild())
  click('undo',()=>this.undo())
  click('help',()=>this.hint())
  click('mute',()=>{
   this.app.music.unlock();this.app.set('muted',!this.prefs.muted);this.volume()
  })
  click('carry',()=>this.night.set(!this.night.on))
  click('sun',()=>{
   if(this.night.on){this.night.set(false,false);this.light=true}
   else this.light=!this.light
   this.tint();this.save()
  })
  for(const p of ['photo','card'])click(p,()=>{
   if(this.animation?.type==='place'||this.fine.drag)return
   this.play(false)
   if(this.auto&&!this.pause)this.pauseToggle()
   postcard(this)
  })
  click('fit',()=>this.fit())
  click('spin',()=>this.play(!this.spin))
  click('in',()=>this.zoom(1.239))
  click('out',()=>this.zoom(.806))
  click('unpick',()=>this.focus())
  click('solo',()=>this.alone())
  click('paint',e=>{
   const button=e.target.closest('[data-hue]')
   if(button)this.repaint(+button.dataset.hue)
  })
  click('toggle',()=>{
   const dest=this.view.spread>0?0:1
   this.animate('spread',this.reduced?0:834,dest,()=>this.app.music.snap(dest===0))
  })
  $('spread').oninput=e=>{
   if(!this.ready)return
   this.animation=null
   this.view.spread=+e.target.value*.01
   this.slider();this.invalidate(true)
  }
  $('spread').onchange=()=>this.app.music.snap()
  const c=this.canvas,t=$('tray')
  c.oncontextmenu=e=>e.preventDefault()
  c.addEventListener('wheel',e=>{
   if(!this.ready)return
   e.preventDefault()
   this.zoom(Math.exp(clamp(-e.deltaY*.00152,-.36,.36)))
  },{passive:false})
  c.onpointerdown=e=>{
   if(!this.ready)return
   if(this.spin)this.play(false)
   c.setPointerCapture(e.pointerId)
   this.down.set(e.pointerId,{x:e.clientX,y:e.clientY,ox:e.clientX,oy:e.clientY,drag:false,carry:this.night.near(e.clientX,e.clientY),pan:e.button!==0||e.shiftKey})
   if(this.down.size>1)for(const p of this.down.values())p.drag=true
  }
  c.onpointermove=e=>{
   const a=this.down.get(e.pointerId)
   if(!a||!this.ready)return
   const x=e.clientX,y=e.clientY
   if(!a.drag)a.drag=Math.hypot(x-a.ox,y-a.oy)>4
   if(!a.drag)return
   const dx=x-a.x,dy=y-a.y
   if(this.down.size>1){
    const b=Array.from(this.down.values()).find(v=>v!==a)
    const before=Math.max(23,Math.hypot(a.x-b.x,a.y-b.y))
    const after=Math.max(23,Math.hypot(x-b.x,y-b.y))
    this.zoom(after/before)
    this.move(dx*.5,dy*.5)
   }else if(a.pan)this.move(dx,dy)
   else if(a.carry&&this.night.on)this.night.move(x,y,true)
   else this.rotate(-dx*5.238/c.clientWidth,dy*3.361/c.clientHeight)
   a.x=x;a.y=y
  }
  const release=e=>{
   const a=this.down.get(e.pointerId)
   if(!a)return
   this.down.delete(e.pointerId)
   if(!a.drag&&!a.pan&&e.type==='pointerup')this.pick(e.clientX,e.clientY)
  }
  for(const type of ['pointerup','pointercancel','lostpointercapture'])c.addEventListener(type,release)
  const within=e=>{
   const {left,right,top,bottom}=$('studio').getBoundingClientRect()
   return e.clientX>=left&&e.clientX<=right&&e.clientY>=top&&e.clientY<=bottom
  }
  t.onpointerdown=e=>{
   const b=e.target.closest('button')
   if(!b||this.drag||!this.ready||e.button!==0||this.animation)return
   this.drag={b,id:e.pointerId,x:e.clientX,y:e.clientY,moving:false}
   b.setPointerCapture(e.pointerId)
  }
  t.onpointermove=e=>{
   const d=this.drag
   if(!d||e.pointerId!==d.id)return
   const box=$('float')
   if(!d.moving&&Math.hypot(e.clientX-d.x,e.clientY-d.y)>7){
    d.moving=true
    box.hidden=false
    box.replaceChildren(this.illustration(+d.b.dataset.group))
   }
   if(d.moving){
    box.style.transform='translate(-50%,-62%) translate('+e.clientX+'px,'+e.clientY+'px)'
    $('studio').classList.toggle('receive',within(e))
   }
  }
  const end=e=>{
   const d=this.drag
   if(!d||d.id!==e.pointerId)return
   this.cancelDrop()
   if(e.type==='pointerup'&&(!d.moving||within(e)))this.choose(+d.b.dataset.group,d.b)
  }
  for(const type of ['pointerup','pointercancel','lostpointercapture'])t.addEventListener(type,end)
  t.onclick=e=>{
   const b=e.target.closest('button')
   if(e.detail===0&&b)this.choose(+b.dataset.group,b)
  }
  this.observer=new ResizeObserver(()=>this.invalidate())
  this.observer.observe(c)
  window.addEventListener('keydown',e=>{
   if(!this.open||this.card.open||!this.ready||e.ctrlKey||e.metaKey||e.altKey||e.target.matches?.('input,select,textarea'))return
   const k=e.key.toLowerCase()
   const actions={arrowleft:()=>this.rotate(.128,0),arrowright:()=>this.rotate(-.128,0),
    arrowup:()=>this.rotate(0,.108),arrowdown:()=>this.rotate(0,-.108),
    '+':()=>this.zoom(1.16),'=':()=>this.zoom(1.16),'-':()=>this.zoom(.862),'0':()=>this.fit(),
    m:()=>$('mute').click(),r:()=>this.play(!this.spin),s:()=>$('photo').click(),
    '[':()=>this.select(next(this.index-1,cabinets.length)),']':()=>this.select(next(this.index+1,cabinets.length))}
   if(this.mode==='catalogue'){
    actions.pageup=()=>this.book.next(-1);actions.pagedown=()=>this.book.next(1)
    for(let j=0;j<3;j++)actions[1+j]=()=>this.book.layout(j)
   }else if(this.mode==='fine'){
    actions.pageup=()=>this.fine.visit(this.fine.plan.level-1)
    actions.pagedown=()=>this.fine.visit(this.fine.plan.level+1)
    actions.z=()=>this.fine.undo()
    actions.v=()=>$('near').click()
    actions['1']=()=>this.fine.place()
   }else if(this.mode==='view'){
    actions.i=()=>$('lookup').click()
    actions.l=()=>$('carry').click()
    if(this.night.on&&e.shiftKey&&k.startsWith('arrow'))actions[k]=()=>this.night.keyboard(k)
   }
   if(/^[123]$/.test(k)&&this.mode==='build'&&!this.won){
    e.preventDefault();if(!e.repeat)$('tray').children[+k-1]?.click()
   }else if(actions[k]){
    e.preventDefault();if(!e.repeat||k.startsWith('arrow')||k==='+'||k==='-')actions[k]()
   }
  })
 }
}
