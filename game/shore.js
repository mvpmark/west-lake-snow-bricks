// Ground navigation after the story. Coordinates follow the same one-metre
// pavilion basis as the boat, map, furniture and visible Blender meshes.
import site from '../art/site/lake.json' with {type:'json'}
import {clip,wrap,ease,lerp} from './passage.js'

const D=560,S=5,C=D/2,N=D*D
const at=(x,y)=>Math.round(y*S+C)*D+Math.round(x*S+C)
const cart=k=>[(k%D-C)/S,(Math.floor(k/D)-C)/S]
const roundInside=n=>Math.abs(n)<55
const axes=[[1,0],[-1,0],[0,1],[0,-1],[1,1],[1,-1],[-1,1],[-1,-1]]
const heading=site.pavilion.angle
const coast=site.island.outline.map(([e,n])=>[e*Math.cos(heading)+n*Math.sin(heading),n*Math.cos(heading)-e*Math.sin(heading)])

export const stops=[
 ['舟边',12.4,-48.6,12.47,-53.8,1.4],
 ['梅下',-4.4,-17.2,-4.235,-16.629,3.322],
 ['看联',.8,-9.4,0,-4.54,5.11],
 ['檐铃',7.9,-8.22,7.4,-6.056,6.892],
 ['酒席',-.2,-2.34,0,.31,3.157],
 ['亭北',-2,28.6,3,92,3.62]
]
export function height(x,y){
 if(Math.abs(x-12.45)<1.97&&y<-42.02)return .669+.946*ease(y,-45.481,-42.295)
 const a=Math.abs(x),b=Math.abs(y)
 if(a<1.988&&b<7.25)return 1.97+.46*ease(b,6.542,5.04)
 if(a<6.61&&b<5.37)return 2.43
 if(a<2.039&&b<13.696)return 1.63+.331*ease(b,13.38,11.936)
 return a<13.56&&b<12.31?1.953:1.634
}

