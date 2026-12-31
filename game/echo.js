// The four memories are inputs, never names of states. A short passage of
// the player's own tape drives the orbital machine. It remains read-only.
import {observe,resting,labels,same} from './heart.js'
import {sights,clip,ease} from './passage.js'
import {wheel,unwrap,handAngle} from './graphics/instrument.js'
export const ideograms='痕點芥粒'
export const couplets=['惟長堤一痕','湖心亭一點','與余舟一芥','舟中人兩三粒']
const tag=e=>e.from.hand||e.to.hand||e.input.call
export function memory(log,index){
 const id=sights[index].id
 // An interrupted look might have been started more than once. Keep
 // the one that actually carried through to the next leg of the journey.
 let end=-1
 for(let i=log.length-1;i>=0;i--){
  if(log[i].scene==='look'&&tag(log[i])===id&&log[i].effect==='carry'){end=i;break}
 }
 if(end<0)return []
 let first=end
 while(first&&log[first].effect!=='begin'&&log[first-1].scene==='look'&&tag(log[first-1])===id)first--
 return log.slice(first,end+1)
}
const release=[
 '松手了。水上还有一痕。',
 '松手了。亭中那盏灯还亮着。',
 '松手了。船还在往前走。',
 '松手了。身后的人还在。'
]
export function caption(reason,index,screened=false){
 switch(reason){
  case 'begin':return ['雾开了，你望向长堤。','亭前有灯，你望过去。','一桨入水，你看见自己的船。','你回头，舟子也在看雪。'][index]
  case 'stay':return '再望一会儿。'
  case 'do':return ['望着雾里一线堤影。','看清雪里的那一点灯。','看着船尾一道桨纹。','两人同在一舟。'][index]
  case 'screen':return '眼前已变，手还守着刚才。'
  case 'carry':return screened?'手一松，眼前又有了来处。':release[index]
  default:return ''
 }
}
export const idle=(mode='open')=>({angle:wheel(mode),from:mode,to:mode,progress:1,mode})
export function moveEdge(edge,t,previous=wheel(edge.from.mode)){
 const from=edge.from.mode,to=edge.to.mode
 const angle=handAngle(previous,unwrap(previous,wheel(to)),clip(t))
 return {angle,from,to,mode:t>.56?to:from,progress:clip(t),edge}
}
// Keep the first and last third free of explanatory overlays. When the
// old action actually occluded something, the boat makes an extra stop.
export function travel(events,index,progress){
 if(!events.length)return {...idle(),index:-1,phrase:'',line:'',level:0}
 const f=clip(progress)
 const part=events.findIndex(e=>e.effect==='screen')
 const n=events.length
 let prior=0,at=0
 const offsets=events.map((e,i)=>{
  const start=prior
  prior+=i===0?1.32:i===n-1?1.471:e.effect==='screen'?i===part?1.153:.487:e.effect==='stay'?.784:1.13
  return start
 }).map(x=>x/prior)
 for(let i=1;i<n&&offsets[i]<=f;i++)at=i
 // Angle unwrapping keeps coupled gears in phase even on a long-way-back turn.
 let a=wheel(events[0].from.mode)
 for(let i=0;i<at;i++)a=unwrap(a,wheel(events[i].to.mode))
 const event=events[at],dt=Math.min(.172,(offsets[at+1]??1)-offsets[at])
 const pose=moveEdge(event,(f-offsets[at])/Math.max(dt,.0001),a)
 const active=event.effect==='screen'?'仍握着':event.effect==='carry'?'松手':event.effect==='begin'?'伸手':'凝望'
 return {...pose,index,level:ease(f,.181,.298),phrase:labels[event.from.mode]+'　·　'+active+'　→　'+labels[event.to.mode],
  line:event.effect==='screen'?(event.input.call==='shore'?'石阶已近，还在望着先前的景。':'风向转了，心还系在刚才。'):caption(event.effect,index,part>=0),at}
}
// A miniature rehearsal at the very end. Effects stay in this small world
// when a hand is released. Neither it nor a replay writes to the voyage.
const duration=1.58
export class Hearth{
 constructor(){
  this.state=resting;this.clock=0;this.angle=wheel('open');this.edge=null
  this.light=0;this.warm=0;this.settled=0;this.auto=false;this.after='';this.age=0
 }
 get hand(){return this.state.hand}
 get dark(){return this.state.mode==='blank'}
 get call(){return this.light<1?'coals':this.warm<1?'shiver':''}
 get quiet(){return !this.hand&&!this.call}
 get value(){return this.hand==='shiver'?this.warm:this.light}
 get done(){return !!this.hand&&this.value>=1}
 emit(op,call=this.call,done=this.done){
  const edge=observe(this.state,{op,call,done},this.clock,'hearth')
  if(!same(this.state,edge.to)||!this.edge){
   this.initial=this.pose.angle;this.changed=this.clock
   this.angle=unwrap(this.initial,wheel(edge.to.mode))
   this.edge=edge
  }
  this.state=edge.to
  return edge.effect
 }
 get pose(){
  if(!this.edge)return idle()
  return moveEdge(this.edge,(this.clock-this.changed)/.715,this.initial)
 }
 take(){
  if(this.hand)return false
  if(this.dark){this.emit('return');return false}
  if(this.quiet){this.light=this.warm=0;this.after='';return false}
  this.after='';this.age=this.settled=0;this.auto=false
  this.emit('take')
  return true
 }
 hush(){
  if(this.hand)return
  this.after=this.emit(this.dark?'return':'hush')
 }
 drop(tap=false){
  if(!this.hand)return
  if(tap&&!this.auto&&!this.done){this.auto=true;return}
  this.auto=false
  const action=this.hand
  const effect=this.emit('release')
  this.after=effect==='carry'?action:'pause'
 }
 update(dt){
  this.clock+=Math.max(dt,0)
  if(!this.hand)return
  this.age+=dt
  if(this.done){
   this.settled+=dt
   if(this.auto&&this.settled>.216){this.drop();return}
   this.emit('hold',this.settled<.634?'':this.call)
  }else{
   this.emit('hold')
   const prop=this.hand==='coals'?'light':'warm'
   this[prop]=clip(this[prop]+dt/duration)
  }
 }
 get prompt(){
  if(this.dark)return this.call==='coals'?'守着一片白，炭火还在等你。':'眼前一白，握橹的手还冷着。'
  if(this.state.mode==='tied')return '火已经旺了。你听见身后的橹声了吗？'
  if(this.hand)return this.done?'松开手，看看什么会留下。':this.hand==='coals'?'掌心拢住一点红。':'把炉子移到那双手边。'
  if(this.after==='rest')return '此刻无事，歇一歇也好。'
  if(this.quiet)return '手上空了，两双手都暖了。'
  if(this.after==='pause')return '停一停，还可以接着做。'
  if(this.light===1)return '手已松，火还亮着。舟子搓了搓手。'
  return '这么远了，舟子还在雪里。炉火将熄。'
 }
 get action(){
  if(this.dark)return '睁眼'
  if(this.hand)return this.done?'松手':this.hand==='coals'?'拢火中':'移炉中'
  return this.quiet?'再试一次':this.call==='coals'?'拢火':'递火'
 }
}
