import test from 'node:test'
import {walking,walkTo,walkStep,Paths} from '../game/shore.js'
import {Lake}from '../game/graphics/lake.js'
import {Passage}from '../game/passage.js'
import {freshTour}from '../game/graphics/camera.js'
import {lakePart,identify} from '../game/graphics/pick.js'
import {Studio} from '../game/graphics/studio.js'
import {cabinets}from '../game/kits.js'
import {readFileSync as read} from 'node:fs'
import assert from 'node:assert/strict'
const W=1266,H=764
const c={getContext:()=>({putImageData(){}}),getBoundingClientRect:()=>({width:W,height:H})}
globalThis.ImageData=class{constructor(data){this.data=data}}
globalThis.window={innerWidth:W,innerHeight:H,devicePixelRatio:1}
globalThis.document={createElement:()=>c}
const cpu=read('static/lake.wasm')
const lake=await Lake.create(c,read('static/huxin.snow'),{quality:'paper',cpu})
const g=new Passage(),q=new Studio((await WebAssembly.instantiate(cpu)).instance.exports,lake)
let chosen=-1
lake.renderer.render=(sc,cam)=>sc.updateMatrixWorld()

// Use the same placement attributes, camera matrices and export as the
// shipped game. Coordinates are screen fractions of a 1266 × 764 viewport.
function look(k,foot=null){
 const t=freshTour(k)
 if(foot)t.foot=foot
 lake.render(g,{x:0,y:0},t,true)
}
function piece(u,v,key,id,label){
 const hit=lakePart(lake,u,v)
 if(key==null)return assert.equal(hit,null)
 assert.ok(hit,'expected '+key+' n°'+id)
 if(chosen!==hit.index){q.loadKit(cabinets[hit.index]);chosen=hit.index}
 const p=identify(q,hit)
 assert.deepEqual([q.kit.key,p.id,p.label],[key,id,label])
 if(!q.kit.once)assert.equal(p.source,hit.source)
}
test('the chime maps to its own tray in front of the eaves and corbels',()=>{
 look(2)
 piece(.5,.39,'bell',4,'钟壳')
 piece(.5,.72,'bell',20,'圆砖')
 piece(.61,.68,'hall',3894,'平板 1×3')
 piece(.32,.52,'hall',1659,'梁')
 look(1)
 piece(.5,.36,'hall',383,'覆雪斜板')
})
test('different placements of one white cup, kettle, stove and guest stay addressable',()=>{
 look(3)
 piece(.5,.5,'guest',205,'配件')
 piece(.32,.52,'guest',240,'青花盏')
 piece(.61,.68,'guest',204,'炭粒')
 look(4)
 piece(.5,.5,'boat',434,'外氅')
 piece(.5,.36,'boat',444,'六合帽')
 piece(.61,.68,'boat',155,'舷条')
 piece(.32,.52,null)
})
test('from the walking camera, a tiny blossom and the structure behind it are distinct',()=>{
 const f=walking(0),net=new Paths(lake.info)
 walkTo(f,net,1)
 for(let j=0;j<177;j++)walkStep(f,net,.258,[0,0])
 look(0,f)
 piece(.5,.5,'plum',27,'金色花托')
 piece(.5,.36,'plum',29,'花蕊')
 piece(.61,.68,'hall',6166,'光面砖')
 piece(.5,.72,'plum',13,'杆件')
 piece(.32,.52,null)
})
test.after(()=>lake.release())