export class Paths{
 constructor(info){
  const mask=this.mask=new Uint8Array(N)
  // Even-odd scan conversion retains the recesses of the measured shoreline.
  for(let y=0;y<D;y++){
   const v=(y-C)/S,xs=[]
   for(let i=1;i<coast.length;i++){
    const [a,b]=coast[i-1],[c,d]=coast[i]
    if((v<b)!==(v<d))xs.push(a+(c-a)*(v-b)/(d-b))
   }
   xs.sort((a,b)=>a-b)
   for(let i=1;i<xs.length;i+=2)
    mask.fill(1,y*D+Math.ceil(C+S*xs[i-1]),y*D+Math.ceil(C+S*xs[i]))
  }
  const disk=(x,y,r)=>{
   const n=Math.ceil(r*S)
   for(let j=-n;j<=n;j++)for(let i=-n;i<=n;i++){
    if(i*i+j*j<=r*r*S*S)mask[at(x,y)+i+D*j]=0
   }
  }
  const line=(x,y,u,v,r)=>{
   const n=Math.max(1,Math.ceil(Math.hypot(x-u,y-v)*S))
   for(let j=0;j<=n;j++)disk(lerp(x,u,j/n),lerp(y,v,j/n),r)
  }
  const rect=(x0,y0,x1,y1,value)=>{
   const a=at(x0,y0),b=at(x1,y1)
   for(let i=a;i<=b;i+=D)mask.fill(value,i,i+b%D-a%D+1)
  }
  for(let i=1;i<coast.length;i++)line(...coast[i-1],...coast[i],.71)
  rect(11.242,-50.06,13.633,-41.11,1)
  // Only two openings through the stone rail and the second flight of steps.
  for(const sign of [-1,1]){
   line(sign*13.408,-12.115,sign*13.408,12.115,.477)
   line(1.997,sign*12.097,13.408,sign*12.097,.479)
   line(-1.997,sign*12.097,-13.408,sign*12.097,.479)
   line(sign*6.556,-5.247,sign*6.556,5.247,.372)
   for(const side of [-1,1]){
    line(2.121*side,sign*5.247,6.556*side,sign*5.247,.392)
    line(2.163*side,sign*5.247,2.163*side,sign*6.604,.481)
   }
  }
  rect(-1.52,-1.108,1.525,1.662,0)
  for(const [i,p,angle,scale]of info.objects){
   const key=info.structures[i].key
   if(key==='Lattice'){
    const vx=Math.cos(angle)*.471,vy=Math.sin(angle)*.471
    line(p[0]-vx,p[1]-vy,p[0]+vx,p[1]+vy,.406)
   }else if(key==='JadeFoot'||key==='Waylight')disk(p[0],p[1],.624)
   else if(/^Pine\d|^Willow\d|^Plum\d|^Rockery$/.test(key)){
    const width=key==='Rockery'?1.553:key[1]==='l'?.302:.416
    if(roundInside(p[0])&&roundInside(p[1]))disk(p[0],p[1],.347+width*scale[0])
   }
  }
  // Throw away disconnected slivers behind revetments and overlapping roots.
  const start=at(12.4,-48),open=new Int32Array(N)
  open[0]=start;mask[start]=2
  let n=1
  for(let j=0;j<n;j++){
   for(const delta of [-D,-1,1,D]){
    const a=open[j]+delta
    if(mask[a]===1){mask[a]=2;open[n++]=a}
   }
  }
  this.size=n
  for(let j=0;j<N;j++)mask[j]=mask[j]===2?1:0
  this.prev=new Int32Array(N)
  this.seen=new Uint8Array(N)
  this.g=new Float32Array(N)
 }
 allows(x,y){return roundInside(x)&&roundInside(y)&&this.mask[at(x,y)]===1}
 closest(x,y,r=3.3){
  if(!Number.isFinite(x)||!Number.isFinite(y))return -1
  if(this.allows(x,y))return at(x,y)
  const length=Math.ceil(S*r)
  let score=r*r,res=-1
  for(let j=-length;j<=length;j++)for(let i=-length;i<=length;i++){
   const q=(i*i+j*j)/(S*S)
   if(q>=score)continue
   const a=x+i/S,b=y+j/S
   if(this.allows(a,b)){res=at(a,b);score=q}
  }
  return res
 }
 clear(a,b){
  const n=Math.ceil(Math.hypot(b[0]-a[0],b[1]-a[1])*S*2.63)
  for(let j=1;j<=n;j++)if(!this.allows(lerp(a[0],b[0],j/n),lerp(a[1],b[1],j/n)))return false
  return true
 }
 // Eight-neighbour A* disallows squeezing around diagonal corners. Collapse
 // the result into the fewest visible legs before asking the camera to turn.
 path(x,y,tx,ty,reach=3.3){
  const b=this.closest(tx,ty,reach),a=this.closest(x,y)
  if(b<0||a<0)return null
  if(this.clear([x,y],cart(b)))return [cart(b)]
  const {g,prev,seen,mask}=this
  g.fill(Infinity);g[a]=0;seen.fill(0)
  const heap=[],value=[]
  const add=(k,score)=>{
   let slot=heap.length
   while(slot){
    const p=(slot-1)>>1
    if(value[p]<=score)break
    heap[slot]=heap[p];value[slot]=value[p];slot=p
   }
   heap[slot]=k;value[slot]=score
  }
  const get=()=>{
   const v=heap[0],s=value.pop(),q=heap.pop()
   if(heap.length){
    let j=0
    for(;;){
     let k=j*2+1
     if(k>=heap.length)break
     if(k+1<heap.length&&value[k+1]<value[k])k++
     if(value[k]>=s)break
     heap[j]=heap[k];value[j]=value[k];j=k
    }
    heap[j]=q;value[j]=s
   }
   return v
  }
  add(a,0)
  const [X,Y]=[b%D,Math.floor(b/D)]
  while(heap.length){
   const i=get()
   if(i===b)break
   if(seen[i])continue
   seen[i]=1
   for(const [u,v]of axes){
    const k=i+u+D*v
    if(!mask[k]||seen[k])continue
    if(u&&v&&(!mask[i+u]||!mask[i+D*v]))continue
    const cost=g[i]+(u&&v?1.41421356237:1)
    if(cost>=g[k])continue
    prev[k]=i;g[k]=cost
    const dx=Math.abs(k%D-X),dy=Math.abs(Math.floor(k/D)-Y)
    const distance=Math.max(dx,dy)+.41421356*Math.min(dx,dy)
    add(k,cost+distance)
   }
  }
  if(!Number.isFinite(g[b]))return null
  const chain=[]
  for(let m=b;m!==a;m=prev[m])chain.push(cart(m))
  const points=[]
  let here=[x,y]
  for(let m=chain.length-1;m>=0;){
   let k=0
   for(;k<m;k++)if(this.clear(here,chain[k]))break
   here=chain[k];points.push(here);m=k-1
  }
  return points
 }
}

