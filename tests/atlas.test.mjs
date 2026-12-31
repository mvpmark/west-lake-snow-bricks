import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {gunzipSync} from 'node:zlib'
import {landmarks} from '../game/atlas.js'
import {freshTour,tourShot,rot} from '../game/graphics/camera.js'
import scene from '../art/site/lake.json' with {type:'json'}
import bridges from '../art/site/bridges.json' with {type:'json'}
import {PerspectiveCamera,Vector3} from 'three'

const bytes=gunzipSync(readFileSync('static/huxin.snow'))
const meta=JSON.parse(bytes.subarray(8,8+bytes.readUInt32LE(4)))
const parts=meta.objects.map(([id,[x,y,z],angle])=>({name:meta.structures[id].key,position:{x,y,z},angle}))
const point=({position:{x,y}})=>[x,y]
const eq=(a,b,tol=.03)=>assert.ok(Math.hypot(...a.map((v,k)=>v-b[k]))<tol,JSON.stringify([a,b]))
test('The shipped 3D map, bridge metadata and tour pin projections share one frame',()=>{
 assert.deepEqual(meta.origin,scene.origin)
 assert.ok(meta.metres)
 assert.equal(meta.up,'z')
 const su=landmarks({parts},5),bai=landmarks({parts},6)
 assert.equal(su.length,6)
 const pins=[...su,...bai.filter(q=>q.span)]
 assert.equal(pins.length,8)
 for(const [id,[n,q,bridge]] of Object.entries(scene.causeways)){
  if(!bridge)continue
  const b=parts.find(o=>o.name==='Arch'+id)
  const u=pins.find(x=>x.name===n)
  assert.equal(bridges[n][3],u.span)
  eq(u.p.slice(0,2),point(b))
  eq(rot([...point(b),0],meta.north).slice(0,2),scene.gaps[n].centre)
 }
 const pond=parts.filter(o=>o.name==='Five openings')
 assert.equal(pond.length,3)
 for(const p of Object.values(scene.pond.stones)){
  const target=rot([...p,0],-meta.north)
  assert.ok(pond.some(s=>Math.hypot(target[0]-s.position.x,target[1]-s.position.y)<.012))
 }
 assert.ok(Math.max(...meta.structures.map(m=>m.vertices))<150000)
 for(const mesh of meta.structures){
  assert.equal(mesh.lods[0][2],mesh.elements)
  assert.ok(mesh.lods[0][2]>=mesh.lods[1][2]&&mesh.lods[1][2]>=mesh.lods[2][2])
 }
})
test('All the default place anchors lie in the map on portrait, square and landscape displays',()=>{
 for(const [w,h] of [[390,844],[360,720],[810,810],[900,685],[1340,802],[980,1142],[782,391]]){
  globalThis.window={innerWidth:w,innerHeight:h}
  for(const i of [5,6,7]){
   const q=tourShot(freshTour(i),w/h)
   const cam=new PerspectiveCamera(q.fov,w/h,.05,22500)
   cam.up.set(0,0,1)
   cam.position.set(...q.p)
   cam.lookAt(...q.target)
   cam.updateMatrixWorld()
   for(const m of landmarks({parts},i)){
    const p=new Vector3(...m.p).project(cam)
    assert.ok(Math.abs(p.x)<.967&&Math.abs(p.y)<.88&&p.z<1,m.name+' '+w+'x'+h+' '+JSON.stringify(p))
   }
  }
 }
 delete globalThis.window
})

test('roots of shoreline trees and ledges land on dry ground in the lake database',()=>{
 const inside=(x,y,line)=>{
  let state=false
  for(let j=1;j<line.length;j++){
   const [a,b]=line[j-1],[c,d]=line[j]
   if((b>y)!==(d>y)&&x<a+(c-a)*(y-b)/(d-b))state=!state
  }
  return state
 }
 const roots=parts.filter(p=>p.name.startsWith('Rime '))
 assert.ok(roots.length>1300)
 let main=0,islets=0
 for(const p of roots){
  const [e,n]=rot([...point(p),0],meta.north)
  if(!inside(e,n,scene.front)){main++;continue}
  // A second island within Xiaoyingzhou's pond is dry land as well.
  // Only the parent island (index 1) is cut by that pond.
  const dry=scene.land.some((q,i)=>inside(e,n,scene.facing[i]||q)&&
    (i!==1||!scene.nested.some(hole=>inside(e,n,hole))))
  assert.ok(dry,p.name+' '+e+' '+n)
  islets++
 }
 assert.ok(main>500&&islets>400)
 console.log('Independent tree and rock placements, outer shore',main,'islets',islets)
})
