// Two prints, both made on this device. No server or user identity is needed.
// The small chart is north-up in the same ENU plane as the modelling reference.
import site from '../art/site/lake.json' with {type:'json'}
import {lacquers} from './kits.js'
import {stops} from './shore.js'
import {rot} from './graphics/camera.js'
import {random} from './graphics/read.js'
import {route,sights,TAU,clip,warmEnough} from './passage.js'
const ink='#061823',gold='#e5bf7a',frost='#fbf4e3'
function sheet(width,height){
 const out=document.createElement('canvas')
 out.width=width;out.height=height
 return out.getContext('2d',{alpha:false})
}
function rule(c,x,y,x2,y2,colour=gold,size=1){
 c.beginPath();c.moveTo(x,y);c.lineTo(x2,y2);c.strokeStyle=colour;c.lineWidth=size;c.stroke()
}
function circle(c,x,y,r,bg,fg=null,thickness=1){
 c.beginPath();c.arc(x,y,r,0,TAU)
 if(bg){c.fillStyle=bg;c.fill()}
 if(fg){c.lineWidth=thickness;c.strokeStyle=fg;c.stroke()}
}
function text(c,s,x,y,px,fill=frost,hand=false,align='left',gap=0){
 c.font='500 '+px+'px '+(hand?'Writing,':'')+'Snow,serif'
 c.textAlign=align;c.textBaseline='middle';c.fillStyle=fill
 if(!gap)c.fillText(s,x,y)
 else for(const l of s){c.fillText(l,x,y);x+=px+gap}
}
function seal(c,x,y){
 c.save();c.translate(x,y);c.rotate(-.043)
 c.fillStyle='#a33b28';c.fillRect(0,0,64,117)
 c.strokeStyle='#ffd8a8';c.lineWidth=1.72;c.strokeRect(4.2,4.2,55.6,108.6)
 text(c,'看',32,33,45,'#ffdbb0',true,'center')
 text(c,'雪',32,82,45,'#ffdbb0',true,'center')
 c.restore()
}
function inlay(c,w,x,y,r){
 const en=[13,-264]
 const project=([u,v])=>[x+(u-en[0])*r/1197,y-(v-en[1])*r/1197]
 const path=(list,close=true)=>{
  c.beginPath()
  for(const p of list)c.lineTo(...project(p))
  if(close)c.closePath()
 }
 c.save()
 circle(c,x,y,r,'#1b3a49','#bc9b63',1.7)
 c.clip()
 // Distinguish solid ground from water even when all their contours lie outside the circle.
 c.fillStyle='#233e4d';c.fillRect(x-r,y-r,r*2,r*2)
 c.fillStyle='#091d2a';path(site.front);c.fill()
 c.lineJoin='round'
 site.land.forEach((footprint,i)=>{
  c.fillStyle='#274251';c.strokeStyle='#91a69e';c.lineWidth=1
  path(site.facing[i]||footprint);c.fill();c.stroke()
  if(i===1)for(const p of site.nested){
   path(p);c.fillStyle='#091d2a';c.fill()
  }
 })
 for(const [name,p] of Object.values(site.causeways)){
  path(p,false);c.lineWidth=1.96;c.strokeStyle='#a8bdb796';c.stroke()
 }
 const [tx,ty]=project([0,0])
 for(let j=1;j<=5;j++)circle(c,tx,ty,r*j*250/1197,null,'#94c1d927',1.16)
 c.strokeStyle='#d3af70';c.lineWidth=1.22
 path(site.island.outline);c.stroke()
 const trail=t=>rot(route(t,w.order,w.lean),site.pavilion.angle)
 path(Array.from({length:192},(_,k)=>trail(k/191)),false)
 c.save()
 c.lineWidth=3.64;c.strokeStyle='#ffda8e';c.shadowColor='#ffbb56';c.shadowBlur=12;c.stroke()
 c.restore()
 for(let i=0;i<4;i++){
  const pt=project(trail(.077+.167*i))
  circle(c,...pt,5.76,ink,gold,2.49)
 }
 circle(c,tx,ty,5.48,'#fee09b')
 const [x0,y0]=project(trail(0))
 circle(c,x0,y0,3.55,'#ffeba2')
 text(c,'湖心亭',tx+24,ty-15,23,'#faf6e1')
 text(c,'起舟',x0+20,y0+16,20,gold)
 const [a,b]=project([-806,-299])
 for(const [k,glyph] of ['苏','堤'].entries())text(c,glyph,a,b+28*k,22,'#c6d6d4')
 text(c,'小瀛洲',x-27,y+r*.686,22,'#c6d6d4')
 c.restore()
 circle(c,x,y,r+9,null,'#95764f',1.08)
 circle(c,x,y-r-6,6.85,gold,ink,2)
}
async function keepsake(host){
 const w=host.g.w,c=sheet(1360,2400)
 const cover=getComputedStyle(document.getElementById('cover'))
 const finish=lacquers[host.prefs.enamel]||lacquers[0]
 const layers=['--portrait','--rail-p'].map(k=>cover.getPropertyValue(k).trim()).filter(Boolean)
 c.fillStyle=ink;c.fillRect(0,0,1360,2400)
 for(const background of layers){
  const pic=new Image()
  pic.src=background.replace(/^url\(["']?|["']?\)$/g,'')
  await pic.decode()
  c.drawImage(pic,0,-575,1360,2256)
 }
 const shade=c.createLinearGradient(0,0,0,1681)
 for(const [t,b]of [[0,'#061722c7'],[.378,'#0d202926'],[.65,'#13212c00'],[.876,'#07192821'],[1,ink]])shade.addColorStop(t,b)
 c.fillStyle=shade;c.fillRect(0,0,1360,1681)
 const rng=random(w.order.reduce((n,i)=>n*4+i+1,1632))
 for(let i=0;i<1133;i++){
  const r=rng()**4*4+.7
  circle(c,rng()*1360,rng()*1642,r,'rgba(236,246,255,'+(.128+.57*rng())+')')
 }
 c.save();c.shadowColor='#10233181';c.shadowBlur=13
 text(c,'崇祯五年十二月',127,133,32,gold,false,'left',10)
 rule(c,460,133,671,133,gold,1.24)
 const [name,tint,side,rim]=finish
 text(c,'积木西湖　·　'+name,1176,133,30,gold,false,'right')
 c.save();c.translate(1218,131);c.rotate(-.108)
 for(const [y,fill]of [[-17,side],[-22,tint]]){
  c.fillStyle='#'+fill;c.beginPath();c.roundRect(-22,y,44,44,4);c.fill()
 }
 for(const x of [-10,10])for(const y of [-10,10]){
  circle(c,x,y+2,7,'#'+side);circle(c,x,y,6.85,'#'+tint,'#'+rim,1.48)
 }
 c.restore()
 text(c,'湖心亭看雪',110,286,153,frost,true,'left',4)
 seal(c,937,225)
 text(c,'大雪三日，湖中人鸟声俱绝。',128,424,39,'#f7f0e0',false,'left',5)
 c.restore()
 inlay(c,w,388,1956,271)
 const px=757
 text(c,'此行舟迹',px,1736,34,gold,false,'left',9)
 rule(c,963,1736,1244,1736,'#dcb4729e',1.32)
 text(c,'依次所见',px,1837,30,'#c4d8dc',false,'left',5)
 for(const [j,i] of w.order.entries()){
  const x=px+39+j*128
  circle(c,x,1941,47,null,'#ceaa6886',1.42)
  text(c,sights[i].word,x,1941,59,'#f6da96',true,'center')
  if(j<3)rule(c,x+51,1941,x+77,1941,'#d4b476',1.3)
 }
 const stops=w.secrets.map(i=>['足迹','檐铃','柱联'][i])
 const extra=w.offered.length?(warmEnough(w)?'两双手都暖了，雪还在下。':['炉在身前，舟子摇橹。','炉在两人之间。','炉已离手，炭火仍暖着舟子。'][w.offered.at(-1)]):'及下船，舟子喃喃曰……'
 text(c,stops.length?'途中还遇见'+stops.join('、')+'。':'踏雪入亭，遇金陵客。',px,2077,32)
 text(c,'与客同饮三大白。',px,2138,32)
 text(c,extra,px,2201,32)
 rule(c,110,2278,1250,2278,'#b79e6888',1)
 text(c,'据张岱《陶庵梦忆》卷三　·　积木西湖留笺',110,2327,24,'#b5c5c9')
 text(c,'© OpenStreetMap contributors   ·   Copernicus DEM',1250,2327,20,'#a4b8bd',false,'right')
 c.strokeStyle='#ead59aa6';c.lineWidth=2;c.strokeRect(39,39,1282,2322)
 c.strokeStyle='#ecd09867';c.lineWidth=1;c.strokeRect(47,47,1266,2306)
 return c.canvas
}
// Capture before the GL buffer is returned to the compositor. Supersampling
// here never changes the saved camera, time, selected stop or quality setting.
function exposure(host,negative){
 const {lake,tour,g,pan}=host
 const ratio=lake.aspect
 const h=Math.round(Math.min(2472,2472/ratio,Math.sqrt(2990000/ratio)))
 const w=Math.round(h*ratio)
 const c=sheet(w,h)
 const level=lake.level
 try{
  lake.negative=negative;lake.proof=true;lake.level=2;lake.width=w;lake.height=h
  lake.renderer.setSize(w,h,false)
  lake.waterTarget.setSize(Math.ceil(w*.601),Math.ceil(h*.601))
  lake.render(g,pan,{...tour,rush:0},true)
  c.drawImage(lake.canvas,0,0,w,h)
 }finally{
  lake.negative=null;lake.glass?.releasePrint()
  lake.proof=false;lake.level=level;lake.resize()
  lake.render(g,pan,tour,true)
  host.force=true
 }
 return c.canvas
}
function printPhoto(host){
 const negative={}
 const photo=exposure(host,negative),a=host.atlas
 const foot=host.tour.foot,sail=host.tour.sail
 const step=foot&&!foot.route.length&&stops[foot.stop]
 const place=sail?'舟行西湖':foot?(step?'湖心岛　'+step[0]:'湖心岛'):a.selected?.name||host.tour.name
 const label=a.selected?.stops&&a.part?place+'　'+a.selected.stops[a.part-1].name:place
 const {width:w,height:h}=photo
 const em=clip(Math.min(w,h)/32,24,46),base=Math.round(4.18*em)
 const c=sheet(w,h+base)
 c.fillStyle=ink;c.fillRect(0,0,w,h+base)
 c.drawImage(photo,0,0)
 const x=em*1.47
 rule(c,0,h+.9,w,h+.9,'#cbb37f',1.8)
 text(c,'湖心亭看雪',x,h+em*1.656,em*1.58,frost,true)
 text(c,label,w-x,h+em*1.674,em*1.073,gold,false,'right')
 text(c,'西湖重游　·　雪夜取景',x,h+3.186*em,em*.628,'#b4cbd4')
 text(c,'© OpenStreetMap contributors   ·   Copernicus DEM',w-x,h+3.186*em,em*.493,'#a4bdc3',false,'right')
 return {art:c.canvas,clean:photo,label,negative}
}
export async function makePrint(host,kind){
 await document.fonts.ready
 if(kind==='letter')return {art:await keepsake(host),label:'舟迹笺'}
 return printPhoto(host)
}