const focalPoints=[
 [12.4,-48.6,11.4,-39.7,2.995],
 [0,-9.1,0,-1.7,5.15],
 [7.8,-8.5,7.4,-6.056,6.892],
 [-.4,-2.41,.1,.34,3.18],
 [12.4,-48.6,12.48,-53.78,1.41]
]
const yaw=(dx,dy)=>Math.atan2(dx,dy)
export function walking(start=0){
 const [x,y,u,v,z]=focalPoints[start]||focalPoints[0]
 return {x,y,z:height(x,y),yaw:yaw(u-x,v-y),pitch:Math.atan2(z-1.56-height(x,y),Math.hypot(u-x,v-y)),
  steps:0,stepTime:0,distance:0,motion:0,age:0,walked:[],marks:[],route:[],stop:-1,watch:null,off:false,
  zoom:62,zoomGoal:62,lockZoom:false,turnUntil:0}
}
export function footView(p,aspect,reduced){
 const bob=reduced?0:Math.sin(p.distance*9.52)*p.motion*.029
 const sway=reduced?0:Math.sin(p.distance*4.76)*p.motion*.038
 const eye=[p.x+Math.cos(p.yaw)*sway,p.y-Math.sin(p.yaw)*sway,p.z+1.562+bob]
 const dir=[Math.sin(p.yaw)*Math.cos(p.pitch),Math.cos(p.yaw)*Math.cos(p.pitch),Math.sin(p.pitch)]
 return {p:eye,target:eye.map((v,i)=>v+dir[i]*3.1),fov:clip(p.zoom||62,14,80)+(aspect<.82?Math.min(18,(p.zoom||62)*.47):0),density:.00382,
  snow:.9,white:.03,hide:'',deck:0,reverse:0,ink:0,excursion:true,onFoot:true}
}

export function plan(p,paths,x,y,stop=-1){
 const route=paths.path(p.x,p.y,x,y)
 if(!route)return false
 p.route=route
 p.stop=stop
 p.zoomGoal=62;p.lockZoom=false
 p.watch=null
 p.turnUntil=p.age
 return true
}
export function walkTo(p,paths,index){
 const place=stops[index]
 if(!place)return false
 return plan(p,paths,place[1],place[2],index)
}
export function halt(p){
 p.route=[];p.watch=null;p.stop=-1
 p.zoomGoal=62;p.lockZoom=false
}

export function walkStep(p,paths,elapsed,move,onStep=()=>{}){
 let left=Math.min(.36,elapsed)
 while(left>.00001){
  const dt=Math.min(1/40,left)
  p.age+=dt;left-=dt
  let [side,fwd]=move,dx=0,dy=0
  const w=Math.hypot(side,fwd)
  if(w>.001){
   halt(p)
   const speed=dt*2.748/Math.max(1,w)
   dx=speed*(Math.cos(p.yaw)*side+Math.sin(p.yaw)*fwd)
   dy=speed*(-Math.sin(p.yaw)*side+Math.cos(p.yaw)*fwd)
  }else if(p.route.length){
   const [x,y]=p.route[0],d=Math.hypot(x-p.x,y-p.y)
   const direction=yaw(x-p.x,y-p.y)
   const rate=Math.min(dt*3.078,d)/Math.max(.0001,d)
   dx=rate*(x-p.x);dy=rate*(y-p.y)
   if(p.age>=p.turnUntil&&d>.081){
    const dr=clip(wrap(direction-p.yaw),-1,1)
    p.yaw+=dr*Math.min(dt*3.675,1)
    p.pitch=lerp(p.pitch,-.065,dt*1.98)
   }
   if(d<dt*3.078+.0001){
    p.route.shift()
    if(!p.route.length&&stops[p.stop]){
     const [,,,tx,ty,tz]=stops[p.stop]
     if(!p.lockZoom)p.zoomGoal=[51,18,59,25,53,43][p.stop]
     p.watch=[yaw(tx-x,ty-y),Math.atan2(tz-height(x,y)-1.562,Math.hypot(tx-x,ty-y))]
    }
   }
  }else if(p.watch&&p.age>=p.turnUntil){
   const diff=wrap(p.watch[0]-p.yaw),pitch=p.watch[1]-p.pitch
   p.yaw+=clip(diff,-.78,.78)*dt*3.06
   p.pitch+=pitch*dt*3.52
   if(Math.abs(diff)+Math.abs(pitch)<.003)p.watch=null
  }
  const zoomSpeed=p.zoomGoal>p.zoom?4.68:p.watch&&Math.abs(wrap(p.yaw-p.watch[0]))>.361?.23:2.736
  p.zoom=lerp(p.zoom,p.zoomGoal,Math.min(1,dt*zoomSpeed))
  const x=p.x,y=p.y
  if(paths.allows(x+dx,y+dy)){
   p.x+=dx;p.y+=dy
  }else if(paths.allows(x+dx,y))p.x+=dx
  else if(paths.allows(x,y+dy))p.y+=dy
  const delta=Math.hypot(p.x-x,p.y-y)
  p.motion=lerp(p.motion,delta>.0001?1:0,Math.min(1,dt*11.28))
  p.z=lerp(p.z,height(p.x,p.y),Math.min(1,dt*17.28))
  p.distance+=delta
  if(p.distance>=p.steps*.659+.186){
   p.steps++;p.stepTime=p.age
   const a=yaw(p.x-x,p.y-y),k=p.steps%2?.089:-.089
   const px=p.x+Math.cos(a)*k,py=p.y-Math.sin(a)*k
   const z=height(px,py)
   if(z<1.64&&z>1.56){
    p.marks.push([px,py,a,p.age])
    if(p.marks.length>54)p.marks.shift()
   }
   onStep(p.steps,z)
  }
 }
}
