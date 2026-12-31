// Story and controls share this simulation. The dialogue never decides a state retroactively.
import { arrival } from './dialogue.js'
import { resting, observe, replay, signals } from './heart.js'
export const clip=(t,a=0,b=1)=>Math.min(b,Math.max(a,t))
export const smooth=t=>{t=clip(t);return t*t*(3-2*t)}
export const ease=(t,a,b)=>smooth((t-a)/(b-a))
export const lerp=(a,b,t)=>a+(b-a)*t
export const mix=(a,b,t)=>a.map((x,i)=>lerp(x,b[i],t))
export const PI=Math.PI, TAU=PI*2
export const wrap=t=>Math.atan2(Math.sin(t),Math.cos(t))
export const arc=(a,b,t)=>a+wrap(b-a)*t
export const poem=[
 '崇祯五年十二月，余住西湖。大雪三日，湖中人鸟声俱绝。',
 '是日更定矣，余拏一小舟，拥毳衣炉火，独往湖心亭看雪。',
 '雾凇沆砀，天与云与山与水，上下一白。湖上影子，惟长堤一痕、湖心亭一点、与余舟一芥、舟中人两三粒而已。',
 '到亭上，有两人铺毡对坐，一童子烧酒，炉正沸。见余大喜曰：“湖中焉得更有此人！”拉余同饮。余强饮三大白而别。问其姓氏，是金陵人，客此。',
 '及下船，舟子喃喃曰：“莫说相公痴，更有痴似相公者。”'
]
export const sights=[
 {id:'line',name:'长堤',word:'痕',clause:'长堤一痕',call:'堤上雾散了',vector:-1.0},
 {id:'point',name:'湖心亭',word:'点',clause:'湖心亭一点',call:'亭前有灯',vector:.51},
 {id:'seed',name:'小舟',word:'芥',clause:'与余舟一芥',call:'水上有一道桨纹',vector:-.42},
 {id:'people',name:'舟中人',word:'粒',clause:'舟中人两三粒而已',call:'舟子也在看雪',vector:1.0}
]
export const seatWords=['一大白','二大白','三大白']
export const route=(t,order=[],lean=[])=>{
 // Horizontal coordinates in metres, aligned with the measured eaves.
 // Each look leaves a small continuous bend in the course of the skiff.
 const q=1-clip(t)
 let x=12.45+399.55*q*q*(1.314-.314*q),y=-53.993-532.007*q*(.693+.307*q)
 for(let i=0;i<order.length;i++){
  const phase=clip((t-.077-i*.167)/.275)
  x+=(sights[order[i]].vector*13+(lean[i]||0)*12)*Math.sin(phase*PI)**2
 }
 return [x,y,0]
}
export function heading(t,order,lean){
 const a=route(t-.0005,order,lean),b=route(t+.0005,order,lean)
 return Math.atan2(a[0]-b[0],b[1]-a[1])
}
export function chartPath(t,order,lean){return Array.from({length:115},(_,k)=>route(t*k/114,order,lean))}

