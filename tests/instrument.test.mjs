import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {gunzipSync} from 'node:zlib'
import {states,wheel,unwrap,handAngle,pinion} from '../game/graphics/instrument.js'
import {Possibility} from '../game/possibility.js'
import {observe,turn} from '../game/heart.js'
const tau=2*Math.PI
test('selecting an enamel seal prepares a legal closest input, never edits the journal',()=>{
 for(const mode of states)for(const call of ['coals','shiver','step','']){
  const hand=['attend','tied'].includes(mode)?'coals':''
  const state={mode,hand},input={op:hand?'hold':mode==='blank'?'return':'take',call}
  const e=observe(state,input,0,'trial')
  const t=new Possibility(e),before=structuredClone(e)
  const choices=t.calls.slice(),options=[]
  for(const op of t.ops)for(const call of t.calls)for(const done of hand?[false,true]:[false])
   options.push({op,call,done})
  const reach=new Set(options.map(q=>turn(state,q).next.mode))
  for(const goal of states)for(const now of options){
   t.input=structuredClone(now)
   const charge=x=>9*(x.call!==now.call)+8*(x.op!==now.op)+Number(!x.call)
   assert.equal(t.aim(goal),reach.has(goal))
   if(!reach.has(goal)){assert.deepEqual(t.input,now);continue}
   assert.equal(t.edge.to.mode,goal)
   const best=Math.min(...options.filter(q=>turn(state,q).next.mode===goal).map(charge))
   assert.equal(charge(t.input),best)
   assert.equal(t.input.done,now.done)
   assert.deepEqual(t.steps,[])
   assert.deepEqual(t.from,state)
   const chosen={...t.input}
   t.commit()
   assert.equal(t.from.mode,goal)
   t.back()
   assert.deepEqual(t.input,chosen)
   assert.deepEqual(t.calls,choices)
   assert.deepEqual(e,before)
  }
 }
})
test('the skiff takes a short route, without jumping pinions across the azimuth cut',()=>{
 for(const s of states)for(const e of states)for(const laps of [-9,0,7]){
  const start=wheel(s)+tau*laps,goal=unwrap(start,wheel(e))
  assert.ok(Math.abs(goal-start)<=Math.PI+1e-12)
  assert.ok(Math.abs(Math.cos(goal-wheel(e))-1)<1e-10)
  let last=start,travel=0
  for(let j=0;j<=160;j++){
   const a=handAngle(start,goal,j/160)
   assert.ok(Math.abs(a-last)<.048)
   assert.ok(Math.abs((pinion(a)-pinion(last))+3.5*(a-last))<1e-10)
   travel+=Math.abs(a-last);last=a
  }
  assert.ok(Math.abs(last-goal)<1e-10)
  assert.ok(Math.abs(travel-(s===e?.432:Math.abs(goal-start)))<.00012)
 }
})
// Read the bevel-free contact band of each actual exported wheel. Looking
// at this band catches lost clearance from mesh export and quantisation too.
function pair(){
 const data=gunzipSync(readFileSync(new URL('../static/heart.gear',import.meta.url)))
 assert.equal(data.subarray(0,4).toString(),'DIAL')
 let p=8+data.readUInt32LE(4)
 const {entries,models}=JSON.parse(data.subarray(8,p).toString())
 const offsets=models.map(([v,n])=>{const at=p;p+=16*v+2*n;return at})
 assert.equal(p,data.length)
 return [5,6].map((id,k)=>{
  const item=entries.find(o=>o.id===id)
  const count=(k?16:56)*14
  const band=Array.from({length:count},(_,i)=>{
   const a=offsets[item.mesh]+(count*2+i)*16
   assert.ok(Math.abs(data.readInt16LE(a+4)/4096-.009)<.00025)
   return [data.readInt16LE(a)/4096,data.readInt16LE(a+2)/4096]
  })
  const tip=Math.max(...band.map(([x,y])=>Math.hypot(x,y)))
  assert.ok(Math.abs(tip-(k?.72:2.32))<.00022)
  return {band,centre:item.p[0]}
 })
}
function sides(gear,a){
 const c=Math.cos(a),s=Math.sin(a)
 const poly=gear.band.map(([u,v])=>[u*c-v*s+gear.centre,u*s+v*c])
 const edges=[]
 for(let i=0;i<poly.length;i++){
  const [x,y]=poly[i],[u,v]=poly[(i+1)%poly.length]
  if(Math.max(x,u)<2.135||Math.min(x,u)>2.345)continue
  edges.push({x,y,dx:u-x,dy:v-y})
 }
 return edges
}
function dist(a,b){
 const x=a.x-b.x,y=a.y-b.y
 const t=Math.min(1,Math.max(0,(x*b.dx+y*b.dy)/(b.dx*b.dx+b.dy*b.dy)))
 return Math.hypot(x-b.dx*t,y-b.dy*t)
}
test('the 56 and 16 tooth profiles mesh across a full tooth pitch at every axis',()=>{
 const [a,b]=pair()
 let min=1,max=0
 for(let quadrant=0;quadrant<4;quadrant++)for(let i=0;i<=144;i++){
  const theta=(quadrant/4+i/144/56)*tau
  const wall=sides(b,pinion(theta))
  let gap=1
  for(const p of sides(a,theta))for(const q of wall){
   if(Math.abs(p.y-q.y)>.13)continue
   const det=p.dx*q.dy-p.dy*q.dx
   if(det){
    const u=((q.x-p.x)*q.dy-(q.y-p.y)*q.dx)/det
    const v=((q.x-p.x)*p.dy-(q.y-p.y)*p.dx)/det
    if(u>=0&&u<=1&&v>=0&&v<=1)assert.fail('two tooth flanks intersect at '+theta)
   }
   gap=Math.min(gap,dist(p,q),dist(q,p))
  }
  min=Math.min(min,gap);max=Math.max(max,gap)
 }
 assert.ok(min>.0001&&max<.012,JSON.stringify({min,max}))
})
