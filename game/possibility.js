// A counterfactual tape. Only the first state and input are copied from the
// journal. Each added turn runs through the very same transducer as the game.
import {observe,labels,opText,turn} from './heart.js'
import {tokens} from './passage.js'

const distinct=choices=>[...new Set(choices)]
const how=from=>from.mode==='blank'?['return','hush']:from.hand?['hold','release','hush']:['take','hush']
function next(list,value){
 return list[(list.indexOf(value)+1)%list.length]
}

export class Possibility{
 constructor(seed){
  this.seed=seed
  this.clear()
 }
 clear(){
  this.steps=[]
  this.set(this.seed.from,this.seed.input)
 }
 set(state,input,first=input.call??''){
  this.from={...state}
  this.ops=how(state)
  const {call='',op,done=false}=input
  this.calls=distinct([first,state.hand||'coals','shiver','coals',''])
  this.input={call,op:this.ops.includes(op)?op:this.ops[0],done:!!state.hand&&done}
 }
 get edge(){
  return observe(this.from,this.input,0,'trial')
 }
 change(key){
  const x=this.input
  if(key==='op')x.op=next(this.ops,x.op)
  if(key==='call')x.call=next(this.calls,x.call)
  if(key==='done'&&this.from.hand)x.done=!x.done
 }
 // Select a reachable outcome with the fewest edits to this turn. Leave
 // the real history and committed trial prefix intact, including on a miss.
 aim(mode){
  let best,weight=Infinity
  const now=this.input
  for(const op of this.ops)for(const call of this.calls){
   const input={...now,op,call}
   if(turn(this.from,input).next.mode!==mode)continue
   const price=Number(call!==now.call)*9+Number(op!==now.op)*8+Number(!call)
   if(price<weight){weight=price;best=input}
  }
  if(!best)return false
  this.input=best
  return true
 }
 commit(){
  const e=this.edge
  this.steps.push(e)
  // The new request may still be there when a hand comes free.
  const next=e.to
  this.set(next,{call:e.input.call,op:how(next)[0],done:!!(next.hand&&e.input.done)})
 }
 back(){
  const prev=this.steps.pop()
  // Restore the original order as well as the selected token, including
  // the invitation or footstep that may have led into this turn.
  if(prev)this.set(prev.from,prev.input,this.steps.at(-1)?.input.call??this.seed.input.call??'')
 }
 explain(){
  const e=this.edge
  const call=tokens[e.input.call]||'眼下无事'
  const hand=tokens[e.from.hand]
  switch(e.effect){
   case 'do':return '手上照料的，恰是眼前需要的。按住也可以是应缘。'
   case 'screen':return '眼前已是「'+call+'」，手里还攥着「'+hand+'」。旧事挡住了新事。'
   case 'carry':return '事情已经做完。手空了，刚才的照料仍算数。'
   case 'stay':return '眼前没有另一桩事。多停一刻，也可以无碍。'
   case 'notice':return '睁眼，再看这会儿有什么需要回应。'
   case 'veil':return '「'+call+'」。若一心只想守住空白，便顾不到眼前了。'
   case 'rest':return e.input.op==='release'?'手松了。事情还没做完，可以再接着做。':'四下无事，歇一会儿。'
   default:return '眼前是「'+call+'」。伸手，接住这一件事。'
  }
 }
}
const block=(key,name,value,dim=false)=>'<button data-note="try.'+key+'" class="condition"'+(dim?' disabled':'')+'><span>'+name+'</span><b>'+value+'</b></button>'
export function template(trial,icon,link){
 const e=trial.edge,{call,done,op}=trial.input,hand=e.from.hand
 const handle=hand?tokens[hand]:'手上无事'
 const clear=trial.steps.length?link('退一步','try.back','back'):link('回到刚才','actual','back')
 return `<div class="journal-top">${link('回全图','back','back')}${clear}${link('重置','try.clear','cycle')}</div>
 <div class="trial-name"><span>试拼第 ${trial.steps.length+1} 步　·　${handle}</span>
  <button data-note="dial" class="simple">${icon('gears')}看机芯</button></div>
 <p class="explain">轻点积木换条件，试拼不会改写归途。</p>
 <div class="conditions">
 ${block('call','眼前',tokens[call]||'四下无事')}
 ${block('op','动作',opText[op])}
 ${block('done','手上的事',hand?(done?'已做完':'未做完'):'空',!hand||op==='hush')}
 </div>
 <div class="trial-result" aria-live="polite">
  <div class="math"><span>${labels[e.from.mode]}</span>${icon('right')}<span>${labels[e.to.mode]}</span></div>
  <p>${trial.explain()}</p>
 </div>
 <div class="study-actions">${link('接下一步','try.keep','block','primary')}${link('回看这一念','actual','right')}</div>`
}