export const time={
 night:11.4, cast:8.3,glide:4.85, land:15.2, greet:9.1, refill:3.1,
 answer:6.5, part:10.9, boatman:12.9, unveil:31.22
}
export const acts={
 fire:{label:'拢火',call:'coals',next:'paddle',hint:'灯亮后，松手启程',duration:1.58},
 path:{label:'踏雪',call:'walk',next:'voices',hint:'松手可停步，拖动可环顾',duration:18.4},
 join:{label:'入席',call:'invite',next:'wine',hint:'两位客人空出了一席',duration:1.16},
 ask:{label:'问姓氏',call:'name',next:'home',hint:'举盏已毕，再问来处',duration:1.04},
 go:{label:'归舟',call:'return',next:'wake',hint:'舟子还在等',duration:1.12},
 share:{label:'移炉',call:'share',next:'breath',hint:'炉子可以停在你想停的地方',duration:1.92}
}
export const names={
 night:'更定',fire:'炉火',cast:'独往',look:'湖上',glide:'行舟',land:'靠岸',path:'寻亭',greet:'相遇',join:'见喜',sip:'三大白',refill:'满上',ask:'问姓',answer:'金陵',go:'临别',part:'下船',boatman:'舟子',unveil:'一湖',mirror:'观照',share:'雪夜续笔',garden:'重游'
}
export const preEnd=['night','fire','cast','look','glide','land','path','greet','join','sip','refill','ask','answer','go','part','boatman']
export const canHush=['fire','look','path','join','sip','ask','go','share']
export const tokens={
 coals:'炭火将熄',paddle:'橹声已起',line:'堤上雾开',point:'亭灯初现',seed:'船尾有波',people:'船上还有人',wind:'风向转了',shore:'石阶近了',walk:'脚下有路',voices:'亭中有人',invite:'客人伸手相邀',wine:'童子斟酒',
 cup1:'首盏在手',cup2:'又斟一盏',cup3:'最后一盏',pour:'客人待续杯',ask:'话到临别',name:'尚未知姓名',home:'该上归舟了',return:'舟子候着',wake:'有人在身后开口',
 near:'身前还放得下火炉',far:'舟子伸手可及',both:'两人之间留有空处',breath:'炭已稳，暖意未消',handle:'提起铜炉',shiver:'舟子搓了搓手',fingers:'指尖传来凉意',winter:'两双手都冷',share:'可以照料炉火',scrape:'弯腰看雪',echo:'风过铃动',verse:'抬头看联',step:'小路仍在'
}
export const secretSpots=[
 {id:'scrape',at:.256,text:'一大，一大，一小。雪把脚步藏了一半。',label:'辨足迹'},
 {id:'echo',at:.779,text:'一点檐声，落进湖心。',label:'听檐铃'},
 {id:'verse',at:.876,text:'如月当空，偶似微云点河汉。\n在人为目，且将秋水剪瞳神。',label:'读柱联'}
]
const latest={v:3}
const initial=()=>({
 ...latest,scene:'night',t:0,clock:0,boat:0,flame:.145,trail:0,
 sight:0,focusAge:0,order:[],lean:[],lastLook:0,cups:0,foot:0,secrets:[],spot:null,
 stove:0,fromStove:0,place:2,temperature:[.43,.03],offered:[],
 mind:resting,events:[],quiet:false,everUnveiled:false
})
const positions=[0,.52,1]
const shelters=['near','both','far']
export const warmEnough=w=>w.temperature.every(x=>x>=.813)
export function need(w){
 const [a,b]=w.temperature.map(x=>x<.813)
 return a&&b?'winter':a?'fingers':b?'shiver':''
}
// The hand can rest anywhere along the thwart. The three named positions
// are convenient stops for the tap and keyboard controls.
export const seatAt=pos=>pos<.261?0:pos<.76?1:2
export const placeIndex=p=>positions.indexOf(p)

