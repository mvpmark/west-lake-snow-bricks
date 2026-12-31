// WebAssembly drawing adapter. GPU and CPU paths both use Lake.pose(), cull() and the
// very same position/index/colour streams. Only the rasterisation and blending differ.
import { Matrix4, Frustum } from 'three'
const round=n=>(n+31)&~31
export class Buffers{
 constructor(exports){
  this.api=exports
  this.api.init()
  this.cursor=exports.offset()
  this.buffer=exports.memory.buffer
 }
 alloc(length){
  const offset=round(this.cursor)
  this.cursor=offset+length
  if(this.cursor>this.buffer.byteLength){
   this.api.memory.grow(Math.ceil((this.cursor-this.buffer.byteLength)/65536))
   this.buffer=this.api.memory.buffer
  }
  return offset
 }
 bytes(data){
  const ptr=this.alloc(data.byteLength)
  new Uint8Array(this.buffer,ptr,data.byteLength).set(new Uint8Array(data.buffer,data.byteOffset,data.byteLength))
  return ptr
 }
 vertexStream(geometry){
   const {position,pigment,surface,gesture}=geometry.attributes
   if(position.count>=150000)throw Error('Too many vertices in one mesh')
   const src=this.alloc(position.count*24)
   const b=new Uint8Array(this.buffer,src,position.count*24)
   const v=new Float32Array(this.buffer,src,position.count*6)
   for(let j=0;j<position.count;j++){
    const k=j*24
    for(let q=0;q<3;q++)v[j*6+q]=position.array[j*3+q]
    for(let d=0;d<4;d++){
     b[k+12+d]=surface.array[j*4+d]
     b[k+16+d]=pigment.array[j*4+d]
     b[k+20+d]=gesture.array[j*4+d]
    }
   }
   return src
 }
 repaint(geometry){
  const src=this.available.get(geometry)?.src
  if(src==null)return
  const p=geometry.attributes.pigment.array,b=new Uint8Array(this.buffer,src,p.length*6)
  for(let i=0;i<p.length;i+=4){
   const k=i*6+16
   b[k]=p[i];b[k+1]=p[i+1];b[k+2]=p[i+2]
  }
  this.staticReady=false
 }
}
export class Paper extends Buffers{
 static async make(canvas,bytes){
  const module=await WebAssembly.instantiate(bytes,{})
  return new Paper(canvas,module.instance.exports)
 }
 constructor(canvas,exports){
  super(exports)
  this.canvas=canvas
  this.context=canvas.getContext('2d',{alpha:false})
  this.antialias=true
  this.load=25
  this.available=new WeakMap()
  this.info={render:{triangles:0,calls:0},reset(){
   this.render.triangles=0;this.render.calls=0
  }}
  this.debug={}
  this.frustum=new Frustum()
  this.view=new Matrix4()
 }
 attach(lake){
  this.lake=lake
  this.opaque=[]
  this.live=[]
  const closed=/^(Offering \||Hands at|Fascia|RedLights|CloudPanel|TileRows|Rafters|JadeFoot|Dougong|Lattice|Plum|Willow|Pine|Baluster|PiercedRail|Rockery|Snowdrift|MooringLine|Thole|Sweep|Copper brazier|Face |Sleeve|Stove|Wine kettle|White cup|Porcelain|Kneeling|Mantle)/
  for(const m of lake.parts){
   m.userData.cullBack=closed.test(m.name)?8:['Isle','Terrace','Footpath'].includes(m.name)?16:0
   const dynamic=m.userData.track&&!/^(teapot|(guest|friend|child)\.robe)$/.test(m.userData.track)
   ;(dynamic||m.userData.ship?this.live:this.opaque).push(m)
  }
  this.command=this.alloc(84*lake.parts.length)
  this.params=this.alloc(128*4)
  const u=lake.uni
  this.grain=this.bytes(u.grain.value.image.data)
  this.shade=this.bytes(u.shade.value.image.data)
  this.points=this.alloc(128*3*4)
  this.shapes=this.alloc(128*2*4)
  for(const detail of lake.records){
   const src=this.vertexStream(detail[0])
   for(const geom of new Set(detail)){
    const ids=geom.index.array
    // Contiguous, immutable bounds after the indices. The workbench
    // continues to draw individual parts without this accelerator.
    const n=ids.length,size=this.api.rangeBytes?.(n)||0
    const index=this.alloc(n*4+size)
    new Uint32Array(this.buffer,index,n).set(ids)
    if(size)this.api.ranges(src,index,n)
    this.available.set(geom,{src,index,n,flag:size?32:0})
   }
  }
  this.start=this.cursor
 }
 setRenderTarget(target){this.target=target}
 setClearColor(){}
 setSize(w,h){
  this.canvas.width=this.width=w;this.canvas.height=this.height=h
  this.cursor=this.start
  this.config=[this.alloc(w*h*4),this.alloc(w*h*4)]
  const reflect=Math.ceil(w*.68)*Math.ceil(h*.68)
  this.mirror=[this.alloc(reflect*4),this.alloc(reflect*4)]
  const quarter=Math.ceil(w/4)*Math.ceil(h/4)*16
  this.focus=[this.alloc(quarter),this.alloc(quarter)]
  this.image=new ImageData(new Uint8ClampedArray(this.buffer,this.config[0],w*h*4),w,h)
  this.snapshot=new Uint8Array(w*h*8)
  this.baseKey=null
  this.previous=null
  this.rw=0;this.rh=0
 }
 render(scene,camera){
  const mirror=!!this.target,lake=this.lake,U=lake.uni
  const w=mirror?this.target.width:this.width,h=mirror?this.target.height:this.height
  const uniforms=new Float32Array(this.buffer,this.params,128)
  uniforms.set(camera.matrixWorld.elements)
  uniforms[16]=h*.5*camera.projectionMatrix.elements[5]
  uniforms[17]=camera.near
  uniforms[19]=U.tick.value
  uniforms.set([U.white.value,U.fog.value,U.ink.value,U.mirror.value],20)
  U.boatPose.value.toArray(uniforms,24)
  U.stove.value.toArray(uniforms,28);uniforms[31]=U.fire.value
  U.bowLight.value.toArray(uniforms,32)
  U.palmA.value.toArray(uniforms,36)
  U.palmB.value.toArray(uniforms,40)
  U.oarTip.value.toArray(uniforms,44);uniforms[47]=U.paddle.value
  for(let i=0;i<9;i++)U.lamps.value[i].toArray(uniforms,48+i*4)
  uniforms.set([U.lightSnow.value,U.turnBack.value,U.breeze.value,U.ripple.value],84)
  uniforms.set(U.waterCamera.value.elements,88)
  uniforms[104]=Math.sin(uniforms[27])
  uniforms[105]=Math.cos(uniforms[27])
  U.handA.value.toArray(uniforms,108);U.handB.value.toArray(uniforms,112)
  U.cupA.value.toArray(uniforms,116);U.cupB.value.toArray(uniforms,120)
  U.jaw.value.toArray(uniforms,124)
  const [out,z]=mirror?this.mirror:this.config
  this.api.frame(w,h,out,z,this.params,this.grain,this.shade,this.mirror[0],U.haveLake.value?this.rw:0,this.rh)
  scene.updateMatrixWorld()
  this.view.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse)
  this.frustum.setFromProjectionMatrix(this.view)
  const cmds=new Float32Array(this.buffer,this.command,lake.parts.length*21)
  const ids=new Uint32Array(this.buffer,this.command,lake.parts.length*21)
  let n=0,triangles=0,retained=0
  const key=mirror?'':lake.currentKey+'/'+U.ink.value+'/'+U.white.value+'/'+U.fog.value+'/'+Array.from(uniforms.subarray(0,18),x=>Math.round(x*100000)).join('.')
  const use=!mirror&&this.baseKey===key
  const prepare=!mirror&&!use&&this.previous===key
  if(!mirror)this.previous=key
  for(const group of [this.opaque,this.live]){
   if(use&&group===this.opaque)continue
   for(const o of group){
   if(!o.visible||!this.frustum.intersectsObject(o))continue
   const {src,index,n:count,flag}=this.available.get(o.geometry)
   const k=n*21
   cmds.set(o.matrixWorld.elements,k)
   ids[k+16]=o.material.uniforms.area.value|o.userData.cullBack|(lake.testRanges?flag:0)
   ids[k+17]=o.material.uniforms.arm.value
   ids[k+18]=src;ids[k+19]=index
   ids[k+20]=count
   n++;triangles+=count/3
   }
   if(group===this.opaque)retained=n
  }
  const one=performance.now()
  const colorBytes=w*h*4
  if(use){
   new Uint8Array(this.buffer,out,colorBytes).set(this.snapshot.subarray(0,colorBytes))
   new Uint8Array(this.buffer,z,colorBytes).set(this.snapshot.subarray(colorBytes))
  }
  if(prepare){
   this.api.meshes(this.command,retained)
   this.snapshot.set(new Uint8Array(this.buffer,out,colorBytes))
   this.snapshot.set(new Uint8Array(this.buffer,z,colorBytes),colorBytes)
   this.baseKey=key
   this.api.meshes(this.command+84*retained,n-retained)
  }else this.api.meshes(this.command,n)
  const two=performance.now()
  this.api.basin()
  const three=performance.now()
  this.info.render.triangles+=triangles
  this.info.render.calls+=n+1
  if(mirror){this.rw=w;this.rh=h;return}
  const {position,form}=lake.candles.geometry.attributes
  new Float32Array(this.buffer,this.points,position.array.length).set(position.array)
  new Float32Array(this.buffer,this.shapes,form.array.length).set(form.array)
  this.api.air(this.points,this.shapes,position.count,Math.min(4096,lake.flakes.geometry.drawRange.count),lake.steam.visible?1:0)
  if(lake.negative){
   // The edge filter borrows the z buffer after this point.
   lake.negative.inv=new Float32Array(this.buffer,this.config[1],w*h).slice()
   if(lake.focus)lake.negative.sharp=this.image.data.slice()
  }
  if(lake.focus)this.api.focus(...this.focus,...lake.focus)
  // Preserve ink edges on all stills. Keep the travelling camera responsive
  // on CPUs with very long frame times.
  const elapsed=Math.min(75,performance.now()-one)
  this.load+=(elapsed-this.load)*.115
  if(this.load<28)this.antialias=true
  if(this.load>39)this.antialias=false
  if(lake.proof||!lake.pace.pressure&&this.antialias)this.api.edges()
  this.context.putImageData(this.image,0,0)
  this.timing=[two-one,three-two,performance.now()-three].map(v=>Math.round(v))
 }
 dispose(){this.api=null;this.lake=null;this.image=null;this.buffer=null}
}
