import {test} from 'node:test'
import assert from 'node:assert/strict'
import {PerspectiveCamera,Vector3} from 'three'
import {time,valid,sights,Passage} from '../game/passage.js'
import {replay,resting,turn,modes} from '../game/heart.js'
import {framing,ground,orbit,local,paper,projected,loom,beat} from '../game/zenith.js'
import {Director} from '../game/graphics/camera.js'
import {pinion,wheel} from '../game/graphics/instrument.js'
import {Hearth,memory,travel,couplets} from '../game/echo.js'
import {otherBank,sampleReturn} from '../game/lastlight.js'
import {lastTurn} from './last-turn.mjs'
const distance=(a,b)=>Math.hypot(...a.map((x,i)=>x-b[i]))
const eps=(a,b,limit=.00001)=>assert.ok(Math.abs(a-b)<limit,JSON.stringify({a,b,limit}))
const dummy=new Director({stroll:[[0,0,0],[1,1,0],[2,2,0]]})
const cam=new PerspectiveCamera(41,1,.054,22500)
cam.up.set(0,0,1)
function project(g,width,height){
 const {p,target,fov}=dummy.camera(g,width/height)
 cam.position.fromArray(p)
 cam.lookAt(...target)
 cam.fov=fov
 cam.aspect=width/height
 cam.updateProjectionMatrix()
 cam.updateMatrixWorld()
 return coord=>{
  const v=new Vector3(...local(coord)).project(cam)
  return [width*.5*(1+v.x),height*.5*(1-v.y)]
 }
}
const frames=[[3840,1440],[1280,768],[2560,1440],[844,390],[1024,1008],[375,667],[320,568],[390,844],[412,915]]
test('the face match is continuous and the photographed shore lands on its measured model',()=>{
 const g=new Passage(sampleReturn())
 g.w.t=time.boatman;g.progress(1)
 const before=frames.map(([w,h])=>dummy.camera(g,w/h))
 g.advance()
 for(let i=0;i<frames.length;i++){
  const [w,h]=frames[i],after=dummy.camera(g,w/h)
  eps(distance(after.p,before[i].p),0)
  eps(before[i].fov,after.fov)
  const ray=v=>new Vector3(...v.target).sub(new Vector3(...v.p)).normalize()
  eps(ray(before[i]).distanceTo(ray(after)),0)
 }
 assert.equal(g.stage,'unveil')
 g.w.t=11.808/beat(1);g.progress(g.lead)
 for(const [w,h] of frames){
  const grid=framing(w,h)
  const f=project(g,w,h)
  for(const spot of [...orbit.ridge,...orbit.outlines.flat(),[0,0]]){
   const [x,y]=paper(grid,spot)
   assert.ok(x>0&&x<w&&y>0&&y<h)
   const d=distance([x,y],f(spot))
   assert.ok(d<.018,'pixel error '+d)
   eps(distance(ground(local(spot)),[...spot,0]),0)
  }
  const d=projected(w,h,19)
  eps(d.px*1200,loom(w,h).u)
  eps(distance(paper(d,orbit.centre),[d.x,d.y]),0)
 }
})
test('north-up framing keeps every control and the long causeway within the image',()=>{
 assert.equal(orbit.sample,10)
 assert.equal(orbit.width,13000)
 assert.equal(orbit.scene,'S2A_51RTP_20240303_0_L2A')
 const length=orbit.ridge.reduce((s,p,i)=>s+(i?distance(p,orbit.ridge[i-1]):0),0)
 assert.ok(length>2693&&length<2701)
 assert.equal(couplets.join('，'),'惟長堤一痕，湖心亭一點，與余舟一芥，舟中人兩三粒')
 for(const [w,h]of frames){
  for(const resting of [true,false]){
   const {x,y,u}=loom(w,h,resting)
   assert.ok(x>4.075*u&&y>4.075*u&&w-x>4.075*u&&h-y>4.075*u)
  }
 }
})
test('a direct performance is a valid independent crossing and cannot change an earlier bookmark',()=>{
 const incomplete=new Passage().snapshot()
 const previous=lastTurn()
 for(const saved of [undefined,incomplete,previous]){
  const copy=structuredClone(saved)
  const view=otherBank(saved)
  assert.equal(view.scene,'boatman')
  assert.equal(view.t,0)
  assert.equal(view.boat,1)
  assert.equal(valid(view),true)
  assert.deepEqual(replay(view.events),resting)
  assert.ok(view.order.length===4&&view.cups===3)
  if(saved===previous)assert.deepEqual(view.events,previous.events)
  view.events.length=0
  assert.deepEqual(saved,copy)
 }
 assert.deepEqual(sampleReturn(),sampleReturn())
})
test('the four selector pins replay exactly the corresponding successful gestures',()=>{
 const seen=new Set()
 for(const w of [lastTurn(),sampleReturn()]){
  const before=structuredClone(w)
  for(let i=0;i<4;i++){
   const events=memory(w.events,i)
   assert.deepEqual(replay(events),resting)
   assert.equal(events.at(-1).effect,'carry')
   assert.equal(events[0].input.call,sights[i].id)
   const visited=new Set()
   let a=wheel('open'),b=pinion(a)
   for(let f=0;f<=1280;f++){
    const p=travel(events,i,f/1280)
    assert.equal(events[p.at],p.edge)
    visited.add(p.at)
    seen.add(p.mode)
    const k=pinion(p.angle)
    eps(k-b,-3.5*(p.angle-a))
    assert.ok(Math.abs(p.angle-a)<.089)
    a=p.angle;b=k
   }
   assert.equal(visited.size,events.length)
   eps(Math.cos(a-wheel('open')),1)
  }
  assert.deepEqual(before,w)
 }
 assert.deepEqual([...seen].sort(),['attend','open','tied'])
})
const elapse=(h,s)=>{for(let i=0;i<Math.round(s*60);i++)h.update(1/60)}
test('a held flame can be tended, get in the way, and be given up without undoing the warmth',()=>{
 const h=new Hearth(),seen=new Set([h.state.mode])
 const emit=h.emit.bind(h)
 h.emit=(op,call=h.call,done=h.done)=>{
  const expected=turn(h.state,{op,call,done})
  const result=emit(op,call,done)
  assert.equal(result,expected.effect)
  assert.deepEqual(h.state,expected.next)
  seen.add(h.state.mode)
  return result
 }
 assert.equal(h.call,'coals')
 h.hush();assert.equal(h.dark,true);h.take();assert.deepEqual(h.state,resting)
 h.take();elapse(h,.55);h.drop()
 assert.ok(h.light>0&&h.light<1)
 assert.equal(h.call,'coals')
 h.take();elapse(h,1.14)
 assert.equal(h.state.mode,'attend')
 assert.equal(h.light,1)
 assert.equal(h.call,'shiver')
 elapse(h,1.9)
 assert.equal(h.state.mode,'tied')
 h.drop();assert.deepEqual(h.state,resting)
 assert.equal(h.light,1)
 h.hush();assert.equal(h.dark,true);assert.equal(h.call,'shiver')
 h.hush();assert.equal(h.dark,false);h.take();h.drop(true)
 elapse(h,2.7)
 assert.equal(h.quiet,true)
 assert.deepEqual([h.light,h.warm],[1,1])
 assert.deepEqual(h.state,resting)
 h.hush();assert.equal(h.dark,false)
 assert.deepEqual([...seen].sort(),[...modes].sort())
 h.take();assert.equal(h.call,'coals')
})

