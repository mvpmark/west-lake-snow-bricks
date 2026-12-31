// The sleeve meshes were modelled on the unit Z axis in Blender. Inverse
// kinematics bends them towards an elbow pole as the two hands raise one cup.
import {Vector3} from 'three'
import {ease,lerp,PI} from '../passage.js'
import {rot,plus,v3} from './camera.js'

const up=new Vector3(0,0,1)
const seated=[0,-1.33,2.574]
const bench=[-.193,.301,.525]
function link(piece,from,to){
 const axis=to.clone().sub(from)
 piece.position.copy(from)
 piece.scale.set(1,1,Math.max(.024,axis.length()))
 piece.quaternion.setFromUnitVectors(up,axis.normalize())
}

export function carriage(lake,view,g){
 const {deck}=view,{w}=g
 const pivot=deck?seated:bench
 const orientation=deck?(w.cups===1?.508:-.192):w.scene==='share'?-PI+.122:0
 const group=lake.cloak
 group.rotation.z=orientation
 group.position.fromArray(pivot).sub(v3(rot(bench,orientation)))
 const mask=lake.named['traveller.face'][0]
 mask.material=lake.material(deck?'guests':'passenger','traveller.face')
 // Both the seated hem and the standing mantle use this neck pivot.
 const body=lake.named['drinker.seated'][0]
 body.rotation.z=orientation+PI
 return orientation
}
export function libation(lake,g,view,angle){
 const {w}=g,s=w.scene,deck=view.deck
 const inHand=s==='sip',returning=false
 const lift=inHand?g.heldImage:returning?1-ease(w.t,0,1.02):0
 const z=ease(lift,.017,.906)
 const direction=deck?angle:0
 const cup=lake.named.bai[0],grip=lake.named.hands[0]
 const point=(x,y,h)=>v3(plus(seated,rot([x,y,h],direction)))
 if(deck){
  // At maximum elevation the nearest rim rests against the lower lip.
  cup.position.copy(point(0,lerp(.471,.268,z),lerp(.264,.714,z)+.047*Math.sin(PI*z)))
 }else{
  const rest=v3(cup.userData.p),finish=v3([.006,-1.332,3.311])
  cup.position.copy(rest).lerp(finish,z).addScaledVector(up,.054*Math.sin(PI*z))
 }
 const roll=.574*ease(lift,.57,.99)
 cup.rotation.set(roll,0,direction,'ZXY')
 grip.quaternion.copy(cup.quaternion)
 grip.position.copy(cup.position)
 const held=!!deck||((inHand||returning)&&lift>.011)
 for(const id of ['hands','drinker.cuff0','drinker.cuff1','drinker.upper0','drinker.upper1']){
  lake.named[id][0].userData.holding=held
 }
 if(!held)return
 for(let i=0;i<2;i++){
  const side=i===0?1:-1
  const wrist=v3([side*.139,-.124,-.029]).applyQuaternion(grip.quaternion).add(grip.position)
  const shoulder=deck?point(.247*side,.024,.487):v3([.199*side,-1.724,3.243])
  const line=wrist.clone().sub(shoulder),d=line.length()
  line.normalize()
  const pole=v3(rot([side*.664,.168,-1],direction))
  pole.addScaledVector(line,-pole.dot(line)).normalize()
  // Law of cosines. Extra reach is taken up by the fullness of the robe.
  const a=.311,b=.293,c=(a*a-b*b+d*d)*.5/Math.max(.007,d)
  const height=Math.sqrt(Math.max(.00169,a*a-c*c))
  const elbow=shoulder.clone().addScaledVector(line,c).addScaledVector(pole,height)
  link(lake.named['drinker.upper'+i][0],shoulder,elbow)
  link(lake.named['drinker.cuff'+i][0],elbow,wrist)
 }
}
export function company(lake,g,reduced){
 const {w}=g,s=w.scene,t=w.clock
 const invite=s==='greet'?ease(w.t,4.96,7.95):s==='join'?1-g.heldImage:0
 const drink=s==='sip'?g.heldImage:(s==='refill'||s==='ask')?1-ease(w.t,0,1.12):0
 const U=lake.uni
 for(const [i,id]of ['guest','friend'].entries()){
  const up=(i?.117:.104)*Math.sin(drink*1.818)+invite*(i?.047:.109)
  const k=i?1:-1
  const delta=(i?U.cupB:U.cupA).value
  delta.set(-k*invite*.042+k*drink*.05,-invite*.073+drink*.022,up+.009*(reduced?.14:1)*Math.cos(t*1.523+k))
  const cup=lake.named[id+'.bai'][0]
  cup.position.fromArray(cup.userData.p).add(delta)
 }
 const existing=w.temperature
 const offer=s==='share'
 const p=w.stove
 const draw=.78*ease(p,.231,.839)+.22*ease(existing[1],.25,.86)
 if(offer){
  const shiver=(reduced?0:1-ease(existing[1],.11,.71))*(.84+.16*Math.cos(3.19*t))
  const twitch=shiver*.017*Math.sin(27.1*t)
  U.palmA.value.add(v3([-.209*draw,twitch+.048*draw,-.416*draw+twitch]).applyQuaternion(lake.vessel.quaternion))
 }
 for(const [i,delta] of [U.handA.value,U.handB.value].entries()){
  delta.set(0,0,0)
  if(!offer)continue
  const warmth=1-ease(p,.1,.964)
  const dx=(i?-.124:.104)*warmth
  const give=.103*Math.sin(p*PI)+(reduced?0:.009)*Math.sin(21.21*t)*(1-ease(existing[0],.23,.756))
  delta.set(dx,-.079*warmth-give,.186*warmth+.067*Math.sin(p*PI))
  delta.applyQuaternion(lake.vessel.quaternion)
 }
}

