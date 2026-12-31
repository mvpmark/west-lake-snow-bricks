// A dry-brush orbit, eight independent glyph outlines and the cloud of
// brass filings they release. All random choices are fixed for a given take.
import {random} from './graphics/read.js'
import {PI,TAU,lerp,ease,clip,mix} from './passage.js'
import {echo,flight,loom} from './zenith.js'
import {canvas,circle,stroke,glow,script,flare} from './skyglass.js'
export const sutra='应无所住而生其心'
const colours=['#fff9dc','#e29c45','#ffd993','#f3ba69','#effaff','#ffbb60']
const strokeColor=['#ffebb9','#e3aa54','#f4b65f','#d0934c','#f2ca7e','#ffe0a0','#e2b474']
// The brush is a family of bristles with a common pressure profile. They
// diverge at the dry end, leaving an unclosed arc of their own accord.
function* brush(){
 const r=random(73184),img=canvas(1440)
 const c=img.getContext('2d',{willReadFrequently:true})
 c.translate(720,720)
 c.lineCap='round'
 for(let i=0;i<414;i++){
  const side=r()*2-1
  const aa=(r()+r())*.5
  const far=Math.abs(side)
  const salt=r()*TAU
  c.globalAlpha=(.072+r()*.403)*(1-far*.681)
  c.lineWidth=r()**2*3.793+.346
  c.strokeStyle=strokeColor[Math.floor(r()*strokeColor.length)]
  c.beginPath()
  const start=.016+.081*(r()-.5)*(far+.349)+r()*.038
  const stop=Math.min(1,.661+.286*aa+.16*r()-.107*far)
  let drawing=false
  for(let j=0;j<=255;j++){
   const f=lerp(start,stop,j/255)
   const theta=-2.331+f*TAU
   const height=(Math.sin(PI*Math.pow(Math.max(.001,f),.548))*.868+.112)*(.894+.125*Math.sin(5.1*theta+1))
   const shift=side*height*(56+31*Math.sin(theta+2.51))+(i%2?1:-1)*(j/255)**4*17.8
   const tooth=1.2*Math.cos(theta*34+salt)+Math.sin(theta*7.837+salt)*3.872+1.536*r()
   const rad=539+shift+tooth+9.614*Math.cos(3*theta-.328)+21*Math.sin(theta+1.338)
   const x=Math.cos(theta)*rad*1.016-18*f+4
   const y=Math.sin(theta)*rad*.991+8*Math.sin(2*theta)
   const broken=(.021+.061*far+.186*f**2)
   if(!drawing||r()<broken){c.moveTo(x,y);drawing=true}
   else c.lineTo(x,y)
  }
  c.stroke()
  // On deferred canvases the first drawImage would otherwise flush
  // every bristle on the single frame when the bell sounds. Resolve only
  // nine strokes per idle slot. This one-pixel read never touches the lake.
  if(i%9===8){c.getImageData(0,0,1,1);yield}
 }
 for(let i=0;i<8206;i++){
  const theta=r()*TAU
  const rad=554+(r()-.5)*234*(.376+r())
  const d=.576+2.691*r()**5
  const x=Math.cos(theta)*rad,y=Math.sin(theta)*rad
  c.globalAlpha=.126+.653*r()**2
  c.fillStyle=colours[i%6];c.fillRect(x,y,d,d)
 }
 c.getImageData(0,0,1,1)
 return img
}
function sample(char,r){
 const icon=canvas(156)
 const c=icon.getContext('2d',{willReadFrequently:true})
 script(c,char,78,78,133,'white')
 const pixels=c.getImageData(0,0,156,156).data
 const on=[]
 for(let j=1;j<156;j+=2)for(let i=1;i<156;i+=2)if(pixels[(j*156+i)*4+3]>65)on.push([(i-78)/133,(j-78)/133])
 return Array.from({length:219},(_,k)=>{
  const [dx,dy]=on[Math.floor(r()*on.length)]||[0,0]
  const a=TAU*r(),extent=.497+.473*r()
  return {dx,dy,x:Math.cos(a)*extent,y:Math.sin(a)*extent,a,size:.412+1.17*r(),wait:.257*r(),tone:k%6}
 })
}
export function setting(w,h){
 const slim=w/h<1.268
 const s=slim?Math.min(w*.182,h*.149):Math.min(w*.105,h*.177)
 const x=w*.5,y=h*(slim?.473:.482)
 const r=Math.min(w*(slim?.411:.341),h*(slim?.341:.387))
 const v=Array.from(sutra,(_,i)=>{
  const side=i>3?1:-1
  const dx=(slim?i%4-1.5:i-3.5)+(slim?0:side*.136)
  return {x:x+s*1.004*dx,y:y+(slim?side*s*.641:0),size:s}
 })
 return {x,y,r,s,slim,v}
}
export class GoldBrush{
 constructor(ctx){
  this.c=ctx
  const r=random(223057)
  this.sparks=Array.from({length:983},(_,i)=>{
   const a=r()*TAU
   return {x:Math.cos(a),y:Math.sin(a),d:.34+1.163*r()**1.97,k:i%6,s:.215+.992*r(),start:r()*.162}
  })
 }
 // Prepare a few bristles at a time in idle slots during the boatman's
 // last line. A saved game may also start inside the final reveal.
 warm(){
  if(this.stroke)return true
  this.brush??=brush()
  const part=this.brush.next()
  if(!part.done)return false
  this.stroke=part.value;this.brush=null
  const r=random(10090)
  this.dots=Array.from(sutra,ch=>sample(ch,r))
  return true
 }
 prepare(){
  while(!this.warm()){}
 }
 ring(cx,cy,r,t,alpha=1,still=false){
  if(alpha<.001)return
  const c=this.c
  c.save();c.globalAlpha*=alpha;c.translate(cx,cy)
  if(!still)c.rotate(-.128+(t-27.43)*.0346)
  const side=r*2.667
  c.globalCompositeOperation='lighter'
  c.drawImage(this.stroke,-side/2,-side/2,side,side)
  c.restore()
 }
 // The lens closes to a single lit stud. Only after that silence does the
 // *same stud* open into the halo, the lake, and both halves of the text.
 threshold(w,h,t,still){
  if(t<25.38||t>29.836)return
  const c=this.c,{x,y,r}=setting(w,h)
  const a=ease(t,25.394,26.517)*(1-ease(t,27.728,29.749))
  const f=clip((t-27.164)/2.451)
  const out=1-(1-f)**3.471
  c.save()
  c.globalAlpha*=a
  c.globalCompositeOperation='lighter'
  if(!still){
   const spread=flight(t,25.319,26.698)
   const amount=r*(1.558*(1-spread)+out*1.546)
   const arc=out*Math.min(h,w)*1.292
   if(amount>r*.003){
    const alpha=c.globalAlpha
    const q=t<27?1-spread:out
    for(const p of this.sparks){
     const b=clip((q-p.start)*1.354)
     if(b<.016)continue
     const dx=p.x*p.d*amount,dy=p.y*p.d*amount
     const k=(.12+.734*flight(b,0,.487))*(1-b*.687)
     c.globalAlpha=alpha*(.417+.556*p.s)*k
     const z=clip(p.s*r*.00621,.616,2.789)
     if(p.d>.975){
      const length=(.098+.083*p.s)*(1-out)
      c.beginPath();c.moveTo(x+dx,y+dy);c.lineTo(x+dx*(1-length),y+dy*(1-length))
      c.lineWidth=z*.754;c.strokeStyle=colours[p.k];c.stroke()
     }else{
      c.fillStyle=colours[p.k];c.fillRect(x+dx,y+dy,z,z)
     }
    }
    c.globalAlpha=alpha
   }
   if(arc>0){
    for(const [ratio,intensity]of [[1,.44],[.987,.19],[.812,.198],[.48,.121]]){
     stroke(c,x,y,arc*ratio,'rgba(252,217,150,'+intensity*(1-out)+')',1+r*.002)
    }
    glow(c,x,y,r*(.622+out*1.337),.864*(1-out),'255,179,77')
   }
  }
  const bright=still?0:echo(t,27.117,27.994,.351)
  flare(c,x,y,r*(.061+.821*bright),.816,.731+bright)
  circle(c,x,y,r*.0089,'#fffad4')
  c.restore()
 }
 draw(w,h,t,still,finalPositions=null){
  if(t<25.278)return
  this.prepare()
  const {x,y,r,s,slim,v}=setting(w,h)
  const c=this.c
  this.threshold(w,h,t,still)
  if(t<27.1)return
  const pre=clip((t-27.26)/1.819)
  const open=still?1:1-(1-pre)**6
  const leave=flight(t,32.709,35.536)
  const remaining=1-leave
  const dock=loom(w,h,true)
  const gain=echo(t,27.121,34.921,1.174)
  const spin=still?1:.949+.06*ease(t,27,32)
  c.save()
  c.globalCompositeOperation='lighter'
  glow(c,x,y,r*2.14,.186*gain,'74,137,157')
  glow(c,x,y,r*1.376,.12*gain,'240,155,43')
  c.restore()
  const shift=still?0:leave
  this.ring(lerp(x,dock.x,shift),lerp(y,dock.y,shift),lerp(r*open*spin,dock.u*4.164,shift),t,.776*gain,still)
  // Taper the broad stroke to near black under the type. The open halo
  // never turns the right half of 其 into a gold-on-gold silhouette.
  if(!slim&&gain>.002){
   c.save()
   const band=c.createLinearGradient(0,y-s,0,y+s)
   for(const [u,k]of [[0,0],[.284,.715],[.524,.891],[.719,.686],[1,0]])band.addColorStop(u,'rgba(3,15,25,'+k+')')
   c.globalAlpha=gain*remaining;c.fillStyle=band;c.fillRect(0,y-s,w,2*s)
   c.restore()
  }
  const tail=remaining
  if(!still&&t<30.227){
   c.save();c.globalCompositeOperation='lighter'
   const opacity=c.globalAlpha
   for(let i=0;i<8;i++){
    const p=v[i]
    for(const d of this.dots[i]){
     const q=flight(pre,d.wait,.676+d.wait)
     if(q<=0)continue
     const steam=(1-q)*q*4
     const size=d.size*clip(r*.0041,.82,2.241)
     const j=spin*r
     const a=lerp(x+j*d.x,p.x+d.dx*s,q)+Math.cos(d.a+pre*4)*s*steam*.294
     const b=lerp(y+j*d.y,p.y+d.dy*s,q)+Math.sin(d.a+pre*4)*s*steam*.244
     c.globalAlpha=opacity*echo(t,27.341,30.11,.801)*(.248+q*.712)
     c.fillStyle=colours[d.tone]
     c.fillRect(a,b,size,size)
    }
   }
   c.restore()
  }
  for(let i=0;i<8;i++){
   const p=v[i],to=finalPositions?.[i]||p
   const f=still?0:finalPositions?leave:0
   const alpha=ease(t,27.734+Math.abs(i-3.5)*.114,28.797+Math.abs(i-3.5)*.114)*(still?1-ease(t,34.488,35.241):1)
   const split=finalPositions&&Math.abs(v[0].y-v[4].y)>1!== (Math.abs(finalPositions[0].y-finalPositions[4].y)>1)
   const arc=split?s*.417*Math.sin(f*PI)**.78*(i<4?-1:1):0
   const px=lerp(p.x,to.x,f),py=lerp(p.y,to.y,f)+arc
   const em=lerp(p.size,to.size,f)
   const mark=sutra[i]
   const weight=i<4?'#fff6df':'#ffda8e'
   const ink=lerp(1.051,1,ease(t,27.624,29.98))
   if(!still){
    c.save();c.globalCompositeOperation='lighter'
    glow(c,px,py,em*.851,.186*alpha*tail,i<4?'83,173,211':'241,166,63')
    c.restore()
   }
   script(c,mark,px,py,em*(still?1:ink),weight,alpha,'Writing',400,em*.103)
  }
  c.save()
  c.globalCompositeOperation='lighter'
  const stripe=echo(t,28.96,33.632,1.02)
  const under=y+(slim?s*1.693:s*.911)
  const font=clip(Math.min(w*.0264,h*.0227),12,22)
  const gap=font*1.33
  for(const [j,ch] of Array.from('金刚般若波罗蜜经').entries()){
   script(c,ch,x+gap*(j-3.5),under,font,'#efdeb9',stripe*.915,'Snow')
  }
  if(!still)flare(c,x+(slim?0:s*.242),y+(slim?0:-s*.169),s*.336,echo(t,28.825,32.947,1.26)*.872,1.323)
  c.restore()
 }
}
