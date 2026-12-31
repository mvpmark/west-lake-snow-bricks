// Capture the game's existing Sound takes, original effects and optional
// Gemini line. Drive Soundstage with a fixed clock on an offline mixer.
import {run} from './harness.mjs'
import {writeFileSync} from 'node:fs'
import assert from 'node:assert/strict'
import {sampleReturn} from '../game/lastlight.js'
import {time} from '../game/passage.js'
const {DIR='work/film'}=process.env
const sample=sampleReturn()
const rate=48000,count=1332,fps=24,first=time.boatman,second=first+time.unveil
await run(async page=>{
 await page.evaluate(()=>{window.__snow.freezeFrame=true})
 for(const voices of [true,false]){
  const result=await page.evaluate(async({rate,frames,fps,first,second,sample,voices})=>{
   const n=window.__snow
   const original=n.music,opts=n.prefs
   opts.muted=false;opts.voices=voices;opts.volume=.78
   const sound=n.music=new original.constructor(original.input,opts)
   const stop=rate*frames/fps
   const mix=new OfflineAudioContext(2,stop,rate)
   let sec=0
   const recorder=new Proxy(mix,{
    get(target,key){
     if(key==='currentTime')return sec
     if(key==='state')return 'running'
     if(key==='createBufferSource')return function(){
      const b=target.createBufferSource()
      const schedule=b.start.bind(b)
      b.start=(at=sec,...args)=>schedule(at,...args)
      return b
     }
     const value=target[key]
     return typeof value==='function'?value.bind(target):value
    }
   })
   const originalAC=window.AudioContext
   window.AudioContext=class {constructor(){return recorder}}
   let seed=198006
   const originalRandom=Math.random
   Math.random=()=>((seed=Math.imul(seed,1664525)+1013904223)>>>0)/4294967296
   const cues=[]
   try{
    const play=sound.start.bind(sound)
    sound.start=(id,...args)=>{
     const out=play(id,...args)
     if(out)cues.push([id,+sec.toFixed(3),+Number(args[1]||0).toFixed(3)])
     return out
    }
    await sound.unlock()
    if(sound.failure||!sound.channels.iceair)throw Error(sound.failure||'missing ambient')
    const coda=n.ending.coda
    coda.lastT=null
    const h=new coda.hearth.constructor()
    const g={w:sample}
    let prev=''
    const impact=sound.snap.bind(sound)
    sound.snap=(b=false)=>{cues.push([b?'big':'small',+sec.toFixed(3)]);impact(b)}
    for(let i=0;i<frames;i++){
     sec=i/fps
     const scene=sec<first?'boatman':sec<second?'unveil':'mirror'
     g.w.clock=sample.begin+sec
     g.w.scene=scene
     g.w.t=sec-(scene==='boatman'?0:scene==='unveil'?first:second)
     if(scene!==prev){sound.cue('scene',scene,g);prev=scene}
     sound.tick(g)
     if(scene==='unveil')coda.impacts(g.w.t*35.6/(second-first))
     if(scene==='mirror'){
      if(i===1085||i===1200){h.take();sound.snap()}
      if(i===1166)h.drop(false)
      if(i===1204)h.drop(true)
      const old=h.state.mode,held=h.hand
      h.update(i===1085||i===1200?0:1/fps)
      if((held&&!h.hand)||old!==h.state.mode)sound.snap(old==='attend')
     }
    }
    if(!h.quiet)throw Error('incomplete gestures')
    const render=await mix.startRendering()
    const a=render.getChannelData(0),b=render.getChannelData(1)
    const pair=new Float32Array(a.length*2)
    let high=0
    for(let i=0;i<a.length;i++){
     const weight=Math.min(1,i/(rate*.32),(a.length-i)/(rate*.93))
     pair[2*i]=weight*a[i];pair[2*i+1]=weight*b[i]
     high=Math.max(high,Math.abs(pair[2*i]),Math.abs(pair[2*i+1]))
    }
    const bytes=new Uint8Array(pair.buffer),parts=[]
    for(let i=0;i<bytes.length;i+=49152)parts.push(btoa(String.fromCharCode(...bytes.subarray(i,i+49152))))
    return {cues,high,parts}
   }finally{
    n.music=original
    Math.random=originalRandom
    window.AudioContext=originalAC
   }
  },{rate,frames:count,fps,first,second,sample:{...sample,begin:sample.clock},voices})
  const id=voices?'spoken':'quiet'
  const {high,parts,cues}=result
  assert.ok(high>.01&&high<1.03,high)
  assert.equal(cues.filter(x=>x[0]==='duzhou').length,+voices)
  assert.ok(cues.some(x=>x[0]==='eaves'&&Math.abs(x[1]-36.592)<.05))
  assert.ok(cues.some(x=>x[0]==='unfold'&&Math.abs(x[1]-20.116)<.05))
  const audio=Buffer.from(parts.join(''),'base64')
  assert.equal(audio.length,count*rate*2*4/fps)
  writeFileSync(DIR+'/'+id+'.f32',audio)
  writeFileSync(DIR+'/'+id+'.json',JSON.stringify(cues,null,1))
  console.log(id,high,cues.length,'events',audio.length)
 }
})
