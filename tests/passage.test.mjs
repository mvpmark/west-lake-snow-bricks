import test from 'node:test'
import assert from 'node:assert/strict'
import { Passage, route, heading, valid, time, preEnd, canHush, lines, clip } from '../game/passage.js'
import { resting, turn, replay, imagine, modes, signals } from '../game/heart.js'

function until(g,dt){
 while (dt>.00001){const t=Math.min(dt,1.67);g.update(t);dt-=t}
}
function proceed(g){
 if(g.timed)g.advance()
 else{
  const w=g.w,act=g.current
  assert.ok(act,w.scene)
  g.down(true);until(g,act.duration+2.41)
 }
}
function permute(s){return !s.length?[[]]:s.flatMap(i=>permute(s.filter(x=>x!==i)).map(a=>[i,...a]))}
function story(order=[0,1,2,3],pause=false){
 const g=new Passage()
 let n=0,bookmarks=0
 while(g.stage!=='mirror'&&n++<60){
  const s=g.stage, w=g.w
  if(s==='look'){
   assert.ok(g.choose(order[w.order.length]))
   g.drift=w.order.length%2===0?.81:-.75
  }
  if(pause&&canHush.includes(s)){
   g.hush();assert.equal(w.mind.mode,'blank')
   assert.ok(valid(g.snapshot()))
   g.update(.27);g.hush()
   g.down();g.update(.4)
   const resume=new Passage(g.snapshot())
   assert.equal(resume.stage,s)
   assert.ok(valid(resume.snapshot()))
   g.up(false)
   bookmarks++
  }
  assert.equal(valid(g.snapshot()),true,s)
  proceed(g)
 }
 assert.equal(g.stage,'mirror')
 assert.equal(g.w.everUnveiled,true)
 assert.equal(g.w.cups,3)
 assert.deepEqual(g.w.order,order)
 assert.deepEqual(replay(g.w.events),resting)
 if(pause)assert.equal(bookmarks,12)
 return g
}

test('all 24 permutations and interruptions of the four looks reach the same encounter',()=>{
 const seen=new Set()
 for (const p of permute([0,1,2,3])){
  const g=story(p,true)
  seen.add([.2,.35,.5,.65].map(t=>route(t,g.w.order,g.w.lean)[0].toFixed(2)).join('-'))
 }
 assert.equal(seen.size,24)
})
test('the ferry never gets stuck and the final quotation cannot be skipped',()=>{
 const g=new Passage()
 let words='',dt=0
 while(g.stage!=='mirror'&&dt<205){
  if(g.current&&!g.held)g.down(true)
  if(g.stage==='boatman'){words+=lines(g)[0];assert.equal(g.skip(),false)}
  if(g.stage==='unveil'){assert.match(words,/更有痴似相公者/);assert.equal(g.skip(),false)}
  g.update(.129);dt+=.129
  assert.ok(valid(g.snapshot()))
 }
 assert.equal(g.stage,'mirror')
 assert.ok(dt<180)
})
test('a held response can do work, quietly continue or crowd out something new',()=>{
 const g=new Passage();g.advance()
 g.down();g.update(1)
 const e=g.w.events.at(-1)
 assert.equal(e.effect,'do')
 assert.equal(imagine(e,{call:'paddle'}).to.mode,'tied')
 assert.equal(imagine(e,{call:''}).effect,'stay')
 assert.equal(imagine(e,{op:'release'}).to.mode,'open')
 const saved=g.w.flame
 g.update(1.43);assert.equal(g.w.mind.mode,'attend')
 g.update(1.49);assert.equal(g.w.mind.mode,'tied')
 assert.equal(g.w.events.at(-1).effect,'screen')
 g.up()
 assert.equal(g.stage,'cast')
 assert.equal(g.w.mind.mode,'open')
 assert.ok(g.w.flame>=saved)
 assert.deepEqual(replay(g.w.events),resting)
})
test('the world is allowed to remember warmth while a hand lets go',()=>{
 const g=story()
 g.to('share');g.place(2);g.down(true);until(g,2.96)
 assert.ok(g.w.temperature[1]>.2)
 const after=g.w.temperature[1]
 assert.equal(g.w.stove,1)
 g.place(0);g.down(false);g.update(.56);g.up(false)
 assert.ok(g.w.stove<1&&g.w.stove>0)
 assert.ok(g.w.temperature[1]>=after)
 assert.ok(valid(g.snapshot()))
 g.place(1);g.down(true);until(g,3)
 assert.ok(Math.abs(g.w.stove-.52)<.0001)
 assert.ok(g.w.temperature[0]>.65)
 assert.deepEqual(g.w.offered,[2,1])
 assert.equal(g.w.mind.mode,'open')
})
test('an untimed pause and hiding an available cue have different effects',()=>{
 assert.equal(turn(resting,{op:'hush'}).next.mode,'open')
 assert.equal(turn(resting,{op:'hush',call:'invite'}).next.mode,'blank')
 for(const mode of modes){
  const from={mode,hand:['attend','tied'].includes(mode)?'coals':''}
  for(const op of signals)for(const call of ['coals','paddle',''])for(const done of [true,false]){
   const x=turn(from,{op,call,done})
   assert.ok(modes.includes(x.next.mode))
   assert.deepEqual(turn(x.next,{op:'return'}).next,resting)
  }
 }
})
test('a missed or interrupted garden detail never blocks passage',()=>{
 const g=new Passage()
 while (g.stage!=='path')proceed(g)
 for(const t of [.24,.737,.899]){
  g.down();until(g,(t-g.w.trail)*18.4)
  assert.ok(g.spot>=0)
  g.inspect(g.spot)
  assert.ok(valid(g.snapshot()))
  until(g,3.4)
  assert.equal(g.w.spot,null)
 }
 assert.deepEqual(g.w.secrets,[0,1,2])
 g.down(true)
 until(g,3);assert.equal(g.stage,'greet')
})
test('the mapped dock is tangent to the skiff and there is no discontinuity at a chosen branch',()=>{
 for(const order of permute([0,1,2,3])){
  const tune=[1,-1,-1,1]
  for(let i=0;i<4;i++){
   const t=.077+i*.167
   assert.deepEqual(route(t,order.slice(0,i),tune),route(t,order,tune))
  }
  assert.deepEqual(route(1,order,tune),[12.45,-53.993,0])
  assert.ok(Math.abs(heading(1,order,tune))<.005)
 }
})
test('a corrupt bookmark cannot fabricate a completed encounter',()=>{
 const g=story(),w=g.snapshot()
 for(const bad of [null,{}, {...w,scene:'garden'}, {...w,sight:'at'}, {...w,events:[]},{...w,cups:0},{...w,everUnveiled:false}, {...w,trail:NaN},{...w,mind:{mode:'tied'}},{...w,order:[3,3,1,2]},{...w,cups:4}])assert.equal(valid(bad),false)
 w.events[3].effect='bogus'
 assert.equal(valid(w),false)
})
test('no chart language in the narration while the characters are in the story',()=>{
 const g=new Passage()
 for(const scene of preEnd)for(const t of [0,.6,4.7,9.2,34]){
  g.w.scene=scene;g.w.t=t
  assert.doesNotMatch(lines(g).join(''),/状态|无住|应缘|生心|无所住|机器/)
 }
})