test('the four poems split into legible pins, each landing on its own shaft',async()=>{
 const {stamp,poemLayout}=await import('../game/skyglass.js')
 for(const [w,h] of [...frames,[900,840],[1218,945],[411,265],[768,1024],[667,375],[568,320]]){
  const {sz,wide,texts}=poemLayout(w,h)
  const dial=loom(w,h)
  for(let j=0;j<=360;j++){
   const t=15.27+j/100
   const pins=texts.map((line,i)=>stamp(i,t,line.at(-1),sz,wide,dial))
   for(const [i,a]of pins.entries()){
    const ax=w*.5+Math.sin(i*Math.PI/2)*dial.u*2.88
    const ay=dial.y-Math.cos(i*Math.PI/2)*dial.u*2.88
    if(j===360){eps(a.x,ax);eps(a.y,ay)}
    const r=a.fs*.606
    assert.ok(a.x>=r&&a.x<=w-r&&a.y>=r&&a.y<=h-r,'crop '+[w,h,t,i])
    for(const b of pins.slice(0,i)){
     const d=Math.hypot(a.x-b.x,a.y-b.y)
     assert.ok(d>(a.fs+b.fs)*.604,'overlap '+[w,h,t,i,d/((a.fs+b.fs)*.5)])
    }
   }
  }
 }
})
