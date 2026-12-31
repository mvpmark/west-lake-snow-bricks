import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {lakeArchive} from '../game/graphics/read.js'
import {cabinets,lacquers,paintHull} from '../game/kits.js'
import {capacity} from '../game/bookmarks.js'
import {SeatPlan} from '../game/seatplan.js'
import {Studio,cleanView} from '../game/graphics/studio.js'

const lake=await lakeArchive(new Uint8Array(readFileSync('static/huxin.snow')))
const kits={boat:469,hall:6179,guest:342,plum:99,bell:20,pine:1302}
const {instance}=await WebAssembly.instantiate(readFileSync('static/lake.wasm'))
const canvas=()=>({getContext:()=>({putImageData(){}})})
globalThis.document={createElement:canvas}
globalThis.ImageData=class {}
const stage=new Studio(instance.exports,lake)

test('every triangle in a tagged mould has a single, addressable part id',()=>{
 assert.equal(lake.info.pitch,.32)
 let n=0
 for(const [index,mesh] of lake.info.structures.entries()){
  if(!mesh.pieces)continue
  n++
  const geo=lake.records[index][0],label=geo.attributes.piece.array
  const indices=geo.index.array,ids=new Set()
  for(let k=0;k<indices.length;k+=3){
   const a=label[indices[k]]
   assert.equal(a,label[indices[k+1]],mesh.key)
   assert.equal(a,label[indices[k+2]],mesh.key)
   if(!ids.has(a))assert.ok(mesh.pieces[a-1],mesh.key)
   ids.add(a)
  }
  assert.equal(ids.size,mesh.pieces.length,mesh.key)
 }
 assert(n>80)
})
test('changing the lacquer keeps the mould, lettering and gold fittings intact',()=>{
 const hull=paintHull(lake,0),p=hull.attributes.pigment.array
 const first=p.slice(),indices=hull.index.array.slice()
 const names=lake.info.structures.find(s=>s.key===hull.name).pieces
 const colours=new Set()
 for(let j=0;j<lacquers.length;j++){
  paintHull(lake,j)
  let k=0
  for(let v=0;v<hull.attributes.piece.count;v++){
   const piece=names[hull.attributes.piece.array[v]-1]
   if(piece==='舷条')k=v*4
   if(!['舷条','蓝边','舷钉'].includes(piece))for(let b=0;b<4;b++)assert.equal(first[v*4+b],p[v*4+b])
  }
  colours.add(p.slice(k,k+3).join('.'))
 }
 assert.equal(colours.size,lacquers.length)
 paintHull(lake,0)
 assert.deepEqual(p,first)
 assert.deepEqual(hull.index.array,indices)
})
for(const kit of cabinets)test('build, pick and isolate every layer of '+kit.name,()=>{
 stage.loadKit(kit)
 assert.equal(stage.parts.length,kits[kit.key])
 assert.equal(stage.groups.flat().length,stage.parts.length)
 assert.deepEqual(stage.groups.map(a=>a.length),capacity[kit.key])
 for(const [i,parts] of stage.groups.entries()){
  assert(parts.length)
  for(const p of parts)assert(Number.isFinite(p.travel.length())&&p.id>0&&p.layer===i)
  const v=cleanView(kit)
  v.group=i
  stage.draw(v,243,172)
  const tags=stage.hits.slice()
  const index=tags.findIndex(id=>id>0)
  assert(index>=0,kit.steps[i][0])
  const pick=stage.pick((index%243+.5)/243,(Math.floor(index/243)+.5)/172)
  assert.equal(pick.layer,i)
  v.group=-1;v.focus=pick.id;v.alone=true
  stage.draw(v,215,147)
  assert(stage.hits.some(id=>id===pick.id),kit.steps[i][0])
  assert(stage.hits.every(id=>!id||id===pick.id))
 }
 for(const aspect of [.711,1.883]){
  for(const spread of [0,1]){
   const w=Math.round(324*aspect),h=324
   stage.draw({...cleanView(kit),spread},w,h)
   const tags=stage.hits
   if(!spread){
    // One target on every actual part, under both phone and desktop framing.
    // A held piece should track the pointer with no parallax at this depth.
    for(const part of stage.parts){
     const {u,v}=stage.project(part)
     assert.ok(u>0&&v>0&&u<1&&v<1,kit.key+' #'+part.id+' socket')
     const spot=stage.slide(part,.384,.307,w/h)
     const back=stage.project({pivot:part.pivot.clone().add(spot.offset)})
     assert(Math.abs(back.u-.384)<1e-6&&Math.abs(back.v-.307)<1e-6)
    }
   }
   assert(tags.some(Boolean))
   for(let j=0;j<h;j++)assert(!(tags[j*w]||tags[(j+1)*w-1]),kit.key+' x')
   for(let j=0;j<w;j++)assert(!(tags[j]||tags[(h-1)*w+j]),kit.key+' y')
  }
 }
})

