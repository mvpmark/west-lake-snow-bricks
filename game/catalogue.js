import {icon} from './pages.js'

const $=name=>document.getElementById('bb-'+name)
const pad=(id,n=2)=>String(id).padStart(n,'0')
const wrap=(n,k)=>(n+k)%k
const count=n=>n.toLocaleString('en-US')
const row=(id,desc)=>`<div class="bb-field">
 <button id="bb-prev-${id}" title="上一${desc}" aria-label="上一${desc}">${icon('back')}</button>
 <label class="bb-pick"><select id="bb-${id}" aria-label="选${desc}"></select><i></i></label>
 <button id="bb-next-${id}" title="下一${desc}" aria-label="下一${desc}">${icon('right')}</button>
</div>`
export const cabinet=`<div id="bb-cabinet" hidden>
 <div class="bb-row"><button id="bb-back">${icon('back')}看全貌</button><span id="bb-caption"></span></div>
 ${row('course','层')}
 <p id="bb-text"></p>
 ${row('shape','种零件')}
 <div id="bb-ordinal"><span>同类</span><i></i><span id="bb-order" aria-live="polite"></span></div>
 <div class="bb-field bb-id-field">
  <button id="bb-prev-part" title="上一件" aria-label="上一件">${icon('back')}</button>
  <form id="bb-search">
   <label for="bb-number">编号</label>
   <input id="bb-number" inputmode="numeric" type="text" autocomplete="off" maxlength="4" aria-label="输入本套积木的零件编号">
   <button id="bb-find" type="submit" aria-label="按编号查找零件">查找</button>
  </form>
  <button id="bb-next-part" title="下一件" aria-label="下一件">${icon('right')}</button>
 </div>
 <div id="bb-layouts" role="group" aria-label="看法">
  <button data-arrange="0">${icon('seek')}位置</button>
  <button data-arrange="1">${icon('stack')}本层</button>
  <button data-arrange="2">${icon('block')}单件</button>
 </div>
</div>`

// The nested index is built from the same piece references as the renderer.
// The numerical index is global within a kit, not within a step or family.
export class Catalogue{
 constructor(bench){
  this.b=bench
  const action=(id,callback)=>$(id).onclick=()=>{if(bench.ready)callback()}
  action('lookup',()=>this.open())
  action('back',()=>this.close())
  for(const [d,s] of [[-1,'prev'],[1,'next']]){
   action(s+'-course',()=>this.layer(this.piece.layer+d))
   action(s+'-shape',()=>this.shape(this.shapeIndex+d))
   action(s+'-part',()=>this.next(d))
  }
  $('course').onchange=e=>this.layer(+e.target.value)
  $('shape').onchange=e=>this.shape(+e.target.value)
  $('number').onfocus=e=>e.target.select()
  $('number').onclick=e=>{if(e.target.value===pad(this.piece.id,4))e.target.select()}
  $('search').onsubmit=e=>{
   e.preventDefault()
   const n=$('number'),target=bench.studio.parts[Number(n.value)-1]
   if(!/^\d{1,4}$/.test(n.value)||!target){
    bench.tip('请输入 1 到 '+bench.studio.parts.length+' 之间的编号。')
    n.focus();n.select()
    return
   }
   n.blur()
   this.choose(target)
   bench.app.music.snap()
  }
  $('layouts').onclick=e=>{
   const el=e.target.closest('button')
   if(el)this.layout(+el.dataset.arrange)
  }
 }
 open(){
  const b=this.b,v=b.view
  if(b.mode!=='view')return
  if(b.night.on)b.night.set(false,false)
  b.play(false);b.tip('')
  b.animation=null;b.down.clear()
  this.previous={...(v.alone?b.original:v)}
  b.mode=b.dialog.dataset.mode='catalogue'
  Object.assign(v,{spread:0,alone:false,group:-1})
  this.index=b.studio.groups.map(list=>{
   const types=new Map()
   for(const p of list){
    const family=types.get(p.label)||[]
    family.push(p);types.set(p.label,family)
   }
   return Array.from(types.values())
  })
  $('discover').hidden=true;$('cabinet').hidden=false
  $('caption').textContent=b.kit.name+'　·　'+count(b.studio.parts.length)+' 件'
  $('course').replaceChildren(...b.kit.steps.map(([name],i)=>new Option(
   pad(i+1)+'  '+name+' · '+count(b.studio.groups[i].length)+' 件',i)))
  this.piece=null
  this.choose(b.studio.parts[v.focus-1]||this.index[0][0][0],0)
  $('panel').scrollTop=0
  $('back').focus({preventScroll:true})
 }
 close(){
  const b=this.b
  b.changeMode('view')
  Object.assign(b.view,this.previous)
  this.clear()
  b.slider();b.inspect()
  $('lookup').focus({preventScroll:true})
 }
 clear(){
  this.piece=this.family=this.index=this.previous=null
 }
 layer(i){
  this.choose(this.index[wrap(i,this.index.length)][0][0])
 }
 shape(j){
  const shapes=this.index[this.piece.layer]
  this.choose(shapes[wrap(j,shapes.length)][0])
 }
 next(d){
  const i=this.family.indexOf(this.piece)+d
  if(i<0||i>=this.family.length){
   const shapes=this.index[this.piece.layer]
   if(shapes.length===1&&this.family.length===1)return
   const family=shapes[wrap(this.shapeIndex+d,shapes.length)]
   this.choose(d<0?family.at(-1):family[0])
  }else this.choose(this.family[i])
 }
 choose(piece,mode=this.mode){
  const k=piece.layer,shapes=this.index[k]
  if(k!==this.piece?.layer){
   $('course').value=k
   $('text').textContent=this.b.kit.steps[k][1]
   $('shape').replaceChildren(...shapes.map((arr,j)=>new Option(arr[0].label+'  × '+count(arr.length),j)))
   $('shape').disabled=shapes.length===1
   $('prev-shape').disabled=$('next-shape').disabled=shapes.length===1
   $('prev-part').disabled=$('next-part').disabled=this.b.studio.groups[k].length===1
  }
  this.shapeIndex=shapes.findIndex(arr=>arr[0].label===piece.label)
  this.family=shapes[this.shapeIndex];this.piece=piece
  $('shape').value=this.shapeIndex
  $('number').value=pad(piece.id,4)
  $('order').textContent=(this.family.indexOf(piece)+1)+' / '+count(this.family.length)
  this.layout(mode)
 }
 layout(mode){
  const b=this.b,v=b.view,p=this.piece
  b.tip('')
  Object.assign(v,{xray:mode===0,porcelain:b.light,focus:p.id,group:p.layer,alone:mode===2,x:0,y:0,zoom:mode===2?.94:1})
  this.mode=mode
  for(const opt of $('layouts').children)opt.setAttribute('aria-pressed',String(+opt.dataset.arrange===mode))
  $('hint').textContent=mode===2?'拖动看背面　·　点空白回本层':mode===1?'点选同层的另一件积木':'外层已淡出　·　轻点换件'
  b.invalidate()
 }
 pick(p){
  if(p&&p!==this.piece)this.choose(p)
  else if(p||this.mode===2)this.layout(this.mode===2?1:2)
 }
}
