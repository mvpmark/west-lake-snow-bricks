import {
  AdditiveBlending, BackSide, BufferAttribute, BufferGeometry, DoubleSide, Frustum, GLSL3, Group,
  InstancedMesh, DynamicDrawUsage, Matrix4, Mesh, PerspectiveCamera, PlaneGeometry, Points, Quaternion, RawShaderMaterial, Scene,
  SphereGeometry, Vector2, Vector3, Vector4, WebGLRenderer, WebGLRenderTarget
} from 'three'
import { clip, ease, lerp, smooth, PI } from '../passage.js'
import { carriage, libation, company, decant } from './gesture.js'
import {focus,Glass} from './lens.js'
import {dialogue} from '../dialogue.js'
import {arrangeSteps,showSteps} from './steps.js'
import { Paper } from './soft.js'
import { Pace } from './pace.js'
import { fieldTexture, lakeArchive, random } from './read.js'
import { Director, v3, plus, rot } from './camera.js'
import { solidVert, solidFrag, skyVert, skyFrag } from './light.js'
import { waterVert, waterFrag, flakeVert, flakeFrag, glimmerVert, glimmerFrag, vaporVert } from './water.js'
const uniform=value=>({value})
const vec=()=>uniform(new Vector3())
const Z=new Vector3(0,0,1)
const alt={pub:1,house:1,carving:1,site:2,near:2,detail:2,wine:4,guests:4,boat:3,passenger:3,grove:5,under:5,garden:5,basin:0,wayside:0,woodland:0,waterside:0,verge:0}
const envelope={under:68,detail:54,near:91,carving:96,guests:56,wine:56,house:1509,site:1032,basin:26000,wayside:258,woodland:1296,waterside:220,verge:3650,grove:1782,garden:236,boat:229,passenger:143}
const platform=new Set(['boat','passenger'])
const people=new Set(['passenger','guests'])
const bank=[['孤山',-47,646],['保俶塔',692,1524],['雷峰塔',162,-1701],['小瀛洲',-87,-817]]
function district(x,y,limit=Infinity){
 let k=-1
 for(let i=0;i<bank.length;i++){
  const d=Math.hypot(x-bank[i][1],y-bank[i][2])
  if(d<limit){k=i;limit=d}
 }
 return k
}
function attributes(values,d){return new BufferAttribute(new Float32Array(values),d)}
const split=name=>name.split('.')[0]
const at=(scene,mesh)=>{scene.add(mesh);return mesh}
function bladeControls(info){
 const pin=v3(info.sole),a=v3(info.tiller),b=v3(info.shaft)
 return [a.sub(pin),b.sub(pin)]
}
export class Lake{
 static async create(canvas,model,options={}){
  const settings={alpha:false,antialias:false,powerPreference:'high-performance',depth:true,preserveDrawingBuffer:false}
  const quality=options.quality||'auto'
  const probe=document.createElement('canvas')
  const context=quality==='paper'?null:probe.getContext('webgl2',settings)
  const debug=context?.getExtension('WEBGL_debug_renderer_info')
  const device=debug?context.getParameter(debug.UNMASKED_RENDERER_WEBGL):''
  const soft=!!options.cpu&&(!context||quality==='paper'||(quality==='auto'&&/swiftshader|llvmpipe|software|warp|lavapipe|softpipe|virtualbox/i.test(device)))
  context?.getExtension('WEBGL_lose_context')?.loseContext()
  const archive=options.archive||await lakeArchive(model)
  const paper=soft?await Paper.make(canvas,options.cpu):null
  // Keep eaves, railings and silk filaments stable at the silhouettes.
  // The low-power preset can still use an unmultisampled drawing buffer.
  settings.antialias=quality==='high'||quality==='auto'&&window.innerWidth>=700
  const gl=soft?null:canvas.getContext('webgl2',settings)||canvas.getContext('webgl2',{...settings,antialias:false})
  if(!gl&&!paper)throw Error('WebGL 2 unavailable')
  return new Lake(canvas,gl,archive,device,options,paper)
 }
 constructor(canvas,gl,{info,records,shade},device,{quality='auto',reduced=false}={},paper){
  this.paper=!!paper
  this.archive={info,records,shade}
  this.info=info
  this.canvas=canvas
  this.reduced=reduced
  this.device=device
  this.slow=/swiftshader|llvmpipe|software|warp|virtualbox/i.test(device)
  this.renderer=paper||new WebGLRenderer({canvas,context:gl,alpha:false,antialias:false,powerPreference:'high-performance'})
  this.renderer.setClearColor(0x142638)
  this.renderer.info.autoReset=false
  this.shaderErrors=[]
  this.renderer.debug.onShaderError=(gl,p,v,f)=>{
   const error=[gl.getShaderInfoLog(v),gl.getShaderInfoLog(f),gl.getProgramInfoLog(p)].filter(Boolean).join('\n')
   this.shaderErrors.push(error)
   console.error(error)
  }
  this.cam=new PerspectiveCamera(41,1,.041,22500)
  this.reflector=new PerspectiveCamera(41,1,.041,22500)
  this.cam.up.set(0,0,1)
  this.reflector.up.set(0,0,-1)
  this.director=new Director(info)
  this.frustum=new Frustum()
  this.matrix=new Matrix4()
  this.scene=new Scene()
  this.waterTarget=new WebGLRenderTarget(256,160)
  this.scull=bladeControls(info)
  this.vessel=at(this.scene,new Group())
  this.cloak=at(this.vessel,new Group())
  this.uni={
   shade:uniform(shade),grain:uniform(fieldTexture()),lamps:uniform(Array.from({length:9},()=>new Vector4())),
   tick:uniform(0),fire:uniform(.1),white:uniform(0),ink:uniform(0),mirror:uniform(0),
   fog:uniform(.00351),waterCamera:uniform(new Matrix4()),reflected:uniform(this.waterTarget.texture),
   stove:vec(),bowLight:vec(),oarTip:vec(),palmA:vec(),palmB:vec(),handA:vec(),handB:vec(),cupA:vec(),cupB:vec(),jaw:vec(),
   boatPose:uniform(new Vector4()),turnBack:uniform(0),breeze:uniform(1),
   pointScale:uniform(931),lightSnow:uniform(1),ripple:uniform(0),
   sheen:uniform(1),paddle:uniform(0),haveLake:uniform(1)
  }
  this.shaders=new Map()
  this.parts=[]
  this.named={}
  this.area=0
  this.records=records.slice()
  this.build()
  if(paper)paper.attach(this)
  this.setQuality(quality)
  this.number=0
 }
 raw(v,f,more={},settings={}){
  return new RawShaderMaterial({glslVersion:GLSL3,vertexShader:v,fragmentShader:f,uniforms:{...this.uni,...more},...settings})
 }
 material(zone,track,packed=false){
  const area=alt[zone]??0
  const arm=track==='ferryman.arm0'?1:track==='ferryman.arm1'?2:
   track==='traveller.arm0'?3:track==='traveller.arm1'?4:
   track.startsWith('guest.arm')?5:track.startsWith('friend.arm')?6:track==='guest.face'||track==='ferryman.face'?7:0
  const key=area+','+arm+','+packed+(arm===7?track:'')
  if(!this.shaders.has(key)){
   this.shaders.set(key,this.raw(solidVert,solidFrag,{area:uniform(area),arm:uniform(arm)},{side:DoubleSide,defines:packed?{CLUSTER:1}:{}}))
  }
  return this.shaders.get(key)
 }
 // All copies share one geometry and can be submitted in one instanced
 // draw per active LOD, including the mirrored pass. Animated people retain
 // individual transforms. Static copies in the paper renderer use its cache.
 clusters(){
  this.runs=[]
  if(this.paper)return
  const groups=new Map()
  for(const m of this.parts){
   const d=m.userData
   if(d.ship||d.track||m.parent!==this.scene)continue
   const key=d.i+'/'+d.zone
   if(!groups.has(key))groups.set(key,[])
   groups.get(key).push(m)
  }
  for(const group of groups.values()){
   if(group.length<3)continue
   const {geo,zone}=group[0].userData
   const mat=this.material(zone,'',true)
   const runs=geo.map(g=>{
    const pack=new InstancedMesh(g,mat,group.length)
    pack.name='Swarm · '+g.name
    pack.frustumCulled=false
    pack.instanceMatrix.setUsage(DynamicDrawUsage)
    this.scene.add(pack);this.runs.push(pack)
    return pack
   })
   for(const m of group){
    m.userData.run=runs
    this.scene.remove(m)
   }
  }
 }
 build(){
  this.sky=at(this.scene,new Mesh(new SphereGeometry(22,20,13),this.raw(skyVert,skyFrag,{},{
   depthWrite:false,depthTest:false,side:BackSide
  })))
  this.sky.renderOrder=-100;this.sky.frustumCulled=false
  this.water=at(this.scene,new Mesh(new PlaneGeometry(2,2,48,48),this.raw(waterVert,waterFrag,{}, {side:DoubleSide})))
  this.water.frustumCulled=false;this.water.renderOrder=5
  const cullNear=new Set(['QuayFacing','Sedge','Thicket','Old tracks','Fallen plum','MooringLine','Sasa'])
  const detailed=new Set(['Tablet','Couplet','RedLights','White cup','Face | guest','Face | traveller','Amber wine','First drops','Porcelain ewer','Face | friend','Face | ferryman','Hands at the cup','Face | child'])
  for(const [i,p,a,scale,zone,track,ship] of this.info.objects){
   const geo=this.records[i],name=geo[0].name
   const mesh=new Mesh(geo[0],this.material(zone,track))
   mesh.position.fromArray(p);mesh.rotation.z=a;mesh.scale.fromArray(scale)
   mesh.name=name
   mesh.matrixAutoUpdate=!!track
   mesh.updateMatrix()
   mesh.userData={source:this.parts.length,zone,track,who:split(track),ship:!!ship,p,a,geo,scale,i,side:ship?-1:1,
    detail:cullNear.has(name),precious:detailed.has(name),limit:envelope[zone]||22500}
   if(zone==='woodland')mesh.userData.group=district(p[0],p[1])
   if(name.startsWith('Bank canopy '))mesh.userData.distant=bank.findIndex(q=>name.endsWith(q[0]))
   const source=mesh.userData.who==='traveller'?this.cloak:ship?this.vessel:this.scene
   at(source,mesh)
   mesh.userData.base=geo[0].boundingSphere.center.clone().applyMatrix4(mesh.matrix)
   mesh.userData.radius=geo[0].boundingSphere.radius*Math.max(...scale)
   if(!ship&&!track){
    if(!geo[0].boundingBox)geo[0].computeBoundingBox()
    mesh.userData.box=geo[0].boundingBox.clone().applyMatrix4(mesh.matrix)
   }
   this.parts.push(mesh)
   if(track)(this.named[track]??=[]).push(mesh)
  }
  arrangeSteps(this)
  this.clusters()
  const rng=random()
  const flakes=[],tuning=[],vapor=[]
  for(let i=0;i<9216;i++){
   flakes.push(rng()-.5,rng()-.5,rng()-.5)
   tuning.push(rng(),rng(),rng())
  }
  for(let i=0;i<83;i++)vapor.push(rng(),rng(),rng())
  const scene=this.scene
  const make=(v,f,positions,blend)=>{
   const geometry=new BufferGeometry()
   geometry.setAttribute('position',attributes(positions,3))
   const m=this.raw(v,f,{}, {transparent:true,depthWrite:false,depthTest:true,...(blend&&{blending:AdditiveBlending})})
   const object=at(scene,new Points(geometry,m))
   object.frustumCulled=false;object.renderOrder=blend?12:15
   return object
  }
  this.flakes=make(flakeVert,flakeFrag,flakes)
  this.flakes.geometry.setAttribute('seed',attributes(tuning,3))
  this.steam=make(vaporVert,glimmerFrag,vapor,true)
  this.lights=this.info.lights.filter(x=>['lamp','garden'].includes(x[0])).map(([,p,power])=>[...p,power*.0148])
  const sources=[],scales=[]
  for(const [x,y,z,power] of this.lights){
   sources.push(x,y,z)
   scales.push(power>2.4?5.3:3.86,power>2.4?1.08:1.19)
  }
  sources.push(-.21,.282,2.77,.34,.294,2.774,0,0,0,0,0,0)
  scales.push(1.57,.59,1.6,.61,1.642,.77,1.602,.91)
  this.candles=make(glimmerVert,glimmerFrag,sources,true)
  this.candles.geometry.setAttribute('form',attributes(scales,2))
 }
 setQuality(mode){
  this.quality=mode
  this.pace=new Pace(this.paper)
  this.level=this.paper?1:mode==='high'?2:mode==='soft'?0:mode==='balanced'?1:this.slow?0:window.innerWidth<700?1:2
  this.baseLevel=this.level
  this.scale=this.paper?1:this.level===2?1:this.level===1?.875:this.slow?.59:.763
  this.invalidate=true
  this.resize()
 }
 measure(stamp){
  if(this.quality!=='auto'||this.proof||!this.pace.sample(stamp))return
  if(!this.paper)this.level=Math.max(0,this.baseLevel-this.pace.pressure)
  this.resize()
 }
 resize(){
  const size=this.canvas.getBoundingClientRect(),w=Math.max(1,size.width),h=Math.max(1,size.height)
  const pixelRatio=Math.min(window.devicePixelRatio||1,[1,1.35,1.72][this.level])
  const area=this.paper?[488000,359000,262000][this.pace.pressure]:(this.slow&&this.level===0?303000:[615000,1300000,2660000][this.level])
  const dpr=Math.min(pixelRatio*this.scale*[1,.902,.788][this.pace.pressure],Math.sqrt(area/(w*h)))
  this.width=Math.round(w*dpr);this.height=Math.round(h*dpr)
  this.renderer.setSize(this.width,this.height,false)
  this.aspect=w/h
  this.cam.aspect=this.reflector.aspect=this.aspect
  const d=this.paper?.346:[.277,.462,.637][this.level]
  this.waterTarget.setSize(Math.max(36,Math.round(this.width*d)),Math.max(36,Math.round(this.height*d)))
  this.invalidWater=true
 }
 setAct(track,fn){for(const o of this.named[track]||[])fn(o,o.userData)}
 pose(g,view){
  const {w,heldImage}=g,s=w.scene
  const {p,fov,boat,deck}=view
  const t=w.clock,k=this.reduced?.161:1
  const rig=this.vessel,U=this.uni
  rig.position.fromArray(boat.center);rig.rotation.set(boat.pitch,boat.roll,boat.yaw,'ZXY')
  rig.updateMatrixWorld(true)
  U.boatPose.value.set(...boat.center,boat.yaw)
  if(deck){
   if(this.cloak.parent!==this.scene)this.scene.add(this.cloak)
  } else if(this.cloak.parent!==rig)rig.add(this.cloak)
  const posture=carriage(this,view,g)
  const ferry=w.scene==='boatman'||w.scene==='share'||w.scene==='unveil'
  const active=['night','fire','cast','look','glide','land','boatman','unveil'].includes(s)
  const stroke=view.onWater?k*view.stroke:k*(active?1:.059)*(s==='land'?1.-ease(w.t,9.43,12.56):s==='boatman'?1.-ease(w.t,2.893,4.668):s==='unveil'?ease(w.t,.398,2.361):1)
  const a=view.scull??t*2.01,r=stroke*(.313*Math.sin(a)-.033)
  const pitch=stroke*(.138*Math.cos(a)+.053)
  this.setAct('sweep',o=>{
   o.rotation.set(pitch,-pitch*.41,r,'ZXY')
   const q=o.quaternion
   for(let j=0;j<2;j++){
    const v=this.scull[j],m=j===0?U.palmA:U.palmB
    m.value.copy(v).applyQuaternion(q).sub(v).applyQuaternion(rig.quaternion)
   }
   U.oarTip.value.copy(this.scull[0]).multiplyScalar(-1.379).applyQuaternion(q).add(o.position).applyMatrix4(rig.matrixWorld)
  })
  U.paddle.value=stroke*(.7+.296*Math.sin(a));U.ripple.value=view.onWater?Math.max(view.speed,.396*stroke):stroke
  const place=w.stove
  this.setAct('coal',(o,{p})=>{
   // Lift the brazier over the seat before lowering it to the other side.
   const sharing=s==='share'
   const x=sharing?lerp(-.173,-.11,place):p[0]
   const y=sharing?lerp(-.444,-1.504,place):p[1]
   const h=p[2]+(sharing?.041*Math.sin(g.g.p*PI):0)
   o.position.set(x,y,h)
   U.stove.value.copy(o.position).addScaledVector(Z,.327).applyMatrix4(rig.matrixWorld)
  })
  U.bowLight.value.set(-.414,1.68,1.062).applyMatrix4(rig.matrixWorld)
  U.fire.value=w.flame*(.966+.048*Math.cos(12.3*t))
  const lamps=this.lights.slice().sort((a,b)=>((a[0]-p[0])**2+(a[1]-p[1])**2)-((b[0]-p[0])**2+(b[1]-p[1])**2))
  for(let i=0;i<9;i++)U.lamps.value[i].fromArray(lamps[i])
  const positions=this.candles.geometry.attributes.position,form=this.candles.geometry.attributes.form
  positions.setXYZ(positions.count-2,...U.stove.value.toArray())
  positions.setXYZ(positions.count-1,...U.bowLight.value.toArray())
  form.setY(form.count-2,1.31*w.flame)
  positions.needsUpdate=form.needsUpdate=true
  const word=dialogue(w)
  const utter=word?.amplitude||0
  U.jaw.value.set(0,0,0)
  const lookBack=s==='share'?1:s==='unveil'?1-ease(w.t,.189,2.42):ferry?ease(w.t,1,4.24):s==='look'&&w.sight===3?heldImage:.034
  this.setAct('ferryman.face',(o,{a})=>{
   o.rotation.z=a+(s==='share'?1.213:.579)*lookBack+.073*Math.sin(t*.632)*k
   o.rotation.set(.036*utter+.059*stroke*Math.sin(t*2.013)+(s==='share'?.154:-.17)*lookBack+.022*Math.sin(t*2.34),0,o.rotation.z,'ZXY')
  })
  this.setAct('traveller.face',(o,{a})=>{
   const phase=deck?-.199:s==='share'?-.428:ferry?1.118:0
   const yaw=a+(deck?.032:.079)*Math.sin(.674*t)*k+phase
   const tilt=deck?.113-.296*heldImage:s==='share'?.28-.124*w.stove:.156+.069*Math.sin(t*.632)*k
   o.rotation.set(tilt,0,yaw,'ZXY')
  })
  const welcome=s==='greet'?ease(w.t,1,5.217):['join','sip','ask','answer','refill','go'].includes(s)?1:0
  for(const name of ['guest','friend','child']){
   const i=['guest','friend','child'].indexOf(name)
   this.setAct(name+'.face',(o,{a})=>{
    const direction=i===0?-1:1
    o.rotation.z=a+direction*(-.43+.491*welcome)+.11*Math.sin(t*.71+1.83*i)*k
    o.rotation.x=.036*Math.cos(t*2.16+i)*k+.066*(i===2?1.86:.2)
    if(word?.face==='guest'&&!i)o.rotation.x-=.047*utter
   })
  }
  for(const speaker of ['guest','ferryman'])this.named[speaker+'.face'][0].material.uniforms.arm.value=word?.face===speaker?7:0
  if(word){
   const o=this.named[word.face+'.face'][0]
   U.jaw.value.set(0,.00221,-.0204).multiplyScalar(utter*o.scale.x).applyQuaternion(o.quaternion)
   if(word.face==='ferryman')U.jaw.value.applyQuaternion(rig.quaternion)
  }
  libation(this,g,view,posture)
  company(this,g,this.reduced)
  decant(this,g)
  this.setAct('bell',(o,d)=>{o.rotation.x=(.025+Number(w.spot===1)*.261)*Math.sin(t*3.244+d.a)*k})
 }