test('all 8,411 bench locations can be fastened by hand, in any layer order',()=>{
 let n=0
 for(const kit of cabinets){
  stage.loadKit(kit)
  let book=new SeatPlan(stage.groups)
  const seen=new Set()
  for(let i=stage.groups.length-1;i>=0;i--){
   book.visit(i)
   assert.equal(book.current,stage.groups[i][0])
   const part=book.place()
   assert.equal(part,stage.groups[i][0])
   if(stage.groups[i].length>1){
    const mark=book.added,last=book.current
    book.complete()
    assert.equal(book.added,mark)
    assert.equal(book.current,null)
    book=new SeatPlan(stage.groups,JSON.parse(JSON.stringify(book.record)))
    assert.ok(book.undo())
    assert.equal(book.current,last)
    assert.equal(book.added,mark)
   }
   assert.ok(book.undo());assert.equal(book.current,part)
   while(book.current){
    const item=book.place()
    assert.equal(item.layer,i)
    assert.equal(seen.has(item.id),false)
    seen.add(item.id)
    n++
   }
   assert.equal(book.complete(),false)
  }
  assert.ok(book.done)
  assert.equal(book.present,book.added)
  assert.equal(book.present,kits[kit.key])
  assert.equal(book.seated().length,seen.size)
  assert.ok(book.seated().every(o=>seen.has(o.id)))
  assert.equal(book.next(),false)
  book.resetLayer()
  book.visit(-1)
  assert.ok(book.next());assert.equal(book.level,0)
  assert.equal(book.current,stage.groups[0][0])
 }
 assert.equal(n,8411)
})

test('invalid stored counts never select an absent seat',()=>{
 const groups=[[1,2],[3,4,5],[6]]
 const p=new SeatPlan(groups,{level:77,hand:['1',2.7,947],fill:[1,true,true]})
 assert.equal(p.level,0)
 assert.deepEqual(p.seated(),[3,4,5,6])
 assert.equal(p.added,1)
 assert.equal(p.current,1)
 assert.equal(p.undo(),false)
 assert.equal(new SeatPlan(groups,null).present,0)
})

test('the real 25-piece lantern changes the lighting, but never the kit or its snow surface',()=>{
 const W=368,H=260
 const get=()=>new Uint8Array(stage.buffer,stage.out,W*H*4).slice()
 const kit=cabinets.find(k=>k.key==='bell')
 stage.loadKit(kit)
 const view=cleanView(kit),ids=stage.parts.map(p=>p.id)
 stage.draw(view,W,H)
 const day=get()
 view.wick={x:.288,y:.234}
 stage.draw(view,W,H)
 const left=get(),map=stage.hand.chart
 assert.equal(stage.hand.parts.length,25)
 assert.equal(stage.hand.parts[0].label,'灯芯')
 assert.equal(stage.hand.parts.at(-1).label,'灯穗')
 assert.ok(stage.hand.parts.every(p=>p.id===0))
 assert.ok(stage.hits.every(id=>id<21))
 assert.ok(map.values.some(h=>h>0))
 assert.ok(map.values.some(h=>h< -9999))
 view.wick={x:.734,y:.721}
 stage.draw(view,W,H)
 let difference=0,count=0
 const right=get()
 for(let i=0;i<W*H;i++){
  if(stage.hits[i]!==4)continue
  count++
  if(Math.abs(left[4*i]-right[4*i])>12)difference++
 }
 assert.ok(difference>count*.27,[difference,count])
 assert.equal(stage.hand.chart,map)
 view.yaw=1.201
 stage.draw(view,W,H)
 assert.equal(stage.hand.chart,map)
 view.spread=1
 stage.draw(view,W,H)
 assert.notEqual(stage.hand.chart,map)
 assert.notDeepEqual(stage.hand.chart.values,map.values)
 const clean=cleanView(kit)
 stage.draw(clean,W,H)
 assert.deepEqual(stage.parts.map(p=>p.id),ids)
 assert.ok(Buffer.from(get()).equals(Buffer.from(day)))
})
