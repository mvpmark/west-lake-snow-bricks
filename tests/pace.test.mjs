import {test} from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import {Pace} from '../game/graphics/pace.js'

for(const paper of [true,false])test((paper?'CPU':'GPU')+' · quality adapts to sustained load and recovers slowly',()=>{
 const pace=new Pace(paper)
 let stamp=41
 pace.sample(stamp)
 const feed=(ms,n)=>Array.from({length:n},()=>pace.sample(stamp+=ms)).filter(Boolean).length
 assert.equal(feed(16.7,140),0)
 feed(495,1)
 assert.equal(feed(16.7,90),0)
 feed(1399,1)
 assert.equal(pace.pressure,0)
 assert.equal(feed(120,12),1)
 assert.equal(pace.pressure,1)
 assert.equal(feed(120,12),1)
 assert.equal(pace.pressure,2)
 feed(16.7,240)
 assert.equal(pace.pressure,2)
 assert.equal(feed(16.7,67),1)
 assert.equal(pace.pressure,1)
 assert.equal(feed(16.7,301),1)
 assert.equal(pace.pressure,0)
})

test('CPU · edge filter protects a straight line and shades a diagonal in both orientations',async()=>{
 const {instance:{exports:api}}=await WebAssembly.instantiate(fs.readFileSync('static/lake.wasm'),{})
 api.init()
 const width=74,height=55,pixels=width*height,offset=api.offset(),out=offset+2048,z=out+4*pixels
 api.memory.grow(2)
 new Float32Array(api.memory.buffer,offset,128)[16]=.01
 api.frame(width,height,out,z,offset,0,0,0,0,0)
 const rgba=new Uint32Array(api.memory.buffer,out,pixels)
 for(const [index,test] of [(x,y)=>x>33,(x,y)=>y>23,(x,y)=>x+3*y>93,(x,y)=>x*4+y>128].entries()){
  const a=Array.from(rgba,(_,i)=>test(i%width,i/width|0)?0xffeeeed5:0xff0b1008)
  rgba.set(a)
  api.edges()
  const touched=rgba.reduce((n,v,i)=>n+(v!==a[i]),0)
  assert(rgba.every(v=>(v>>>24)===255&&(v&255)>=8&&(v&255)<=213))
  if(index<2)assert.equal(touched,0)
  else assert(touched>25&&touched<pixels/5)
 }
})
