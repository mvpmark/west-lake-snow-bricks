// File bridge for the native animation. The browser and authoring file
// consume identical labels, order, registration, pitch and separation vectors.
import {Studio} from '../game/graphics/studio.js'
import {lakeArchive} from '../game/graphics/read.js'
import {cabinets} from '../game/kits.js'
import {mkdirSync,readFileSync,writeFileSync} from 'node:fs'
import {fileURLToPath} from 'node:url'
process.chdir(fileURLToPath(new URL('..',import.meta.url)))

const data=key=>new Uint8Array(readFileSync('static/'+key))
const {instance}=await WebAssembly.instantiate(data('lake.wasm'))
const archive=await lakeArchive(data('huxin.snow'))
const desk=new Studio(instance.exports,archive)
const sets=cabinets.map(kit=>{
 desk.loadKit(kit)
 const groups=kit.steps.map(([name,note])=>[name,note])
 return {
  key:kit.key,name:kit.name,groups,yaw:kit.yaw,pitch:kit.pitch,
  pieces:desk.parts.map(o=>[o.id,o.key,o.number,o.label,o.layer,o.matrix,o.travel.toArray()])
 }
})
mkdirSync('work',{recursive:true})
writeFileSync('work/assembly.json',JSON.stringify(sets))
// A plain, locally readable companion index. Do not rely on CSV programs
// preserving leading zeroes: the searchable object prefix contains the ID.
const columns=['套组','层','层名','套内编号','零件','该层同类件数','Blender 对象前缀','源网格','网格内编号','游戏网址片段']
const csv=[columns]
for(const {key,name,pieces,groups} of sets){
 const bins=groups.map(()=>new Map())
 for(const [,,,label,n] of pieces)bins[n].set(label,1+(bins[n].get(label)||0))
 for(const [id,source,local,label,n] of pieces.slice().sort((a,b)=>a[4]-b[4]||a[0]-b[0])){
  csv.push([name,n+1,groups[n][0],id,label,bins[n].get(label),
   name+' #'+String(id).padStart(4,'0'),source,local,'#kit='+key+'&part='+id])
 }
}
const lines=csv.map(row=>row.map(value=>{
 const word=String(value)
 if(/^[=+@-]/.test(word))throw new Error('Unexpected formula-like catalogue entry')
 return '"'+word.replaceAll('"','""')+'"'
}).join(','))
writeFileSync('work/Pieces.csv','\ufeff'+lines.join('\r\n')+'\r\n')
console.log('Layers',sets.map(k=>k.groups.length),'Native pieces',sets.map(k=>k.pieces.length))