export class Passage {
 constructor(saved=null,announce=()=>{}){
  this.w=saved&&valid(saved)?structuredClone(saved):initial()
  this.announce=announce
  this.resetGesture()
  this.moving=0
  this.turning=0
  this.drift=0
  this.quietFade=0
  this.edgeFade=0
  this.heldImage=0
  this.lastFoot=-1
  this.note=null
  this.stopAt=false
 }
 get stage(){return this.w.scene}
 get sceneTime(){return this.w.t}
 get current(){
  const w=this.w
  if(w.scene==='look'){
   const {id}=sights[w.sight]
   return {label:'凝望',call:id,next:w.order.length===3?'shore':'wind',duration:2.04,hint:'看清后松手，让小舟再行一程'}
  }
  if(w.scene==='sip'){
   const n=w.cups+1
   return {label:'举盏',call:'cup'+n,next:n===3?'ask':'pour',duration:1.86,hint:'饮尽松手，放下酒碗'}
  }
  if(w.scene==='path'&&w.spot!==null){
   const {id,label}=secretSpots[w.spot]
   return {label,call:id,next:'step',duration:1.36,hint:'松手回到小径'}
  }
  if(w.scene==='share')return {...acts.share,call:this.g.direct?'handle':shelters[w.place]}
  return acts[w.scene]||null
 }
 get held(){return !!this.w.mind.hand}
 get value(){
  const w=this.w
  if(w.scene==='path' && w.spot===null)return w.trail
  return this.g.p
 }
 get signal(){
  const act=this.current
  return act?this.g.done?act.next:act.call:''
 }
 // The next sound or sight arrives after a short interval of stillness.
 // Automatic gestures release on their own without concealing it.
 get present(){
  const g=this.g
  if(!g.done)return this.signal
  if(g.latch)return ''
  if(this.stage==='share'){
   // The scene, not an elapsed duration, determines where warmth is lacking.
   const q=need(this.w)
   return (q==='fingers'&&this.w.stove>.677)||(q==='shiver'&&this.w.stove<.331)?q:''
  }
  return g.dwell<1.57?'':this.signal
 }
 get timed(){return time[this.stage]||0}
 get lead(){return this.timed?this.w.t/this.timed:0}
 get spot(){
  const w=this.w
  if(w.scene!=='path'||w.spot!==null||w.quiet||w.trail>=.977)return -1
  return secretSpots.findIndex(({at},i)=>Math.abs(at-w.trail)<(i===0?.148:.065)&&!w.secrets.includes(i))
 }
 resetGesture(){
  this.g={p:0,direct:false,done:false,dwell:0,latch:false,age:0,start:0}
 }
 to(scene){
  const w=this.w
  if(this.held)this.up(false,false)
  if(w.quiet)this.hush(false)
  if(w.scene!==scene)this.heldImage=0
  if(scene==='greet')w.guestAt=w.clock+arrival
  if(scene==='join')w.guestAt=Math.min(w.guestAt??w.clock,w.clock)
  w.scene=scene;w.t=0
  this.resetGesture()
  if(scene==='share')w.fromStove=w.stove
  if(scene==='mirror')w.everUnveiled=true
  this.announce('scene',scene)
 }
 remember(input){
  const w=this.w
  const e=observe(w.mind,input,Math.round(w.clock*100)*.01,w.scene)
  w.mind=e.to
  // Consecutive equivalent self-loops are one logged interval, never a per-frame history.
  const last=w.events.at(-1)
  if(last&&last.from.mode===e.from.mode&&last.to.mode===e.to.mode&&
     last.effect===e.effect&&last.input.call===e.input.call&&last.input.op===e.input.op&&
     last.scene===e.scene&&last.to.hand===e.to.hand&&e.to.mode===e.from.mode)last.until=e.at
  else {w.events.push(e);this.announce('edge',e)}
  return e.effect
 }
 down(latch=false,direct=false){
  if(this.w.quiet){this.hush(false);return false}
  if(this.g.latch&&this.held){this.up(false);return false}
  if(!this.current||this.held)return false
  this.resetGesture()
  this.g.direct=direct&&this.stage==='share'
  this.g.start=this.w.clock
  this.g.latch=latch
  if(this.stage==='share')this.w.fromStove=this.w.stove
  if(this.remember({op:'take',call:this.signal,done:false})==='begin'){
   this.announce('down',this.signal)
   return true
  }
  return false
 }
 slide(value){
  const w=this.w,g=this.g
  if(this.stage!=='share'||!g.direct||!this.held||!Number.isFinite(value))return
  w.stove=clip(value)
  w.place=seatAt(w.stove)
  g.p=1
  if(!g.done){
   g.done=true
   this.announce('ready','handle')
  }
 }
 up(allowTap=true,commit=true,tap=false){
  if(!this.held)return
  const g=this.g,w=this.w,act=this.current
  if(allowTap&&!g.latch&&(tap||g.age<.275)&&!g.done){
   g.latch=true
   return
  }
  const before=this.signal
  const op=this.remember({op:'release',call:this.present,done:g.done&&commit})
  const {p}=g
  this.resetGesture()
  this.announce('up',before)
  if(op==='carry')this.finish()
  else if(w.scene==='path'&&w.spot!==null)w.spot=null
  else if(w.scene==='share')w.fromStove=w.stove
  else if(w.scene!=='path'&&p>.16&&commit&&act)this.message('刚才松得早了。轻点也能完成「'+act.label+'」。',2.6)
 }
 message(text,seconds=3){
  this.note={text,until:this.w.clock+seconds}
  this.announce('note',text)
 }
 hush(on=!this.w.quiet){
  const w=this.w
  if(!canHush.includes(w.scene)||on===w.quiet)return
  if(this.held)this.up(false,false)
  w.quiet=on
  this.remember({op:on?'hush':'return',call:w.scene==='share'?need(w):this.signal})
  this.announce('hush',on)
 }
 inspect(i){
  const w=this.w
  if(w.scene!=='path'||i<0||i>=secretSpots.length||w.quiet)return
  if(w.spot!==null){if(this.held)this.up(false,false);w.spot=null;return}
  if(this.spot!==i)return
  if(this.held)this.up(false,false)
  w.spot=i;w.focusAge=0
  this.down(true)
 }
 choose(i){
  const w=this.w
  if(w.scene!=='look'||w.quiet||w.order.includes(i)||!sights[i])return false
  if(this.held)this.up(false,false)
  if(w.sight!==i){
   w.sight=i;w.focusAge=0;this.announce('choose',i)
  }
  return true
 }
 next(dir){
  const w=this.w
  if(w.scene==='share')return this.place((w.place+dir+3)%3)
  if(w.scene!=='look')return
  for(let j=1;j<=4;j++)if(this.choose((w.sight+4+dir*j)%4))return
 }
 place(i){
  const w=this.w
  if(w.scene!=='share'||!Number.isInteger(i)||i<0||i>2||w.quiet)return
  if(this.held)this.up(false,false)
  w.place=i
  this.announce('choose',i)
 }

