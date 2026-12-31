import site from '../art/site/lake.json' with {type:'json'}
import channel from '../art/site/channels.json' with {type:'json'}
import {harbours,remaining} from './sailing.js'
import {TAU} from './passage.js'

const angle=site.pavilion.angle,cs=Math.cos(angle),sn=Math.sin(angle)
const en=([e,n])=>[258+e/8.57,217-n/8.57]
export const project=([x,y])=>en([x*cs-y*sn,x*sn+y*cs])
export function chartToLake([a,b]){
 const e=(a-258)*8.57,n=(217-b)*8.57
 return [e*cs+n*sn,n*cs-e*sn]
}
const frost='#f2ead4',gilt='#ecc57f',white='#d3e8e9',night='#061a28'
// Print the *travelled* polyline in gold. Dashes beyond the boat are only
// the active passage. The map pauses the boat, so the two stay registered.
export function drawChart(canvas,p){
 canvas.width=canvas.height=1600
 const ctx=canvas.getContext('2d')
 ctx.scale(3.2,3.2)
 const line=(list,warp,fill,stroke=null,width=1,close=true)=>{
  ctx.beginPath()
  for(const a of list)ctx.lineTo(...(warp?warp(a):a))
  if(close)ctx.closePath()
  if(fill){ctx.fillStyle=fill;ctx.fill()}
  if(stroke){ctx.lineWidth=width;ctx.strokeStyle=stroke;ctx.stroke()}
 }
 const dot=(a,b,r,ink,s='',w=1)=>{
  ctx.beginPath();ctx.arc(a,b,r,0,TAU)
  if(ink){ctx.fillStyle=ink;ctx.fill()}
  if(s){ctx.strokeStyle=s;ctx.lineWidth=w;ctx.stroke()}
 }
 const word=(str,a,b,f=15,color=frost,align='center')=>{
  ctx.textAlign=align;ctx.textBaseline='middle';ctx.font='600 '+f+'px Snow,serif'
  ctx.lineWidth=3.3;ctx.strokeStyle='#0b2231ac';ctx.strokeText(str,a,b)
  ctx.fillStyle=color;ctx.fillText(str,a,b)
 }
 ctx.lineJoin='round'
 const ground='#254456',shore='#9db6b9'
 const paper=ctx.createRadialGradient(237,244,101,237,244,343)
 paper.addColorStop(0,ground);paper.addColorStop(1,'#112d3c')
 ctx.fillStyle=paper;ctx.fillRect(0,0,500,500)
 for(let i=0;i<150;i++){
  const x=(i*193.4)%540-38,y=(i*63.247)%500
  line([[x,y],[x+5,y-4],[x+9,y-.3],[x+17,y-6],[x+27,y]],null,null,'#88a5a72d',.51,false)
 }
 line(site.front,en,'#133342',shore,.75)
 for(const [i,r] of site.land.entries())line(site.facing[i]||r,en,ground,shore,.76)
 for(const r of site.nested)line(r,en,'#123240',shore,.57)
 for(const r of site.land.slice(29,30))line(r,en,ground,shore,.62)
 ctx.beginPath()
 for(const ring of channel.rings){
  let start=true
  for(const i of ring){
   const a=project(channel.pts[i])
   if(start){ctx.moveTo(...a);start=false}else ctx.lineTo(...a)
  }
  ctx.closePath()
 }
 ctx.fillStyle=night;ctx.fill('evenodd')
 ctx.save();ctx.clip('evenodd')
 for(let i=0;i<33;i++){
  const wave=[]
  for(let x=0;x<=500;x+=4)wave.push([x,2*Math.sin(x/24+i*.4)+i*16])
  line(wave,null,null,'#7bb2bf14',.56,false)
 }
 ctx.restore()
 line(site.island.outline,en,'#355867',frost,.87)
 for(const [name,road,span] of Object.values(site.causeways))line(road,en,null,span?gilt:'#e4d4ae',span?2.17:1.45,false)
 const origin=[p.x,p.y]
 if(p.trail.length>1){
  line([...p.trail,origin],project,null,night,4.7,false)
  line([...p.trail,origin],project,null,gilt,2.31,false)
 }
 if(p.route.length){
  ctx.setLineDash([3,3])
  line([origin,...p.route],project,null,white,1.94,false)
  ctx.setLineDash([])
  dot(...project(p.route.at(-1)),5,null,white,1.4)
 }
 const places=['湖心亭','断桥','孤山','压堤桥','三潭','雷峰塔']
 const offsets=[[16,-7],[15,3],[-13,-12],[-13,9],[-17,18],[16,12]]
 const labels=harbours.map(([,point],i)=>{
  const [a,b]=project(point),[dx,dy]=offsets[i]
  const l=a+dx,h=b+dy
  line([[a-4,b],[a,b-4],[a+4,b],[a,b+4]],null,night,gilt,1.14)
  word(places[i],l,h,16.9,frost,dx>0?'left':'right')
  return [l-(dx<0?places[i].length*17:0)-4,h-11,places[i].length*17+8,22,a,b]
 })
 const [x,y]=project(origin)
 ctx.save()
 ctx.translate(x,y);ctx.rotate(-p.yaw-angle)
 dot(0,0,13.3,'#ecb85c23','#eec97871',.73)
 line([[0,-12],[6.43,8],[0,5],[-6.43,8]],null,'#ffe29d','#372814',1.17)
 ctx.restore()
 if(Math.hypot(p.x-28,p.y+88)>180)dot(...project([28,-88]),2.47,'#ffd798')
 word('苏',157,203,13.9,white);word('堤',162,222,13.9,white)
 word('白堤',321,127,13.9,white)
 word('北',455,36,14.3,gilt)
 dot(455,74,23.6,'#09243368','#deb77b88',.84)
 line([[455,54],[449,80],[455,76],[461,80]],null,gilt)
 line([[455,92],[449,80],[455,76],[461,80]],null,null,gilt,.6)
 const bar=500/8.57
 line([[35,457],[35,462],[35+bar,462],[35+bar,457]],null,null,gilt,1.19,false)
 word('500 米',35+bar/2,446,13,gilt)
 word('© OpenStreetMap contributors',476,475,10.7,'#b1cad3','right')
 ctx.lineWidth=.83;ctx.strokeStyle='#c7b58a98';ctx.strokeRect(5,5,490,490)
 return labels
}
export function openChart(ferry,el){
 const p=ferry.p
 const plan=p.route.length?'　余程约 '+Math.round(remaining(p))+' 米':''
 el.innerHTML='<canvas role="img" aria-label="西湖，图上为北。浅金舟迹，白色虚线为去路。"></canvas><div class="chart-text"><b>已行 '+Math.round(p.distance)+' 米'+plan+'</b><small>金线为来路，白虚线为去路</small><output aria-live="polite">点地名或深色水面前往</output></div>'
 const map=el.querySelector('canvas'),labels=drawChart(map,p)
 map.onclick=e=>{
  const {left,top,width,height}=map.getBoundingClientRect()
  const x=(e.clientX-left)*500/width,y=(e.clientY-top)*500/height
  const stop=labels.findIndex(([a,b,w,h,i,j])=>x>=a&&x<=a+w&&y>=b&&y<=b+h||Math.hypot(i-x,j-y)<10)
  const [a,b]=stop<0?chartToLake([x,y]):harbours[stop][1]
  if(!ferry.to([a,b],stop)){
   el.querySelector('output').textContent='此处水浅，试试更深的湖面。'
   return
  }
  ferry.host.reader.close()
 }
}