// Intersect a level plane with a tilted surface of revolution. Calculating
// the two rim intersections in the tilt plane gives the meniscus footprint.
const profile=[[.02,.009],[.021,.039],[.029,.061],[.051,.08],[.077,.084],[.081,.087]]
function limit(H,tilt,side){
 const c=Math.cos(tilt),s=Math.sin(tilt)
 let a=profile[0]
 for(const b of profile.slice(1)){
  const low=a[0]*c+side*a[1]*s,high=b[0]*c+side*b[1]*s
  if(high>H&&low<=H){
   const t=(H-low)/(high-low)
   const r=lerp(a[1],b[1],t)
   return [side*r*c-lerp(a[0],b[0],t)*s,r]
  }
  a=b
 }
 return [side*.006,.006]
}
export function decant(lake,g){
 const w=g.w,s=w.scene,t=w.t
 const item=k=>lake.named[k][0]
 const jar=item('ewer'),cup=item('bai'),flow=item('pour'),wine=item('wine'),wave=item('ripples')
 const pouring=s==='refill'
 const draw=pouring?ease(t,.016,.673)*(1-ease(t,2.412,3.09)):0
 const pouringTilt=ease(t,.336,.715)*(1-ease(t,2.195,2.713))
 const stream=pouring?ease(t,.576,.761)*(1-ease(t,2.277,2.454)):0
 const tilt=cup.rotation.x,angle=cup.rotation.z
 let level=.063
 if(s==='sip')level=Math.min(.063,.078*Math.cos(tilt)-.087*Math.sin(tilt))
 else if(w.cups>=3)level=0
 else if(pouring)level=.0198+.0432*ease(t,.684,2.5)
 const surface=level>.0204
 wine.userData.absent=!surface
 if(surface){
  const [lo,l]=limit(level,tilt,-1),[hi,h]=limit(level,tilt,1)
  const center=(lo+hi)*.5
  const span=Math.max(.0001,(hi-lo)*.5)
  const height=(level*Math.cos(tilt)-center*Math.sin(tilt))
  const q=limit(height,0,1)[1]
  const width=Math.sqrt(Math.max(.00001,q*q-(center*Math.cos(tilt)+level*Math.sin(tilt))**2))
  wine.position.copy(cup.position).add(v3(rot([0,center,level],angle)))
  wine.scale.set(width/.0826,span/.0826,1)
  wine.rotation.z=angle
 }
 jar.position.fromArray(jar.userData.p)
 jar.rotation.y=0
 if(pouring){
  const angle=draw*(.884+.792*pouringTilt)
  jar.rotation.y=angle
  const lip=v3([-.037,-.777,2.865+.008*Math.cos(5.1*t)])
  const height=v3([0,0,.238]).applyQuaternion(jar.quaternion)
  const base=lip.clone().sub(height)
  const arc=Math.sin(draw*PI)
  base.x-=.111*arc;base.z+=.191*arc
  jar.position.lerp(base,draw)
  flow.position.copy(wine.position)
  flow.scale.set(1,1,Math.max(.0001,lip.z-flow.position.z)*stream)
  const scale=ease(t,.724,1.295)*(.734+.417*((t*3.177)%1))
  wave.position.copy(wine.position)
  wave.scale.set(scale,scale,.621)
 }
 flow.userData.absent=stream<.011
 wave.userData.absent=!pouring||t<.756||t>2.64
 for(const id of ['guest','friend'])item(id+'.wine').position.copy(item(id+'.bai').position).addScaledVector(up,.063)
}