 finish(){
  const w=this.w
  switch (w.scene){
   case 'fire':this.to('cast');break
   case 'look':
    w.order.push(w.sight)
    w.lean.push(clip(this.drift,-1,1))
    w.lastLook=w.sight;this.drift=0
    this.to('glide')
    break
   case 'path':
    if(w.spot!==null){
     const i=w.spot
     if(!w.secrets.includes(i))w.secrets.push(i)
     w.spot=null
     this.message(secretSpots[i].text,4.8)
     this.announce('detail',i)
    }else this.to('greet')
    break
   case 'join':this.to('sip');break
   case 'sip':w.cups++;this.to(w.cups>=3?'ask':'refill');break
   case 'ask':this.to('answer');break
   case 'go':this.to('part');break
   case 'share':{
    const i=w.place
    w.offered.push(i);w.fromStove=w.stove
    this.announce('warm',i)
    break
   }
  }
 }
 paint(dt){
  const act=this.current,w=this.w,g=this.g
  if(!this.held||!act)return
  g.age+=dt
  // A person who keeps looking after a response can simply be looking.
  // Only an actual new call that is displaced by the old one draws a knot.
  const call=this.present
  const effect=this.remember({op:'hold',call,done:g.done})
  if(g.direct){g.dwell+=dt;return}
  if(effect==='do'){
   const dp=dt/act.duration
   if(w.scene==='path'&&w.spot===null){
    const old=w.trail
    w.trail=clip(w.trail+dp)
    if(Math.floor(old*51)<Math.floor(w.trail*51))this.announce('foot',Math.floor(w.trail*51))
    g.p=w.trail
   }else g.p=clip(g.p+dp)
   if(w.scene==='fire')w.flame=clip(w.flame+dp*1.01)
   if(w.scene==='share'){
    w.stove=lerp(w.fromStove,positions[w.place],smooth(g.p))
   }
   if(g.p>=1){g.done=true;this.announce('ready',act.call)}
  }else if(g.done){
   g.dwell+=dt
   if(g.latch&&g.dwell>=(w.spot!==null?1.7:w.scene==='look'?1.31:w.scene==='sip'?.81:.44))this.up(false)
  }
 }
 warm(dt){
  const w=this.w
  for(let i=0;i<2;i++){
   const d=Math.abs(i-w.stove)
   w.temperature[i]=clip(w.temperature[i]+dt*.554/(1+Math.pow(d*2.18,4)))
  }
 }
 update(elapsed){
  // Split slow frames. All milestones, even short ones, remain reversible steps.
  let left=Math.min(elapsed,2)
  while(left>1e-6){
   const dt=Math.min(left,1/30)
   this.frame(dt)
   left-=dt
  }
 }
 frame(dt){
  const w=this.w,prev=w.scene
  w.t+=dt;w.clock+=dt;w.focusAge+=dt
  if(this.note&&this.note.until<w.clock)this.note=null
  this.paint(dt)
  if(w.scene==='share'&&(this.held||w.offered.length))this.warm(this.held?dt:dt*.62)
  const p=this.value
  const target=this.held&&!['path','share'].includes(w.scene)?p:0
  this.heldImage=lerp(this.heldImage,target,1-Math.exp(-dt*(target?10:3.38)))
  this.quietFade=lerp(this.quietFade,w.quiet?1:0,1-Math.exp(-dt*2.72))
  this.edgeFade=lerp(this.edgeFade,w.mind.mode==='tied'?1:0,1-Math.exp(-dt*3.47))
  this.moving=lerp(this.moving,w.scene==='path'&&w.spot===null&&this.held&&!this.g.done?1:0,1-Math.exp(-dt*8))
  if(w.scene!==prev)return
  if(this.timed){
   this.progress(clip(this.lead))
   if(w.t>=this.timed)this.advance()
  }
 }
 progress(f){
  const w=this.w
  if(w.scene==='cast')w.boat=.077*smooth(f)
  if(w.scene==='glide')w.boat=.077+(w.order.length-1+smooth(f))*.167
  if(w.scene==='land')w.boat=lerp(.745,1,ease(f,.065,.808))
  if(w.scene==='part')w.trail=1-ease(f,.068,.784)
  if(w.scene==='boatman')w.boat=1-.043*ease(f,.014,.981)
  if(w.scene==='unveil')w.boat=.957-.058*ease(w.t,0,13.37)
 }
 advance(){
  const w=this.w
  if(!this.timed)return false
  this.progress(1)
  const next={night:'fire',cast:'look',glide:w.order.length===4?'land':'look',land:'path',greet:'join',
   refill:'sip',answer:'go',part:'boatman',boatman:'unveil',unveil:'mirror'}
  if(next[w.scene]==='look'){
   w.sight=sights.findIndex((_,i)=>!w.order.includes(i))
   w.focusAge=0
  }
  this.to(next[w.scene])
  return true
 }
 skip(){
  // The last words of the ferryman must be heard in their entirety.
  if(!this.timed||this.stage==='boatman'||this.stage==='unveil')return false
  return this.advance()
 }
 snapshot(){
  const copy=structuredClone(this.w)
  // Saving or opening the notebook releases a hand, without undoing the world.
  if(copy.mind.hand){
   const e=observe(copy.mind,{op:'release',call:this.present,done:false},copy.clock,copy.scene)
   copy.events.push(e)
   copy.mind=e.to
  }
  copy.spot=null
  return copy
 }
}

