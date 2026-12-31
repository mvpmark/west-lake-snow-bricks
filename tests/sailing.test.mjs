import {test} from 'node:test'
import assert from 'node:assert/strict'
import water from '../art/site/channels.json' with {type:'json'}
import {Vector3,PerspectiveCamera} from 'three'
import {Channels,separation} from '../game/channels.js'
import {sailing,harbours,drift,watchAhead,makeWay,crossTo,remaining,furl} from '../game/sailing.js'
import {project,chartToLake} from '../game/chart.js'
import {Director,freshTour} from '../game/graphics/camera.js'
import {Passage} from '../game/passage.js'

const channels=new Channels()
const tick=(p,t,x=0,y=0)=>{while(t>0){drift(p,channels,Math.min(t,.236),x,y);t-=.236}}
const ready=i=>Object.assign(sailing(),{x:harbours[i][1][0],y:harbours[i][1][1]})
test('West Lake · triangulated sailing area, connectivity and survey ↔ chart transform',()=>{
 const area=channels.net.reduce((sum,{a,b,c})=>sum+.5*Math.abs((b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0])),0)
 assert.equal(Math.round(area),4521172)
 assert(channels.cell([0,0])<0)
 const reached=new Set([1])
 for(const i of reached)for(const {to} of channels.net[i].edges)reached.add(to)
 assert.equal(reached.size,channels.net.length)
 for(const {center,i} of channels.net){
  assert.equal(channels.cell(center),i)
  assert(separation(center,chartToLake(project(center)))<1e-9)
 }
 for(const r of water.rings)assert.equal(r[0],r.at(-1))
 for(const [x,y] of [[-168,-994],[-216,-954],[-225,-1019],[12,-49],[-645,-113],[980,1186]]){
  assert(channels.cell([x,y])<0)
 }
 assert.equal(channels.nearby([NaN,0]),null)
 assert.equal(channels.nearby([-2222,-5001]),null)
 assert.equal(channels.path([0,0],harbours[0][1]),null)
 assert(!channels.clear([14,-86],[0,91]))
})
test('All thirty directed journeys avoid land, arrive at full stop and keep the landmark in frame',()=>{
 const scene=new Passage(),original=JSON.stringify(scene.w)
 const director=new Director({stroll:[[0,0,0],[0,1,0]]})
 const tour=freshTour(0)
 for(let i=0;i<harbours.length;i++)for(let j=0;j<harbours.length;j++){
  if(i===j)continue
  const p=ready(i)
  p.prow=i%2===1
  assert(crossTo(p,channels,j))
  const distance=remaining(p)
  assert(distance<separation(harbours[i][1],harbours[j][1])*1.4)
  let prior=[p.x,p.y]
  for(const q of p.route){
   assert(channels.clear(prior,q))
   for(let f=0;f<=120;f++){
    const h=prior.map((v,d)=>v+(q[d]-v)*f/120)
    assert(channels.cell(h)>=0)
   }
   prior=q
  }
  tick(p,148)
  assert.equal(p.route.length,0)
  assert.equal(p.speed,0)
  assert.ok(p.caught)
  assert(separation([p.x,p.y],harbours[j][1])<.001)
  assert(Math.abs(distance-p.distance)<.002)
  tour.sail=p
  for(const aspect of [1.85,.47]){
   const view=director.camera(scene,aspect,{x:0,y:0},tour,true)
   const camera=new PerspectiveCamera(view.fov,aspect,.05,25000)
   camera.position.fromArray(view.p)
   camera.up.set(0,0,1)
   camera.lookAt(...view.target);camera.updateMatrixWorld()
   const spot=new Vector3(...harbours[j][2]).project(camera)
   assert(spot.z<1&&Math.abs(spot.x)<.65&&Math.abs(spot.y)<.714,JSON.stringify([i,j,spot]))
  }
 }
 assert.equal(JSON.stringify(scene.w),original)
})
test('Furling erases the plan, preserves the wake and lets a loaded hull coast',()=>{
 const p=sailing()
 assert(crossTo(p,channels,1))
 tick(p,9)
 assert(p.route.length&&p.speed>1.4)
 const d=p.distance,trail=p.trail.map(a=>a.slice())
 furl(p)
 assert.equal(p.route.length,0)
 tick(p,.4)
 assert(p.distance>d&&p.speed>0)
 tick(p,9)
 assert.equal(p.speed,0)
 assert(p.distance<d+31)
 assert.deepEqual(p.trail.slice(0,trail.length),trail)
 assert(makeWay(p,channels,[-644,-113]))
 assert(p.route.length)
 tick(p,.29,.6,.1)
 assert.equal(p.route.length,0)
 p.look=2.84
 watchAhead(p)
 tick(p,7)
 assert(Math.abs(p.look)<.01)
})
test('Human steering at ×12 cannot tunnel into an island, even on slow frames',()=>{
 const p=Object.assign(sailing(),{scale:12,byHand:true})
 tick(p,12,0,1)
 assert(p.bank)
 assert(Math.hypot(p.x,p.y)>46)
 assert(channels.cell([p.x,p.y])>=0)
 const north=p.y
 tick(p,7,0,-1)
 assert(!p.bank&&p.y<north-11)
 for(let i=0;i<1900;i++){
  drift(p,channels,.34,Math.sin(i*.02),i%47<40?1:-.86)
  const pair=[p.x,p.y]
  assert(channels.cell(pair)>=0)
 }
})

