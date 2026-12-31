// A small second WASM instance holds just the current plate. It shares
// neither linear memory nor timing with the two real-time renderers.
export class Iris{
 static async open(bytes){
  const {instance}=await WebAssembly.instantiate(bytes)
  return new Iris(instance.exports)
 }
 constructor(lib){
  this.lib=lib
  this.rows=64
  lib.prepare()
 }
 load(w,h,pixels,z){
  if(w*h!==z.length||pixels.length!==4*w*h)throw Error('Bad focal plane')
  const lib=this.lib,start=lib.start(),n=w*h,rows=this.rows,mem=lib.memory
  const depth=start+n*4,scratch=depth+n*4,result=scratch+lib.scratch(w,rows)
  const bytes=result+rows*w*4
  if(bytes>mem.buffer.byteLength)mem.grow(Math.ceil((bytes-mem.buffer.byteLength)/65536))
  new Uint8Array(mem.buffer,start,4*n).set(pixels)
  this.z=new Float32Array(mem.buffer,depth,n)
  this.z.set(z)
  // Scale the maximum aperture to the camera distance for this composition.
  // This keeps refocusing the whole lake useful next to a 6 cm stud.
  const sample=[]
  for(let y=2;y<23;y++)for(let x=2;x<23;x++){
   sample.push(this.z[Math.floor((y+.5)*h/25)*w+Math.floor((x+.5)*w/25)])
  }
  sample.sort((a,b)=>a-b)
  this.scale=Math.max(.00056,sample[300]*.56)
  Object.assign(this,{w,h,start,depth,scratch,result})
  return this
 }
 at(u,v){return focalDepth(this,u,v)}
 *bands(focus,strength){
  const {lib,w,h,rows,start,depth,result,scratch}=this
  const max=Math.min(56,Math.floor(.0385*Math.min(w,h)*strength+.5))
  const slope=max/Math.max(focus*.81,this.scale)
  for(let y=0;y<h;y+=rows){
   const to=Math.min(h,y+rows)
   lib.glaze(start,depth,result,scratch,w,h,y,to,Math.max(0,y-max),Math.min(h,to+max),focus,slope,max)
   // A band is consumed before the following call overwrites its storage.
   yield [y,new Uint8ClampedArray(lib.memory.buffer,result,(to-y)*w*4)]
  }
 }
}
export function focalDepth({w,h,z},u,v){
 const x=Math.min(w-1,Math.max(0,Math.floor(u*w)))
 const y=Math.min(h-1,Math.max(0,Math.floor(v*h)))
 // Protect a fingertip from a lone sky pixel on a sloping edge.
 const samples=[]
 for(let j=Math.max(y-1,0);j<=Math.min(h-1,y+1);j++){
  for(let i=Math.max(x-1,0);i<=Math.min(w-1,x+1);i++)samples.push(z[j*w+i])
 }
 return samples.sort((a,b)=>a-b)[Math.floor(samples.length/2)]
}
