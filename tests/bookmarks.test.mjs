import test from 'node:test'
import assert from 'node:assert/strict'
import {prefix,current,readFile,storeFile,tally,capacity} from '../game/bookmarks.js'
import {Passage,canHush} from '../game/passage.js'
import {lastTurn} from './last-turn.mjs'
function exportable(saved){
 const detail={}
 for(const [id,cap] of Object.entries(capacity)){
  detail[id]={level:0,hand:cap.map(n=>Math.floor(n/2)),fill:cap.map(()=>true)}
 }
 return current({saved,unlocked:saved?.everUnveiled,bench:{choice:1,light:false,index:5,track:{boat:12,bell:6},fine:{db:detail}}})
}
const check=w=>{
 const a=exportable(w)
 assert.deepEqual(readFile(JSON.stringify(a)),a)
}
test('a copy can be made while the hands are busy, in silence and after every step of the voyage',()=>{
 check(null)
 const g=new Passage()
 const wait=n=>{while(n>.001){g.update(Math.min(n,.663));n-=.663}}
 for(let i=0;i<48&&g.stage!=='mirror';i++){
  check(g.snapshot())
  if(canHush.includes(g.stage)){
   g.hush(true);wait(.483);check(g.snapshot());g.hush(false)
  }
  if(g.stage==='look')g.choose([1,3,2,0][g.w.order.length])
  if(g.timed){g.advance();continue}
  g.down(true)
  wait(.387);check(g.snapshot())
  wait(g.current.duration+1.829)
 }
 assert.equal(g.stage,'mirror')
 check(g.snapshot())
 g.to('share')
 g.place(1);g.down(true);wait(1.844)
 check(g.snapshot())
 assert.deepEqual(new Passage(readFile(JSON.stringify(exportable(g.snapshot()))).journal).snapshot(),g.snapshot())
})
test('all six individual records preserve the hand prefix under a reversible fill',()=>{
 const record=exportable(lastTurn()),back=readFile(JSON.stringify(record))
 const n=tally(back.bench)
 assert.ok(n.placed>4100&&n.filled>4100)
 assert.equal(n.placed+n.filled,8411)
 assert.equal(n.rows,18)
 assert.deepEqual(back,record)
})
test('reject incomplete copies, other editions, inconsistent stories and malformed kits before applying',()=>{
 const t=exportable(lastTurn())
 for(const bad of [
  a=>a.edition='westlake.taoan.v2',a=>a.format++,a=>a.enamel=-1,a=>a.extra=1,a=>delete a.bench.steps,
  a=>a.bench.steps.hall=14,a=>a.bench.detail.plum.hand[0]=39,a=>a.bench.detail.guest.level=9,
  a=>a.bench.detail.bell.hand[0]=3,a=>a.bench.detail.hall.fill.pop(),a=>a.lake=false,
  a=>a.journal.lastLook=5,a=>a.journal.events.splice(0,1),a=>a.journal.events[0].scene='foreign',
  a=>a.journal.events[0].input.extra=true,a=>a.journal.events[1].to.hand='unknown',
  a=>a.journal.scene=['night'],a=>a.journal.lastLook='0',a=>delete a.journal.quiet,
  a=>a.journal.events[2].input.done='false',a=>a.journal.events[0].until=Number.MAX_VALUE
 ]){
  const broken=structuredClone(t);bad(broken)
  assert.throws(()=>readFile(JSON.stringify(broken)),String(bad))
 }
 assert.throws(()=>readFile('{"edition":'))
})
test('the four-key commit rolls back earlier writes on quota failure and never addresses an older edition',()=>{
 const a=exportable(lastTurn())
 const old=new Map([[prefix+'journal','ab'],[prefix+'bench','cd'],['westlake.taoan.v2.journal','untouched']])
 const change={settings:{muted:true},bench:a.bench,lake:true,journal:a.journal,foreign:'ignore'}
 for(const cause of [0,1,2,3,4]){
  let count=0
  const store=new Map(old)
  const ok=storeFile(change,{
   getItem:k=>store.get(k)??null,
   setItem(k,v){if(++count===cause)throw Error('Quota');store.set(k,v)},
   removeItem:k=>store.delete(k)
  })
  assert.equal(ok,!cause)
  if(cause)assert.deepEqual(store,old)
  else{
   assert.equal(store.size,5)
   assert.equal(store.get('westlake.taoan.v2.journal'),'untouched')
   assert.deepEqual(JSON.parse(store.get(prefix+'journal')),a.journal)
  }
 }
})
