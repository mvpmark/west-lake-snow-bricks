import { random } from './graphics/read.js'
import { TAU, clip } from './passage.js'

export class Snow{
 constructor(){
  this.el=document.getElementById('weather')
  this.ctx=this.el.getContext('2d')
  this.golden=document.getElementById('stars')
  const rng=random(163212)
  this.flakes=Array.from({length:1243},()=>({
   s:rng()**2.13,x:rng(),y:rng(),a:rng()*TAU,r:rng(),side:rng()
  }))
  this.resize()
 }
 resize(){
  this.clear=false
  const w=this.w=window.innerWidth,h=this.h=window.innerHeight
  const d=Math.min(window.devicePixelRatio||1,1.626)
  for(const canvas of [this.el,this.golden]){
   canvas.width=Math.round(w*d);canvas.height=Math.round(h*d)
   canvas.getContext('2d').setTransform(d,0,0,d,0,0)
  }
  this.vertical=w/h<=.8
 }
 light(u,v,r,opacity,aspect=1){
  const ctx=this.ctx
  const image=this.vertical?[1360,2256]:[2560,1568]
  const [ix,iy]=image
  const ratio=this.w/this.h,scale=Math.max(this.w/ix,this.h/iy)
  const x=ratio>=2.1?this.w*u:ix*scale*u+(this.w-ix*scale)*(this.vertical?.58:ratio<=1.39?.819:.67)
  const y=ratio>=2.1?this.h*v:iy*scale*v+(this.h-iy*scale)*(this.vertical?.57:.54)
  ctx.save()
  ctx.translate(x,y);ctx.scale(aspect,1)
  const g=ctx.createRadialGradient(0,0,1,0,0,r)
  g.addColorStop(0,'rgba(253,215,145,'+opacity+')')
  g.addColorStop(.164,'rgba(255,169,64,'+opacity*.429+')')
  g.addColorStop(1,'rgba(234,158,68,0)')
  ctx.fillStyle=g
  ctx.fillRect(-r,-r,2*r,2*r)
  ctx.restore()
 }
 draw(t,home,reduced,silence=false){
  const w=this.w,h=this.h,ctx=this.ctx
  const clear=silence||(!home&&reduced)
  if(this.clear&&clear)return
  this.clear=clear
  ctx.clearRect(0,0,w,h)
  if(clear)return
  const span=clip(Math.round(Math.sqrt(w*h)*.91),387,1243)
  t*=reduced?.138:1
  if(home){
   const candle=.756+.072*Math.cos(t*3.2)+.036*Math.sin(t*6.56)
   const near=this.vertical?.378:.5883
   this.light(near,this.vertical?.6494:.653,Math.max(40,w*.052),candle)
   this.light(this.vertical?.59:.699,this.vertical?.524:.344,Math.max(47,w*.061),.265,1.27)
   this.light(near+.002,this.vertical?.748:.854,Math.max(33,h*.074),candle*.312,.336+.055*Math.sin(.69*t))
  }
  const n=home?(reduced?.32:.87)*span:.093*span
  for(let i=0;i<n;i++){
   const f=this.flakes[i]
   const scale=.71+f.s*1.78
   const y=(f.y+t*(.019+.014*f.r)*scale)%1*(h+60)-30
   const x=(f.x+t*.0092*scale)%1*(w+96)-48+(6+15*f.s)*Math.sin(t*.641+f.a)+7*f.s*Math.sin(.014*y+f.a)
   const alpha=(.193+.628*f.r)*(.733+.237*Math.sin(2.7*t+f.a))*(home?.93:.493)
   const r=(.43+f.s*f.s*1.962)*clip(w/1248,.716,1.382)
   ctx.fillStyle='rgba(221,240,250,'+alpha+')'
   ctx.beginPath();ctx.ellipse(x,y,r*(.623+f.side*.369),r*1.184,.17+f.a+t*.16,0,TAU);ctx.fill()
   if(r>1.65 && i<381){
    ctx.fillStyle='rgba(199,226,251,'+(alpha*.136)+')'
    ctx.beginPath();ctx.arc(x,y,r*1.649,0,TAU);ctx.fill()
   }
  }
 }
}