export function valid(w){
 try{
  if(!w||typeof w!=='object'||w.v!==latest.v||!Object.hasOwn(names,w.scene)||!w.mind||!Array.isArray(w.events))return false
  if(!['t','clock','boat','trail','stove','flame','focusAge'].every(k=>Number.isFinite(w[k])&&w[k]>=0))return false
  if(w.guestAt!==undefined&&!Number.isFinite(w.guestAt))return false
  if(![w.boat,w.trail,w.stove,w.flame].every(v=>v<=1))return false
  if(!Number.isInteger(w.cups)||w.cups<0||w.cups>3||!Number.isInteger(w.sight)||!sights[w.sight])return false
  if(!Array.isArray(w.order)||new Set(w.order).size!==w.order.length||w.order.some(i=>!Number.isInteger(i)||!sights[i]))return false
  if(!Array.isArray(w.lean)||w.lean.length!==w.order.length||w.lean.some(i=>Math.abs(i)>1||!Number.isFinite(i)))return false
  if(!Array.isArray(w.temperature)||w.temperature.length!==2||w.temperature.some(n=>!Number.isFinite(n)||n<0||n>1))return false
  if(![w.secrets,w.offered].every(a=>Array.isArray(a)&&a.every(i=>[0,1,2].includes(i))))return false
  if(w.scene==='look'&&w.order.includes(w.sight)||w.scene==='sip'&&w.cups>2)return false
  if(w.scene==='glide'&&!w.order.length||w.spot!==null||w.events.length>120000)return false
  if(!Number.isInteger(w.place)||w.place<0||w.place>2||w.mind.hand)return false
  // The orbital cameras are a view of a saved voyage, never its own
  // chapter. A partial or damaged bookmark must not open an empty journal.
  if(w.scene==='garden'||typeof w.everUnveiled!=='boolean'||typeof w.quiet!=='boolean')return false
  if(w.scene==='look'&&w.order.length===4||w.scene==='refill'&&![1,2].includes(w.cups))return false
  if(w.quiet&&!canHush.includes(w.scene))return false
  if(w.events.some(e=>!Number.isFinite(e.at)||e.at<0||e.at>w.clock+.006||
   !signals.includes(e.input.op)||typeof e.input.call!=='string'||e.input.call!==''&&!Object.hasOwn(tokens,e.input.call)))return false
  if(w.everUnveiled||['part','boatman','unveil','mirror','share'].includes(w.scene)){
   if(w.cups!==3||w.order.length!==4||!w.events.some(e=>e.effect==='carry'&&e.from.hand==='return')||
     !w.events.some(e=>e.effect==='do'&&e.from.hand==='coals'))return false
  }
  if((w.scene==='mirror'||w.scene==='share')&&!w.everUnveiled)return false
  const state=replay(w.events)
  return !!state&&state.mode===w.mind.mode&&state.hand===w.mind.hand&&(w.quiet===(w.mind.mode==='blank')||(w.quiet&&w.mind.mode==='open'&&w.scene==='share'&&warmEnough(w)))
 }catch{return false}
}

