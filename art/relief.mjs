// Interchange for Blender. Bytes are 12 little-endian floats per element.
// Keep placement and palette logic in a single source shared by both renderers.
import {readFileSync as read,writeFileSync as save,mkdirSync} from 'node:fs'
import {assemble,stride,classes,styles} from '../game/relief/blocks.js'
import {resolve,dirname} from 'node:path'
import {fileURLToPath} from 'node:url'
import assert from 'node:assert/strict'
const root=resolve(dirname(fileURLToPath(import.meta.url)),'..')
const out=resolve(root,'work')
mkdirSync(out,{recursive:true})
const site=JSON.parse(read(resolve(root,'art/site/relief.json'),'utf8'))
const gain=4
const {blocks,points}=assemble(site,read(resolve(root,'art/site/relief.bin')),gain)
const elements=blocks.length/stride
const names=[...points.map(p=>p.name),...classes]
const totals=names.map(()=>0)
const binary=Buffer.alloc(blocks.byteLength)
for(let i=0;i<blocks.length;i+=stride){
 assert.ok(blocks[i+11]>0&&blocks[i+11]<=names.length)
 totals[blocks[i+11]-1]++
 for(let k=0;k<stride;k++)binary.writeFloatLE(blocks[i+k],(i+k)*4)
}
assert.ok(totals.every(n=>n>0))
save(resolve(out,'lake-table.bin'),binary)
save(resolve(out,'lake-table.json'),JSON.stringify({site,points,names,totals,styles,gain,elements,stride},null,1))
console.log(elements,'bodies and studs',totals.join(','))
