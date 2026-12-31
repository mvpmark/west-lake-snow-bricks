import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {assemble,stride,world,visitors} from '../game/relief/blocks.js'
import {route,heading} from '../game/passage.js'
import {rot} from '../game/graphics/camera.js'
import {Channels} from '../game/channels.js'
const read=name=>readFileSync(new URL('../'+name,import.meta.url))
const json=name=>JSON.parse(read(name))
const site=json('art/site/relief.json'),cells=read('art/site/relief.bin')
const lake=json('art/site/lake.json')
const grid=(x,y)=>{const [i,j]=world(site,x,y);return Math.floor(i+76)+152*Math.floor(j+76)}
const data=assemble(site,cells)
test('geographic plate follows the comparison frame and modern map coordinate basis',()=>{
 const f=json('docs/framing.json').lake
 assert.deepEqual(site.origin,lake.origin)
 assert.deepEqual(site.centre,f.centre)
 assert.equal(site.size*site.pitch,f.width)
 assert.equal(site.scene,json('docs/plates/checkpoints.json').scene)
 assert.equal(cells.length,152*152*4)
 assert.equal(data.kind[grid(0,0)],4)
 assert.equal(data.kind[grid(-275,25)],0)
 assert.deepEqual(site.stones,Object.values(lake.pond.stones))
 for(const [x,y]of site.stones)assert.equal(data.kind[grid(x,y)],0)
 assert.equal(site.rails.length,Object.keys(lake.pond.piers).length)
 for(const [name,p] of Object.entries(lake.gaps)){
  const bridge=site.points.find(k=>k.name===name)
  assert.deepEqual([bridge.x,bridge.y],p.centre)
  assert.equal(data.kind[grid(bridge.x,bridge.y)],6)
 }
 for(const [name,xy]of Object.entries(lake.marks)){
  const p=site.points.find(k=>k.name===name)
  assert.deepEqual([p.x,p.y],xy)
 }
})
test('sand table departure and orientation agree with story and navigable water',()=>{
 const p=visitors(site).at(-1),start=route(0)
 const [e,n]=rot(start,lake.pavilion.angle)
 assert.ok(Math.hypot(p.x-e,p.y-n)<.001)
 assert.ok(Math.abs(p.angle-heading(0)-lake.pavilion.angle-Math.PI/2)<1e-6)
 assert.ok(new Channels().cell(start)>=0)
 assert.equal(data.kind[grid(e,n)],0)
 assert.equal(data.points.length,15)
 assert.equal(Math.round(Math.hypot(data.points[6].x,data.points[6].y)/10)*10,1540)
})
test('plate courses stay positive, indexed and under the projection budget at every height',()=>{
 let prior=null
 for(let gain=1;gain<=8;gain++){
  const {blocks,points,kind,height}=gain===4?data:assemble(site,cells,gain)
  assert.equal(blocks.length%stride,0)
  assert.ok(blocks.length/stride<65536)
  assert.equal(points.length,15)
  const counts=new Uint32Array(20)
  for(let i=0;i<blocks.length;i+=stride){
   assert.ok(blocks[i+3]>0&&blocks[i+4]>0&&blocks[i+5]>0)
   assert.ok(Math.abs(Math.hypot(blocks[i+6],blocks[i+7])-1)<1e-6)
   assert.ok(blocks[i+8]>=0&&blocks[i+8]<=0xffffff)
   const p=blocks[i+11]
   assert.ok(p>0&&p<20&&p%1===0)
   counts[p]++
  }
  assert.ok(counts.slice(1).every(n=>n>0))
  for(let i=0;i<height.length;i++){
   if(!kind[i])assert.equal(height[i],0)
   if(prior)assert.ok(height[i]>=prior[i])
  }
  prior=height
 }
})
test('software relief has real depth and selectable objects at steep and flat angles',async()=>{
 const {instance:{exports:m}}=await WebAssembly.instantiate(read('static/relief.wasm'))
 const {blocks,points}=data
 const n=blocks.length/stride
 assert.equal(n,50259)
 assert.ok(n<m.capacity())
 new Float32Array(m.memory.buffer,m.data(),blocks.length).set(blocks)
 m.sun(n)
 assert.equal(m.picture(n,9000,9000,0,0,1,1,0,0,1,0),0)
 const w=468,h=468
 for(const [az,el]of [[0,Math.PI/2],[.541,.872],[-2.487,.22],[Math.PI/2,.755]]){
  const c=Math.cos(az),s=Math.sin(az),u=Math.cos(el),v=Math.sin(el),k=2.11
  const out=m.picture(n,w,h,w/2,h/2,k,c,s,u,v,0)
  assert.ok(out)
  const tags=new Uint8Array(m.memory.buffer,m.groups(),w*h)
  const z=new Float32Array(m.memory.buffer,m.zbuffer(),w*h)
  const pixels=new Uint8Array(m.memory.buffer,out,w*h*4)
  assert.ok(tags.some(t=>t===19))
  assert.ok(tags.some(t=>t===16))
  assert.ok(tags.some(t=>t===18))
  assert.ok(z.every(Number.isFinite))
  assert.ok(tags.every((t,i)=>t?pixels[4*i+3]===255:pixels[4*i+3]===0))
  if(el===Math.PI/2){
   for(const [i,p]of points.entries())assert.ok(tags.includes(i+1),p.name)
   for(let j=78;j<390;j++)for(let i=78;i<390;i++)assert.ok(tags[j*w+i]>0)
  }
 }
})
