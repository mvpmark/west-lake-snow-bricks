// Only annotation data is geographic here. The landscape is the same editable
// Blender scene as the crossing. Project real ENU anchors through the live camera.
import site from '../art/site/lake.json' with {type:'json'}
import bridges from '../art/site/bridges.json' with {type:'json'}
import {rot} from './graphics/camera.js'
import {clip, ease, lerp, arc, mix} from './passage.js'
import {icon} from './pages.js'

const heading=site.pavilion.angle
const $=id=>document.getElementById(id)
const point=(xy,h=3)=>rot([xy[0],xy[1],h],-heading)
const average=pts=>pts.reduce(([x,y],[a,b])=>[x+a/pts.length,y+b/pts.length],[0,0])
const spans=Object.values(site.causeways).filter(([name,p,bridge])=>bridge)
const su=['映波桥','锁澜桥','望山桥','压堤桥','东浦桥','跨虹桥']
const bai=['锦带桥','断桥']
const south=([name])=>su.includes(name)
const north=([name])=>bai.includes(name)
export function landmarks(lake,index){
 const shore=[
  {name:'湖心亭',p:point([0,0],11),kind:'湖心岛',index:0},
  {name:'苏堤',p:point(average(spans.filter(south).map(q=>average(q[1])))),kind:'六桥',index:5},
  {name:'白堤',p:point(average(spans.filter(north).map(q=>average(q[1])))),kind:'两桥',index:6},
  {name:'孤山',p:point(site.marks['孤山'],21),kind:'梅花屿',r:583,dir:-.516,b:.287},
  {name:'小瀛洲',p:point([83,-827],2.1),kind:'放生池',r:451,dir:-.38,b:.781,stops:[
   {name:'朱栏',p:point([127,-730],2.658),r:69,dir:.691,b:.41},
   {name:'三潭',p:point(average(Object.values(site.pond.stones)),.851),r:105,dir:-.399,b:.327},
   {name:'石塔',p:point(site.pond.stones['975360502'],.911),r:4.527,dir:-.61,b:.071}
  ]}
 ]
 for(const [id,name,kind,z] of [['Baochu','保俶塔','宝石山',21],['Leifeng','雷峰塔','旧塔心',19]]){
  const anchor=lake.parts.find(o=>o.name===id)
  if(anchor)shore.push({name,kind,p:[anchor.position.x,anchor.position.y,anchor.position.z+z],r:id==='Leifeng'?106:111,dir:id==='Leifeng'?.843:2.623,b:.192})
 }
 const entries=spans.map(([name,q])=>{
  const isSu=su.includes(name)
  const a=point(q[0]),b=point(q.at(-1))
  const dir=Math.atan2(b[1]-a[1],b[0]-a[0])
  const [,len,,span]=bridges[name]
  const [yaw,tilt,dist]={
    '映波桥':[.306,.066,1.78],'锁澜桥':[-.224,.232,1.822],'望山桥':[2.85,.059,1.817],
    '压堤桥':[.165,.086,1.742],'东浦桥':[.379,.115,1.812],'跨虹桥':[-.413,.192,1.886],
    '断桥':[.207,.062,2.798],'锦带桥':[2.859,.195,3.226]
  }[name]
  return {p:point(site.gaps[name].centre,isSu?2.627:2.164),name,span,kind:isSu?'苏堤':'白堤',r:len*dist,dir:dir+yaw,b:tilt}
 })
 return index===7?shore:index===5?entries.filter(q=>q.kind==='苏堤'):index===6?[...entries.filter(q=>q.kind==='白堤'),shore[3],shore[5]]:[]
}
function bearing([x,y,z]){
 const [e,n]=rot([x,y,z],heading)
 const d=Math.hypot(x,y),a=Math.atan2(e,n)
 const compass=['正北','东北','正东','东南','正南','西南','正西','西北'][(Math.round(a*4/Math.PI)+8)%8]
 return d<1?'亭阁原点':'距湖心亭约 '+Math.round(d/10)*10+' 米　'+compass
}