export function lines(run){
 const {w,g}=run,t=w.t,s=w.scene,c=w.cups,done=g.done
 if(w.quiet)return ['','听雪']
 if(run.note)return [run.note.text,'']
 switch(s){
  case 'night':return t<5.1?['崇祯五年十二月，余住西湖。','']:['大雪三日，湖中人鸟声俱绝。','']
  case 'fire':return [t<4.3?'是日更定矣，余拏一小舟，':'拥毳衣炉火，独往湖心亭看雪。','']
  case 'cast':return [t<3.42?'拥毳衣炉火，独往湖心亭看雪。':t<5.28?'雾凇沆砀，':'天与云与山与水，上下一白。','']
  case 'look':return [done?sights[w.sight].clause+'。':w.order.length===0?'湖上影子，惟……':'', '']
  case 'glide':return [sights[w.lastLook].clause+(w.lastLook===3?'。':'，'),'']
  case 'land':return [t<6.41?'惟长堤一痕、湖心亭一点、\n与余舟一芥、舟中人两三粒而已。':'','']
  case 'path':return [w.spot!==null?secretSpots[w.spot].text:w.trail>.902?'到亭上，':'','']
  case 'greet':return t<4.24?['有两人铺毡对坐，\n一童子烧酒，炉正沸。','']:t<5.96?['见余大喜曰，','']:['“湖中焉得更有此人！”','亭中客']
  case 'join':return [t<3.1?'“湖中焉得更有此人！”':'拉余同饮。',t<3.1?'亭中客':'']
  case 'sip':return [c===0?'拉余同饮。':'',seatWords[c]]
  case 'refill':return ['',c===1?'一盏尽':'二盏尽']
  case 'ask':return ['余强饮三大白而别。','']
  case 'answer':return [t<2.42?'问其姓氏，':'是金陵人，客此。','']
  case 'go':return ['是金陵人，客此。','']
  case 'part':return [t>8.2?'及下船，':'','']
  case 'boatman':return t<3.35?['舟子喃喃曰，','']:t<6.79?['“莫说相公痴，','舟子']:['莫说相公痴，更有痴似相公者。','舟子']
  default:return ['','']
 }
}
