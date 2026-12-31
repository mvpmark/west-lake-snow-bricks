// Apply the same Web Audio spatial routing as the game and compare both
// output channels while the camera turns in place beside a single chime.
import {run} from './harness.mjs'
import assert from 'node:assert/strict'
await run(async page=>{
 const {clips,measures}=await page.evaluate(async()=>{
  const n=window.__snow
  n.freezeFrame=true
  const sound=n.music
  await sound.unlock()
  await sound.ready
  const clips=Object.entries(sound.buffers).map(([k,b])=>[k,b.duration,b.numberOfChannels])
  const measures=[]
  for(const yaw of [0,Math.PI,Math.PI/2]){
   const ac=new OfflineAudioContext(2,44100*5,44100)
   const t=new sound.constructor({},n.prefs)
   t.ac=ac;t.buffers=sound.buffers;t.out=ac.destination
   t.channels={ember:ac.createGain(),iceair:ac.createGain()}
   t.touring=true;t.nextChime=-1;t.nextWater=t.nextTune=50
   t.scenery({foot:{x:5.22,y:-6.06,yaw}},0)
   const source=[...t.active][0].src
   const buffer=await ac.startRendering()
   const lr=[0,1].map(c=>{
    const a=buffer.getChannelData(c)
    return Math.sqrt(a.reduce((p,x)=>p+x*x,0)/a.length)
   })
   measures.push({lr,loop:source.loop})
  }
  return {clips,measures}
 })
 console.log(clips,measures)
 assert.equal(clips.length,12)
 assert.ok(measures.every(v=>!v.loop))
 const [[l1,r1],[l2,r2],[l3,r3]]=measures.map(v=>v.lr)
 assert.ok(r1>.00009&&r1>2*l1)
 assert.ok(l2>.00009&&l2>2*r2)
 assert.ok(Math.abs(l3-r3)<1e-6&&l3>.00009)
 console.log('Twelve takes decoded, directional chime verified')
})
