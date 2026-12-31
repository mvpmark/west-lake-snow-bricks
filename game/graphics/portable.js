// One lantern borrowed from the Qingxi pavilion. Its 25 pieces are a light
// source, in a separate drawing pass, and never become extra kit placements.
import {Vector3,Matrix4} from 'three'
const p=()=>new Vector3()
const grid=188
export class HandLight{
 constructor(s){
  const template=s.archive.info.structures.findIndex(a=>a.key==='RedLights')
  const {bins}=s.mould(template)
  const a=bins.findIndex(q=>q.label==='灯芯')
  const b=bins.findIndex((q,i)=>i>a&&q.label==='灯芯')
  this.mid=bins[a].box.getCenter(p())
  this.radius=bins[a].box.getSize(p()).x*.5
  this.pose=new Matrix4()
  this.parts=bins.slice(a,b).map(o=>({...o,matrix:this.pose.elements,id:0,travel:p()}))
  this.position=p()
  this.ptr=s.alloc(grid*grid*4)
 }
 arrange(s,view,parts,spread,distance,span,values){
  const {camera:c}=s
  const {x,y}=view.wick
  const aspect=values[40],field=span/distance
  const z=p().setFromMatrixColumn(c.matrixWorld,2),length=p()
  // Anchor just in front of the model, even with the bonnet of the
  // pavilion separated or a single tiny mould magnified.
  let front=distance
  for(const o of parts){
   const h=o.span
   const extent=Math.abs(z.x)*h.x+Math.abs(z.y)*h.y+Math.abs(z.z)*h.z
   length.subVectors(c.position,o.pivot).addScaledVector(o.travel,-spread)
   front=Math.min(front,length.dot(z)-extent)
  }
  const reach=Math.min(aspect,1)
  this.front=front=Math.max(distance*.214,front-.057*span*reach)
  const light=this.position.set((x-.5)*aspect*front*field,(.5-y)*field*front,-front).applyMatrix4(c.matrixWorld)
  const r=this.size=front*field*reach*.0331
  const scale=r/this.radius
  const tilt=new Matrix4().makeRotationX(view.pitch*.71-.028)
  this.pose.makeRotationZ(view.yaw).multiply(tilt)
  this.pose.scale(p().setScalar(scale))
  this.pose.setPosition(light.clone().sub(this.mid.clone().applyMatrix4(this.pose)))
  values.set([span*(.149+.237*reach),light.x,light.y,light.z],35)
  this.span=span
 }
 // Topmost real surface in each cell, independent of the user's camera.
 // This only changes when they choose a new kit, isolate or separate parts.
 floor(s,v,parts,fast){
  const key=[v.alone?v.focus:0,v.spread].join('/')
  if(this.chart?.key===key)return
  this.chart=null
  if(fast)return
  const {centre,r}=s.last
  s.api.snowFloor(s.command,parts.length,this.ptr,grid)
  this.chart={key,origin:centre,units:r*2.122/grid,res:grid,
   values:new Float32Array(s.buffer,this.ptr,grid*grid).slice()}
 }
 draw(s){
  s.commands(this.parts,0,1,-1,0)
  s.api.meshes(s.command,this.parts.length)
 }
}
