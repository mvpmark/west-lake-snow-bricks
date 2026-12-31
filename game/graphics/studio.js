import {Box3,Matrix4,Vector3,PerspectiveCamera} from 'three'
import {Buffers} from './soft.js'
import {HandLight} from './portable.js'

const point=(x,y,z)=>new Vector3(x,y,z),clamp=v=>Math.min(1,Math.max(0,v))
const FOV=26,T=Math.tan(FOV*Math.PI/360)
export const cleanView=(kit)=>({yaw:kit.yaw,pitch:kit.pitch,x:0,y:0,zoom:1,spread:0,focus:0,alone:false,group:-1,count:kit.steps.length})

function framing(parts,exploded){
 const box=new Box3(),v=point()
 for(const p of parts){
  const q=p.box
  box.expandByPoint(v.copy(q.min).addScaledVector(p.travel,exploded))
  box.expandByPoint(v.copy(q.max).addScaledVector(p.travel,exploded))
 }
 const centre=box.getCenter(point()),ext=box.getSize(point())
 return {centre,ext,r:ext.length()*.5,bottom:box.min.z}
}
// Distance from the projected support points. Long hulls, wide branches and
// the tiny clapper can all be inspected without relying on a bounding sphere.
function frame(kit,parts,spread,yaw,pitch,aspect,alone){
 const box=framing(parts,spread)
 const {centre,ext}=box
 const sx=Math.sin(yaw),cx=Math.cos(yaw),sz=Math.sin(pitch),cz=Math.cos(pitch)
 const u=point(cx,sx,0),v=point(-sx*sz,cx*sz,cz),eye=point(sx*cz,-cx*cz,sz)
 let ax=Infinity,bx=-ax,ay=ax,by=bx
 const d=point(),q=point(),width=point()
 for(const p of parts){
  d.copy(p.pivot).addScaledVector(p.travel,spread).sub(centre)
  width.copy(p.span)
  const size=axis=>Math.abs(axis.x*width.x)+Math.abs(axis.y*width.y)+Math.abs(axis.z*width.z)
  const x=d.dot(u),y=d.dot(v),rx=size(u),ry=size(v)
  ax=Math.min(ax,x-rx);bx=Math.max(bx,x+rx)
  ay=Math.min(ay,y-ry);by=Math.max(by,y+ry)
 }
 const target=centre.clone().addScaledVector(u,.5*(ax+bx)).addScaledVector(v,.5*(ay+by))
 const field=T*(alone?.765:.883)
 let distance=0
 const coef=[u.clone().divideScalar(field*aspect),v.clone().divideScalar(field)]
 const dirs=coef.flatMap(c=>[eye.clone().add(c),eye.clone().sub(c)])
 for(const p of parts){
  d.copy(p.pivot).addScaledVector(p.travel,spread).sub(target)
  q.copy(p.span)
  for(const a of dirs)distance=Math.max(distance,d.dot(a)+Math.abs(q.x*a.x)+Math.abs(q.y*a.y)+Math.abs(q.z*a.z))
 }
 return {...box,dist:Math.max(distance,.09),target}
}

