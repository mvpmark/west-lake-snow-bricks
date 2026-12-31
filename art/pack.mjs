// Loss-bounded position quantisation, linked instance records and three LOD index streams.
// Run after export.py. All layout numbers below are little endian.
import { readFileSync, writeFileSync } from 'node:fs'
import { gzipSync } from 'node:zlib'
import { MeshoptEncoder as E, MeshoptSimplifier as S } from 'meshoptimizer'
import { fileURLToPath } from 'node:url'
process.chdir(fileURLToPath(new URL('..',import.meta.url)))
const input='work/mesh/'
const read=(f,T=Uint8Array)=>{let buf=readFileSync(input+f);return new T(buf.buffer.slice(buf.byteOffset,buf.byteOffset+buf.byteLength))}
const map=JSON.parse(readFileSync(input+'map.json','utf8'))
await Promise.all([E.ready,S.ready])
const parts=[]
let cursor=0
function write(arr){const from=cursor;parts.push(arr);cursor+=arr.byteLength;return [from,arr.byteLength]}
function encodeIndices(ids){return write(E.encodeIndexBuffer(new Uint8Array(ids.buffer,ids.byteOffset,ids.byteLength),ids.length,4)).concat(ids.length)}
function simplify(index,points,colors,ratio,tolerance,force=false){
 const budget=Math.floor(index.length/3*ratio)*3
 if(budget>index.length-42)return index
 // Preserve silhouettes and colours. Restrict the more aggressive pass to distant vegetation.
 let [idx]=S.simplifyWithAttributes(index,points,3,colors,4,[.029,.028,.028,.012],null,Math.max(57,budget),tolerance,['Prune','Permissive'])
 if(force && idx.length>budget*1.47){
  const [lo]=S.simplifySloppy(index,points,3,null,budget,Math.max(tolerance,.063))
  if(lo.length>=Math.max(36,budget*.55)&&lo.length<idx.length)idx=lo
 }
 return idx.length<18?index:idx
}
for(const s of map.structures){
 const p=read(s.i+'.positions',Float32Array),a=read(s.i+'.shade'),index=read(s.i+'.indices',Uint32Array)
 const n=s.vertices,parts=s.pieces&&read(s.i+'.parts',Uint16Array)
 if(index.length!==s.elements||p.length!==3*n||a.length!==12*n)throw new Error('unexpected object layout')
 const min=[1e20,1e20,1e20],max=[-1e20,-1e20,-1e20]
 for(let i=0;i<n;i++)for(let j=0;j<3;j++){
  const x=p[i*3+j];min[j]=Math.min(min[j],x);max[j]=Math.max(max[j],x)
 }
 s.min=min;s.extent=max.map((v,i)=>v-min[i])
 const [remap,unique]=E.reorderMesh(index,true,true)
 const records=new Uint8Array(unique*20),xy=new Uint16Array(records.buffer)
 const point=new Float32Array(unique*3),color=new Float32Array(unique*4)
 for(let i=0;i<n;i++){
  const k=remap[i];if(k>=unique)continue
  for(let j=0;j<3;j++){
   const x=p[i*3+j]
   point[k*3+j]=x
   xy[k*10+j]=Math.round((x-min[j])/(s.extent[j]||1)*65535)
   color[k*4+j]=a[i*12+j+4]/255
  }
  if(parts)xy[k*10+3]=parts[i]
  color[k*4+3]=a[i*12+8]/255
  records.set(a.subarray(i*12,i*12+12),k*20+8)
 }
 s.vertices=unique
 s.data=write(E.encodeVertexBuffer(records,unique,20))
 let coarse=index,mid=index
 const trees=['grove','garden','under','detail','wayside'].includes(s.zone)||s.zone==='verge'||s.key.startsWith('Bank canopy')||s.key.startsWith('Masonry')
 const wood=s.zone==='woodland'
 const monument=/^(Arch|Baochu|Leifeng|Red galleries|Hillside )/.test(s.key)
 const basin=s.zone==='basin',person=['passenger','guests'].includes(s.zone)
 const skip=['Lakeshore','Dike','Isle','Tablet','Terrace','Couplet','Baluster','PiercedRail'].includes(s.key)
 if(index.length>570&&!skip){
  const budget=s.zone==='verge'?.222:wood?.339:trees?.246:basin?.353:person?.482:.369
  const tolerance=trees?.0184:basin?.0024:.024
  mid=simplify(index,point,color,budget,monument?.021:tolerance,trees||monument||wood)
  coarse=simplify(index,point,color,wood?.096:trees?.054:monument?.057:basin?.095:.099,trees?.049:monument?.046:basin?.0052:.048,trees||person||monument||wood)
 }
 if(coarse.length>mid.length)coarse=mid
 const hi=encodeIndices(index)
 const lo=coarse.length===index.length?hi:encodeIndices(coarse)
 s.lods=[hi,mid.length===index.length?hi:mid.length===coarse.length?lo:encodeIndices(mid),lo]
 console.log(s.key,hi[2]/3,'>',s.lods[1][2]/3,'>',lo[2]/3)
}
const shade=read('shade.rg')
map.field=write(shade).concat(Math.sqrt(shade.length/2))
const header=Buffer.from(JSON.stringify(map))
const lead=Buffer.alloc(8)
lead.write('HXT3')
lead.writeUInt32LE(header.length,4)
const stream=Buffer.concat([lead,header,...parts]),z=gzipSync(stream,{level:9})
console.log(map.objects.length,'objects /',map.structures.length,'geometries /',map.lights.length,'lights')
console.log('raw',stream.byteLength,'compressed',z.byteLength)
writeFileSync('static/huxin.snow',z)
