import { Camera, Scene, Mesh, PlaneGeometry, DepthTexture, WebGLRenderTarget, RawShaderMaterial, GLSL3, Vector2 } from 'three'
import {ease} from '../passage.js'

// As the viewer looks away from a close detail the eye refocuses on the
// pavilion. All distances are in metres, the blur radius in screen pixels.
function inCone(view,point){
 const a=view.target.map((v,i)=>v-view.p[i]),b=point.map((v,i)=>v-view.p[i])
 const d=Math.hypot(...b)
 return [d,(b[0]*a[0]+b[1]*a[1]+b[2]*a[2])/(d*Math.hypot(...a)||1)]
}
export function focus(view,tour,h){
 if(!tour||tour.sail)return null
 if(tour.foot){
  const near=ease(view.fov,51,24)
  if(near<.026)return null
  const [d,dot]=inCone(view,[-4.235,-16.629,3.322])
  const q=ease(d,1.5,.71)*ease(dot,.914,.991)*near
  if(q>.026)return [Math.max(.52,d+.066),.028*h*q,q]
  const [a,b]=inCone(view,[7.4,-6.056,6.892])
  const s=ease(a,7,4.78)*ease(b,.91,.998)*near
  if(s>.05)return [a+.218,.012*h*s,s*.848]
 }
 if(tour.index===2){
  const u=ease(tour.r,5.8,2.8)
  if(u>.057)return [tour.r-.041,.0118*h*u,.905*u]
 }
 return null
}

const vs=`precision highp float;
in vec3 position;
out vec2 uv;
void main(){
 uv=position.xy*.5+.5;
 gl_Position=vec4(position.xy,0.,1.);
}`
const header=`precision highp float;
precision highp sampler2D;
in vec2 uv;
out vec4 pixel;
uniform sampler2D base,depth,layer;
uniform vec2 stepSize,nearFar;
uniform float mixAmt;
float distant(vec2 p){
 float z=texture(depth,p).x;
 float inv=mix(nearFar.x,nearFar.y,z);
 return smoothstep(.045,.47,1.-inv);
}
`
// Premultiplied squared colour attenuates foreground bleed while retaining
// the luminous centres of the hanging lamps behind moving petals.
const select=header+`
void main(){
 vec4 sum=vec4(0.);
 for(int i=-1;i<=1;i++){
  for(int j=-1;j<=1;j++){
   vec2 p=uv+vec2(float(i),float(j))*stepSize;
   vec3 col=texture(base,p).rgb;
   sum+=vec4(col*col,1.)*distant(p);
  }
 }
 pixel=sum/9.;
}`
const soften=header+`
void main(){
 vec4 sum=vec4(0.);float w=0.;
 for(int i=-6;i<=6;i++){
  float t=float(i)/6.;
  float b=1.-.86*t*t;
  sum+=texture(layer,uv+stepSize*t)*b;
  w+=b;
 }
 pixel=sum/w;
}`
const merge=header+`
void main(){
 vec4 farField=texture(layer,uv);
 vec3 c=texture(base,uv).rgb;
 vec3 q=farField.a>.045?sqrt(farField.rgb/farField.a):c;
 pixel=vec4(mix(c,q,mixAmt*distant(uv)),1.);
}`

// A depth attachment cannot be read back portably as floats. Encode its
// 24-bit complement into an ordinary linear RGBA8 target, then invert the
// perspective division. Match the software renderer's +1/view-distance,
// top row first. The in-game portrait lens keeps the same three passes.
const meter=header+`
void main(){
 float q=floor((1.-texture(depth,uv).x)*16777215.+.5);
 vec3 bytes=mod(floor(q/vec3(1.,256.,65536.)),256.);
 pixel=vec4(bytes/255.,1.);
}`
const contact=header+`
void main(){pixel=texture(base,uv);}`
function readPlate(r,raw,a,pass,w,h,cam,film,auto){
 const rawBytes=new Uint8Array(w*h*4)
 if(auto){
  r.readRenderTargetPixels(raw,0,0,w,h,rawBytes)
  const sharp=film.sharp=new Uint8ClampedArray(w*h*4)
  for(let y=0;y<h;y++)sharp.set(rawBytes.subarray(y*w*4,(y+1)*w*4),(h-1-y)*w*4)
 }
 a.setSize(w,h)
 pass(3,null,a,0,0)
 r.readRenderTargetPixels(a,0,0,w,h,rawBytes)
 const f=1/cam.far,g=(1/cam.near-f)/16777215
 const inv=film.inv=new Float32Array(w*h)
 for(let y=0;y<h;y++){
  for(let x=0,j=(h-1-y)*w,i=y*w*4;x<w;x++,i+=4){
   inv[j+x]=f+g*(rawBytes[i]+rawBytes[i+1]*256+rawBytes[i+2]*65536)
  }
 }
}
export class Glass{
 constructor(){
  this.camera=new Camera()
  this.plane=new PlaneGeometry(2,2)
  this.unit=new Scene()
  this.depth=new DepthTexture(4,4)
  this.raw=new WebGLRenderTarget(4,4,{depthTexture:this.depth,depthBuffer:true,stencilBuffer:false})
  this.a=new WebGLRenderTarget(4,4,{depthBuffer:false})
  this.b=this.a.clone()
  const u=this.u={base:{value:this.raw.texture},depth:{value:this.depth},layer:{value:null},
   stepSize:{value:new Vector2()},nearFar:{value:new Vector2()},mixAmt:{value:1}}
  this.passes=[select,soften,merge,meter,contact].map(f=>new RawShaderMaterial({uniforms:u,vertexShader:vs,fragmentShader:f,glslVersion:GLSL3,depthWrite:false,depthTest:false}))
  this.quad=new Mesh(this.plane,this.passes[0])
  this.quad.frustumCulled=false
  this.unit.add(this.quad)
 }
 draw(lake,auto){
  const [distance,radius,power]=auto||[1,0,0]
  const {renderer:r,cam,scene,width:w,height:h}=lake
  const a=this.a,b=this.b,raw=this.raw
  raw.setSize(w,h)
  r.setRenderTarget(raw)
  r.render(scene,cam)
  const u=this.u
  u.nearFar.value.set(distance/cam.near,distance/cam.far)
  u.mixAmt.value=power
  const pass=(j,prev,out,x,y)=>{
   u.stepSize.value.set(x/w,y/h)
   u.layer.value=prev?prev.texture:null
   this.quad.material=this.passes[j]
   this.quad.material.uniformsNeedUpdate=true
   r.setRenderTarget(out)
   r.render(this.unit,this.camera)
  }
  if(lake.negative)readPlate(r,raw,a,pass,w,h,cam,lake.negative,!!auto)
  if(!auto){pass(4,null,null,0,0);return}
  for(const tex of [a,b])tex.setSize(Math.ceil(w/4),Math.ceil(h/4))
  pass(0,null,a,1.31,1.31)
  pass(1,a,b,radius,0)
  pass(1,b,a,0,radius)
  pass(2,a,null,0,0)
 }
 releasePrint(){
  for(const t of [this.raw,this.a,this.b])t.setSize(4,4)
 }
 dispose(){
  this.plane.dispose()
  for(const disposable of [this.raw,this.a,this.b,...this.passes])disposable.dispose()
 }
}