export class Studio extends Buffers{
 constructor(api,archive){
  super(api)
  this.archive=archive
  this.camera=new PerspectiveCamera(FOV,1,.036,800)
  this.camera.up.set(0,0,1)
  this.settings=this.alloc(512)
  this.start=this.cursor
  if(typeof document!=='undefined'){
   this.img=document.createElement('canvas')
   this.ctx=this.img.getContext('2d')
  }
 }
 // Partition the original index buffer once per mould. A part is never
 // inferred from the surface colour, and applied decoration stays on it.
 mould(i){
  const mesh=this.archive.records[i][0]
  if(this.available.has(mesh))return this.available.get(mesh)
  const data=this.archive.info.structures[i],{piece,position}=mesh.attributes
  const ids=piece.array,indices=mesh.index.array
  const bins=data.pieces.map((label,j)=>({label,number:j+1,n:0,box:new Box3()}))
  const p=point()
  for(let j=0;j<ids.length;j++)bins[ids[j]-1].box.expandByPoint(p.fromArray(position.array,j*3))
  for(let j=0;j<indices.length;j+=3)bins[ids[indices[j]]-1].n+=3
  const src=this.vertexStream(mesh),addr=this.alloc(4*indices.length)
  let end=0
  for(const bin of bins){
   bin.src=src;bin.addr=addr+4*end;bin.cursor=end;end+=bin.n
  }
  const table=new Uint32Array(this.buffer,addr,indices.length)
  for(let j=0;j<indices.length;j+=3){
   const b=bins[ids[indices[j]]-1]
   table[b.cursor++]=indices[j];table[b.cursor++]=indices[j+1];table[b.cursor++]=indices[j+2]
  }
  const result={bins,src}
  this.available.set(mesh,result)
  return result
 }
 loadKit(spec){
  this.cursor=this.start
  this.kit=spec
  this.hand=null
  this.available=new WeakMap()
  this.parts=[]
  this.groups=spec.steps.map(()=>[])
  const {info}=this.archive
  let id=0
  for(const [source,[i,pos,angle,scale,zone,track]] of info.objects.entries()){
   const key=info.structures[i].key
   if(!spec.includes(key,zone,track))continue
   const matrix=new Matrix4().makeRotationZ(angle).scale(point(...scale)).setPosition(...pos)
   for(const b of this.mould(i).bins){
    if(!b.n)continue
    const box=b.box.clone().applyMatrix4(matrix)
    const pivot=box.getCenter(point()),span=box.getSize(point()).multiplyScalar(.5)
    const layer=spec.layer(key,b.label,b.number,pivot,track)
    if(layer===-1)continue
    if(!this.groups[layer])throw Error('未归档的零件 '+key+' '+b.label)
    const piece={...b,box,layer,pivot,span,key,track,source,matrix:matrix.elements,id:++id,
     label:b.label==='Couplet'?'匾额题字':b.label,travel:point()}
    this.parts.push(piece)
    this.groups[layer].push(piece)
   }
   if(spec.once)break
  }
  const {centre,ext}=framing(this.parts,0)
  for(const part of this.parts){
   const {key:k,label,number,pivot:p,track:t}=part
   const [, ,z,flare=0,x=0,y=0]=spec.steps[part.layer]
   const v=part.travel.set(x+2*flare*(p.x-centre.x)/ext.x,y+2*flare*(p.y-centre.y)/ext.y,z)
   if(spec.key==='hall'){
    if(k==='SnowcapMain')v.z=4.248
    if(k==='WindHigh')v.z=6.395
    if(k==='Dougong'&&p.z>7.6)v.z+=3.932
    if(k==='CloudPanel'&&p.z>7.6)v.z+=5.023
   }
   if(t.endsWith('.face'))v.z+=.369
   if(t.includes('.arm'))v.x+=.218*Math.sign(p.x-({traveller:-.193,ferryman:-.135,guest:-.971,friend:.978,child:0}[t.split('.')[0]]||0))
   if(k==='WindMain'&&spec.key==='bell'&&number===20)v.y-=.064
   if(k==='Skiff snow')v.z+=2.05
   if(k==='Keel')v.z+=p.z*1.605
   if(k==='Skiff rail'&&label==='描金线')v.x+=Math.sign(p.x)*.034
   part.delay=.351*clamp((p.z-centre.z)/ext.z+.5)+.189*((part.id*31)%37)/37
  }
  this.command=this.alloc(Math.max(25,this.parts.length)*84)
  this.mark=this.cursor
  this.hits=null;this.last=null
 }
 reserve(w,h,size){
  this.cursor=this.mark
  const len=w*h*4
  this.out=this.alloc(len)
  this.depth=this.alloc(len)
  this.tags=this.alloc(len)
  this.shadow=this.alloc(size*size*4)
 }
 commands(parts,spread,enter,step,height,drag=null){
  const n=parts.length*21
  const f=new Float32Array(this.buffer,this.command,n)
  const a=new Uint32Array(this.buffer,this.command,n)
  let m=0
  for(const piece of parts){
   const tr=piece.travel
   f.set(piece.matrix,m)
   f[m+12]+=spread*tr.x
   f[m+13]+=spread*tr.y
   f[m+14]+=spread*tr.z
   if(drag?.piece===piece){
    f[m+12]+=drag.offset.x;f[m+13]+=drag.offset.y;f[m+14]+=drag.offset.z
   }
   if(enter<1&&piece===step?.piece){
    // On a real drop, keep the small remaining displacement in the
    // camera plane. No second flight back from the top of the screen.
    const t=(1-enter)**3
    f[m+12]+=step.offset.x*t
    f[m+13]+=step.offset.y*t
    f[m+14]+=step.offset.z*t+.006*height*Math.sin(2*Math.PI*enter)
   }else if(enter<1&&(step===-1||piece.layer===step||piece===step)){
    const s=clamp((enter-piece.delay)/(1-piece.delay))
    const dy=(1-s)**3-.033*Math.sin(Math.PI*s*3.7)*Math.sin(Math.PI*s)
    f[m+14]+=height*.428*dy
    f[m+12]+=height*.044*(1-s)**2*(piece.id%2?1:-1)
   }
   a[m+16]=6|(piece.id<<8)
   a[m+17]=0
   a[m+18]=piece.src
   a[m+19]=piece.addr
   a[m+20]=piece.n
   m+=21
  }
 }
 // Project the centre in the same 26° perspective as the rasterizer.
 // Moving in the camera plane at this depth preserves the stud pitch.
 project(piece,aspect=this.w/this.h){
  const p=piece.pivot.clone().applyMatrix4(this.camera.matrixWorldInverse)
  if(p.z>=-.00085)return null
  const span=-2*T*p.z
  return {u:.5+p.x/(span*aspect),v:.5-p.y/span,span}
 }
 slide(piece,u,v,aspect){
  const s=this.project(piece,aspect)
  if(!s)return null
  const offset=point((u-s.u)*aspect*s.span,(s.v-v)*s.span,0)
  offset.applyQuaternion(this.camera.quaternion)
  return {piece,offset}
 }
 pick(u,v){
  const ids=this.hits
  if(!ids?.length||u<0||v<0||u>=1||v>=1)return null
  const x=Math.floor(this.w*u),y=Math.floor(this.h*v)
  const q=ids[x+y*this.w]
  return q?this.parts[q-1]:null
 }
 draw(view,w,h,{preview=false,fast=false,enter=1,step=-1}={}){
  const {api,kit,camera:c}=this
  const {alone,focus,group,count,yaw,pitch,zoom,x,y}=view
  const isolate=alone&&focus>0
  const position=view.xray&&focus>0&&!isolate
  const detail=this.parts[focus-1]
  const outline=position||view.seats&&view.seats.length<this.parts.length
  const parts=view.seats||(isolate||position?[detail]:group>=0?this.groups[group]:
   count<kit.steps.length?this.parts.filter(q=>q.layer<count):this.parts)
  if(!parts.length&&!outline)throw Error('空的拼搭层')
  const spread=isolate||group>=0?0:view.spread
  const aspect=w/h
  const dynamic=isolate||group>=0&&!position
  const a=dynamic?yaw:kit.yaw,b=dynamic?pitch:kit.pitch
  const key=[isolate?focus:0,position?'x':group,spread,a,b,aspect].join('/')
  if(!this.last||key!==this.last.key){
   this.last=frame(kit,dynamic?parts:this.parts,spread,a,b,aspect,isolate)
   this.last.key=key
  }
  const {target,centre,r,ext,dist,bottom}=this.last
  const size=fast?0:preview?236:Math.min(1424,Math.max(760,Math.floor(Math.sqrt(w*h)*.889)))
  if(view.wick&&!this.hand){
   this.cursor=this.mark
   this.hand=new HandLight(this)
   this.mark=this.cursor
  }
  this.reserve(w,h,size)
  const distance=dist/zoom,t=(view.anchor||target).clone()
  t.addScaledVector(point(Math.cos(yaw),Math.sin(yaw),0),2*T*distance*x*aspect)
  t.addScaledVector(point(-Math.sin(yaw)*Math.sin(pitch),Math.cos(yaw)*Math.sin(pitch),Math.cos(pitch)),2*T*distance*y)
  c.position.set(Math.sin(yaw)*Math.cos(pitch),-Math.cos(yaw)*Math.cos(pitch),Math.sin(pitch)).multiplyScalar(distance).add(t)
  c.lookAt(t);c.updateMatrixWorld()
  const values=new Float32Array(this.buffer,this.settings,128)
  values.set(c.matrixWorld.elements)
  values[16]=h*.5/T
  values[17]=Math.min(.036,distance*.096)
  values.set([centre.x,centre.y,centre.z,r,bottom,0,outline||preview||isolate||spread>.68?0:clamp(pitch*5)*(1-spread),0,1.59/ext.x,0,1.635/ext.y],24)
  values[35]=0
  if(view.wick){
   values[40]=aspect
   this.hand.arrange(this,view,parts,spread,distance,distance*2*T,values)
  }
  api.frame(w,h,this.out,this.depth,this.settings,0,0,0,0,0)
  const line=Math.max(1,Math.round(Math.min(w,h)/571))
  const drag=view.held&&this.slide(view.held.piece,view.held.u,view.held.v,aspect)
  api.studio(this.tags,drag?drag.piece.id:isolate?0:focus)
  if(outline){
   this.commands(this.parts,0,1,-1,r)
   api.meshes(this.command,this.parts.length)
   api.ghost(view.porcelain?1:0,Math.max(1,Math.round(line*.674)))
  }
  const visible=drag?[...parts,drag.piece]:parts
  if(visible.length){
   this.commands(visible,spread,enter,step,r,drag)
   api.meshes(this.command,visible.length)
  }
  api.printModel(this.command,visible.length,this.shadow,outline?0:size,line)
  if(view.wick){
   this.hand.floor(this,view,visible,fast||preview)
   this.hand.draw(this)
  }
  if(this.img.width!==w||this.img.height!==h){this.img.width=w;this.img.height=h}
  const result=new Uint8ClampedArray(this.buffer,this.out,4*w*h)
  this.ctx.putImageData(new ImageData(result,w,h),0,0)
  if(position)this.pin(detail,c,w,h,view.porcelain)
  if(!preview){
   this.hits=new Uint32Array(this.buffer,this.tags,w*h)
   this.w=w;this.h=h
  }
  return this.img
 }
 pin(piece,c,w,h,porcelain){
  const p=piece.pivot.clone().applyMatrix4(c.matrixWorldInverse)
  if(p.z>=0)return
  const k=h/(-2*T*p.z),x=w*.5+p.x*k,y=h*.5-p.y*k
  const s=Math.min(w,h)*.033,r=Math.max(s*1.132,Math.min(s*2.687,k*piece.span.length()*1.03))
  const ctx=this.ctx,dx=x>w*.5?-1:1,dy=y>h*.364?-1:1
  const b=x+dx*(r+1.447*s),d=y+dy*(r+1.493*s)
  ctx.save()
  ctx.beginPath()
  for(let i=0;i<4;i++){
   const a=(i+.072)*Math.PI*.5
   ctx.moveTo(x+r*Math.cos(a),y+r*Math.sin(a))
   ctx.arc(x,y,r,a,(i+.928)*Math.PI*.5)
  }
  ctx.moveTo(x+r*.707*dx,y+r*.707*dy);ctx.lineTo(b,d);ctx.lineTo(b+dx*s*4.38,d)
  ctx.strokeStyle=porcelain?'#f7faf2ba':'#031625a9'
  ctx.lineJoin='round';ctx.lineWidth=s*.145;ctx.stroke()
  const ink=porcelain?'#9e3d17':'#ffd58c'
  ctx.strokeStyle=ink;ctx.lineWidth=s*.068;ctx.stroke()
  ctx.fillStyle=ink;ctx.font='600 '+s*.923+'px monospace';ctx.textAlign=dx>0?'left':'right'
  ctx.shadowColor=porcelain?'#fff':'#05182e';ctx.shadowBlur=s*.41
  ctx.fillText('#'+String(piece.id).padStart(4,'0'),b+dx*s*.699,d-s*.287)
  ctx.restore()
 }
}
