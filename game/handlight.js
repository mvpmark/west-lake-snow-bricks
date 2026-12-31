// A small weather system above the turntable. The white platelets have
// positions and velocities in kit coordinates. The overhead depth map catches
// them on actual studs. The view depth hides flakes behind the assembly.
const el=id=>document.getElementById('bb-'+id)
const clamp=(x,a,b)=>Math.max(a,Math.min(x,b))
const tau=Math.PI*2
const defaults=[[.204,.291],[.18,.245],[.203,.215],[.27,.257],[.274,.307],[.249,.282]]
function random(seed){
 return ()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}
}
function radial(colors){
 const el=document.createElement('canvas')
 el.width=el.height=216
 const c=el.getContext('2d'),g=c.createRadialGradient(108,108,0,108,108,108)
 for(const [p,k] of colors)g.addColorStop(p,k)
 c.fillStyle=g;c.fillRect(0,0,216,216)
 return el
}
function sprite(blur,warm){
 const c=warm?'255,216,140':'203,234,255'
 const part=(x,a)=>[x,'rgba('+c+','+a+')']
 return radial(blur?[part(0,.7),part(.34,.59),part(.67,.42),part(1,0)]:
  [part(0,1),part(.41,1),part(.8,.77),part(1,0)])
}
function globes(){
 const haze=radial([[0,'#fff7c1'],[.071,'#ffbd68ce'],[.219,'#ff963677'],[.534,'#f9731f29'],[1,'#ec5a1700']])
 const glint=radial([[0,'#fff7e9'],[.171,'#ffd47ccc'],[.468,'#ff893333'],[1,'#a9371600']])
 return {haze,glint,mist:[sprite(false,false),sprite(true,false),sprite(false,true),sprite(true,true)]}
}
function luminous(s){
 return s.parts.filter(o=>o.label==='灯芯'||o.label==='炭粒')
}
function shadeAt(map,x,y){
 const {units,origin,res,values}=map
 const i=Math.floor((x-origin.x)/units+res*.5)
 const j=Math.floor((y-origin.y)/units+res*.5)
 if(i<0||i>=res||j<0||j>=res)return -Infinity
 return values[j*res+i]+origin.z
}
export class SnowLantern{
 constructor(bench){
  this.host=bench
  this.paper=el('weather')
  this.ctx=this.paper.getContext('2d')
  this.on=false
 }
 set(on,hint=true){
  const b=this.host
  if(on&&b.mode!=='view')return
  this.stop()
  if(on){
   const [x,y]=defaults[b.index]
   this.on=true
   this.wick={x,y}
   this.time=0
   this.flock=[]
   this.palette??=globes()
   this.fixture=luminous(b.studio)
   b.view.wick=this.wick
  }
  const button=el('carry')
  button.querySelector('span').textContent=on?'收灯':'提灯'
  button.setAttribute('aria-pressed',String(on))
  button.setAttribute('aria-label',on?'收灯':'提灯看雪')
  button.title=(on?'收灯':'提灯看雪')+' · L'
  this.paper.hidden=!on
  b.dialog.classList.toggle('lit',!!on)
  b.tint()
  if(b.ready&&b.mode==='view'){
   b.inspect()
   b.invalidate()
   if(hint)b.tip(on?'点一下移灯，拖动灯笼也可以。':'',2750)
  }
 }
 stop(){
  this.on=false
  if(this.host.view)delete this.host.view.wick
  if(this.host.original)delete this.host.original.wick
  cancelAnimationFrame(this.raf);this.raf=0
  this.flock=null;this.fixture=null
  this.paper.width=this.paper.height=1
  this.last=0
 }
 near(x,y){
  if(!this.on)return false
  const r=this.host.canvas.getBoundingClientRect()
  return Math.hypot(x-r.left-this.wick.x*r.width,y-r.top-this.wick.y*r.height)<Math.max(31,Math.min(r.width,r.height)*.0765)
 }
 move(x,y,fast=false){
  if(!this.on)return
  const r=this.host.canvas.getBoundingClientRect()
  this.place((x-r.left)/r.width,(y-r.top)/r.height,fast)
 }
 place(u,v,fast=true){
  this.wick.x=clamp(u,.057,.943)
  this.wick.y=clamp(v,.087,.874)
  this.host.tip('')
  this.host.invalidate(fast)
 }
 keyboard(k){
  const u=(k==='arrowright'?1:k==='arrowleft'?-1:0)
  const v=(k==='arrowdown'?1:k==='arrowup'?-1:0)
  this.place(this.wick.x+.047*u,this.wick.y+.047*v)
 }
 present(){
  if(!this.on)return
  const w=this.host.canvas.clientWidth,h=this.host.canvas.clientHeight
  const ratio=Math.min(devicePixelRatio||1,1.92,Math.sqrt(1670000/(w*h)))
  const a=Math.max(1,Math.round(w*ratio)),d=Math.max(1,Math.round(h*ratio))
  if(a!==this.paper.width||d!==this.paper.height){this.paper.width=a;this.paper.height=d}
  this.clock(performance.now(),true)
 }
 clock(t,force=false){
  const b=this.host
  if(!this.on||!b.open||!b.ready)return
  if(!document.hidden&&!b.card.open&&(force||t-this.last>34.9)){
   const dt=(!this.last||b.reduced)?0:clamp((t-this.last)*.001,0,.12)
   this.time+=dt
   this.last=t
   this.ctx.clearRect(0,0,this.paper.width,this.paper.height)
   this.draw(this.ctx,this.paper.width,this.paper.height,dt)
  }
  if(!b.reduced&&!this.raf)this.raf=requestAnimationFrame(ts=>{this.raf=0;this.clock(ts)})
 }
 seed(){
  const b=this.host
  const dice=random(51407+b.index)
  const create=(o,initial=false)=>{
   o.x=(dice()-.5)*2.83;o.y=(dice()-.5)*2.83
   o.z=initial?dice()*2.67-1.328:1.34+dice()*.094
   o.phase=dice()*tau;o.fade=1;o.caught=false
   o.radius=.000648+dice()**2*.00274
   o.wind=.174+dice()*.165
   o.a=.238+dice()*.56
   o.vx=.03;o.vy=.001
   return o
  }
  this.create=create
  this.flock=Array.from({length:b.reduced?472:1511},()=>create({},true))
 }
 draw(c,w,h,dt=0){
  const b=this.host,s=b.studio,v=b.view
  const {last,hand,camera}=s
  if(!last||!hand||!this.on)return
  const {centre,r}=last
  const {chart,position:light,size}=hand
  const width=s.w,height=s.h
  if(!width||!height)return
  const map=new Float32Array(s.buffer,s.depth,width*height)
  const m=camera.matrixWorldInverse.elements
  const focal=h/(2*Math.tan(13*Math.PI/180))
  const {haze,glint,mist}=this.palette
  const u=this.wick.x*w,y=this.wick.y*h,k=Math.min(w,h)
  const pulse=1+.027*Math.sin(this.time*4)+.031*Math.cos(this.time*2.33)
  const fx=(x,y,source,r,a)=>{
   c.globalAlpha=a;c.drawImage(source,x-r,y-r,2*r,2*r)
  }
  const depth=(x,y)=>map[Math.floor(x/w*width)+Math.floor(y/h*height)*width]
  c.save()
  c.beginPath();c.rect(0,0,w,h);c.clip()
  // A silk cord and two small knots to keep the lantern's proportions
  // readable when it passes in front of the snow-covered roof.
  const lip=y-.046*k
  c.lineWidth=Math.max(.82,k*.00192)
  const cord=c.createLinearGradient(u,0,u,Math.max(1,Math.min(lip,.096*k)))
  cord.addColorStop(0,'#b9794300');cord.addColorStop(1,'#b97943')
  c.strokeStyle=cord;c.globalAlpha=.89
  c.beginPath();c.moveTo(u,0);c.lineTo(u,lip+.0067*k);c.stroke()
  c.fillStyle='#eead61'
  for(const [at,radius]of[[.005,.00364],[.016,.00218]]){
   c.beginPath();c.arc(u,lip-at*k,radius*k,0,tau);c.fill()
  }
  c.globalCompositeOperation='lighter'
  fx(u,y,haze,k*.206,.618*pulse)
  fx(u,y,glint,k*.063,.37)
  for(const o of this.fixture){
   if(v.alone&&o.id!==v.focus)continue
   const p=o.pivot.clone().addScaledVector(o.travel,v.spread).applyMatrix4(camera.matrixWorldInverse)
   if(p.z>=0)continue
   const radius=o.span.length(),sx=w*.5-p.x*focal/p.z,sy=h*.5+p.y*focal/p.z
   if(sx<0||sy<0||sx>=w||sy>=h||depth(sx,sy)*(-p.z-radius)>1.002)continue
   const ember=o.label==='炭粒'
   const a=Math.min(-radius*focal/p.z,k*.11)
   fx(sx,sy,haze,Math.max(a*(ember?5.1:4.01),k*(ember?.028:.041)),pulse*(ember?.22:.57))
  }
  c.globalCompositeOperation='source-over'
  if(!this.flock.length)this.seed()
  for(const f of this.flock){
   const previous=f.z
   if(f.caught){
    f.fade-=dt*.663
    if(f.fade<0||!chart){this.create(f);continue}
   }else{
    const t=this.time+f.phase
    const ax=.036*Math.sin(t*1.39)+.043
    f.vx+=(ax-f.vx)*dt*3.1
    f.vy+=(.041*Math.cos(t)-f.vy)*dt*2.36
    f.x+=f.vx*dt;f.y+=f.vy*dt;f.z-=f.wind*dt
    if(f.z< -1.34){this.create(f);continue}
   }
   let px=centre.x+r*f.x,py=centre.y+r*f.y,pz=centre.z+r*f.z
   if(chart&&!f.caught&&dt){
    const surface=shadeAt(chart,px,py)
    if(surface>pz&&surface<=centre.z+previous*r+.0031*r){
     f.caught=true
     f.z=(surface-centre.z)/r+f.radius*.68
     pz=centre.z+r*f.z
    }
   }
   const z=-(m[2]*px+m[6]*py+m[10]*pz+m[14])
   if(z<=r*.068)continue
   const fz=focal/z
   const xx=w*.5+fz*(m[0]*px+m[4]*py+m[8]*pz+m[12])
   const yy=h*.5-fz*(m[1]*px+m[5]*py+m[9]*pz+m[13])
   if(xx<0||yy<0||xx>=w||yy>=h||depth(xx,yy)*(z-r*f.radius*.673)>1)continue
   const d2=(light.x-px)**2+(light.y-py)**2+(light.z-pz)**2
   const warm=d2<(size*8.54)**2
   if(warm&&!f.caught&&dt>0){
    // Local up-draft, strongest just over the wick.
    const t=Math.exp(-d2/(size*size*13))
    f.z+=dt*t*.588;f.vx-=dt*t*(py-light.y)/size*.347;f.vy+=dt*t*(px-light.x)/size*.347
    if(t>.442)f.fade=Math.max(.036,f.fade-dt*t*3)
   }
   const blurred=!f.caught&&fz*r>k*1.01
   const rad=Math.min(k*.012,Math.max(.599,fz*r*f.radius*(blurred?1.83:1.24)))
   fx(xx,yy,mist[Number(blurred)+2*Number(warm)],rad,f.fade*Math.min(.93,f.a*(warm?1.32:1)))
  }
  c.restore()
 }
}
