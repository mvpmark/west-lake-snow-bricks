// A second, independent build book. Every socket is a real, projected location
// in the same part list used by the inspector and the native Blender cabinet.
import {SeatPlan} from './seatplan.js'
import {cleanView} from './graphics/studio.js'
import {icon} from './pages.js'
const $=name=>document.getElementById('bb-'+name)
const fmt=n=>n.toLocaleString('en-US')
const num=(n,width=2)=>String(n).padStart(width,'0')
const nav=(id,label,symbol)=>'<button id="bb-'+id+'" title="'+label+'" aria-label="'+label+'">'+icon(symbol)+'</button>'
export const fitting=`<div id="bb-fitting" hidden>
 <div class="bb-row">
  <button id="bb-return">${icon('back')}看全貌</button>
  <span id="bb-tally"></span>
 </div>
 <div id="bb-count" role="progressbar" aria-label="已拼件数"><i></i><i></i></div>
 <div class="bb-field">
  ${nav('up-layer','上一层','back')}
  <label class="bb-pick"><select id="bb-level" aria-label="选择拼搭层"></select><i></i></label>
  ${nav('down-layer','下一层','right')}
 </div>
 <div class="bb-row bb-tools">
  <span id="bb-tally-text"></span>
  <button id="bb-near" aria-pressed="false">${icon('zoom')}看近些</button>
 </div>
 <button id="bb-piece" type="button">
  <canvas width="320" height="204" id="bb-swatch" aria-hidden="true"></canvas>
  <span aria-live="polite"><b id="bb-item"></b><small id="bb-cue"></small></span>
  ${icon('right')}
 </button>
 <div class="bb-buttons">
  <button id="bb-withdraw">退一件</button>
  <button id="bb-fill"></button>
 </div>
</div>`
export class Fitting{
 constructor(bench){
  this.b=bench
  const db=bench.onLoad.detail
  this.db=db&&!Array.isArray(db)&&typeof db==='object'?db:{}
  this.bind()
 }
 get active(){return this.b.ready&&this.b.mode==='fine'}
 get free(){return this.active&&!this.b.animation}
 get current(){return this.plan?.current}
 clear(){
  this.cancel()
  this.scope=false;this.plan=null;this.site=null;this.pinId=null
  this.reset=false
  $('socket').hidden=$('fitting').hidden=true
 }
 open(layer){
  const b=this.b
  this.plan=new SeatPlan(b.studio.groups,this.db[b.kit.key])
  if(Number.isInteger(layer)&&layer>=0&&layer<b.assembled)this.plan.visit(layer)
  this.db[b.kit.key]=this.plan.record
  $('fitting').hidden=false
  b.view.porcelain=b.light
  b.save()
  this.refresh()
 }
 save(){
  this.b.save()
  this.refresh()
 }
 frame(){
  const b=this.b,p=this.plan
  if(!this.active)return
  const part=p.current
  this.scope=!!part&&this.scope
  const v=b.view
  if(this.scope){
   const scale=Math.max(...part.span.toArray(),.0001)
   v.anchor=part.pivot
   v.x=v.y=0
   v.zoom=Math.min(11,Math.max(1.256,(b.studio.last?.r||1)*.346/scale))
  }else if(v.anchor){
   Object.assign(v,{anchor:null,x:0,y:0,zoom:1})
  }
  $('near').setAttribute('aria-pressed',String(this.scope))
  $('near').hidden=!part
  $('near').innerHTML=icon(this.scope?'out':'zoom')+(this.scope?'看全景':'看近些')
  b.invalidate()
 }
 resetView(){
  this.scope=false
  if(this.active)this.frame()
 }
 present(){
  const b=this.b,p=this.plan
  const model=b.canvas,ring=$('socket'),part=p.current
  if(!part||b.animation){this.site=null;ring.hidden=true;return}
  const W=model.clientWidth,H=model.clientHeight
  const at=b.studio.project(part)
  const x=(at?.u??.5)*W,y=(at?.v??.5)*H
  const r=Math.min(29,Math.max(18,Math.min(W,H)*.034))
  const outside=!at||x<r||x>W-r||y<r||y>H-r
  const bound=(u,n)=>Math.max(r+1,Math.min(n-r-1,u))
  this.site={x:bound(x,W),y:bound(y,H),r,outside}
  ring.style.cssText='left:'+this.site.x+'px;top:'+this.site.y+'px;width:'+2*r+'px'
  ring.hidden=false
  ring.classList.toggle('offmap',outside)
 }
 hit(x,y){
  const t=this.site
  if(!t)return false
  const box=this.b.canvas.getBoundingClientRect()
  return Math.hypot(x-box.left-t.x,y-box.top-t.y)<t.r+Math.max(16,t.r*.5)
 }
 aim(x,y,release=null){
  if(!this.free||!this.current)return
  if(!this.hit(x,y)){this.b.tip('金圈是这一件的位置。',1126);return}
  if(this.site.outside){
   this.scope=true;this.frame()
  }else this.place(release)
 }
 swatch(part){
  const b=this.b,s=$('swatch')
  const view={...cleanView(b.kit),focus:part.id,alone:true,pitch:.37,yaw:b.kit.yaw+.287,zoom:1.075}
  const image=b.studio.draw(view,s.width,s.height,{preview:true})
  const ctx=s.getContext('2d')
  ctx.clearRect(0,0,s.width,s.height)
  ctx.drawImage(image,0,0)
 }
 // The eight gold pins form a ring. Present the next socket to the hand
 // instead of asking the player to insert it through the back of the bell.
 facing(piece){
  const b=this.b
  if(b.kit.key!=='bell'||piece?.layer!==3)return null
  const c=b.studio.parts[3].pivot,q=piece.pivot
  return Math.atan2(q.x-c.x,c.y-q.y)-.408
 }
 refresh(){
  const b=this.b,p=this.plan
  this.reset=false;this.site=null
  const n=p.count(),all=p.present,i=p.level,total=p.total
  const rest=all-p.added,part=p.current
  const direction=this.facing(part)
  if(direction!=null&&this.pinId!==part.id)b.view.yaw=direction
  if(direction==null&&this.pinId!=null&&p.level!==3)b.view.yaw=b.kit.yaw
  this.pinId=direction==null?(p.level===3?this.pinId:null):part.id
  b.view.seats=p.seated()
  b.view.held=null
  b.view.porcelain=b.light
  b.won=p.done
  $('tally').textContent='逐件拼　'+fmt(all)+' / '+fmt(total)
  $('count').setAttribute('aria-valuemax',total)
  $('count').setAttribute('aria-valuenow',all)
  $('count').firstElementChild.style.width=100*p.added/total+'%'
  $('count').lastElementChild.style.width=100*rest/total+'%'
  $('level').replaceChildren(...b.kit.steps.map(([name],j)=>{
   const q=p.count(j),length=p.groups[j].length
   return new Option(num(j+1)+' '+name+'  '+fmt(q)+' / '+fmt(length),j,false,j===i)
  }))
  $('tally-text').textContent='手放 '+fmt(p.added)+(rest?'　补齐 '+fmt(rest):' 件')
  $('withdraw').disabled=!n
  $('withdraw').textContent=p.filled?'撤销补齐':'退一件'
  $('fill').textContent=part?'补齐本层':'重拼本层'
  $('swatch').hidden=!part
  $('piece').classList.toggle('finished',!part)
  if(part){
   $('item').textContent=part.label+'　'+num(part.id,4)
   $('cue').textContent='拖到金圈，或轻点扣上'
   $('hint').textContent=direction==null?'拖动转台　·　金圈标出落点':'扣一枚金钉，转过一格'
   this.frame()
   this.swatch(part)
  }else{
   $('item').textContent=p.done?'存张合影':'去拼下一层'
   $('cue').textContent=p.done?b.kit.name+'　'+fmt(total)+' 件已就位':b.kit.steps[i][0]+'　'+p.layer.length+' 件已就位'
   $('hint').textContent='转动模型，看看扣好的积木'
   this.frame()
  }
  b.invalidate()
 }
 visit(level){
  if(!this.free||this.drag)return
  this.b.tip('');this.b.play(false)
  this.plan.visit(level);this.save()
 }
 place(release=null){
  const b=this.b,p=this.plan
  if(!this.free||!p)return
  this.cancel()
  b.tip('');b.play(false)
  const part=p.place()
  if(!part){
   if(p.done)$('photo').click()
   else if(p.next())this.save()
   return
  }
  b.view.seats=p.seated()
  b.save()
  $('socket').hidden=true
  const to=this.facing(this.current),start=b.view.yaw
  const duration=(release?191:341)+(to==null?0:279)
  b.animate('place',b.reduced?0:duration,release||part,()=>{
   b.app.music.snap(!p.current)
   if(!p.current)b.tip(b.kit.steps[p.level][0]+'　·　本层拼好了',1320)
   if(p.done&&b.kit.key==='bell')b.app.music.start('eaves',.236,.105,3.95,1.034,.112)
   this.refresh()
  })
  if(to!=null)b.animation.turn={start,angle:Math.atan2(Math.sin(to-start),Math.cos(to-start))}
 }
 fill(){
  if(!this.free||this.drag)return
  const p=this.plan,b=this.b
  if(!p.current){
   if(!this.reset){
    this.reset=true
    $('fill').textContent='确定拆开'
    b.tip('再点一次，只拆这一层。',2655)
    clearTimeout(this.retry)
    this.retry=setTimeout(()=>{
     if(!this.active||this.plan!==p||!this.reset)return
     this.reset=false;$('fill').textContent='重拼本层'
    },3000)
    return
   }
   p.resetLayer();this.save()
   b.tip('本层已拆开。',1036)
  }else if(p.complete()){
   this.save();b.app.music.snap(true)
   b.tip('已补齐本层，可单独撤销。',1446)
  }
 }
 undo(){
  if(!this.free||this.drag)return
  const help=this.plan.filled
  if(!this.plan.undo())return
  this.b.app.music.snap()
  this.save()
  this.b.tip(help?'已撤销补齐，手放的都在。':'已退回一件。',1172)
 }
 cancel(){
  this.drag=null
  if(this.b.view?.held)this.b.view.held=null
  $('socket').classList.remove('near')
  $('piece').classList.remove('carried')
  if(this.active){this.b.cancelDrop();this.b.invalidate()}
 }
 bind(){
  const b=this.b,card=$('piece')
  $('fine').onclick=()=>{
   if(!b.ready)return
   b.changeMode('fine')
   card.focus({preventScroll:true})
  }
  $('return').onclick=()=>b.changeMode('view')
  $('level').onchange=e=>{
   if(this.free&&!this.drag)this.visit(+e.target.value)
   else if(this.plan)e.target.value=this.plan.level
  }
  $('up-layer').onclick=()=>this.visit(this.plan.level-1)
  $('down-layer').onclick=()=>this.visit(this.plan.level+1)
  $('withdraw').onclick=()=>this.undo()
  $('fill').onclick=()=>this.fill()
  $('near').onclick=()=>{
   if(!this.free||!this.current||this.drag)return
   b.play(false)
   this.scope=!this.scope;this.frame()
  }
  card.onpointerdown=e=>{
   if(!this.free||this.drag||e.button!==0)return
   b.play(false)
   this.drag={id:e.pointerId,x:e.clientX,y:e.clientY}
   card.setPointerCapture(e.pointerId)
  }
  card.onpointermove=e=>{
   const d=this.drag
   if(!this.free||d?.id!==e.pointerId||!this.current)return
   if(!d.moves){
    if(Math.hypot(e.clientX-d.x,e.clientY-d.y)<7)return
    d.moves=true
    card.classList.add('carried')
    b.tip('')
    const source=$('swatch'),c=source.cloneNode()
    c.removeAttribute('id')
    c.getContext('2d').drawImage(source,0,0)
    $('float').replaceChildren(c)
   }
   const near=this.hit(e.clientX,e.clientY)
   $('socket').classList.toggle('near',near)
   const m=b.canvas.getBoundingClientRect()
   const u=(e.clientX-m.left)/m.width,v=(e.clientY-m.top)/m.height
   const inside=u>=0&&v>=0&&u<1&&v<1&&!this.site?.outside
   const floater=$('float')
   floater.hidden=inside
   floater.style.transform='translate(-50%,-62%) translate('+e.clientX+'px,'+e.clientY+'px)'
   if(inside){
    const snap=near?.78:0
    b.view.held={piece:this.current,u:u*(1-snap)+snap*(this.site?.x||0)/m.width,
     v:v*(1-snap)+snap*(this.site?.y||0)/m.height}
   }else b.view.held=null
   b.invalidate(true)
  }
  const finish=e=>{
   const d=this.drag
   if(d?.id!==e.pointerId)return
   const h=b.view.held
   const released=h?b.studio.slide(h.piece,h.u,h.v,b.canvas.width/b.canvas.height):null
   this.cancel()
   if(e.type!=='pointerup')return
   if(!d.moves)this.place()
   else if(this.hit(e.clientX,e.clientY))this.aim(e.clientX,e.clientY,released)
   else b.tip('还差一点，试着对准金圈。',1361)
  }
  for(const name of ['pointerup','pointercancel','lostpointercapture'])card.addEventListener(name,finish)
  card.onclick=e=>{if(e.detail===0)this.place()}
 }
}
