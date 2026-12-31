import test from 'node:test'
import assert from 'node:assert/strict'
import {dialogue,arrival} from '../game/dialogue.js'
import {Passage,valid,lines} from '../game/passage.js'
import {Soundstage} from '../game/ambience.js'
import {readFileSync} from 'node:fs'
import {gunzipSync} from 'node:zlib'

test('skipping early does not lose the welcome or make it play twice',()=>{
 const s=new Soundstage({}, {voices:true})
 const calls=[]
 s.start=(key,v,t)=>{calls.push([key,t]);return {src:true}}
 for(const when of [.15,arrival+.723,8.96]){
  calls.length=0;s.reset()
  const g=new Passage()
  g.to('greet')
  for(let t=0;t<when;t++)g.update(when-t>1?1:when-t)
  s.speech(g.w)
  const vocal=dialogue(g.w)
  const allowed=when>arrival&&when<arrival+2.93
  assert.equal(Boolean(vocal),allowed)
  assert.ok(g.skip())
  assert.equal(g.stage,'join')
  assert.match(lines(g)[0],/湖中焉得/)
  g.update(.095)
  s.speech(g.w)
  const snapshot=g.snapshot()
  assert.ok(valid(snapshot))
  assert.equal(calls.length,when<8.83?1:0)
  if(allowed)assert.ok(Math.abs(dialogue(g.w).sec-vocal.sec-.095)<.001)
  assert.deepEqual(dialogue(g.w),dialogue(new Passage(snapshot).w))
 }
})
test('ferryman starts with the line and enunciates on both sides of the silence',()=>{
 const g=new Passage()
 g.to('boatman')
 let maxA=0,maxB=0
 for(let i=0;i<288;i++){
  g.update(1/24)
  const word=dialogue(g.w)
  if(g.w.t<3.25||g.w.t>10.06)assert.equal(word,null)
  else if(word){
   assert.equal(word.key,'duzhou')
   assert.ok(word.amplitude>=0&&word.amplitude<=1)
   if(g.w.t<6)maxA=Math.max(maxA,word.amplitude)
   if(g.w.t>6.99)maxB=Math.max(maxB,word.amplitude)
   if(g.w.t>6.02&&g.w.t<6.54)assert.equal(word.amplitude,0)
  }
  assert.equal(g.skip(),false)
 }
 assert.ok(maxA>.79&&maxB>.61)
 assert.match(lines(g)[0],/更有痴似相公者/)
})
test('the two speaking meshes reach the export and the shared actor buffer',()=>{
 const pack=gunzipSync(readFileSync('static/huxin.snow'))
 const info=JSON.parse(pack.subarray(8,8+pack.readUInt32LE(4)))
 for(const role of ['guest','ferryman']){
  const mesh=info.objects.find(q=>q[5]===role+'.face')
  assert.ok(mesh)
  assert.equal(info.structures[mesh[0]].key,'Face | '+role)
 }
})

test('switching to subtitles while paused discards speech and preserves every other sound',()=>{
 for(const [scene,t,key,caption]of [
  ['greet',6.44,'jinling',/湖中焉得/],
  ['boatman',3.59,'duzhou',/相公痴/],
  ['boatman',7.22,'duzhou',/更有痴似相公者/]
 ]){
  const g=new Passage()
  g.to(scene)
  for(let i=0;i<8;i++)g.update(t/8)
  const expected=dialogue(g.w)
  const s=new Soundstage({},{voices:false,muted:false,volume:.72})
  const calls=[]
  s.start=(name,v,sec)=>{
   calls.push({name,sec})
   return {src:{stop(){calls.push('stop')}},gain:{disconnect(){calls.push('disconnect')}}}
  }
  const mix={};s.score=mix
  const mark=g.snapshot()
  assert.equal(s.speech(g.w),false)
  assert.equal(calls.length,0)
  s.prefs.voices=true
  s.level()
  assert.equal(s.speech(g.w),true)
  assert.equal(s.speech(g.w),true)
  assert.deepEqual(calls,[{name:key,sec:expected.sec}])
  s.freeze(true)
  s.prefs.voices=false
  s.level()
  assert.deepEqual(calls.slice(1),['disconnect','stop'])
  assert.equal(s.spoken,null)
  s.freeze(false)
  assert.equal(s.speech(g.w),false)
  assert.equal(s.score,mix)
  assert.match(lines(g)[0],caption)
  assert.deepEqual(g.snapshot(),mark)
  g.update(.224)
  s.prefs.voices=true
  s.level()
  assert.equal(s.speech(g.w),true)
  assert.ok(Math.abs(calls.at(-1).sec-expected.sec-.224)<.0001)
 }
})
test('the two takes have distinct pauses, and the new caption appears with 更',()=>{
 const g=new Passage()
 g.to('greet')
 for(let i=0;i<7;i++)g.update((arrival+.741)/7)
 assert.match(lines(g)[0],/更有此人/)
 assert.ok(dialogue(g.w).amplitude<.1)
 g.to('boatman')
 for(let i=0;i<7;i++)g.update(6.685/7)
 assert.doesNotMatch(lines(g)[0],/更/)
 assert.equal(dialogue(g.w).amplitude,0)
 g.update(.13)
 assert.match(lines(g)[0],/更有痴似相公者/)
})
