// The third volume can travel between the hosted and offline copies.
// Files carry only this volume's history and six kits. No URLs, DOM, sound
// options, names supplied by a player or executable content are persisted.
import {valid,names} from './passage.js'
import {cabinets,lacquers} from './kits.js'
import {SeatPlan} from './seatplan.js'

export const prefix='westlake.taoan.v3.'
const schema='westlake.taoan.v3'
export const maxBytes=32*1024*1024
// Fixed for this edition, checked against every real group at build test.
export const capacity={
 boat:[18,32,48,136,16,23,10,26,47,62,31,20],
 hall:[183,192,674,1052,748,516,264,634,559,25,275,160,897],
 guest:[178,26,26,3,5,25,47,29,3],
 plum:[22,16,8,8,40,5],
 bell:[3,1,4,8,2,2],
 pine:[15,108,516,301,258,104]
}
export function current(app){
 const b=app.bench
 // Older on-device records pass through the same range checks the
 // workbench uses when opening an individual kit. External files are
 // rejected if inconsistent, without silently filling missing progress.
 const steps={},detail={}
 for(const key of keys){
  const n=b.track[key],source=b.fine.db[key]
  if(Number.isSafeInteger(n))steps[key]=Math.min(Math.max(n,0),capacity[key].length)
  if(source)detail[key]=new SeatPlan(capacity[key].map(length=>({length})),source).record
 }
 return {
  edition:schema,format:1,at:Date.now(),
  lake:!!app.unlocked,journal:app.saved??null,enamel:b.choice,
  bench:{steps,detail,at:b.index,light:b.light}
 }
}
const check=ok=>{if(!ok)throw new Error('Invalid progress file')}
const int=(n,max)=>Number.isSafeInteger(n)&&n>=0&&n<=max
const time=n=>Number.isFinite(n)&&n>=0&&n<=1e10
const bool=b=>typeof b==='boolean'
const object=(o,fields)=>o!==null&&typeof o==='object'&&!Array.isArray(o)&&
 Object.keys(o).every(k=>fields.includes(k))
const keys=cabinets.map(k=>k.key)
const stateKeys=['mode','hand'],inputKeys=['op','call','done']
const edgeKeys=['from','to','scene','at','until','effect','input']
const journalKeys='v scene t clock boat flame trail sight focusAge order lean lastLook cups foot secrets spot stove fromStove place temperature offered mind events quiet everUnveiled guestAt'.split(' ')
const knownScene=q=>typeof q==='string'&&Object.hasOwn(names,q)&&q!=='garden'
function journey(w){
 check(object(w,journalKeys)&&knownScene(w.scene))
 check(object(w.mind,stateKeys)&&typeof w.mind.mode==='string'&&w.mind.hand==='')
 check([w.t,w.clock,w.focusAge,w.foot,w.fromStove].every(time)&&w.fromStove<=1)
 check(w.guestAt===undefined||time(w.guestAt))
 check(int(w.lastLook,3)&&valid(w))
 if(w.scene==='glide')check(w.lastLook===w.order.at(-1))
 for(const e of w.events){
  check(object(e,edgeKeys)&&knownScene(e.scene)&&object(e.input,inputKeys))
  check(e.input.done===undefined||bool(e.input.done))
  check(object(e.from,stateKeys)&&object(e.to,stateKeys))
  check(e.until===undefined||time(e.until)&&e.until>=e.at&&e.until<=w.clock+.006)
 }
}
function workshop(b){
 check(object(b,['at','steps','light','detail'])&&bool(b.light)&&int(b.at,keys.length-1))
 check(object(b.steps,keys)&&object(b.detail,keys))
 for(const key of keys){
  const cap=capacity[key],d=b.detail[key],q=b.steps[key]
  check(q===undefined||int(q,cap.length))
  if(d===undefined)continue
  check(object(d,['hand','fill','level'])&&int(d.level,cap.length-1))
  for(const a of [d.hand,d.fill])check(Array.isArray(a)&&a.length===cap.length)
  for(let i=0;i<cap.length;i++){
   check(int(d.hand[i],cap[i])&&bool(d.fill[i])&&!(d.fill[i]&&d.hand[i]===cap[i]))
  }
 }
}
export function readFile(text){
 check(typeof text==='string'&&text.length<=maxBytes)
 const data=JSON.parse(text)
 check(object(data,['edition','format','at','lake','enamel','journal','bench']))
 check(data.edition===schema&&data.format===1&&int(data.at,8640000000000000))
 check(bool(data.lake)&&int(data.enamel,lacquers.length-1))
 workshop(data.bench)
 if(data.journal!==null){
  journey(data.journal)
  check(!data.journal.everUnveiled||data.lake)
 }
 return data
}
export function tally(b){
 let rows=0,placed=0,filled=0
 for(const key of keys){
  rows+=b.steps[key]||0
  const d=b.detail[key]
  if(!d)continue
  capacity[key].forEach((size,i)=>{
   placed+=d.hand[i]
   if(d.fill[i])filled+=size-d.hand[i]
  })
 }
 return {rows,placed,filled}
}
// Only these four keys are touched. If quota runs out during the writes,
// undo completed writes in reverse order. Write shrinking values first.
export function storeFile(patch,storage){
 const wrote=[]
 try{
  const store=storage||localStorage
  const entries=['bench','journal','lake','settings'].filter(k=>Object.hasOwn(patch,k)).map(k=>{
   const key=prefix+k
   const before=store.getItem(key)
   const after=patch[k]===null?null:JSON.stringify(patch[k])
   return {key,before,after,gain:(after||'').length-(before||'').length}
  }).sort((a,b)=>a.gain-b.gain)
  for(const e of entries){
   if(e.after===e.before)continue
   if(e.after===null)store.removeItem(e.key)
   else store.setItem(e.key,e.after)
   wrote.push(e)
  }
  return true
 }catch{
  for(const e of wrote.reverse())try{
   const store=storage||localStorage
   if(e.before===null)store.removeItem(e.key)
   else store.setItem(e.key,e.before)
  }catch{}
  return false
 }
}
