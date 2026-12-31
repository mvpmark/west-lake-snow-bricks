// The game's clock, heart journal and number of cups are deliberately absent
// here. This independent outing is only reachable after returning to the boat.
import {clip,ease,lerp,wrap,PI} from './passage.js'
import {separation} from './channels.js'

export const rates=[1,4,12]
export const harbours=[
 // Landing spot, point of interest, preferred angle of view from the boat.
 ['亭南',[28,-88],[0,0,7.1],34],
 ['断桥',[1013,1157],[980.1,1185.7,2.34],36],
 ['孤山',[-92,277],[-46,646,27],32],
 ['压堤',[-596,-107],[-644.7,-112.9,2.694],32],
 ['三潭',[-237.4,-1034.6],[-225,-1019,.926],40],
 ['雷峰',[150,-1302],[162,-1701,53],29]
]
const face=([x,y],[a,b])=>Math.atan2(x-a,b-y)
const base=(p)=>p.prow?-.051:-.161
const turn=(a,b,k,cap)=>a+clip(wrap(b-a)*k,-cap,cap)
export function sailing(){
 const [,[x,y],target]=harbours[0]
 return {
  x,y,yaw:face([x,y],target),look:0,pitch:-.155,prow:false,zoom:39,zoomGoal:39,
  age:0,speed:0,pull:0,scull:0,scale:4,distance:0,
  route:[],trail:[[x,y]],stop:0,caught:false,bank:false,
  helm:0,watch:null,idle:0,dragged:false,byHand:false,clutch:false
 }
}
export function furl(p){
 p.route=[];p.watch=null;p.stop=-1
 p.idle=0;p.clutch=true;p.caught=false
}
export function watchAhead(p){
 p.watch=0;p.dragged=false
 p.zoomGoal=p.prow?52:42
}
export function makeWay(p,channels,destination,stop=-1){
 const q=channels.nearby(destination)
 if(!q)return false
 const route=channels.path([p.x,p.y],q)
 if(!route)return false
 p.route=route;p.stop=stop;p.clutch=false
 p.watch=0;p.dragged=false;p.zoomGoal=p.prow?51:43
 p.idle=0;p.caught=false
 if(!p.byHand)p.scale=separation([p.x,p.y],q)>245?12:4
 return true
}
export function crossTo(p,channels,i){
 if(!harbours[i])return false
 return makeWay(p,channels,harbours[i][1],i)
}
export function remaining(p){
 let d=0,at=[p.x,p.y]
 for(const q of p.route){d+=separation(at,q);at=q}
 return d
}
function record(p,x,y,force=false){
 p.x=x;p.y=y
 if(force||separation([x,y],p.trail.at(-1))>=7){
  p.trail.push([x,y])
  if(p.trail.length>1600)p.trail.shift()
 }
}
function arrive(p,q){
 record(p,...q,true)
 p.route.shift()
 if(p.route.length)return
 p.speed=0;p.caught=true
 const landing=harbours[p.stop]
 if(!landing||p.dragged)return
 p.watch=wrap(face(q,landing[2])-p.yaw)
 p.zoomGoal=landing[3]
}
// Small real-time steps retain steering accuracy on a slow display. 'scale'
// compresses long stretches of water. Slow before a turn or destination.
// The sweep is animated at human speed throughout.
export function drift(p,channels,elapsed,steer,thrust){
 const manual=Math.abs(steer)+Math.abs(thrust)>.032
 if(manual){
  if(!p.byHand)p.scale=4
  p.route=[];p.caught=false;p.stop=-1;p.clutch=false
 }
 let left=Math.min(.35,elapsed)
 while(left>1e-6){
  const dt=Math.min(1/38,left)
  p.age+=dt;left-=dt
  const q=p.route[0],now=[p.x,p.y]
  const d=q?separation(now,q):0
  if(q&&d<.0001){arrive(p,q);continue}
  let input=clip(thrust,-1,1)
  if(q){
   const angle=face(now,q)
   p.yaw=turn(p.yaw,angle,dt*4.04,dt*1.219)
   input=ease(Math.abs(wrap(p.yaw-angle)),1.41,.212)
   p.helm=0
  }else{
   p.helm=lerp(p.helm,clip(steer,-1,1),dt*6.47)
   p.yaw-=dt*p.helm*(1.172-.439*Math.abs(p.speed/3))
  }
  const target=(input<0?1.27:2.81)*input
  p.pull=lerp(p.pull,clip(Math.abs(input)+.53*Math.abs(p.helm)),dt*3.2)
  p.scull+=dt*(1.872+.27*Math.abs(input))
  p.speed=lerp(p.speed,target,dt*(input===0?(p.clutch?1.09:.585):1.472))
  if(Math.abs(p.speed)<.009&&input===0)p.speed=0
  // Scale displacement, not the input sampling or camera motion. Ease back
  // towards human speed very near a landing. Without thrust the boat glides.
  const sail=q?1+(p.scale-1)*ease(d,1,58):Math.min(p.scale,1+11*ease(Math.abs(p.speed),.17,2.48))
  const ds=p.speed*dt*sail
  if(q){
   // Follow the watercourse even when the vessel is finishing a turn.
   const step=Math.min(d,Math.max(.0,ds)*input)
   p.distance+=step
   if(d<=step+.0001)arrive(p,q)
   else record(p,lerp(p.x,q[0],step/d),lerp(p.y,q[1],step/d))
  }else if(ds){
   const x=p.x-Math.sin(p.yaw)*ds,y=p.y+Math.cos(p.yaw)*ds
   const n=Math.sign(ds)
   // After contact, ask for a metre of clear water before accelerating
   // again. Prevent very small time steps from creeping toward the edge.
   const open=!p.bank||channels.clear(now,[p.x-Math.sin(p.yaw)*n,p.y+Math.cos(p.yaw)*n])
   if(open&&channels.clear(now,[x,y])){
    record(p,x,y);p.distance+=Math.abs(ds);p.bank=false
   }else{
    p.bank=true;p.speed=0;p.pull*=.7
   }
  }
  if(p.watch!=null){
   let pitch=base(p)
   if(p.caught&&p.stop>=0){
    const point=harbours[p.stop][2],distance=separation(now,point)
    const height=point[2]-(p.prow?1.31:3.077)
    pitch=Math.atan2(height,distance+(p.prow?0:8.41))-(p.prow?.021:.188)*p.zoomGoal*PI/180
   }
   p.look=turn(p.look,p.watch,dt*3.61,dt*1.298)
   p.pitch=lerp(p.pitch,pitch,dt*3.44)
   if(Math.abs(wrap(p.look-p.watch))+Math.abs(pitch-p.pitch)<.002)p.watch=null
  }
  p.zoom=lerp(p.zoom,p.zoomGoal,dt*(p.watch!=null&&Math.abs(wrap(p.look-p.watch))>.19?.25:2.342))
  p.idle=p.speed===0?p.idle+dt:0
 }
}
export function viewFromBoat(p,boat,aspect){
 const yaw=p.yaw+p.look,d=[-Math.sin(yaw),Math.cos(yaw)]
 const portrait=clip(1.04-aspect)
 const r=8.41+portrait*4.71
 const wide=clip((p.zoom-28)/28)
 const extra=portrait*(16+wide*13)
 let eye,target
 if(p.prow){
  eye=boat.place([.174,.04,1.311])
  target=[eye[0]+d[0]*Math.cos(p.pitch)*5,eye[1]+d[1]*Math.cos(p.pitch)*5,eye[2]+Math.sin(p.pitch)*5]
 }else{
  const pitch=clip(-p.pitch,-.071,PI*.471)
  const span=r*Math.cos(pitch)
  const z=Math.max(1.119,2.108+r*Math.sin(pitch))
  eye=[p.x-d[0]*span,p.y-d[1]*span,z]
  target=[p.x,p.y,2.108+Math.max(0,p.pitch-.071)*span]
 }
 return {p:eye,target,fov:p.zoom+extra,density:.001586,snow:.712,white:.033,ink:0,reverse:0,
  hide:p.prow?'self':'',deck:0,excursion:true,onWater:true,stroke:p.pull,scull:p.scull,speed:Math.abs(p.speed)/2.81}
}
