import test from 'node:test'
import {strict as assert} from 'node:assert'
import {readFileSync} from 'node:fs'
import {gunzipSync} from 'node:zlib'
import {stops,Paths,footView,walking,walkStep,walkTo,plan,height} from '../game/shore.js'

const model=gunzipSync(readFileSync('static/huxin.snow'))
const info=JSON.parse(model.subarray(8,8+model.readUInt32LE(4)))
const paths=new Paths(info)
const metres=([x,y],p)=>Math.hypot(x-p.x,y-p.y)

test('all six return walks are reachable from each of the five camera stations',()=>{
 assert.ok(paths.size>=100000&&paths.size<135000)
 const initial=Array.from({length:5},(_,i)=>walking(i))
 for(let i=0;i<stops.length;i++){
  const [x,y]=stops[i].slice(1,3)
  initial.push({...walking(),x,y,z:height(x,y)})
 }
 let n=0
 for(const start of initial)for(let i=0;i<stops.length;i++){
  const p=structuredClone(start)
  assert.ok(paths.allows(p.x,p.y))
  assert.ok(walkTo(p,paths,i))
  for(let j=0;p.route.length&&j<483;j++){
   const z=p.z
   walkStep(p,paths,.083+(.123*j)% .073,[0,0])
   assert.ok(paths.allows(p.x,p.y))
   assert.ok(Math.abs(z-p.z)<.39)
  }
  assert.ok(metres(stops[i].slice(1,3),p)<.16,JSON.stringify([i,p.x,p.y,p.route]))
  assert.equal(p.route.length,0)
  assert.ok(p.marks.length<=54)
  for(const ratio of [.425,1,1.73,2.2]){
   const view=footView(p,ratio,false)
   assert.ok([...view.p,...view.target].every(Number.isFinite))
  }
  n++
 }
 assert.equal(n,66)
})
test('the step, screen, pillars, dinner guests and water are solid to the visitor',()=>{
 assert.ok(paths.allows(12.4,-46.6))
 for(const [x,y]of [[0,0],[14,-48.6],[5.04,-4.43],[0,-51],[7,12.1],[2.04,4.43],[26,51],[-40,-49]])assert.equal(paths.allows(x,y),false,x+' '+y)
 const p=walking(4)
 p.yaw=Math.PI
 for(let j=0;j<64;j++)walkStep(p,paths,.12,[0,1])
 assert.ok(p.y>=-50.2)
 assert.equal(plan(p,paths,82,70),false)
 walkTo(p,paths,3)
 assert.ok(p.route.length>0)
 walkStep(p,paths,.15,[0,-1])
 assert.equal(p.route.length,0)
 assert.equal(p.stop,-1)
})
test('a free walk can pause, turn and arrive without a preset',()=>{
 const p=walking()
 assert.ok(plan(p,paths,-10,9))
 for(let j=0;j<233;j++)walkStep(p,paths,.18,[0,0])
 assert.ok(metres([-10,9],p)<.24)
 assert.ok(p.marks.length>8)
 const [x,y]=[p.x,p.y]
 for(let j=0;j<16;j++)walkStep(p,paths,.15,[0,0])
 assert.equal(p.x,x)
 assert.equal(p.y,y)
})