test('A tall phone view over Three Pools can approach a bank less than one old sample apart',()=>{
 const from=harbours[4][1],dx=87.3460087762817,dy=128.5361163406559
 const ray=k=>[from[0]+k*dx,from[1]+k*dy]
 assert.ok(channels.cell(ray(1/16))<0)
 assert.ok(channels.cell(ray(4/16))>=0&&!channels.clear(from,ray(4/16)))
 for(const k of [1,2,.5,.25]){
  const q=channels.approach(from,ray(k),3.51)
  assert.ok(q)
  assert.ok(channels.clear(from,q)&&channels.cell(q)>=0)
  assert.ok(separation(from,q)>4.9&&separation(from,q)<5.5)
  const p=ready(4)
  assert.ok(makeWay(p,channels,q))
  tick(p,14)
  assert.ok(p.caught&&Math.abs(p.distance-separation(from,q))<.001)
  assert.equal(channels.approach(q,ray(1),3.51),null)
 }
 assert.equal(channels.approach(from,from),null)
 assert.equal(channels.approach(from,ray(.001),3.51),null)
 assert.equal(channels.approach(from,[NaN,3],3.51),null)
})
test('Tapping from each berth stops on the near side across all bearings',()=>{
 let clipped=0,unobstructed=0
 for(const [,p] of harbours)for(let k=0;k<64;k++){
  const angle=k*Math.PI/32
  const at=n=>[p[0]+Math.cos(angle)*n,p[1]+Math.sin(angle)*n]
  const target=at(326)
  const q=channels.approach(p,target,3.51)
  if(!q){
   assert.ok(!channels.clear(p,at(3.56))||channels.cell(at(3.56))<0)
   continue
  }
  assert.ok(channels.clear(p,q)&&channels.cell(q)>=0)
  const length=separation(p,q)
  assert.ok(length>=3.51&&separation(q,at(length))<1e-7)
  const route=channels.path(p,q)
  assert.ok(route?.length)
  let start=p
  for(const dest of route){
   assert.ok(channels.clear(start,dest))
   start=dest
  }
  assert.deepEqual(start,q)
  if(channels.clear(p,target)&&channels.cell(target)>=0){
   assert.equal(q,target)
   unobstructed++
  }else{
   assert.ok(!channels.clear(p,at(length+1.05))||channels.cell(at(length+1.05))<0)
   clipped++
  }
 }
 assert.ok(clipped>20&&unobstructed>20)
})
