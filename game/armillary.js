// The layers come from the openwork Blender scene. Coordinates, handedness,
// addenda, axle pitch and shaft offsets match its mechanical constraints.
import {clip,ease,lerp,PI,TAU} from './passage.js'
import {states,pinion,wheel} from './graphics/instrument.js'
import {labels} from './heart.js'
import {ideograms} from './echo.js'
import {flight,echo,orbit,paper} from './zenith.js'
import {canvas,circle,stroke,script,flare,glow,image,printShore} from './skyglass.js'

const cold='116,222,229',gold='255,182,67'
const axis=(i,r=2.88)=>[Math.sin(i*PI/2)*r,-Math.cos(i*PI/2)*r]
const post=(i,r=2.59)=>[i===0||i===3?-r:r,i<2?-r:r]
export const position=(u,i,mark=false)=>(mark?axis(i):post(i)).map(x=>x*u)
export const corner=(layout,i,mark=false)=>{
 const [x,y]=position(layout.u,i,mark)
 return [x+layout.x,y+layout.y]
}
const shadowIndex=new Map()
function part(c,s,x,y,span,angle=0,alpha=1,drop=.057){
 if(alpha<=.001||span<=.0001)return
 const a=image(s)
 if(!a?.naturalWidth)return
 c.save();c.globalAlpha*=clip(alpha);c.translate(x,y)
 const ratio=a.naturalHeight/a.naturalWidth
 if(drop){
  if(!shadowIndex.has(s)){
   // Cache only the soft shadow. A crisp foreground can then rotate or
   // be pressed below its rim without a full-screen blur on every frame.
   const w=Math.min(a.naturalWidth,600),h=Math.ceil(w*ratio),pad=21
   const shadow=canvas(w+pad*2,h+pad*2),b=shadow.getContext('2d')
   b.drawImage(a,pad,pad,w,h)
   b.globalCompositeOperation='source-in';b.fillStyle='#020814f0'
   b.fillRect(0,0,shadow.width,shadow.height)
   const disk=canvas(shadow.width,shadow.height)
   const d=disk.getContext('2d')
   d.filter='blur('+Math.min(w*.024,6)+'px)';d.drawImage(shadow,0,0)
   shadowIndex.set(s,{tex:disk,x:disk.width/w,y:disk.height/w})
  }
  const {tex,x:fw,y:fh}=shadowIndex.get(s)
  c.save()
  c.translate(drop*.39,drop);c.rotate(angle)
  c.globalAlpha*=.79
  c.drawImage(tex,-fw*span/2,-fh*span/2,fw*span,fh*span)
  c.restore()
 }
 c.rotate(angle)
 c.drawImage(a,-span/2,-span*ratio/2,span,span*ratio)
 c.restore()
}
export function crystal(c,sky,layout,alpha=1,dark=0){
 if(!sky.photo||alpha<=.001)return
 const {x,y,u}=layout
 const d=u*orbit.width/1200
 c.save()
 c.globalAlpha*=alpha
 c.beginPath();c.arc(x,y,u*2.083,0,TAU);c.clip()
 c.drawImage(sky.photo,x-d*.5,y-d*.5,d,d)
 const g=c.createRadialGradient(x,y,0,x,y,u*2.083)
 g.addColorStop(0,'#03141d39');g.addColorStop(.632,'#07314460');g.addColorStop(.938,'#00121fc1')
 c.fillStyle=g;c.fillRect(x-d/2,y-d/2,d,d)
 const p={x,y,px:u/1200}
 printShore(c,sky.shore,p,'#ebc16d',.84,clip(u*.013,.64,1.55))
 c.beginPath()
 orbit.ridge.forEach((pt,i)=>i?c.lineTo(...paper(p,pt)):c.moveTo(...paper(p,pt)))
 c.lineWidth=clip(u*.013,.82,2);c.strokeStyle='#f8ca84';c.stroke()
 if(dark){c.globalAlpha*=dark;c.fillStyle='#edf6f3';c.fillRect(x-d/2,y-d/2,d,d)}
 c.restore()
}
function orbits(c,u,t,s){
 c.save()
 c.globalCompositeOperation='lighter'
 const a=s*.644
 c.globalAlpha*=a
 stroke(c,0,0,4.063,'#eecb7499',.72/u)
 stroke(c,0,0,4.265,'#eac77d53',.68/u)
 stroke(c,0,0,4.431,'#adf7ff42',.58/u)
 c.beginPath()
 for(let i=0;i<168;i++){
  const angle=TAU*i/168+t*.007
  const x=Math.cos(angle),y=Math.sin(angle)
  const k=i%7===0?4.394:4.219
  c.moveTo(x*4.129,y*4.129);c.lineTo(x*k,y*k)
 }
 c.strokeStyle='#fbd196a1';c.lineWidth=.824/u;c.stroke()
 for(const i of [0,1,2,3]){
  const theta=t*.091+1.188+i*PI/2
  stroke(c,0,0,4.267,'#f1c67a',1.18/u,theta-.323,theta)
  const x=Math.cos(theta)*4.267,y=Math.sin(theta)*4.267
  glow(c,x,y,.31,.781)
  circle(c,x,y,.029,'#fff0be')
 }
 c.restore()
}
function arrival(t,from,to,still){
 if(still)return ease(t,from,to)
 const f=clip((t-from)/(to-from))
 return 1-Math.pow(1-f,3)*Math.cos(f*4.866)
}
// The satellite sits UNDER the hands and between the spokes. The pinion has
// a fixed central stud, which is also the touch target for the recorded sight.
export function movement(c,layout,t,pose,options={}){
 const {x,y,u}=layout
 if(u<=.48)return
 const {still=false,phase=24,scale=1,letters=true,gloss=1,dissolve=0,intro=false,heat=0,warm=0,live=false}=options
 const {angle,mode,progress,index=-1,from,to}=pose
 const motion=still?12.737:t
 const phaseIn=still?0:1-flight(phase,16.341,18.511)
 const fall=dissolve
 c.save();c.translate(x,y);c.scale(u*scale,u*scale)
 const rim=alpha=>{c.globalAlpha=clip(alpha)}
 const original=c.globalAlpha
 const f=ease(phase,15.409,17.488)
 c.save()
 rim(original*f)
 orbits(c,u,motion,ease(phase,16.284,18.646)*gloss)
 c.save();c.rotate(.221*phaseIn+fall*.456)
 part(c,'cradle',0,0,8.42*(1+fall*.59),0,1,.105)
 c.restore()
 c.restore()
 // The drive pin and its coaxial lantern rise through the centre last.
 const b=arrival(phase,16.62,18.512,still)
 const flightAngle=angle-(still?0:1.571*(1-b))+dissolve*.696
 if(b>.001){
  const factor=still?1:1+(1-b)*.658
  part(c,'crown',0,0,4.766*factor,-flightAngle,clip(2.61*b),.087)
 }
 const centres=[]
 for(let i=0;i<4;i++){
  const z=phase-i*.162
  const v=arrival(z,16.73,18.05,still)
  const a=still?1:v
  const [hx,hy]=axis(i,2.88+.979*(1-a)+fall*1.966)
  part(c,'planet',hx,hy,1.552*(1.683-.683*a),-pinion(flightAngle),clip(3*v))
  const top=ease(z,17.607,18.281)
  const pressed=i===index?1:0
  const punch=pressed*(live?1:echo(phase,19.69,25.573,.714))
  const [sx,sy]=axis(i,2.88)
  if(top>.01){
   const k=(still?1:1+.171*(1-top))*(1-.081*punch)
   part(c,'stud',hx,hy,.912*k,0,top)
   if(punch>0){
    c.save()
    c.globalCompositeOperation='lighter'
    stroke(c,hx,hy,.426,'#ffde86',1.592/u)
    glow(c,hx,hy,.81,punch*.411)
    c.restore()
   }
   const l=still?top:ease(z,17.921,18.311)
   if(letters)centres.push({x:hx,y:hy,font:'Iansui',word:ideograms[i],size:.551*k,alpha:l,light:punch>0})
  }
  // A physical lamp and the printed four-by-four switch are distinct parts.
  const state=states[i]
  const back=still?Number(mode===state):from===to?Number(mode===state)
   :state===from?1-ease(progress,.063,.271):state===to?ease(progress,.684,.94):0
  const amount=arrival(z,17.915,19.187,still)
  const [ex,ey]=post(i,2.59+(still?0:1-amount)*2.032+fall*(.723+.354*i))
  const lit=clip(back)
  const hover=options.hover==='state.'+i
  const k=(still?1:1+(1-amount)*.532)*(1+.055*lit+(hover?.043:0))
  const opacity=clip(amount*2)
  if(opacity>.001){
   c.save();c.globalAlpha*=opacity
   if(lit||hover){
    c.save();c.globalCompositeOperation='lighter'
    glow(c,ex,ey,2.21,.457*lit+(hover?.217:0),gold)
    c.restore()
   }
   part(c,'seal'+i,ex,ey,1.932*k,(still?0:.624*(1-amount)+fall)*(i%2?-1:1),1,.109)
   c.save();c.globalAlpha*=.536-.237*lit
   // A muted ink inlay keeps even the reflected paper-window legible.
   circle(c,ex,ey,.658*k,'#021220')
   c.restore()
   if(letters)centres.push({x:ex,y:ey,font:'Writing',word:labels[state],size:(i===2?.358:.451)*k,alpha:ease(amount,.391,.889),light:!!lit})
   if(lit){
    const angle=motion*.904
    c.save();c.globalCompositeOperation='lighter';c.globalAlpha*=lit
    stroke(c,ex,ey,.726*k,'#e9ae55',.023,angle,angle+4.486)
    const dx=ex+.726*k*Math.cos(angle),dy=ey+.726*k*Math.sin(angle)
    glow(c,dx,dy,.366,.776,gold)
    circle(c,dx,dy,.036,'#fffcc6')
    const [a,b]=post(i,2.313*Math.SQRT1_2)
    glow(c,a,b,.686,.961,gold)
    circle(c,a,b,.08,'#fff1ad')
    c.restore()
   }
   c.restore()
  }
  if(options.hover==='mark.'+i)stroke(c,sx,sy,.457,'#fff3b9',2/u)
 }
 const boat=arrival(phase,18.099,19.721,still)
 if(boat>.012){
  const tilt=flightAngle
  const stretch=still?1:.1+.9*boat
  c.save();c.rotate(-tilt)
  c.scale(stretch,stretch)
  part(c,'pointer',0,0,4.24,0,clip(boat*3.47),.139)
  const lamp=.59+.073*Math.cos(motion*5.741)+.257*heat
  flare(c,.687,0,.281+.241*heat,lamp,.677)
  c.save();c.globalCompositeOperation='lighter'
  glow(c,1.194,0,.426,.11+.653*warm,gold)
  glow(c,.186,0,.361,.097+.294*heat,gold)
  if(heat>.009){
   // Carry, independent of pose. The ember stays behind when the hand releases.
   glow(c,.687,0,.864,heat*.371,gold)
   glow(c,.687+warm*.531,0,.363,.84*warm)
  }
  if(progress<1&&from!==to){
   const s=echo(progress,0,1,.31)
   const q=Math.sin(PI*progress)
   glow(c,1.925,0,.443,s)
   stroke(c,0,0,2.027,'rgba(255,231,141,'+s+')',1.37/u,-q*.209,q*.209)
  }
  c.restore();c.restore()
 }
 // Moving gilded reflection on the rim. Each pass respects tooth direction.
 if(!still&&b>.31){
  c.save();c.globalCompositeOperation='lighter'
  const a=motion*.302
  for(let j=0;j<2;j++){
   const q=a+j*PI
   stroke(c,0,0,2.059,'#e6b05d6e',.054,q,q+.836)
   glow(c,2.059*Math.cos(q),2.059*Math.sin(q),.414,.404)
  }
  c.restore()
 }
 c.restore()
 const du=u*scale
 for(const p of centres){
  const size=p.size*du
  script(c,p.word,x+du*p.x,y+du*p.y+size*.017,size,p.light?'#ffedae':'#fff1da',p.alpha,p.font,400,Math.max(1,size*.161))
 }
}
