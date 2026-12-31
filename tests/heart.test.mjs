// The narrative is continuous. Its relation-to-action controller is finite.
// Enumerate action names from the real data, then check its complete truth table.
import test from 'node:test'
import assert from 'node:assert/strict'
import {resting,signals,turn,observe,imagine,same,replay,modes,effectText} from '../game/heart.js'
import {sights,secretSpots,tokens,acts} from '../game/passage.js'

const heldBy=[
 acts.fire.call,...sights.map(s=>s.id),acts.path.call,...secretSpots.map(s=>s.id),acts.join.call,
 'cup1','cup2','cup3',acts.ask.call,acts.go.call,'near','both','far','handle'
]
const situations=['',...Object.keys(tokens)]
const states=[resting,{mode:'blank',hand:''},...heldBy.flatMap(hand=>[{mode:'attend',hand},{mode:'tied',hand}])]
const held=mode=>mode==='attend'||mode==='tied'

test('every combination of act, call and completion produces a legal edge and effect',()=>{
 let checked=0
 const visited=new Set()
 for(const subject of heldBy)assert.ok(situations.includes(subject))
 for(const q of states){
  Object.freeze(q)
  for(const op of signals)for(const call of situations)for(const done of [false,true]){
   const input=Object.freeze({op,call,done})
   const {next,effect}=turn(q,input)
   assert.ok(modes.includes(next.mode))
   assert.ok(Object.hasOwn(effectText,effect))
   assert.equal(held(next.mode),!!next.hand)
   // There is no cross-scene act of seizing a weather change. Extra
   // input symbols are still total in the pure transition function.
   if(q.hand&&held(next.mode))assert.equal(next.hand,q.hand)
   if(op==='release'&&q.mode!=='blank'){
    assert.ok(same(resting,next))
    assert.equal(effect,q.hand&&done?'carry':'rest')
   }
   if(op==='return')assert.ok(same(resting,next))
   if(op==='hold'&&q.hand){
    assert.equal(next.mode,call&&call!==q.hand?'tied':'attend')
    assert.equal(effect,call&&call!==q.hand?'screen':call&&!done?'do':'stay')
   }
   if(op==='hush')assert.equal(next.mode,call?'blank':'open')
   visited.add(effect);checked++
  }
 }
 console.log(states.length,'reachable configurations ×',signals.length,'operations ×',situations.length,'calls × 2 completion values =',checked)
 assert.deepEqual([...visited].sort(),Object.keys(effectText).sort())
})

test('both returning and continuing are reachable, with no irreversible trapped state',()=>{
 for(const hand of heldBy){
  const other=hand==='coals'?'paddle':'coals'
  const event=(q,op,call,done=false)=>observe(q,{op,call,done},1,'sample')
  const a=event(resting,'take',hand)
  const b=event(a.to,'hold',hand)
  const c=event(b.to,'hold',other,true)
  const d=event(c.to,'hold','',true)
  const e=event(d.to,'release','',true)
  assert.deepEqual([a,b,c,d,e].map(o=>o.effect),['begin','do','screen','stay','carry'])
  assert.deepEqual(replay([a,b,c,d,e]),resting)
  const variant=imagine(c,{call:hand})
  assert.equal(variant.effect,'stay')
  assert.deepEqual(variant.from,b.to)
  assert.equal(c.effect,'screen')
  assert.equal(c.input.call,other)
  const f=event(resting,'hush',hand)
  assert.equal(f.to.mode,'blank')
  assert.deepEqual(replay([f,event(f.to,'return',hand)]),resting)
  assert.equal(replay([a,b,c,e]),false)
 }
})
