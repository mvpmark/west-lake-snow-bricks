// A freestanding Blender model. Its lever operates a Possibility, never
// the player's journal. The clearance, axes and hand angle agree with the
// bevelled wheels in art/dial.py. No part of this is visible before the turn.
import {Vector3,Matrix4,PerspectiveCamera} from 'three'
import {gunzipSync} from 'fflate'
import {modes} from '../heart.js'
import {Buffers} from './soft.js'
export const states=modes
const factor=new Vector3(1,1,1)
const T=Math.tan(Math.PI/15)
const trim=x=>Math.max(0,Math.min(1,x))
export const wheel=m=>3*Math.PI/4-states.indexOf(m)*Math.PI/2
export const unwrap=(start,goal)=>start+Math.atan2(Math.sin(goal-start),Math.cos(goal-start))
export const handAngle=(start,goal,t)=>{
 const a=unwrap(start,goal)
 const s=trim((t-.11)/.818)
 const travel=s*s*s*(10+s*(6*s-15))
 const lift=Math.sin(Math.PI*s)
 return start+(a-start)*travel+(Math.abs(a-start)<.01?.216:0)*lift*lift
}
export const pinion=a=>Math.PI/16-3.5*a
export const home=()=>({yaw:.202,pitch:1.053,zoom:1,open:0,x:0,y:0})
function archive(dst,source){
 const a=gunzipSync(source)
 if(a[0]!==68||a[1]!==73||a[2]!==65||a[3]!==76)throw Error('Instrument')
 const n=new DataView(a.buffer,a.byteOffset).getUint32(4,true)
 const data=JSON.parse(new TextDecoder().decode(a.subarray(8,n+8)))
 let p=8+n
 const parts=data.models.map(([count,n])=>{
  const src=dst.alloc(count*24),addr=dst.alloc(n*4)
  const input=new Int16Array(a.buffer,a.byteOffset+p,8*count)
  const vertices=new Float32Array(dst.buffer,src,6*count)
  const attrs=new Uint8Array(dst.buffer,src,24*count)
  for(let i=0;i<count;i++){
   const t=i*8
   for(let k=0;k<3;k++)vertices[i*6+k]=input[t+k]/4096
   for(let k=0;k<9;k++)attrs[i*24+12+k]=a[p+i*16+6+k]
  }
  p+=count*16
  const indices=new Uint16Array(a.buffer,a.byteOffset+p,n)
  new Uint32Array(dst.buffer,addr,n).set(indices)
  p+=n*2
  return {src,addr,n}
 })
 if(p!==a.length)throw Error('Truncated instrument')
 return data.entries.map(o=>({...o,...parts[o.mesh],matrix:new Matrix4()}))
}
// Fit the body to the viewing cone. The skiff, windlass and lifted seals
// remain inside this envelope even in the open position.
function lens(camera,view,aspect){
 const {pitch:p,yaw:a,open,zoom}=view
 const forward=new Vector3(Math.sin(a)*Math.cos(p),-Math.cos(a)*Math.cos(p),Math.sin(p))
 const u=new Vector3(Math.cos(a),Math.sin(a),0)
 const v=new Vector3().crossVectors(forward,u)
 const target=new Vector3(0,-.592,1.012+1.31*open)
 let dist=0
 const point=new Vector3()
 for(const x of [-1,1])for(const y of [-1,1]){
  for(const [dx,dy,z]of [[3.811,4.455,.032],[3.795,4.456,.709],[3.451,4.088,1.721+open*2.15],[2.021,2.021,2.327+open*3.12]]){
   point.set(x*dx,y*dy-.635,z).sub(target)
   const d=point.dot(forward)+Math.max(Math.abs(point.dot(u))/aspect,Math.abs(point.dot(v)))/T
   dist=Math.max(dist,d)
  }
 }
 const distance=dist*1.067/zoom
 target.addScaledVector(u,2*distance*T*view.x*aspect).addScaledVector(v,2*distance*T*view.y)
 camera.aspect=aspect
 camera.position.copy(forward).multiplyScalar(distance).add(target)
 camera.lookAt(target);camera.updateProjectionMatrix();camera.updateMatrixWorld()
}
export class Movement extends Buffers{
 static async create(wasm,bundle){
  const {instance}=await WebAssembly.instantiate(wasm)
  return new Movement(instance.exports,bundle)
 }
 constructor(api,src){
  super(api)
  this.camera=new PerspectiveCamera(24,1,.04,200)
  this.camera.up.set(0,0,1)
  this.settings=this.alloc(128*4)
  this.parts=archive(this,src).sort((a,b)=>Number(this.moving(a))-Number(this.moving(b)))
  this.command=this.alloc(this.parts.length*84)
  this.mobile=this.parts.findIndex(o=>this.moving(o))
  this.mark=this.cursor
 }
 moving(o){return o.id>0&&o.id<21}
 place(view,turn){
  const {command,parts}=this
  const f=new Float32Array(this.buffer,command,21*parts.length)
  const ids=new Uint32Array(this.buffer,command,21*parts.length)
  let k=0
  for(const o of parts){
   const id=o.id
   const raised=id>=1&&id<=4?turn.heights[id-1]*.157:id===turn.key?-.089*turn.depth:0
   const angle=(id===5||id===10)?turn.angle:id>=6&&id<=9?pinion(turn.angle):o.a
   o.matrix.makeRotationZ(angle)
   if(o.s!==1)o.matrix.scale(factor.setScalar(o.s))
   o.matrix.setPosition(o.p[0],o.p[1],o.p[2]+view.open*o.level+raised)
   f.set(o.matrix.elements,k)
   ids[k+16]=6|((id||31)<<8)
   ids[k+17]=0;ids[k+18]=o.src;ids[k+19]=o.addr;ids[k+20]=o.n
   k+=21
  }
 }
 draw(w,h,view,turn,fast=false){
  const {api,camera,parts,command,mobile}=this
  // Switching only the proposed input changes the gold ring. The base
  // image and its picking / depth buffers are still a matched set.
  const raster=fast?null:JSON.stringify([w,h,view,turn])
  if(raster&&this.last===raster)return this.image
  this.image=this.last=null
  lens(camera,view,w/h)
  const shadowSize=fast?0:Math.min(1592,Math.max(586,Math.round(Math.sqrt(w*h)*1.011)))
  const bytes=w*h*4
  this.cursor=this.mark
  const out=this.alloc(bytes),depth=this.alloc(bytes),tags=this.alloc(bytes),shadow=this.alloc(shadowSize*shadowSize*4)
  const params=new Float32Array(this.buffer,this.settings,128)
  this.place(view,turn)
  params.set(camera.matrixWorld.elements)
  params[16]=h*.5/T;params[17]=.04
  params.set([0,-.635,1.05+1.34*view.open,6.49,0,0,.9-.58*view.open,0,.192,0,.169],24)
  api.frame(w,h,out,depth,this.settings,0,0,0,0,0)
  api.studio(tags,0)
  const fixed=JSON.stringify([w,h,view])
  const back=new Uint8Array(this.buffer,out,tags+bytes-out)
  if(fast&&fixed===this.cache?.key){
   back.set(this.cache.raw)
   api.meshes(command+mobile*84,parts.length-mobile)
  }else if(fast){
   api.meshes(command,mobile)
   this.cache={key:fixed,raw:back.slice()}
   api.meshes(command+mobile*84,parts.length-mobile)
  }else{
   this.cache=null
   api.meshes(command,parts.length)
  }
  api.printModel(command,parts.length,shadow,shadowSize,0)
  this.w=w;this.h=h;this.tags=new Uint32Array(this.buffer,tags,w*h)
  this.last=raster
  return this.image=new Uint8ClampedArray(this.buffer,out,w*h*4)
 }
 hit(u,v){
  return this.tags?.[Math.floor(v*this.h)*this.w+Math.floor(u*this.w)]||0
 }
 project(x,y,z){
  const p=new Vector3(x,y,z).project(this.camera)
  return [(1+p.x)*.5,(1-p.y)*.5]
 }
 indicator(turn){
  const [x,y]=[.687*Math.cos(turn.angle),.687*Math.sin(turn.angle)]
  const z=1.945+turn.open*3.12
  return this.project(x,y,z)
 }
}