 cull(view,reflect,g){
  const level=this.level
  const eye=v3(view.p),b=v3(view.boat.center)
  const atShip=eye.distanceTo(b)
  const radius=Math.hypot(eye.x,eye.y)
  const seatDist=Math.hypot(eye.x,eye.y,eye.z-3.28)
  const cameraFactor=clip(view.fov/38,.165,1.16)
  const near=this.proof?.518:this.paper?2.11+this.pace.pressure*.491:level===2?1:level===1?1.46:2.69
  const coastFactor=reflect?2.5:1
  const shipLevel=atShip<7?0:atShip<21?1:2
  const outside=['cast','look','glide','night','fire','land','path','greet','part','boatman','unveil','share','garden'].includes(g.stage)
  const revealed=view.ink>.947
  const camera=reflect?this.reflector:this.cam
  this.frustum.setFromProjectionMatrix(this.matrix.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse))
  const up=camera.matrixWorld.elements[10]
  const inside=seatDist<6.456&&view.p[2]<4.839&&up>-.01
  const sky=up<-.04
  const paper=this.paper&&!this.proof,scan=view.scan
  const islet=view.excursion&&!view.onFoot&&radius<163&&!scan&&!reflect||g.stage==='land'&&seatDist<129&&!reflect
  for(const run of this.runs)run.count=0
  const close=view.excursion&&eye.z<(scan?179:552)&&eye.distanceTo(v3(view.target))<(scan?279:813)
  const looking=g.stage==='look'&&g.w.sight===0
  const avenue=looking||view.excursion&&radius>385&&eye.z<1000
  const grove=close?district(...view.target.slice(0,2),405):-1
  for(const mesh of this.parts){
   const d=mesh.userData
   const {who,ship,zone,track,base,radius:r}=d
   const visitor=who==='traveller'&&view.deck
   const crew=ship&&!visitor
   if((zone==='woodland'&&(d.group!==grove||grove<0))||d.distant===grove||d.absent||(d.box&&!this.frustum.intersectsBox(d.box))){mesh.visible=false;continue}
   const range=crew?atShip:visitor?seatDist:Math.max(.02,eye.distanceTo(base)-r*.642)
   const far=range*cameraFactor
   let visible=far<d.limit
   if(visible&&who==='traveller'){
    if((visitor&&track!=='traveller.face')||view.hide==='self'||(!visitor&&!outside&&g.stage!=='garden'))visible=false
   }
   if((view.hide&&view.hide===who)||(view.hide==='guest'&&who==='guest'))visible=false
   if((track==='hands'||who==='drinker')&&(track==='drinker.seated'?!view.deck:!d.holding))visible=false
   if(!crew&&!visitor&&zone!=='basin'&&zone!=='site'&&revealed)visible=false
   if(zone==='basin'){
    if((mesh.name==='Five openings'&&range>381)||((mesh.name==='Red galleries'||mesh.name==='Hermitage'||mesh.name==='South ridge'||mesh.name==='Retreat')&&(range>2190||view.ink>.34)))visible=false
    if(view.ink>.76&&!['Hills','Dike','Lakeshore'].includes(mesh.name))visible=false
    if(!view.excursion&&view.density>.00311&&range>806)visible=false
    if(mesh.name.startsWith('Hillside ')&&(range>(paper?211:450)||reflect||scan&&range>162))visible=false
    if(mesh.name.startsWith('Masonry')&&range>(paper?84:266))visible=false
    if(mesh.name.startsWith('Bank canopy')&&(range>2610||view.ink>.214||(!view.excursion&&view.density>.00167)))visible=false
    if(mesh.name==='Hills' && (view.density>.00385&&radius<94&&!view.ink))visible=false
    if(view.density>.00382&&radius<67&&!view.ink)visible=false
   }
   if(zone==='verge'){
    const horizon=(paper?3.82:5.3)/Math.max(.00068,view.density)
    if(view.ink>.275||range>horizon||scan&&range>842||reflect&&range>(paper?119:337))visible=false
   }
   if(zone==='woodland'&&((reflect&&range>(paper?113:296))||range>(scan?199:grove===0?984:653)))visible=false
   if(scan&&zone==='basin'&&d.distant!=null&&range>601)visible=false
   if(zone==='waterside'){
    visible=looking&&range<1535||view.excursion&&range<(scan?112:243)
    if(reflect&&range>75)visible=false
   }
   if(zone==='wayside'){
    visible=avenue&&range<(looking?1673:361)||visible&&range<(paper?112:238)
    if(view.ink>.16||reflect&&range>92)visible=false
   }
   const name=mesh.name
   const plum=name==='Cold plum'||name==='A living branch'
   if(plum&&range>(name==='Cold plum'?7.9:23))visible=false
   if(name==='QuayFacing'&&!this.proof&&(seatDist<31||eye.z>9&&!islet))visible=false
   if((name==='Quay'||name==='Mooring')&&seatDist<19)visible=false
   if(zone==='under'&&seatDist<9)visible=false
   if(inside&&!view.onFoot){
    if(/Main|High/.test(name)||name==='Couplet'||name==='Tablet'||name==='Rafters'||name==='CloudPanel'||name==='Dougong')visible=false
    if(name==='Old tracks'||name==='Footpath')visible=false
   }
   if(level===0||paper){
    if(d.detail&&far>(name==='QuayFacing'&&view.onWater?83:17))visible=false
    if(zone==='carving'&&!d.precious && far>30)visible=false
    if((zone==='wine'||zone==='guests')&&far>17)visible=false
    if(zone==='garden'&&far>(islet?151:48))visible=false
    if((name==='PiercedRail'||name==='Baluster')&&far>(islet?151:58))visible=false
    if(name==='Old tracks'&&(seatDist<11||seatDist>42))visible=false
    if(name==='QuayFacing'&&reflect)visible=false
    if((name==='Hills'||name==='Lakeshore')&&view.density>.0036&&eye.z<5.5&&radius<180)visible=false
   }
   if(reflect&&(zone==='detail'||zone==='under'||zone==='near'||zone==='guests'||zone==='wine'||zone==='carving'))visible=false
   mesh.visible=!!visible
   if(!visible)continue
   const quality=far*near*coastFactor
   let l=(quality>58||quality>r*45+14)?2:(quality>17.26||quality>r*19+4.56)?1:0
   if(zone==='basin'){
    l=level===2&&range<931?1:2
    if(view.ink>.2)l=level>0?1:2
    if(name.startsWith('Hillside '))l=far<(paper?74:141)?0:far<251?1:2
    if(name.startsWith('Arch')||name.startsWith('Masonry'))l=range<86?0:range<314?1:2
    if(name.startsWith('Bank canopy'))l=range<(paper?600:1411)&&!scan?0:scan&&range>1124?2:1
    if(name==='Hills'&&view.excursion&&radius>220&&eye.z<1038)l=scan?2:!paper&&eye.z<310&&!reflect?0:1
    if(['Lakeshore','Dike'].includes(name))l=0
    if(['Baochu','Leifeng','Hermitage','South ridge','Retreat','Red galleries'].includes(name))l=range<182?0:range<524?1:2
    if(scan&&['Baochu','Leifeng','Hermitage','South ridge','Retreat','Red galleries'].includes(name))l=range<147?1:2
    if(name==='Five openings')l=range<(reflect?10:27)?0:range<122?1:2
   }else if(zone==='verge'){
    l=far<(paper?49:121)?0:far<(paper?105:261)?1:2
    if(reflect||scan)l=2
   }else if(zone==='woodland'){
    l=range<(paper?79:121)?0:range<(paper?179:272)?1:2
    if(name.startsWith('Reed')&&range>278)l=2
    if(reflect)l=Math.min(2,l+1)
    if(scan)l=range<21?1:2
   }else if(zone==='waterside'){
    l=range<31&&!scan?0:range<92&&!reflect&&!scan?1:2
   }else if(zone==='wayside'){
    l=looking?1:range<(paper?42:68)?0:range<110?1:2
   }else if(zone==='grove'){
    l=quality<14?0:quality<45?1:2
   }else if(zone==='under'){
    l=quality<7?0:quality<20?1:2
   }else if(zone==='wine'||zone==='guests'||visitor){
    l=quality<8?0:quality<20?1:2
    if(seatDist<4.1&&d.precious)l=0
   }else if(crew){
    l=reflect?Math.min(2,shipLevel+1):shipLevel
    if(people.has(zone)&&!reflect&&atShip<5.36)l=0
   }
   if(!reflect&&d.precious&&far<21)l=0
   if(!reflect&&zone==='site'&&quality<24&&!d.detail)l=0
   if(paper){
    if(crew){
     if(atShip>6.67)l=atShip>14.2?2:1
     if(name==='Mantle | traveller')l=atShip>4.04?2:1
     if(name==='Face | ferryman'&&atShip>5.54)l=atShip>11?2:1
     if(name==='MooringLine')l=atShip>4?2:1
    }
    if(zone==='guests'||visitor){
     l=seatDist>7.662?2:1
     if(d.precious&&seatDist<3.2)l=0
    }
    if(zone==='wine'){
     l=seatDist>8?2:1
     if(d.precious&&seatDist<3.2)l=0
    }
    if(name==='Old tracks')l=1
    if(name==='Footpath')l=seatDist<38?1:2
    if(name==='Quay'||name==='QuayFacing')l=seatDist<62?1:2
    if(name==='RedLights')l=inside||seatDist>36?2:1
    if(zone==='grove')l=far<2.4?1:2
    if(zone==='garden'&&far>11)l=2
    if(this.pace.pressure>0){
     if(crew&&!d.precious&&!reflect&&atShip>3)l=Math.max(l,1)
     if((zone==='guests'||zone==='wine')&&!d.precious&&seatDist>3.92)l=2
     if(zone==='verge'&&far>85)l=2
    }
    if(/Fascia|TileRows|Roofline|Snowcap/.test(name))l=seatDist<=19.587||sky&&seatDist<24?1:2
    if(name==='Dougong'&&seatDist>10)l=2
    if(reflect)l=2
   }
   if(islet){
    if(zone==='grove')l=this.proof?0:range<103?1:2
    if(zone==='garden')l=this.proof?1:2
    if(zone==='site')l=this.proof?0:1
   }
   if(!reflect&&range<5&&(plum||/^Plum/.test(name)&&!scan))l=0
   if(this.proof&&!reflect&&range<79&&zone!=='basin'&&zone!=='woodland')l=0
   mesh.geometry=d.geo[l]
   if(d.run){
    const run=d.run[l]
    run.setMatrixAt(run.count++,mesh.matrix)
   }
  }
  for(const run of this.runs){
   run.visible=run.count>0
   if(!run.visible)continue
   run.instanceMatrix.clearUpdateRanges()
   run.instanceMatrix.addUpdateRange(0,16*run.count)
   run.instanceMatrix.needsUpdate=true
  }
 }
 render(g,pan,tour,force=false){
  // Orbiting after the story must neither move the player's timeline nor
  // inherit the sitting/hidden pose of the page that opened the gallery.
  if(tour){
   const original=g.w
   const t=tour.age||0
   const w={...original,scene:'garden',stove:0,flame:1,t,clock:12.47+t,cups:0,quiet:false}
   g={w,stage:'garden',heldImage:0,moving:0,g:{p:0}}
  }
  showSteps(this,tour?.foot)
  const view=this.director.camera(g,this.aspect,pan,tour,this.reduced)
  view.scan=!!(tour&&this.paper&&(tour.rush||0)>(tour.age||0))
  const {p,target,fov}=view
  const r=this.renderer,cam=this.cam,U=this.uni
  r.info.reset()
  const width=this.width,height=this.height
  U.tick.value=g.w.clock;U.ink.value=view.ink;U.white.value=view.white
  U.fog.value=view.density;U.turnBack.value=view.reverse;U.lightSnow.value=view.snow
  U.sheen.value=this.reduced?.536:1
  U.breeze.value=this.reduced?.16:1
  cam.near=clip(p[2]*.00382,.053,29.8)
  cam.fov=fov
  cam.position.fromArray(p);cam.lookAt(...target)
  cam.updateProjectionMatrix();cam.updateMatrixWorld()
  U.pointScale.value=.5*height/Math.tan(fov*PI/360)
  this.pose(g,view)
  const scene=this.scene,level=this.level
  this.water.visible=false;this.steam.visible=false;this.flakes.visible=false;this.candles.visible=false
  const close=Math.hypot(p[0],p[1])
  // On the wide lake and the high survey views almost every range fits
  // the frustum. Skip the extra work until the camera comes in closer.
  this.testRanges=!tour||tour.r<72||!!tour.sail||!!tour.foot
  this.currentKey=g.stage+'|'+(tour?.index??-1)+'|'+view.hide+'|'+view.deck+'|'+view.scan
  const lakeVisible=view.ink<.86&&close>5.371&&p[2]<688&&(!this.paper||((g.stage!=='path'||close>36||Math.abs(pan.x)>.616)&&cam.matrixWorld.elements[10]<.91))
  U.haveLake.value=Number(lakeVisible&&!this.noReflection)
  if(U.haveLake.value && (force||this.invalidWater||this.number%(this.paper?4+this.pace.pressure:[3,2,1][level])===0||this.lastStage!==g.stage)){
   const mirror=this.reflector
   this.invalidWater=false
   mirror.fov=fov;mirror.near=cam.near
   mirror.position.set(p[0],p[1],-p[2])
   mirror.lookAt(target[0],target[1],-target[2])
   mirror.updateProjectionMatrix()
   mirror.updateMatrixWorld()
   U.waterCamera.value.multiplyMatrices(mirror.projectionMatrix,mirror.matrixWorldInverse)
   this.cull(view,true,g)
   r.setRenderTarget(this.waterTarget)
   U.mirror.value=1
   r.render(scene,mirror)
   r.setRenderTarget(null);U.mirror.value=0
  }
  this.cull(view,false,g)
  this.water.visible=true
  this.steam.visible=close<19.3
  this.flakes.visible=view.snow>.032
  this.flakes.geometry.setDrawRange(0,[2688,5132,9216][level])
  this.candles.visible=view.ink<.997
  this.focus=focus(view,tour,height)
  if((this.focus||this.negative)&&!this.paper){
   this.glass??=new Glass()
   this.glass.draw(this,this.focus)
  }else r.render(scene,cam)
  this.lastView=view;this.lastStage=g.stage
  this.number++
  if(this.shaderErrors.length)throw Error(this.shaderErrors[0])
 }
 locate(p){
  const point=v3(p).project(this.cam)
  return [(point.x+1)*.5,(1-point.y)*.5,point.z>0&&point.z<1]
 }
 release(){
  this.glass?.dispose()
  this.waterTarget.dispose()
  for(const run of this.runs)run.dispose()
  for(const m of Object.values(this.uni))if(m.value?.isTexture)m.value.dispose()
  for(const data of this.records)for(const geometry of new Set(data))geometry.dispose()
  this.scene.traverse(o=>{o.material?.dispose();o.geometry?.dispose()})
  this.renderer.dispose()
 }
}
