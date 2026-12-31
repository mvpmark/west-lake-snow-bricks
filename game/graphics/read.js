import { BufferGeometry, BufferAttribute, DataTexture, RGFormat, UnsignedByteType, LinearFilter, RedFormat, RepeatWrapping, LinearMipmapLinearFilter } from 'three'
import { MeshoptDecoder } from 'meshoptimizer/decoder'
import { gunzipSync } from 'fflate'

// An archive contains native Z-up metre coordinates, indexed meshes, placements,
// a 2-channel contact map and the unbaked acting pivots. No geographic rescaling.
export async function lakeArchive(bytes) {
 await MeshoptDecoder.ready
 const raw=gunzipSync(bytes)
 const dec=new TextDecoder()
 if(dec.decode(raw.subarray(0,4))!=='HXT3')throw new Error('不是湖心亭积木版的模型')
 const offset=new DataView(raw.buffer,raw.byteOffset,8).getUint32(4,true)+8
 const info=JSON.parse(dec.decode(raw.subarray(8,offset)))
 const segment=([a,b])=>raw.subarray(offset+a,offset+a+b)
 const set=(arr,k,normalized=false)=>new BufferAttribute(arr,k,normalized)
 const records=info.structures.map(s=>{
  const n=s.vertices,work=new Uint8Array(n*20),q=new Uint16Array(work.buffer)
  MeshoptDecoder.decodeVertexBuffer(work,n,20,segment(s.data))
  const p=new Float32Array(n*3),surf=new Int8Array(n*4)
  const parts=s.pieces?new Uint16Array(n):null
  const rgb=new Uint8Array(n*4),motion=new Uint8Array(n*4)
  for(let j=0;j<n;j++){
   const a=j*20,b=j*4
   for(let d=0;d<3;d++){
    p[j*3+d]=s.min[d]+q[j*10+d]*(s.extent[d]/65535)
    surf[b+d]=work[a+d+8]
   }
   if(parts)parts[j]=q[j*10+3]
   surf[b+3]=work[a+11]>>1
   for(let d=0;d<4;d++){
    rgb[b+d]=work[a+12+d]
    motion[b+d]=work[a+16+d]
   }
  }
  const attributes={position:set(p,3),surface:set(surf,4,true),pigment:set(rgb,4,true),gesture:set(motion,4,true)}
  if(parts)attributes.piece=set(parts,1)
  const cache={}
  return s.lods.map(stream=>{
   if(cache[stream[0]])return cache[stream[0]]
   const g=new BufferGeometry(),count=stream[2]
   const triangles=n<65535?new Uint16Array(count):new Uint32Array(count)
   MeshoptDecoder.decodeIndexBuffer(new Uint8Array(triangles.buffer),count,triangles.BYTES_PER_ELEMENT,segment(stream))
   for(const name in attributes)g.setAttribute(name,attributes[name])
   g.setIndex(set(triangles,1))
   g.name=s.key
   g.computeBoundingSphere()
   cache[stream[0]]=g
   return g
  })
 })
 const shade=new DataTexture(segment(info.field).slice(),info.field[2],info.field[2],RGFormat,UnsignedByteType)
 shade.magFilter=shade.minFilter=LinearFilter
 shade.needsUpdate=true
 return {info,records,shade}
}
export function random(seed=1632){
 let a=seed>>>0
 return ()=>{a^=a<<13;a^=a>>>17;a^=a<<5;return (a>>>0)/4294967296}
}
// One tile of periodic multi-octave noise supports wet wood, frost, moving haze
// and the longer capillary ripples. Values are evaluated at the four tile edges too.
export function fieldTexture(){
 const rng=random(3284)
 const N=256,field=new Float32Array(N*N)
 for(let scale=4;scale<=N;scale*=2){
  const cells=Float32Array.from({length:scale*scale},()=>rng())
  const f=(x,y)=>cells[(x%scale)+(y%scale)*scale]
  const k=N/scale,bias=.4*Math.pow(scale*.25,-.633)
  for(let y=0;y<N;y++)for(let x=0;x<N;x++){
   const a=Math.floor(x/k),b=Math.floor(y/k)
   const u=x/k-a,v=y/k-b,s=u*u*(3-2*u),t=v*v*(3-2*v)
   field[x+y*N]+=bias*((f(a,b)*(1-s)+f(a+1,b)*s)*(1-t)+(f(a,b+1)*(1-s)+f(a+1,b+1)*s)*t)
  }
 }
 const data=Uint8Array.from(field,x=>Math.max(0,Math.min(255,(x-.451)*511+128)))
 const map=new DataTexture(data,N,N,RedFormat,UnsignedByteType)
 map.wrapS=map.wrapT=RepeatWrapping
 map.magFilter=LinearFilter;map.minFilter=LinearMipmapLinearFilter
 map.generateMipmaps=true
 map.needsUpdate=true
 return map
}
