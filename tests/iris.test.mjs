import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {Iris,focalDepth} from '../game/graphics/iris.js'
const wasm=readFileSync('static/iris.wasm')
function checker(w,h){
 const rgb=new Uint8Array(w*h*4).fill(255),z=new Float32Array(w*h)
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){
  const k=y*w+x
  z[k]=.09+.58*(x/w)+.002*(y%9)
  rgb[k*4]=x&255;rgb[k*4+1]=y&255;rgb[k*4+2]=(x^y)&255
 }
 return {rgb,z}
}
function expose(plate,focus,power){
 const dst=new Uint8Array(plate.w*plate.h*4)
 for(const [i,part] of plate.bands(focus,power))dst.set(part,i*plate.w*4)
 return dst
}
test('median spot meter rejects isolated holes and stays inside all four corners',()=>{
 const w=3,h=3,z=new Float32Array([.5,.5,.5,.5,0,.5,.5,.5,.5])
 for(const p of [[0,0],[0,1],[.5,.5],[1,0],[1,1],[-1,3]])assert.equal(focalDepth({w,h,z},...p),.5)
})
test('zero aperture and in-plane focus are colour-exact across strip boundaries',async()=>{
 const w=281,h=344,{rgb,z}=checker(w,h)
 const lab=await Iris.open(wasm)
 assert.deepEqual(expose(lab.load(w,h,rgb,z),.52,0),rgb)
 z.fill(.5)
 assert.deepEqual(expose(lab.load(w,h,rgb,z),.5,1),rgb)
})
test('a row, 64 rows or a full image give the same aperture and no seams',async()=>{
 const w=151,h=161,{rgb,z}=checker(w,h)
 const results=[]
 for(const rows of [1,64,h]){
  const lab=await Iris.open(wasm)
  lab.rows=rows
  results.push(expose(lab.load(w,h,rgb,z),lab.at(.44,.6),1))
 }
 assert.deepEqual(results[0],results[1])
 assert.deepEqual(results[1],results[2])
})
test('sharp foreground occludes the far field, blurred foreground spreads across its edge',async()=>{
 const w=180,h=163,lab=await Iris.open(wasm)
 const {rgb,z}=checker(w,h)
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){
  const k=y*w+x
  z[k]=x<90?.5:.125
  rgb.set(x<90?[225,15,20,255]:[0,42,226,255],k*4)
 }
 lab.load(w,h,rgb,z)
 const a=expose(lab,.5,1),b=expose(lab,.125,1)
 for(const y of [61,62,63,64,65,128]){
  const k=4*(w*y+90)
  assert.deepEqual(a.slice(k-4,k),rgb.slice(k-4,k))
  assert.ok(b[k]>40&&b[k]<225)
  assert.deepEqual(b.slice(k+56,k+60),rgb.slice(k+56,k+60))
 }
})
test('the eight blades produce equal horizontal and vertical radii on a narrow print',async()=>{
 const w=181,h=327,lab=await Iris.open(wasm)
 const {rgb,z}=checker(w,h)
 const at=(x,y)=>((y+161)*w+x+90)*4
 rgb.fill(0);z.fill(.0625);rgb.fill(255,at(0,0),at(0,0)+3)
 const image=expose(lab.load(w,h,rgb,z),1,1)
 const a=image[at(0,0)]
 assert.ok(a>0&&a<255)
 assert.equal(a,image[at(0,6)])
 assert.equal(a,image[at(-6,0)])
 assert.equal(image[at(6,6)],0)
})
