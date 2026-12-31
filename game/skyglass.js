// A single projected negative, from the player's boat to the mile-wide dial.
// All screen positions are CSS pixels. The plane is calibrated in AEQD metres.
import {random} from './graphics/read.js'
import {clip,ease,lerp,mix,PI,TAU,sights,route} from './passage.js'
import {orbit,local,ground,paper,flight,framing,projected,echo,loom} from './zenith.js'
import {ideograms,couplets} from './echo.js'

export const image=id=>document.getElementById('orbit-'+id)
export function canvas(w,h=w){
 const c=document.createElement('canvas')
 c.width=Math.max(1,Math.round(w));c.height=Math.max(1,Math.round(h))
 return c
}
export function circle(c,x,y,r,fill){
 if(!(r>0))return
 c.fillStyle=fill
 c.beginPath();c.arc(x,y,r,0,TAU);c.fill()
}
export function stroke(c,x,y,r,ink,width=1,from=0,to=TAU){
 if(r<=0)return
 c.beginPath();c.arc(x,y,r,from,to)
 c.strokeStyle=ink;c.lineWidth=width;c.stroke()
}
const flares={}
export function glow(c,x,y,r,alpha=1,color='255,177,68'){
 if(!(alpha>.002)||r<.01)return
 let tex=flares[color]
 if(!tex){
  tex=flares[color]=canvas(192)
  const ctx=tex.getContext('2d')
  const g=ctx.createRadialGradient(96,96,0,96,96,96)
  for(const [k,a]of [[0,1],[.051,.854],[.14,.456],[.345,.16],[.732,.029],[1,0]])g.addColorStop(k,'rgba('+color+','+a+')')
  ctx.fillStyle=g;ctx.fillRect(0,0,192,192)
 }
 const a=c.globalAlpha
 c.globalAlpha=a*clip(alpha)
 c.drawImage(tex,x-r,y-r,r*2,r*2);c.globalAlpha=a
}
export function flare(c,x,y,r,alpha=1,long=1){
 if(alpha<=.001)return
 c.save();c.translate(x,y)
 c.globalCompositeOperation='lighter'
 c.globalAlpha*=clip(alpha)
 glow(c,0,0,r*2.8,.647)
 glow(c,0,0,r,.842,'255,210,127')
 c.save();c.scale(1.67*long,.039);glow(c,0,0,r*2,.641,'255,206,120');c.restore()
 c.save();c.scale(.037,.619);glow(c,0,0,r*1.98,.763,'255,250,215');c.restore()
 circle(c,0,0,r*.082,'#fffbe2')
 c.restore()
}
export function script(c,word,x,y,sz,fill,alpha=1,font='Writing',weight=400,shade=0){
 if(!(alpha>.003))return
 c.save()
 c.globalAlpha*=clip(alpha)
 c.fillStyle=fill
 c.font=weight+' '+sz+'px '+font+',Snow,serif'
 if(shade){c.shadowColor='rgba(0,8,15,.96)';c.shadowBlur=shade;c.shadowOffsetY=1}
 c.textAlign='center';c.textBaseline='middle';c.fillText(word,x,y)
 c.restore()
}
export function ribbon(c,pts,color,width=1,opacity=1,portion=1){
 if(!pts.length||opacity<=.001||portion<=.001)return
 const l=clip(portion)*(pts.length-1)
 c.save();c.globalAlpha*=clip(opacity);c.lineJoin='round';c.lineCap='round'
 c.strokeStyle=color;c.lineWidth=width
 c.beginPath();c.moveTo(...pts[0])
 for(let i=1;i<=l;i++)c.lineTo(...pts[i])
 if(l%1!==0)c.lineTo(...mix(pts[Math.floor(l)],pts[Math.ceil(l)],l%1))
 c.stroke();c.restore()
}
function maskRim(c,w,h,x,y,rad,opacity,color='2,14,24'){
 if(opacity<=.002)return
 const edge=c.createRadialGradient(x,y,rad*.32,x,y,rad)
 edge.addColorStop(0,'rgba('+color+',0)')
 edge.addColorStop(.482,'rgba('+color+','+opacity*.262+')')
 edge.addColorStop(1,'rgba('+color+','+opacity+')')
 c.fillStyle=edge;c.fillRect(0,0,w,h)
}
function arcGrid(c,w,h,x,y,r,a){
 if(a<=.002)return
 c.save()
 c.globalCompositeOperation='lighter';c.globalAlpha*=a
 for(const [rad,alpha,thick]of[[.738,.234,1],[1,.31,1.35],[1.027,.31,.61],[1.27,.144,1]]){
  c.strokeStyle='rgba(255,211,134,'+alpha+')';c.lineWidth=thick
  c.beginPath();c.arc(x,y,r*rad,0,TAU);c.stroke()
 }
 c.restore()
}
// A memory of the four sights always reads right-to-left on a broad view.
// On narrow screens it becomes two horizontal lines clear of the land.
export function poemLayout(w,h){
 const wide=w/h>1.275,short=h<390
 const sz=wide?clip(Math.min(h*.047,w*.031),short?15:19,72)
   :clip(Math.min(h*.046,w*.061),16,61)
 const gap=wide?sz*1.244:sz*1.119
 const texts=couplets.map((word,i)=>{
  const rank=i%2,line=i<2?0:1
  const columns=couplets[line*2].length+couplets[line*2+1].length+1
  const prior=rank?couplets[line*2].length+1:0
  return Array.from(word,(letter,j)=>{
   const [x,y]=wide
    ?[w*.919-i*sz*1.496,h*.316+gap*j]
    :[w*.5+(prior+j-(columns-1)/2)*gap,h*.843+(line-.5)*sz*1.622]
   return {letter,x,y,last:j===word.length-1}
  })
 })
 return {sz,gap,texts,wide}
}
// Wide columns all lift at once, then separate in height before the
// four notched landings. Staggering takeoff would run 痕 through 點.
const plumes=[[1.052,-1.284],[.322,-.347],[-.113,.71],[-1.245,.363]]
export function stamp(i,t,source,sz,wide,dial){
 const phase=.162*i*(wide?flight(t,16.613,17.771):1)
 const f=flight(t,15.289+phase,17.797+phase)
 const ax=dial.x+Math.sin(i*PI/2)*2.88*dial.u
 const ay=dial.y-Math.cos(i*PI/2)*2.88*dial.u
 const [vx,vy]=wide?plumes[i]:[i%2?.537:-.537,-1.186]
 const drift=Math.sin(f*PI)*dial.u
 return {x:lerp(source.x,ax,f)+drift*vx,y:lerp(source.y,ay,f)+drift*vy,
  fs:lerp(sz*1.156,dial.u*.537,f),f}
}
function pathPrint(){
 const path=new Path2D()
 for(const ring of orbit.outlines){
  ring.forEach(([x,y],i)=>i?path.lineTo(x,-y):path.moveTo(x,-y))
  path.closePath()
 }
 return path
}
export function traceShore(c,p){
 c.translate(p.x-orbit.centre[0]*p.px,p.y+orbit.centre[1]*p.px)
 c.scale(p.px,p.px)
}
export function printShore(c,path,p,stroke,opacity,width=1,fill=''){
 if(opacity<=.002)return
 c.save();traceShore(c,p);c.globalAlpha*=clip(opacity)
 if(fill){c.fillStyle=fill;c.fill(path,'evenodd')}
 if(stroke){
  c.lineWidth=width/p.px
  c.strokeStyle=stroke;c.lineJoin='round';c.stroke(path)
 }
 c.restore()
}
const size=130,cell=20
function porcelain(){
 // Lit top, dark joint, pin collar and cap. The same form is used for
 // every satellite sample, with a moving pool of specular light on top.
 const tile=canvas(cell)
 const c=tile.getContext('2d')
 c.fillStyle='#060f1f9c';c.fillRect(0,0,cell,cell)
 const g=c.createLinearGradient(2,0,14,20)
 g.addColorStop(0,'#fff7df4b');g.addColorStop(.38,'#ffffff05');g.addColorStop(1,'#0827383b')
 c.clearRect(1,1,cell-2,cell-2);c.fillStyle=g;c.fillRect(1,1,cell-2,cell-2)
 circle(c,11.2,11.7,6.97,'#00132388')
 c.globalCompositeOperation='destination-out';circle(c,10,9,5.9,'#000')
 c.globalCompositeOperation='source-over'
 circle(c,10,9,5.9,g)
 stroke(c,10,9,5.45,'#fff8c491',1.13,3.3,5.44)
 stroke(c,10,9,5.7,'#08122065',1.14,.29,2.19)
 return tile
}
function feather(plane){
 const c=plane.getContext('2d')
 c.save()
 c.globalCompositeOperation='destination-in'
 for(let i=0;i<2;i++){
  const g=c.createLinearGradient(0,0,i?0:plane.width,i?plane.height:0)
  g.addColorStop(0,'#fff0');g.addColorStop(.047,'#fff4')
  g.addColorStop(.136,'#fff');g.addColorStop(.864,'#fff')
  g.addColorStop(.953,'#fff4');g.addColorStop(1,'#fff0')
  c.fillStyle=g;c.fillRect(0,0,plane.width,plane.height)
 }
 c.restore()
}
function photo(t,plate,p){
 const d=orbit.width*p.px
 t.drawImage(plate,p.x-d/2,p.y-d/2,d,d)
}
const pulse=(t,x)=>Math.cos(t*.993+x*5.67)
export class Skyglass{
 constructor(stage){
  this.stage=stage;this.c=stage.ctx
  this.shore=pathPrint()
  const r=random(71645)
  this.dust=Array.from({length:673},(_,i)=>({x:r(),y:r(),a:TAU*r(),s:r()**2,v:.2+.8*r(),id:i}))
  this.parts=Array.from({length:357},(_,i)=>{
   const ang=TAU*r(),radius=2450+2000*r()**2
   return {angle:ang,r:radius,s:r(),torque:r()-.5,deflect:r()-.5,shade:r(),k:i%6}
  })
 }
 prepare(){
  const raw=image('orbit')
  if(this.photo||!raw?.naturalWidth)return
  // Grade the TCI once, on the actual sample grid. Retain every coast and
  // street. The monochrome map and the negative use these very same pixels.
  const paint=this.photo=canvas(raw.naturalWidth)
  const c=paint.getContext('2d',{willReadFrequently:true})
  c.drawImage(raw,0,0)
  const m=c.getImageData(0,0,paint.width,paint.height)
  for(let i=0;i<m.data.length;i+=4){
   const a=m.data[i],b=m.data[i+1],d=m.data[i+2]
   m.data[i]=Math.max(0,a*1.293+b*.061-6)
   m.data[i+1]=b*1.203+d*.142+1
   m.data[i+2]=d*1.126+b*.184+10
  }
  c.putImageData(m,0,0);feather(paint)
  const plate=this.night=canvas(1040)
  const n=plate.getContext('2d')
  n.drawImage(paint,0,0,1040,1040)
  n.globalCompositeOperation='source-atop'
  n.fillStyle='#04203292';n.fillRect(0,0,1040,1040)
  const g=n.createRadialGradient(520,520,266,520,520,519)
  g.addColorStop(0,'#fff');g.addColorStop(1,'#fff0')
  n.globalCompositeOperation='destination-in'
  n.fillStyle=g;n.fillRect(0,0,1040,1040)
 }
 buildPlate(){
  if(this.relief||!this.photo)return
  const thumb=canvas(size)
  const sm=thumb.getContext('2d')
  sm.imageSmoothingQuality='high'
  sm.drawImage(this.photo,0,0,size,size)
  const plate=this.relief=canvas(size*cell)
  const c=plate.getContext('2d')
  c.imageSmoothingEnabled=false;c.drawImage(thumb,0,0,plate.width,plate.height)
  c.fillStyle=c.createPattern(porcelain(),'repeat')
  c.fillRect(0,0,plate.width,plate.height);feather(plate)
 }
 gradient(w,h,t,c=this.c){
  const dawn=echo(t,8.1,17.4,2.4)
  const g=c.createLinearGradient(0,0,0,h)
  g.addColorStop(0,'#020e19')
  g.addColorStop(.51,'#0a2433')
  g.addColorStop(1,'#020d16')
  c.fillStyle=g;c.fillRect(0,0,w,h)
  if(dawn>0){
   c.save();c.globalAlpha*=dawn*.211;c.fillStyle='#387993';c.fillRect(0,0,w,h);c.restore()
  }
 }
 // The three soft lights and city never move once the movement is seated.
 // Painting them once also avoids scaling an image wider than the screen
 // thirty times a second on a phone.
 lamps(c,cx,cy,r){
  glow(c,cx,cy,r*1.965,.314,'23,129,142')
  glow(c,cx-r*.594,cy-r*.706,r*1.077,.139,'42,95,145')
  glow(c,cx+r*.522,cy+r*.442,r*1.548,.065,'227,143,60')
 }
 backing(w,h,p){
  const key=[w,h,p.x,p.y,p.u,!!this.night].join(',')
  const layer=p.x===w*.5&&p.y>h*.4?'centre':'rest'
  this.backs??={}
  if(this.backs[layer]?.key!==key){
   const ratio=Math.min(1,1800/Math.max(w,h))
   const tex=canvas(w*ratio,h*ratio)
   const c=tex.getContext('2d')
   c.scale(tex.width/w,tex.height/h)
   this.gradient(w,h,20,c)
   if(this.night){
    const d=p.u*16.527
    c.globalAlpha=.346
    c.drawImage(this.night,p.x-d*.5,p.y-d*.5,d,d)
   }
   c.globalAlpha=1
   c.globalCompositeOperation='lighter'
   this.lamps(c,p.x,p.y,p.u*4.052)
   this.backs[layer]={key,tex}
  }
  this.c.drawImage(this.backs[layer].tex,0,0,w,h)
 }
 cosmos(w,h,t,cx,cy,r,opacity,calm=false,withLamps=true){
  const c=this.c
  if(opacity<=.001)return
  c.save();c.globalAlpha*=opacity
  c.globalCompositeOperation='lighter'
  const z=calm?16:t,burst=calm?0:echo(t,25.07,29.46,1.33)
  const size=Math.min(w,h)
  if(withLamps)this.lamps(c,cx,cy,r)
  const alpha=c.globalAlpha
  for(const k of this.dust){
   const q=burst*k.s*.327
   const x=(k.x-.5+.028*Math.cos(k.a+z*.183))*w*(1+q)+w/2
   const y=(((k.y-.0073*k.v*z+256)%1)-.5)*h*(1+q)+h/2
   const b=calm?.716:.59+.389*pulse(z,k.a)
   const rad=k.s*clip(size*.00153,.82,1.761)+.244
   c.globalAlpha=alpha*b*(.44+.43*k.v)
   if(k.s>.19)c.fillStyle=k.id%4===2?'#f5b96b':'#c7e8fc'
   c.fillRect(x,y,rad,rad)
   if(k.s>.91)glow(c,x,y,rad*5.438,.48,k.id%4===2?'255,189,84':'134,211,247')
  }
  c.restore()
 }
 // Use the actual camera for every pixel until north and scale are locked.
 registered(w,h,lake,t){
  if(t>=11.808)return projected(w,h,t,this.stage.host.prefs.reduced)
  const [x,y]=lake.locate(local(orbit.centre))
  const [right]=lake.locate(local([orbit.centre[0]+1000,orbit.centre[1]]))
  return {x:w*x,y:h*y,px:w*(right-x)/1000}
 }
 survey(w,h,t,reduced,p){
  const c=this.c
  const f=ease(t,8.313,11.02)
  if(!f||!this.photo)return
  const size=Math.min(w,h)
  const alpha=c.globalAlpha
  const boundary=projected(w,h,12,reduced)
  const fly=flight(t,14.68,18.74)
  const tile=echo(t,14.316,18.35,1.322)
  const ink=echo(t,13.892,17.037,1.174)
  const width=orbit.width*p.px
  const [bx,by]=paper(p,[0,0])
  c.save()
  if(f<1&&!reduced){
   const r=lerp(.001,Math.hypot(w,h)*.794,f)
   // Cloud break, moving outward from the measured pavilion.
   c.save()
   c.beginPath();c.arc(bx,by,r+size*.056,0,TAU);c.clip()
   c.globalAlpha=alpha*f*.478
   this.gradient(w,h,t)
   photo(c,this.photo,p)
   c.restore()
   arcGrid(c,w,h,bx,by,r,Math.sin(f*PI)*.64)
  }
  const bare=1-ease(t,15.3,18.36)
  if(bare<=.001)this.gradient(w,h,t)
  if(bare>.001){
   c.globalAlpha=alpha*(reduced?f:f*f)
   this.gradient(w,h,t)
   c.globalAlpha*=bare
   photo(c,this.photo,p)
   if(tile>0){
    if(!reduced){
     this.buildPlate()
     c.globalAlpha=alpha*clip(tile*1.133)
     photo(c,this.relief,p)
    }
    // At the apex the same water becomes an unprinted, translucent hole.
    printShore(c,this.shore,p,'#ffe8b3',ink*.81,1.3,'#f1ede0')
    c.globalAlpha=alpha
    c.save()
    traceShore(c,p);c.clip(this.shore,'evenodd')
    c.setTransform(this.c.canvas.width/w,0,0,this.c.canvas.height/h,0,0)
    c.globalAlpha*=ease(t,15.787,16.518)
    photo(c,this.photo,p)
    c.restore()
   }
   c.globalAlpha=alpha*f*bare
   this.atlasMarks(w,h,t,p,alpha)
   const r=Math.min(Math.hypot(w,h)*.622,width*.544)
   maskRim(c,w,h,p.x,p.y,r,.928)
   const layouts=poemLayout(w,h)
   if(layouts.wide){
    const side=c.createLinearGradient(w*.609,0,w,0)
    side.addColorStop(0,'#020c1500');side.addColorStop(.541,'#030f19a8');side.addColorStop(1,'#021323cc')
    c.fillStyle=side;c.fillRect(0,0,w,h)
   }else{
    const south=c.createLinearGradient(0,h*.61,0,h)
    south.addColorStop(0,'#020b1500');south.addColorStop(.54,'#020f1ab9');south.addColorStop(1,'#010a15f4')
    c.fillStyle=south;c.fillRect(0,0,w,h)
   }
  }
  c.globalAlpha=alpha
  if(fly>0){
   // A separate circular aperture is always registered to the inner dial.
   const q=loom(w,h)
   c.save()
   c.globalAlpha=alpha*ease(t,15.471,17.2)
   c.beginPath();c.arc(p.x,p.y,2042*p.px,0,TAU);c.clip()
   photo(c,this.photo,p)
   c.fillStyle='#09243778';c.fillRect(0,0,w,h)
   this.atlasMarks(w,h,t,p,alpha)
   c.restore()
   if(!reduced&&t<19.347)this.cast(w,h,t,boundary)
   this.cosmos(w,h,t,q.x,q.y,q.u*4.003,ease(t,15.63,18.3),reduced)
  }
  c.restore()
 }
 cast(w,h,t,home){
  if(!this.relief)return
  const c=this.c,s=Math.min(w,h)
  c.save()
  const opacity=c.globalAlpha
  for(const p of this.parts){
   const f=clip((t-14.974-p.s*1.504)/2.421)
   if(f<=0||f>=1)continue
   const a=p.angle,r=p.r
   const dx=Math.cos(a)*r,dy=Math.sin(a)*r
   const i=Math.floor(size/2+dx*size/orbit.width)
   const j=Math.floor(size/2+dy*size/orbit.width)
   const angle=a+p.deflect*1.245*f*f
   const d=r*home.px*(1+f*(2.47*p.shade+.287))
   const x=home.x+d*Math.cos(angle),y=home.y+d*Math.sin(angle)
   const b=home.px*100*(1+p.shade*f*4.296)*(.902+.098*Math.cos(f*TAU))
   if(x<-b||x>w+b||y<-b||y>h+b)continue
   c.save()
   c.translate(x,y);c.rotate(p.torque*TAU*f*1.493)
   c.globalAlpha=opacity*echo(f,0,.992,.249)
   c.drawImage(this.relief,i*cell,j*cell,cell,cell,-b*.5,-b*.5,b,b)
   if(p.s>.81)glow(c,0,0,Math.min(b*.98,s*.098),.372)
   c.restore()
  }
  c.restore()
 }
 atlasMarks(w,h,t,p){
  const c=this.c
  const white=echo(t,13.91,16.571,1.137)
  const pts=orbit.ridge.map(x=>paper(p,x))
  const wash=ease(t,9.23,13.583)
  printShore(c,this.shore,p,'#ffe09e',.169+.331*wash+white*.33,Math.min(1.41,.52+.41*white))
  ribbon(c,pts,'#925627',white?3.04:2,white*.727)
  ribbon(c,pts,'#ffe39a',1.287,.893)
  glow(c,...pts[6],Math.min(w,h)*.029,.464)
  flare(c,...paper(p,[0,0]),Math.min(w,h)*.024,ease(t,10.3,11.26)*(1-ease(t,15.74,16.992)),.914)
 }
 inscription(w,h,t,reduced,shots){
  if(t<1.83||t>18.804)return
  const c=this.c,{sz,gap,texts,wide}=poemLayout(w,h)
  const dial=loom(w,h)
  const pace=ease(t,14.04,14.981)
  const showYear=echo(t,10.358,15.66,1.143)
  if(showYear){
   const x=wide?Math.max(w*.036,22):w*.5
   const y=h-(wide?Math.min(32,h*.057):Math.min(24,h*.043))
   const f=clip(Math.min(w*.0194,h*.0211),10,16)
   c.save();c.globalAlpha*=showYear;c.fillStyle='#fff6e2'
   c.font='500 '+f+'px Snow,serif';c.textAlign=wide?'left':'center'
   c.shadowColor='black';c.shadowBlur=6
   c.fillText('杭州西湖　·　2024.03.03　·　Sentinel-2',x,y)
   c.restore()
  }
  for(let i=0;i<4;i++){
   const start=[8.029,5.934,3.913,1.916][i]
   if(t<=start)continue
   const delay=.162*i
   const alpha=ease(t,start,start+.939)*(1-ease(t,14.21+delay,15.549+delay))
   const marks=texts[i]
   const source=marks[marks.length-1]
   const line=marks.length
   if(!reduced&&shots?.[i]&&t<12.117){
    const shot=shots[i]
    const a=echo(t,start,start+2.587,.817)
    if(a>0){
     const dx=source.x-shot[0],dy=source.y-shot[1],d=Math.hypot(dx,dy)
     c.save();c.globalAlpha*=a
     if(d>sz*2&&d<w+h){
      const end=[source.x-dx/d*sz*.687,source.y-dy/d*sz*.714]
      if(wide){c.beginPath();c.rect(0,0,texts[3][0].x-sz*.644,h);c.clip()}
      c.strokeStyle='rgba(244,215,158,.493)';c.lineWidth=.79
      c.beginPath();c.moveTo(...shot)
      c.bezierCurveTo(shot[0]+dx*.467,shot[1],end[0]-dx*.17,end[1]+dy*.104,...end)
      c.stroke()
     }
     c.restore()
    }
   }
   if(!wide&&i%2===0){
    script(c,'，',source.x+gap,source.y,sz*.83,'#ffe2b4',alpha,'Iansui')
   }
   for(let j=0;j<line-1;j++){
    const {letter,x,y}=marks[j]
    const fade=alpha*ease(t,start+j*.088,start+.73+j*.078)
    script(c,letter,x,y,sz,'#fffbee',fade,'Iansui',400,7)
   }
   const flightEnd=1-ease(t,17.921+delay,18.311+delay)
   const dissolve=reduced?alpha:ease(t,start+.393,start+.981)*flightEnd
   if(!dissolve)continue
   const {x,y,fs}=stamp(i,reduced?0:t,source,sz,wide,dial)
   c.save()
   c.globalAlpha*=dissolve
   if(pace>0)glow(c,x,y,fs*(1.47+pace*.8),pace*.446,'255,182,76')
   if(!reduced&&t>15.21){
    const up=ease(t,15.21,16.052)
    c.save();c.globalAlpha*=up
    circle(c,x,y,fs*.579,'#032236')
    stroke(c,x,y,fs*.583,'#ffd48e',Math.max(1,fs*.042))
    stroke(c,x,y,fs*.533,'#51aeaa',Math.max(.6,fs*.029))
    c.restore()
   }
   script(c,source.letter,x,y,fs,'#ffda89',1,'Iansui',400,8)
   c.restore()
  }
 }
 sights(w,h,t,reduced,lake){
  const c=this.c,sz=Math.min(w,h)
  const {order,lean}=this.stage.host.g.w
  const project=q=>{
   const [x,y,visible]=lake.locate(q)
   return visible&&x>-.1&&y>-.1&&x<1.1&&y<1.1?[x*w,y*h]:null
  }
  const boat=lake.lastView.boat
  const people=[project(boat.place([-.13,-2.11,1.92])),project(boat.place([-.163,.36,1.286]))]
  const ship=project(boat.center),tower=project([0,0,6.5])
  const pts=orbit.ridge.map(q=>project(local(q))).filter(Boolean)
  const shots=[pts.length>=3?pts[Math.floor(pts.length*.49)]:null,tower,ship,people[0]]
  if(t>=11.796||t<=1.446)return shots
  if(t<=6.4){
   for(let i=0;i<2;i++){
    if(!people[i])continue
    const a=echo(t,1.663+i*.181,6.292,1.032)
    const [x,y]=people[i]
    flare(c,x,y,sz*(.0271-.011*ease(t,2.458,5.118)),a,.418)
   }
  }
  if(t>=4.466){
   if(ship)flare(c,...ship,sz*.018,echo(t,4.552,10.927,1.384),.56)
   if(tower)flare(c,...tower,sz*.027,echo(t,5.633,11.732,1.16),.846)
   const trace=[]
   // Trace the actual four deflections in the order that was played.
   for(let i=0;i<=119;i++){
    const p=project(route(1-i/119,order,lean))
    if(p)trace.push(p)
   }
   const n=echo(t,5.064,11.44,1.579)
   const draw=reduced?1:ease(t,5.026,8.412)
   ribbon(c,trace,'#f6af42',4,n*.11,draw)
   ribbon(c,trace,'#ffe9be',1.31,n*.896,draw)
   if(pts.length&&t>7.3){
    const a=echo(t,7.362,11.5,1.382)
    const time=reduced?1:ease(t,7.373,9.771)
    ribbon(c,pts,'#ffb142',5,a*.11,time)
    ribbon(c,pts,'#ffd598',1.356,a,time)
    const point=pts[Math.floor(time*(pts.length-1))]
    flare(c,...point,sz*.019,a,.61)
   }
  }
  return shots
 }
 scenery(w,h,t,reduced){
  const host=this.stage.host,lake=host.lake
  const c=this.c
  this.prepare()
  if(t>=18.738){
   this.gradient(w,h,t)
   const {x,y,u}=loom(w,h)
   this.cosmos(w,h,t,x,y,4*u,1,reduced)
   return
  }
  if(t>=8.313){
   const grid=this.registered(w,h,lake,t)
   this.survey(w,h,t,reduced,grid)
  }
  if(t<=15.4)this.inscription(w,h,t,reduced,this.sights(w,h,t,reduced,lake))
 }
}