export class Atlas{
 constructor(host){
  this.host=host
  this.flow=null
  this.hidden=false
 }
 add(){
  const t=this.host.tour
  this.flow=null
  this.selected=null
  this.last=''
  this.pins=t.foot||t.sail?[]:landmarks(this.host.lake,t.index)
  if(!this.pins.length)return
  this.hidden=false
  $('tour').insertAdjacentHTML('beforeend','<div id="pins">'+this.pins.map((p,i)=>'<button class="float-name" title="'+bearing(p.p)+'" data-mark="'+i+'"><span>'+p.name+'</span></button>').join('')+
   '</div><div id="wind-rose"><svg viewBox="0 0 64 64" aria-hidden="true"><circle cx="32" cy="32" r="29"/><path d="M32 6v5M6 32h5M32 53v5M53 32h5"/><path fill="currentColor" d="m32 12-5.5 22.5L32 31l5.5 3.5Z"/><path d="m32 52-5.5-17.5M32 52l5.5-17.5"/></svg><b>北</b></div>')
  $('tour').querySelector('.edge').insertAdjacentHTML('beforeend','<button class="simple" id="atlas-toggle">'+icon('map')+'<span>收起地名</span></button>')
  const label=$('atlas-toggle').querySelector('span')
  $('atlas-toggle').onclick=()=>{
   if(this.selected){this.host.tourBegin(t.index);return}
   this.hidden=!this.hidden
   $('pins').hidden=this.hidden
   label.textContent=this.hidden?'标注地名':'收起地名'
   this.describe()
  }
  this.nodes=Array.from(document.querySelectorAll('[data-mark]'))
  this.nodes.forEach((el,i)=>el.onclick=()=>this.visit(i))
  this.describe()
 }
 describe(){
  const tip=$('tour').querySelector('.tip')
  if(this.selected){
   const p=this.selected
   const note=p.span?'参考净跨 '+p.span+' 米':p.kind
   tip.replaceChildren()
   if(p.stops){
    const row=document.createElement('div')
    row.className='subview'
    ;[p,...p.stops].forEach((q,j)=>{
     const b=document.createElement('button')
     b.textContent=j?q.name:'放生池'
     b.classList.toggle('chosen',this.part===j)
     b.dataset.lens=j
     b.onclick=()=>this.aim(j)
     row.append(b)
    })
    tip.append(row)
   }
   const one=document.createElement('span'),two=document.createElement('span')
   one.textContent=p.name+'　·　'+(p.stops&&this.part?p.stops[this.part-1].name:note)
   two.textContent=bearing(p.stops&&this.part?p.stops[this.part-1].p:p.p)
   tip.append(one,two)
  }else tip.textContent=this.hidden?'拖动旋转　·　滚轮或双指缩放':'点地名近观　·　拖动旋转'
 }
 async enterFromMap(name){
  const h=this.host
  if(!h.reader.mayWander||typeof name!=='string')return
  const boat=name==='一芥舟',temple=name==='湖心亭'
  const area=su.includes(name)?5:north([name])?6:7
  if(!temple&&!boat&&area===7&&!['三潭','小瀛洲','孤山','保俶塔','雷峰塔'].includes(name))return
  h.reader.close()
  if(!h.g)await h.start(false,true)
  if(!h.g||h.starting)return
  if(boat){h.tourBegin(4);h.ferry.enter(true);return}
  if(temple){h.tourBegin(1);return}
  h.tourBegin(area)
  const index=this.pins.findIndex(p=>p.name===(name==='三潭'?'小瀛洲':name))
  if(index<0)return
  this.visit(index)
  if(name==='三潭'&&this.selected?.stops)this.aim(2)
 }
 visit(i){
  const p=this.pins[i]
  if(!p||this.selected)return
  if(p.index!=null){this.host.tourBegin(p.index);return}
  this.selected=p
  $('pins').hidden=true
  $('atlas-toggle').querySelector('span').textContent='退回全景'
  this.aim(0)
 }
 aim(j){
  const t=this.host.tour,p=j?this.selected.stops[j-1]:this.selected
  this.part=j
  this.describe()
  const aspect=innerWidth/innerHeight
  const r=p.r*(aspect>=1?1:p.span?1.7:p.stops||p.name==='孤山'?1.68:p.name==='三潭'?1.519:1.026)
  this.flow={prior:{...t},end:{center:p.p,a:p.dir,b:p.b,r},age:0}
  t.lo=Math.max(p.r*(p.span?.37:p.name==='石塔'?.38:.395),p.name==='雷峰塔'?35:0)
  t.hi=r*3.57;t.landmark=true
  if(this.host.prefs.reduced)this.move(3)
 }
 move(dt){
  const f=this.flow,t=this.host.tour
  if(t)t.age=(t.age||0)+dt
  if(!f||!t)return
  f.age+=dt
  const frac=ease(f.age,0,2.414),a=f.prior,b=f.end
  t.a=arc(a.a,b.a,frac)
  t.b=lerp(a.b,b.b,frac)
  t.r=Math.exp(lerp(Math.log(a.r),Math.log(b.r),frac))
  const phase=clip((Math.exp(1.7*frac)-1)/(Math.exp(1.7)-1))
  t.center=mix(a.center,b.center,a.r<b.r?phase:1-(1-frac)**2.655)
  t.rush=frac>=1?0:t.age+.21
  if(frac>=1)this.flow=null
 }
 over(){
  const t=this.host.tour
  if(!this.pins?.length||!t)return
  const key=[t.a,t.b,t.r,innerWidth,innerHeight].join('/')
  if(this.last===key)return
  this.last=key
  const az=t.a+heading
  $('wind-rose').style.transform='rotate('+az+'rad)'
  $('wind-rose').querySelector('b').style.transform='translate(-50%,-50%) rotate('+(-az)+'rad)'
  if($('pins').hidden)return
  const used=[],W=innerWidth,H=innerHeight
  for(let i=0;i<this.nodes.length;i++){
   const p=this.pins[i],el=this.nodes[i]
   const [u,v,yes]=this.host.lake.locate(p.p)
   const x=u*W,y=v*H
   el.hidden=true
   if(!yes||x<26||x>W-46||y<51||y>H-83)continue
   const r=p.name.length*(W<650?7.68:9.56)+9
   let placed
   const vertical=t.index===5&&W/H<1.196||t.index===7&&W/H<.96
   const left=(t.index===7?[1,-1,1,-1,1,-1,-1][i]:i%2===0?-1:1)
   const order=vertical?[[left*62,-12],[-left*62,-12],[left*66,19],[0,-35],[0,37]]:
    [[0,-35],[0,38],[left*55,-28],[-left*55,-28],[left*44,42],[0,-71],[0,72],[0,-93]]
   for(const [h,delta] of order){
    const yy=y+delta
    const xx=clip(x+h,r+7,W-r-7)
    if(yy<(xx<Math.min(W-9,372)?H<480?99:137:61)||yy>H-(W/H<1.07?163:H<450?90:125))continue
    if(xx>W-r-102&&(Math.abs(yy-H*.493)<66||yy<176))continue
    if(!used.some(([a,b,w])=>Math.abs(xx-a)<r+w+4&&Math.abs(yy-b)<33)){placed=[xx,delta];break}
   }
   if(!placed)continue
   const [xx,offset]=placed
   used.push([xx,y+offset,r]);el.hidden=false
   el.style.left=x+'px';el.style.top=y+'px'
   el.style.setProperty('--dy',offset+'px')
   el.style.setProperty('--dx',xx-x+'px')
   el.style.setProperty('--height',Math.hypot(xx-x,offset)+'px')
   el.style.setProperty('--rot',Math.atan2(x-xx,offset)+'rad')
  }
 }
}
