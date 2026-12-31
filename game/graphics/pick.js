// Test the visible placements against their original moulds. Display LODs
// can collapse two nearby pieces onto one triangle, so they are not a
// reliable source of piece numbers. A mould may be used hundreds of times.
import {Ray,Vector3,Sphere,Box3,Matrix4} from 'three'
import {cabinets} from '../kits.js'
const breeze=new WeakMap()
const limbs=['','palmA','palmB','handA','handB','cupA','cupB','jaw']
function hasWind(mesh){
 const data=mesh.attributes.gesture
 if(breeze.has(data))return breeze.get(data)
 let yes=false
 for(let j=1;j<data.array.length;j+=4)if(data.array[j]){yes=true;break}
 breeze.set(data,yes)
 return yes
}
function wave(t){
 const a=t*.159154943+.5,u=(a-Math.floor(a))*2-1
 const x=u*(4-4*Math.abs(u))
 return x*(.775+.225*Math.abs(x))
}
function getKit(m){
 if(m.name==='WindMain')return 4
 const {zone,track}=m.userData
 return cabinets.findIndex(k=>k.includes(m.name,zone,track))
}
export function lakePart(lake,u,v){
 const camera=lake.cam,origin=camera.position.clone()
 const ray=new Ray(origin,new Vector3(2*u-1,1-2*v,.5).unproject(camera).sub(origin).normalize())
 const angle=ray.direction.dot(camera.getWorldDirection(new Vector3()))
 const near=camera.near/angle
 // A reflection has no physical piece behind it.
 let closest=ray.direction.z<-.0001?Math.min(-origin.z/ray.direction.z+.008,700):700
 const candidates=[],sphere=new Sphere(),box=new Box3(),point=new Vector3()
 let far=0
 for(const o of lake.parts){
  if(!o.visible||!o.geometry?.index||o.parent?.visible===false||o.parent?.parent?.visible===false)continue
  const d=o.userData
  if(!d.geo)continue
  const g=d.geo[0].attributes.piece?d.geo[0]:o.geometry
  const matrix=d.run?o.matrix:o.matrixWorld
  if(!g.boundingSphere)g.computeBoundingSphere()
  sphere.copy(g.boundingSphere).applyMatrix4(matrix)
  sphere.radius+=1.8
  if(!ray.intersectsSphere(sphere))continue
  const arm=o.material.uniforms.arm.value
  const move=arm?lake.uni[limbs[arm]].value:null
  const wind=hasWind(g)
  const margin=(move?.length()||0)+(wind?.316:0)+.00051
  if(!g.boundingBox)g.computeBoundingBox()
  box.copy(g.boundingBox).applyMatrix4(matrix).expandByScalar(margin)
  const t=box.containsPoint(origin)?0:ray.intersectBox(box,point)?.distanceTo(origin)
  if(t==null||t>=closest)continue
  const index=getKit(o)
  if(index>=0)far=Math.max(far,sphere.center.distanceTo(origin)+sphere.radius)
  candidates.push({o,g,index,t,matrix,move,wind})
 }
 if(!far)return null
 closest=Math.min(closest,far)
 candidates.sort((a,b)=>a.t-b.t)
 const local=new Ray(),inverse=new Matrix4()
 const A=new Vector3(),B=new Vector3(),C=new Vector3()
 let found
 // Static objects are tested at local scale. For the two shader motions
 // we reproduce the same vertex displacement before the intersection.
 for(const {o,g,index,t,matrix,move,wind}of candidates){
  if(t>closest)break
  const {position,gesture,piece}=g.attributes
  const ids=g.index.array,animated=wind||!!move
  const q=animated?ray:local.copy(ray).applyMatrix4(inverse.copy(matrix).invert())
  const now=lake.uni.tick.value*1.23,air=lake.uni.breeze.value
  const paper=!!lake.paper,oneSided=paper&&!!(o.userData.cullBack&8)
  const vertex=(j,out)=>{
   out.fromBufferAttribute(position,j)
   if(!animated)return
   out.applyMatrix4(matrix)
   if(move)out.addScaledVector(move,gesture.getZ(j))
   const f=wind&&gesture.getY(j)
   if(f){
    const time=now+out.x*.31+out.y*.17
    const x=paper?wave(time*.79):Math.sin(time*.79)
    const y=paper?wave(time*.643+1.57):Math.cos(time*.643)
    const z=paper?wave(time*1.684):Math.sin(time*1.684)
    out.x+=(x*.138+.16)*f*air
    out.y+=y*.041*f*air
    out.z+=z*.033*f*(paper?air:1)
   }
  }
  for(let j=0;j<ids.length;j+=3){
   vertex(ids[j],A);vertex(ids[j+1],B);vertex(ids[j+2],C)
   if(!q.intersectTriangle(A,B,C,oneSided,point))continue
   if(!animated)point.applyMatrix4(matrix)
   const depth=point.distanceTo(origin)
   if(depth<near||depth>=closest)continue
   closest=depth;found=null
   if(index<0||!piece)continue
   const key=o.name,number=piece.getX(ids[j])
   if(key==='A living branch'&&number<11)continue
   const label=lake.info.structures[o.userData.i].pieces[number-1]
   if(!label)continue
   found={index,source:o.userData.source,number,key,label}
  }
 }
 return found||null
}
// The pine and chime are shown as a single representative mould, even
// when an identical copy is selected on a different branch or corner.
export function identify(studio,hit){
 return studio.parts.find(p=>p.key===hit.key&&p.number===hit.number&&
   (studio.kit.once||p.source===hit.source))
}