test('a quiet interval stays quiet even on release and save',()=>{
 const g=new Passage()
 g.skip();g.down();until(g,1.91)
 assert.equal(g.signal,'paddle')
 assert.equal(g.present,'')
 const peek=g.snapshot().events.at(-1)
 assert.equal(peek.input.call,'')
 g.up(false)
 assert.equal(g.w.events.at(-1).input.call,'')
 assert.equal(g.w.events.at(-1).effect,'carry')
 const h=new Passage()
 h.skip();h.down();until(h,3.6)
 assert.equal(h.present,'paddle')
 assert.equal(h.w.mind.mode,'tied')
 h.up(false)
 assert.equal(h.w.events.at(-1).input.call,'paddle')
 assert.equal(h.w.events.at(-1).effect,'carry')
 assert.equal(g.w.flame,h.w.flame)
})
test('an automatic tap never invents an attached response on player behalf',()=>{
 const g=new Passage()
 while(g.stage!=='path')proceed(g)
 g.down(true);until(g,4.51);g.inspect(0);until(g,3.41)
 assert.equal(g.w.events.filter(e=>e.to.mode==='tied').length,0)
 assert.deepEqual(g.w.secrets,[0])
 g.down();g.update(1.28);g.up(false)
 assert.doesNotMatch(g.note?.text||'',/松得早/)
})

test('the position of the stove can change the consequence of a pause without a timer',()=>{
 const g=story()
 g.to('share')
 g.hush()
 assert.equal(g.w.mind.mode,'blank')
 g.hush()
 assert.ok(g.down(false,true))
 g.slide(.025)
 until(g,2.3)
 assert.equal(g.present,'shiver')
 assert.equal(g.w.mind.mode,'tied')
 const old=g.w.temperature[0]
 g.slide(.55);until(g,.17)
 assert.equal(g.w.mind.mode,'attend')
 assert.equal(g.w.events.at(-1).effect,'stay')
 g.up(false)
 assert.equal(g.w.place,1)
 assert.equal(g.w.stove,.55)
 assert.equal(g.w.offered.at(-1),1)
 assert.ok(g.w.temperature[0]>=old)
 until(g,10)
 assert.ok(g.w.temperature.every(x=>x>=.813))
 g.hush()
 assert.equal(g.w.mind.mode,'open')
 assert.equal(g.w.events.at(-1).effect,'rest')
 assert.equal(g.w.quiet,true)
 assert.ok(valid(g.snapshot()))
 g.hush(false)
 const x=new Passage(g.snapshot())
 x.place(2);x.down();until(x,6)
 assert.equal(x.w.mind.mode,'attend')
 assert.ok(valid(x.snapshot()))
 x.up(false);x.to('mirror')
 assert.deepEqual(replay(x.w.events),resting)
})

test('a short physical press spanning a single late frame remains a tap',()=>{
 const g=new Passage()
 g.skip()
 g.down();g.update(.321);g.up(true,true,true)
 assert.ok(g.g.latch)
 g.update(1.95)
 assert.equal(g.stage,'cast')
 const interrupted=new Passage()
 interrupted.skip();interrupted.down();interrupted.update(.321);interrupted.up(false,false,true)
 assert.equal(interrupted.stage,'fire')
 assert.equal(interrupted.held,false)
})
