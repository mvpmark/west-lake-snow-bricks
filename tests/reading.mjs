// Mix the two actual acoustic environments into a short listening proof.
import {run} from './harness.mjs'
import {writeFileSync} from 'node:fs'
import assert from 'node:assert/strict'
import {Passage} from '../game/passage.js'
import tracks from '../game/dialogue.json' with {type:'json'}
await run(async page=>{
 await page.evaluate(async()=>{
  const n=window.__snow
  n.freezeFrame=true
  await n.music.unlock()
  await n.music.ready
 })
 for(const key of ['jinling','duzhou']){
  const g=new Passage()
  g.to(key==='duzhou'?'boatman':'greet')
  const lead=tracks[key][0]
  for(let s=0;s<lead;s++)g.update(Math.min(lead-s,1))
  g.update(.00001)
  for(const voices of [true,false]){
   const result=await page.evaluate(async ({w,key,voices})=>{
    const sound=window.__snow.music
    const ac=new OfflineAudioContext(2,Math.round(44100*(sound.buffers[key].duration+.61)),44100)
    const t=new sound.constructor({}, {voices,muted:false,volume:.64})
    t.ac=ac;t.buffers=sound.buffers;t.out=ac.createGain()
    const safe=ac.createDynamicsCompressor()
    safe.threshold.value=-5;safe.knee.value=5;safe.ratio.value=8
    t.out.connect(safe).connect(ac.destination)
    for(const name of ['iceair','ember'])t.channels[name]=t.start(name,0,0,0,1,0,true).gain
    if(key==='jinling')t.score=t.start('firstsnow',.39,31)
    else w.flame=1
    // The two loops started before this shot. Let the audio clock pass
    // their initial ramps before applying the first in-scene mix targets.
    const at=ac.suspend(.077),render=ac.startRendering()
    await at
    t.tick({w},null)
    const source=t.spoken
    t.tick({w},null)
    const count=t.active.size
    await ac.resume()
    const out=await render
    const l=out.getChannelData(0),r=out.getChannelData(1)
    const x=new Int16Array(l.length*2)
    let peak=0,power=0
    for(let j=0;j<l.length;j++){
     x[2*j]=Math.round(l[j]*32767)
     x[2*j+1]=Math.round(r[j]*32767)
     peak=Math.max(peak,Math.abs(l[j]),Math.abs(r[j]))
     power+=.5*(l[j]**2+r[j]**2)
    }
    const bytes=new Uint8Array(x.buffer)
    let data=''
    for(let i=0;i<bytes.length;i+=12288)data+=btoa(String.fromCharCode(...bytes.slice(i,i+12288)))
    const volume=10*Math.log10(power/l.length)
    return {data,peak,volume,count,voices,ok:source===t.spoken&&(voices?source?.key===key:!source)}
   },{w:g.w,key,voices})
   const {data,...metrics}=result
   console.log(key,metrics)
   assert.ok(result.ok)
   assert.ok(result.peak<.96&&result.volume<-12&&result.volume>(voices?-34:-53))
   writeFileSync('work/'+key+(voices?'':'-bed')+'.pcm',Buffer.from(data,'base64'))
  }
 }
})
