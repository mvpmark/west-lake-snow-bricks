// Gemini TTS voices and original Sound takes. Real-world pauses are part of the score.
import {dialogue} from './dialogue.js'
export const from64=s=>{
 const t=atob(s)
 const out=new Uint8Array(t.length)
 for(let i=0;i<t.length;i++)out[i]=t.charCodeAt(i)
 return out
}
export class Soundstage{
 constructor(takes,prefs) {
  this.input=takes;this.prefs=prefs;this.buffers={};this.channels={};this.active=new Set()
  this.lastStroke=-8;this.nextMusic=6.9;this.score=null;this.endCue=null
  this.frozen=false
 }
 async unlock(){
  try{
   if(this.ac){
    if(this.ac.state==='suspended'&&!this.frozen)await this.ac.resume()
    return this.ready
   }
   const A=window.AudioContext||window.webkitAudioContext
   if(!A)return
   const ac=this.ac=new A({latencyHint:'interactive'})
   this.out=ac.createGain()
   this.out.gain.value=this.prefs.muted?0:this.prefs.volume
   const safe=ac.createDynamicsCompressor()
   safe.threshold.value=-5;safe.knee.value=5;safe.ratio.value=8
   this.out.connect(safe).connect(ac.destination)
   if(ac.state==='suspended')ac.resume().catch(()=>{})
   this.ready=Promise.allSettled(Object.keys(this.input).map(async name=>{
    const data=from64(this.input[name])
    this.buffers[name]=await ac.decodeAudioData(data.buffer)
   })).then(()=>{
    for(const id of ['iceair','ember']){
     const sound=this.start(id,0,0,0,1,0,true)
     if(sound)this.channels[id]=sound.gain
    }
   })
   await this.ready
  } catch(e){this.failure=e.message}
 }
 // A two-stage mechanical impact. The first ridge scrapes, the second seats.
 // No sustained oscillator, audio download or additional voice is needed.
 snap(large=false){
  const ac=this.ac
  if(!ac||this.prefs.muted)return
  const k=large?1:0
  this.clicks??=[]
  if(!this.clicks[k]){
   const hz=ac.sampleRate,buffer=ac.createBuffer(1,Math.ceil(hz*.116),hz)
   const out=buffer.getChannelData(0)
   let seed=14973,fast=0,slow=0
   for(let i=0;i<out.length;i++){
    seed=(Math.imul(seed,1664525)+1013904223)>>>0
    const t=i/hz,dt=t-(large?.026:.016)
    const n=seed/2147483648-1
    fast+=(n-fast)*.69;slow+=(fast-slow)*.23
    const amp=.286*Math.exp(-t*522)+(dt<0?0:.621*Math.exp(-dt*219))
    out[i]=(fast-slow)*amp+(dt<0?0:.091*Math.sin(dt*(large?6272:8965))*Math.exp(-dt*130))
   }
   this.clicks[k]=buffer
  }
  const node=ac.createBufferSource()
  node.buffer=this.clicks[k];node.playbackRate.value=.946+Math.random()*.114
  node.connect(this.out);node.start()
 }
 level(){
  if(this.spoken&&!this.prefs.voices){
   // Settings pause the AudioContext. Discard a pending syllable before
   // unpausing, even if the reader switches the voice back on immediately.
   if(this.frozen){
    this.spoken.gain.disconnect()
    this.spoken.src.stop()
   }else this.fade(this.spoken,.014)
   this.spoken=null
  }
  if(this.ac)this.out.gain.setTargetAtTime(this.prefs.muted?0:this.prefs.volume,this.ac.currentTime,.061)
 }
 freeze(yes){
  this.frozen=yes
  if(!this.ac)return
  if(yes)this.ac.suspend().catch(()=>{})
  else this.ac.resume().catch(()=>{})
 }
 start(key,volume,from=0,len=0,pitch=1,pan=0,loop=false){
  const ac=this.ac,b=this.buffers[key]
  if(!ac||!b||from>b.duration-.015)return
  const now=ac.currentTime
  const src=ac.createBufferSource(),gain=ac.createGain()
  src.buffer=b;src.playbackRate.value=pitch;src.loop=loop
  const up=len?Math.min(.066,len*.064):.034
  gain.gain.setValueAtTime(0,now)
  gain.gain.linearRampToValueAtTime(volume,now+up)
  if(len){
   const stop=Math.min(len,b.duration-from)/pitch
   gain.gain.setValueAtTime(volume,now+Math.max(up,stop-.21))
   gain.gain.linearRampToValueAtTime(0,now+stop)
  }
  if(pan&&ac.createStereoPanner){
   const p=ac.createStereoPanner();p.pan.value=pan
   src.connect(gain).connect(p).connect(this.out)
  }else src.connect(gain).connect(this.out)
  if(len)src.start(now,from,len)
  else src.start(now,from)
  const ref={src,gain,loop}
  if(!loop)this.active.add(ref)
  src.onended=()=>{this.active.delete(ref);src.disconnect();gain.disconnect()}
  return ref
 }
 fade(sound,duration=.62){
  if(!sound||!this.ac)return
  const now=this.ac.currentTime
  try{
   sound.gain.gain.cancelScheduledValues(now)
   sound.gain.gain.setTargetAtTime(0,now,duration*.22)
   sound.src.stop(now+duration)
  }catch{}
 }
 reset(){
  for(const ref of this.active)this.fade(ref,.38)
  if(this.ac)for(const c of Object.values(this.channels))c.gain.setTargetAtTime(0,this.ac.currentTime,.16)
  this.score=null;this.endCue=null;this.chime=null;this.stream=null;this.nextMusic=6.91;this.lastStroke=-8;this.started=false;this.touring=false;this.spoken=null
 }
 cue(kind,v,g){
  if(!this.ac)return
  if(kind==='scene'){
   if(v==='unveil'){
    this.fade(this.score,.68);this.score=null;this.chime=null;this.endCue=null
    this.start('paddle',.286,3.325,2.069,.875,.32)
   }
   if(v==='part'){this.fade(this.score,2.23);this.score=null}
   if(v!=='refill'&&this.stream){this.fade(this.stream,.29);this.stream=null}
   if(v==='join')this.start('bai',.313,7.832,1.98,.93,-.32)
   if(v==='ask')this.start('bai',.243,.975,1.48,1.04)
   if(v==='mirror')this.nextMusic=g.w.clock+12
  }
  if(kind==='edge'&&v.effect==='screen'&&v.from.mode!=='tied'){
   const call=v.input.call
   if(['paddle','shore','home','wake'].includes(call))this.start('paddle',.431,3.11,2.14,.96,.52)
   else if(['wind','step'].includes(call))this.start('iceair',.39,3.518,2.94,.926,-.58)
   else if(call==='voices')this.start('eaves',.197,.06,3.87,.932,.416)
   else if(['breath','fingers','shiver'].includes(call))this.start('ember',.467,1.417,1.956,.926,.38)
   else this.start('bai',.374,7.87,1.659,1.026,-.552)
  }
  if(kind==='ready'&&v.startsWith('cup'))this.start('bai',.25,7.82,2.063,.867)
  if(kind==='down'&&v.startsWith('cup'))this.start('bai',.547,.972,1.827,1.013)
  if(kind==='up'&&['pour','ask'].includes(v))this.start('pour',.284,0,1.355,1.02)
  if(kind==='foot'&&v%2===0){
   const times=[.283,1.455,2.846,4.346]
   this.start('foot',.353,times[(v/2)%4],.831,1-.072*Math.sin(v*7.06),v%4?.129:-.129)
  }
  if(kind==='down'&&v==='echo')this.start('eaves',.287,.145,6.66,1.113,.57)
  if(kind==='warm')this.start('ember',.41,.83,3.21,.776,.18)
 }
 reveal(offset){
  // The first seven seconds are just oar and wind. The existing low attack
  // opens the cloud over the actual satellite. A lowered take of the same
  // eaves bell rings when the single remaining stud expands into the verse.
  if(!this.endCue&&offset>=7.216&&offset<24.95){
   this.fade(this.score,1.12);this.score=null
   this.endCue=this.start('unfold',.826,offset-7.216)
  }
  if(!this.chime&&offset>=23.692&&offset<30.82){
   this.chime=this.start('eaves',.433,.199+(offset-23.692)*.624,0,.624,-.047)
  }
 }
 // Tour time is separate. The ink journal stays exactly where the reader
 // left it. The bell's bearing is computed from the walking camera's right.
 scenery(tour,c){
  const p=tour.foot,skiff=tour.sail
  if(!this.touring){
   this.touring=true
   this.nextChime=c+4.9
   this.nextWater=c+3.7
   this.nextTune=c+(this.score&&this.active.has(this.score)?71:9.4)
  }
  const fire=skiff? .416:p?Math.max(0,1-Math.hypot(p.x,p.y)/14):tour.index===3?1:tour.index===4?.43:0
  const water=skiff? .251+.736*skiff.pull:p?Math.max(0,1-Math.hypot(p.x-12.48,p.y+48.61)/23):tour.index===4?.8:.061
  const bell=skiff?Math.max(0,1-Math.hypot(skiff.x,skiff.y)/141):p?Math.max(0,1-Math.hypot(Math.abs(p.x)-7.4,Math.abs(p.y)-6.06)/12):tour.index===2?1:tour.index===1?.48:0
  const side=(x,y)=>p?Math.sin(Math.atan2(x-p.x,y-p.y)-p.yaw):.32
  if(c>this.nextChime&&bell>.31){
   this.nextChime=c+15+3*Math.sin(c)
   this.start('eaves',.231*bell,.145,6.66,.94+.021*Math.cos(c),
    .72*(p?side(Math.sign(p.x)*7.4,Math.sign(p.y)*6.06):.46))
  }
  if(skiff&&skiff.pull>.2&&(!this.wet||c-this.wet>3.11)){
   this.wet=c
   this.start('paddle',.411*water,[.13,3.025,6.195][Math.floor(c/3)%3],2.79,.966+.023*Math.cos(c),.483*Math.cos(skiff.look))
  }else if(!skiff&&c>this.nextWater&&water>.31){
   this.nextWater=c+9.8+3*Math.sin(c)
   this.start('paddle',.314*water,3.025,2.884,.791,.59*side(12.46,-53.81))
  }
  if(c>this.nextTune){
   this.fade(this.score,.61)
   this.score=this.start('firstsnow',.391)
   this.nextTune=c+83
  }
  this.channels.iceair.gain.setTargetAtTime(.487-.276*fire,c,.584)
  this.channels.ember.gain.setTargetAtTime(.014+.43*fire,c,.362)
 }
 speech(w){
  const d=dialogue(w)
  if(!this.prefs.voices||!d)return false
  if(!this.spoken||this.spoken.key!==d.key){
   const v=this.start(d.key,d.key==='duzhou'?1.172:1.031,d.sec,0,1,d.key==='jinling'?-.173:.057)
   if(v)this.spoken={...v,key:d.key}
  }
  return !!this.spoken
 }
 tick(g,tour){
  if(this.frozen||!this.ac||!this.channels.iceair)return
  if(tour){this.scenery(tour,this.ac.currentTime);return}
  const w=g.w,s=w.scene,t=w.clock
  if(this.touring){
   this.touring=false
   this.fade(this.score,2.3);this.score=null;this.nextMusic=t+15
  }
  if(s==='refill'&&w.t>.545&&w.t<2.484&&!this.stream)this.stream=this.start('flow',.213,(w.t-.545)*1.016,2.039,1.016,-.126)
  if(!this.started){
   this.started=true
   if(t>6.91)this.nextMusic=t+.614
  }
  const speaking=this.speech(w)
  const dark=s==='unveil'||s==='mirror'
  const atCup=['greet','join','sip','refill','ask','answer','go'].includes(s)
  const a=(speaking?.481:1)*(s==='night'?Math.min(1,.04+w.t*.11):1)*(w.quiet?.3:1)
  const c=this.ac.currentTime
  const wind=s==='unveil'?.027+.453*(1-Math.min(1,w.t/8.5)):.088
  this.channels.iceair.gain.setTargetAtTime(a*(atCup?.141:dark?wind:.513),c,.537)
  const fire=atCup?.417:['fire','share','boatman'].includes(s)?.611*w.flame:['glide','cast','look'].includes(s)?.218:.063
  this.channels.ember.gain.setTargetAtTime(fire*a,c,.256)
  if(s==='unveil')this.reveal(w.t)
  const paddle=['glide','cast','land','part','boatman'].includes(s)
  if(paddle&&(s!=='land'||w.t<11.93)&&(s!=='part'||w.t>7.42)&&t-this.lastStroke>3.126){
   this.lastStroke=t
   this.start('paddle',speaking?.141:.413,[0,3.025,6.195][Math.floor(t/3)%3],2.884,.948+.052*Math.cos(t),.441)
  }
  if(!dark&&s!=='part'&&s!=='boatman'&&t>this.nextMusic){
   this.fade(this.score,.53)
   this.score=this.start('firstsnow',atCup?.412:.541)
   this.nextMusic=t+74.4
  }
  if(this.score&&this.active.has(this.score)){
   this.score.gain.gain.setTargetAtTime(w.quiet?.073:speaking?.132:atCup?.39:.541,c,speaking?.143:.679)
  }
 }
}
