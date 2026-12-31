// A small pile-up of snow at the edge of the sole and shadow in the compressed
// centre. Real triangles are depth-tested against plants and shore stones.
import {BufferAttribute,BufferGeometry,Mesh} from 'three'
import {ease} from '../passage.js'

function shoe(){
 const pos=[],norm=[],pigment=[],motion=[],index=[]
 // Two sockets in a rectangular toy sole. The ground remains visible
 // through small gaps around the plate. The impression shrinks as it snows.
 function vertex(x,y,z,r,tone){
  pos.push(x,y,z);norm.push(0,0,127,tone>>1)
  pigment.push(r,Math.min(255,r+11),Math.min(255,r+23),2);motion.push(0,0,0,tone)
 }
 function stamp(vertices,z,r,tone){
  const b=pos.length/3
  for(const [x,y]of vertices)vertex(x,y,z,r,tone)
  for(let j=1;j<vertices.length-1;j++)index.push(b,b+j,b+j+1)
 }
 for(const [w,d,z,r,tone]of [[.092,.155,.002,221,242],[.083,.146,.005,154,204],[.073,.135,.007,178,218]]){
  const t=.018
  stamp([[-w+t,-d],[w-t,-d],[w,-d+t],[w,d-t],[w-t,d],[-w+t,d],[-w,d-t],[-w,-d+t]],z,r,tone)
 }
 for(const y of [-.067,.067]){
  for(const [s,z,r,tone]of [[.052,.009,129,176],[.041,.011,163,203]]){
   stamp(Array.from({length:14},(_,i)=>[s*Math.cos(i*Math.PI/7),y+s*Math.sin(i*Math.PI/7)]),z,r,tone)
  }
 }
 const a=(data,n,normalize=true)=>new BufferAttribute(data,n,normalize)
 const geom=new BufferGeometry()
 geom.setAttribute('position',a(new Float32Array(pos),3,false))
 geom.setAttribute('surface',a(new Int8Array(norm),4))
 geom.setAttribute('pigment',a(new Uint8Array(pigment),4,true))
 geom.setAttribute('gesture',a(new Uint8Array(motion),4))
 geom.setIndex(a(new Uint16Array(index),1,false))
 geom.computeBoundingSphere();geom.name='Fresh steps'
 return geom
}
export function arrangeSteps(lake){
 const mesh=shoe(),geo=[mesh,mesh,mesh],i=lake.records.length
 lake.records.push(geo)
 lake.steps=[]
 const mat=lake.material('site','myStep')
 for(let j=0;j<54;j++){
  const m=new Mesh(mesh,mat)
  m.name='Fresh steps'
  m.userData={absent:true,i,geo,track:'myStep',ship:false,who:'walker',zone:'site',limit:34,radius:.26,base:m.position}
  lake.scene.add(m);lake.parts.push(m);lake.steps.push(m)
 }
}
export function showSteps(lake,foot){
 for(let j=0;j<lake.steps.length;j++){
  const m=lake.steps[j],k=foot?.marks[j]
  m.userData.absent=!k||foot.age-k[3]>55
  if(m.userData.absent)continue
  const [x,y,bearing,time]=k
  const f=1-ease(foot.age-time,19.5,55)
  let z=1.628
  const line=lake.info.stroll
  for(let i=2;i<10;i++){
   const [a,b]=line[i],[p,q]=line[i+1],dx=p-a,dy=q-b
   const u=((x-a)*dx+(y-b)*dy)/(dx*dx+dy*dy)
   if(u<0||u>1)continue
   if(Math.hypot(x-a-u*dx,y-b-u*dy)<1.205){z=1.687;break}
  }
  m.rotation.z=-bearing
  m.position.set(x,y,z)
  m.scale.set(f**.67,f**.495,f)
  m.updateMatrix()
 }
}
