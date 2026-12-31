import {assemble,stride,world} from './blocks.js'
const $=id=>document.getElementById(id)
const host=$('stage'),board=$('board'),menu=$('list'),notes=$('notes')
const {quiet,inBook,unlock,hull}=document.body.dataset
const reduce=quiet==='1'||window.matchMedia('(prefers-reduced-motion:reduce)').matches
const wrap=(x,n)=>(x%n+n)%n
const clamp=(x,a,b)=>Math.max(a,Math.min(x,b))
const mix=(a,b,t)=>a+(b-a)*t
const pi=Math.PI
const bytes=id=>Uint8Array.from(atob($(id).textContent),c=>c.charCodeAt(0))
const spec=JSON.parse($('meta').textContent)
const {pitch,size}=spec
const terrain=bytes('terrain')
const context=board.getContext('2d')
const enamel=parseInt(hull||'077677',16)
const words={
 湖心亭:'三排雪砖托起一座重檐小阁。向南找放生池，向西找苏堤。',
 一芥舟:'小舟起于东南水面，舷色随拼搭台。张岱没有写明出发的渡口。',
 保俶塔:'北岸宝石山上，七级塔身逐层收小。隔水遥望南岸的旧塔心。',
 雷峰塔:'南岸的旧塔心。明末木檐已毁，沙盘以赭砖标出它的位置。',
 孤山:'白堤的西端连着孤山。梅花只用五枚红色圆片，就能在雪里看见。',
 小瀛洲:'岛中有湖，湖中又有岛。沿朱栏曲桥向南看，水面上有三座小石塔。',
 三潭:'三座透光的小塔排成三角。到近景看，每座塔上各有五个圆孔。'
}
const compass=['正北','东北','正东','东南','正南','西南','正西','西北']
const orientation=(x,y)=>compass[wrap(Math.round(Math.atan2(x,y)*4/pi),8)]
function distance(a,b={x:0,y:0}){
 const x=a.x-b.x,y=a.y-b.y,d=Math.hypot(x,y)
 return d<5?'不足 5 米':orientation(x,y)+'　约 '+Math.round(d/10)*10+' 米'
}
let api,replica,n,gain=4,raf=0,settle=0,pan,quality=1,picture,turn,redraw=false
let chosen=-1,custom=null,show=true,measuring=false,thread=[]
const labels=[],slots=[],fingers=new Map()
const overview=[0,2,3,6,10,5,1,14,4,7,8,9,11,12,13]
const defaults=()=>({x:0,y:0,z:2.9,a:host.clientWidth<540?.146:.287,b:host.clientWidth<540?1.039:.789,zoom:1})
let eye=defaults()
let sideTilt=eye.b
let future
const point=()=>custom||replica.points[chosen]
function coordinate(p){
 const [x,y]=world(spec,p.x,p.y)
 return [x,y,p.top]
}
function details(){
 const p=point(),z=$('where'),cap=$('text'),visit=$('visit')
 const allowed=inBook&&unlock==='1'&&!measuring&&chosen>=0&&!custom
 visit.hidden=!allowed
 document.body.classList.toggle('can-visit',!!allowed)
 menu.value=String(custom?-1:chosen)
 $('place').textContent=p?.name||'湖山全览'
 if(measuring){
  const [a,b]=thread
  $('place').textContent=b?'一线两钉':a?'再落一钉':'起点落钉'
  z.textContent=b?a.name+' → '+b.name:a?'起于'+a.name:'在雪地和水面之间'
  cap.textContent=b?distance(b,a)+'。再点一处可另起一线。':a?'再点一处，量两点间的直线距离。':'点沙盘或选一个地名，定下第一枚钉。'
 }else if(custom){
  z.textContent='从亭出发　'+distance(p)
  cap.textContent=p.kind===0?'点到的是水面。沿水色浅处找岛岸。':p.h>5?'此处的模型地表比湖面高约 '+Math.round(p.h/5)*5+' 米。调节山势可看山脊走向。':'地势低平。点另一处看湖岸，或牵线量距。'
 }else if(p){
  z.textContent=chosen?'自亭向'+distance(p):'全湖的取景原点'
  cap.textContent=words[p.name]||p.kind+' · '+p.name+'的参考桥长 '+spec.bridges[p.name][1]+' 米，净跨 '+spec.bridges[p.name][3]+' 米。沙盘上用朱栏标出桥心。'
 }else{
  z.textContent='每格 27.5 米　·　纵横 152 格'
  cap.textContent='拖动转看湖山，点地名看近处。滚轮或双指缩放，点盘面移到该处。'
 }
}
function setup(){
 $('gain').value=gain
 $('magnify').textContent=gain+' 倍'
 const prior=replica
 replica=assemble(spec,terrain,gain,enamel)
 const f=replica.blocks
 n=f.length/stride
 if(n>api.capacity())throw Error('桌面过大')
 new Float32Array(api.memory.buffer,api.data(),f.length).set(f)
 api.sun(n)
 if(prior){
  function rise(p){
   const index=prior.points.indexOf(p)
   return index<0?sample(p.x,p.y):replica.points[index]
  }
  if(custom)custom=rise(custom)
  thread=thread.map(rise)
  const focus=point()
  if(focus)eye.z=(focus.top+focus.seat)*.5
 }
}
function view(o){
 const w=host.clientWidth,h=host.clientHeight
 const ca=Math.cos(o.a),sa=Math.sin(o.a),ct=Math.cos(o.b),st=Math.sin(o.b)
 const span=(Math.abs(ca)+Math.abs(sa))*(size+5)
 const fit=Math.min((w-15)/span,(h-Math.min(h*.16,92))/(span*st+ct*17))
 const scale=fit*o.zoom
 const cx=w*.5-(ca*o.x+sa*o.y)*scale
 const cy=h*.501+scale*((ca*o.y-sa*o.x)*st+o.z*ct)
 return {w,h,cx,cy,ca,sa,ct,st,scale}
}
function project([x,y,z],v=picture){
 return [v.cx+v.scale*(x*v.ca+y*v.sa),v.cy-v.scale*(v.st*(y*v.ca-x*v.sa)+z*v.ct)]
}
function sample(x,y){
 const [u,v]=world(spec,x,y)
 const i=clamp(Math.floor(u+size/2),0,size-1),j=clamp(Math.floor(v+size/2),0,size-1)
 const offset=i+j*size,t=replica.height[offset],kind=replica.kind[offset]
 return {name:spec.kinds[kind],kind,x,y,u,v,top:t+.23,seat:t,h:replica.dm[offset]*.1}
}
function pick(x,y){
 const [u,v]=[x*picture.rx,y*picture.ry]
 const k=clamp(Math.floor(v),0,board.height-1)*board.width+clamp(Math.floor(u),0,board.width-1)
 const group=new Uint8Array(api.memory.buffer,api.groups()+k,1)[0]
 if(group>0&&group<=replica.points.length)return replica.points[group-1]
 let near=clamp(10/picture.scale,0,1.5)*picture.scale,best=null
 for(const p of replica.points){
  const [a,b]=project(coordinate(p)),r=Math.hypot(a-x,b-y)
  if(r<near){near=r;best=p}
 }
 if(best)return best
 if(!group||group===19)return null
 const D=new Float32Array(api.memory.buffer,api.zbuffer()+4*k,1)[0]
 const m=(x-picture.cx)/picture.scale,t=(picture.cy-y)/picture.scale
 const e=picture.st*t-picture.ct*D
 return sample((picture.ca*m-picture.sa*e)*pitch+spec.centre[0],(picture.sa*m+picture.ca*e)*pitch+spec.centre[1])
}
function shifted(o,dx,dy){
 const v=view(o)
 const U=dx/v.scale,V=-dy/v.scale/v.st
 return {...o,x:clamp(o.x-U*v.ca+V*v.sa,-76,76),y:clamp(o.y-U*v.sa-V*v.ca,-76,76)}
}
function adjust(o,f,x,y){
 const zoom=clamp(o.zoom*f,.72,23)
 if(x==null)return {...o,zoom}
 const t=zoom/o.zoom-1
 return shifted({...o,zoom},-(x-host.clientWidth*.5)*t,-(y-host.clientHeight*.5)*t)
}
function draw(fast=false){
 const d=view(eye)
 if(!d.w||!d.h||d.scale<=0)return
 const cap=fast?Math.floor(460000*quality):Math.min(api.surface()-12000,3250000)
 const density=Math.min(fast?.99:Math.max(1.84,devicePixelRatio),Math.sqrt(cap/(d.w*d.h)))
 const w=Math.max(1,Math.floor(d.w*density)),h=Math.max(1,Math.floor(d.h*density))
 const rx=w/d.w,ry=h/d.h
 const started=performance.now()
 const offset=api.picture(n,w,h,d.cx*rx,d.cy*ry,d.scale*rx,d.ca,d.sa,d.ct,d.st,fast?1:0)
 if(!offset)throw Error('无法布置图幅')
 if(board.width!==w)board.width=w
 if(board.height!==h)board.height=h
 context.putImageData(new ImageData(new Uint8ClampedArray(api.memory.buffer,offset,w*h*4),w,h),0,0)
 if(fast){
  const dt=performance.now()-started
  if(dt>76&&quality>.41)quality*=.76
  if(dt<28&&quality<1)quality=Math.min(1,quality*1.06)
 }
 picture={...d,rx,ry}
 annotate()
}
function run(now){
 raf=0
 if(turn){
  const phase=clamp((now-turn.start)/559,0,1),f=phase*phase*(3-2*phase)
  const p=turn.p,q=turn.q
  for(const key of ['x','y','z','a','b'])eye[key]=mix(p[key],q[key],f)
  eye.zoom=Math.exp(mix(Math.log(p.zoom),Math.log(q.zoom),f))
  if(phase===1)turn=null
 }
 if(redraw){setup();details();redraw=false}
 draw(true)
 if(turn)raf=requestAnimationFrame(run)
 else settle=setTimeout(()=>{if(!turn&&!raf)draw(false)},145)
}
function queue(){
 clearTimeout(settle)
 if(!raf)raf=requestAnimationFrame(run)
}
function animate(q){
 const p={...eye}
 q.a=p.a+wrap(q.a-p.a+pi,2*pi)-pi
 future=q
 if(!reduce){
  turn={p,q,start:performance.now()}
 }else{eye={...q};turn=null}
 queue()
}
function stop(){
 turn=null;future=null;clearTimeout(settle)
}
function focus(p,soft=false){
 const dist=p?.kind==='潭'||p?.kind==='岛'?9.56:p?.kind==='塔'?10.72:p?.kind==='塔心'?13.2:p?.kind==='舟'?14.96:15.64
 const q=future||eye
 if(!p)return animate(defaults())
 const a=p.kind==='塔'?.899:p.kind==='岛'?.148:p.kind==='塔心'?-2.655:p.kind?.endsWith?.('堤')?p.angle-.67:.511
 animate({...q,x:p.u,y:p.v,z:(p.top+p.seat)*.5,zoom:soft?Math.max(q.zoom,1.83):dist,
  a:soft?q.a:a,b:soft?q.b:p.kind==='塔'?.438:p.kind==='岛'?.871:.591})
}
function setPoint(p){
 const k=replica.points.indexOf(p)
 chosen=k;custom=p&&k<0?p:null
 if(measuring){
  if(!p)thread=[]
  else{
   if(thread.length===2)thread=[]
   thread.push(p)
  }
  annotate()
 }else focus(p,!!custom)
 details()
}
function change(offset){
 const i=wrap(chosen+offset+1,replica.points.length+1)-1
 setPoint(replica.points[i]||null)
}
function reset(){
 measuring=false;thread=[];chosen=-1;custom=null
 setMeasure(false);details()
 animate(defaults())
}
function setMeasure(on){
 measuring=on;thread=[]
 document.body.classList.toggle('tracing',on)
 $('measure').setAttribute('aria-pressed',String(on))
 $('measure').querySelector('span').textContent=on?'收线':'牵线量距'
 if(on){
  chosen=-1;custom=null
  animate({...defaults(),a:0,b:pi/2})
 }
 details();annotate()
}
function annotate(){
 if(!picture)return
 const {w,h,scale,st,ca,sa}=picture
 const flat=eye.b>pi/2-.01
 $('needle').setAttribute('transform','rotate('+Math.atan2(sa,st*ca)*180/pi+' 34 34)')
 $('ratio').textContent=+eye.zoom.toFixed(1)+'×'
 $('in').disabled=eye.zoom>=22.99
 $('out').disabled=eye.zoom<=.722
 $('level').setAttribute('aria-pressed',String(flat))
 $('level').querySelector('span').textContent=flat?'斜看':'俯看'
 const length=[1000,500,200,100,50,20,10,5,2,1].find(v=>v*scale/pitch<Math.min(w*.227,136))||1
 $('ruler').style.width=(length*scale/pitch)+'px'
 $('unit').textContent=length+' 米'
 const positions=thread.length?thread:custom?[custom]:[]
 const path=positions.map(coordinate).map(p=>project(p))
 $('thread').querySelector('path').setAttribute('d',path.length===2?'M'+path[0].join(' ')+' L'+path[1].join(' '):'')
 $('eye').innerHTML=path.map(([x,y])=>'<path d="M'+x+' '+y+'v-17"/><circle cx="'+x+'" cy="'+(y-17)+'" r="6.5"/>').join('')
 slots.length=0
 const taken=(x,y,t,b)=>slots.some(([l,r,u,d])=>x<r+4&&y>l-4&&t<d+5&&b>u-5)
 for(const id of ['tools','zoom','scalebox','north']){
  const c=$(id)
  slots.push([c.offsetLeft,c.offsetLeft+c.offsetWidth,c.offsetTop,c.offsetTop+c.offsetHeight])
 }
 const order=chosen>=0?[chosen,...overview.filter(k=>k!==chosen)]:overview
 for(const id of order){
  const m=labels[id],p=replica.points[id]
  const marked=chosen===id&&chosen>=0&&!custom
  if(!show||eye.zoom>=6||!marked&&slots.length-4>=(w<460?6:9)){m.hidden=true;continue}
  const [x,y]=project(coordinate(p))
  if(x<8||y<18||x>w-8||y>h-8){m.hidden=true;continue}
  const length=w<=430||h<405?13:23
  m.hidden=false
  const width=m.offsetWidth,height=m.offsetHeight
  const left=clamp(x-width*.5,7,w-width-7),top=y-length-height
  if(top<5||taken(left,left+width,top,y+2)){
   m.hidden=true;continue
  }
  slots.push([left,left+width,top,y+2])
  m.classList.toggle('chosen',marked)
  m.style.transform='translate('+Math.round(left)+'px,'+Math.round(top)+'px)'
  m.style.setProperty('--stem',length+'px')
  m.style.setProperty('--off',Math.round(x-left)+'px')
 }
}
function bind(){
 const pos=e=>{const b=host.getBoundingClientRect();return [e.clientX-b.left,e.clientY-b.top]}
 const pair=()=>{
  const [a,b]=fingers.values()
  return b?{x:(a[0]+b[0])*.5,y:(a[1]+b[1])*.5,d:Math.max(2,Math.hypot(a[0]-b[0],a[1]-b[1]))}:{x:a[0],y:a[1],d:0}
 }
 const start=(e,held=false)=>{
  const p=pair()
  pan={...p,prior:{...eye},move:held||!!p.d,shift:e.shiftKey||e.button===2}
 }
 board.oncontextmenu=e=>e.preventDefault()
 board.onpointerdown=e=>{
  if(e.button!==0&&e.button!==2)return
  board.setPointerCapture(e.pointerId)
  board.focus({preventScroll:true})
  stop();fingers.set(e.pointerId,pos(e));start(e)
 }
 board.onpointermove=e=>{
  if(!fingers.has(e.pointerId))return
  fingers.set(e.pointerId,pos(e))
  const p=pair(),x=p.x-pan.x,y=p.y-pan.y
  if(!pan.move&&Math.hypot(x,y)<5)return
  pan.move=true
  const q=pan.prior
  if(p.d||pan.shift)eye=shifted(p.d?adjust(q,p.d/pan.d,pan.x,pan.y):q,x,y)
  else eye={...q,a:q.a+x*.008,b:clamp(q.b+y*.006,.21,pi/2)}
  queue()
 }
 board.onpointerup=board.onpointercancel=board.onlostpointercapture=e=>{
  if(!fingers.delete(e.pointerId))return
  if(fingers.size){start(e,true);return}
  if(e.type==='pointerup'&&!pan.move){
   const p=pick(...pos(e))
   if(p)setPoint(p)
   else queue()
  }else queue()
 }
 board.onwheel=e=>{
  e.preventDefault()
  stop();eye=adjust(eye,Math.exp(-.00187*clamp(e.deltaY*(e.deltaMode===1?18:1),-341,341)),...pos(e))
  queue()
 }
 for(const [id,d]of [['in',1.45],['out',1/1.45]])$(id).onclick=()=>animate(adjust(future||eye,d))
 $('north').onclick=()=>animate({...future||eye,a:0})
 $('level').onclick=()=>{
  const q=future||eye
  if(q.b<pi/2-.01)sideTilt=q.b
  animate({...q,b:q.b<pi/2-.01?pi/2:sideTilt})
 }
 $('mark').onclick=()=>{
  show=!show
  $('mark').setAttribute('aria-pressed',String(show))
  $('mark').querySelector('span').textContent=show?'藏签':'地名'
  annotate()
 }
 $('home').onclick=reset
 $('measure').onclick=()=>setMeasure(!measuring)
 $('help').onclick=()=>{notes.showModal();notes.scrollTop=0}
 $('prev').onclick=()=>change(-1)
 $('next').onclick=()=>change(1)
 $('visit').onclick=()=>{
  if(chosen>=0&&unlock==='1'&&inBook&&!measuring)
   window.parent.postMessage({atlas:'west-lake',place:replica.points[chosen].name},'*')
 }
 menu.add(new Option('湖山全览','-1'))
 for(const [i,p] of replica.points.entries()){
  menu.add(new Option(p.name,String(i)))
  const el=document.createElement('button')
  el.textContent=p.name;el.dataset.location=String(i)
  el.onclick=()=>setPoint(replica.points[i])
  $('labels').append(el);labels.push(el)
 }
 menu.onchange=()=>setPoint(replica.points[Number(menu.value)]||null)
 $('gain').oninput=e=>{$('magnify').textContent=e.target.value+' 倍'}
 $('gain').onchange=e=>{
  stop();gain=+e.target.value;redraw=true;queue()
 }
 addEventListener('keydown',e=>{
  if(notes.open||e.altKey||e.metaKey||e.ctrlKey)return
  if(e.key==='Escape'){
   if(measuring)setMeasure(false)
   else if(inBook)window.parent.postMessage('close-west-lake-comparison','*')
   else reset()
   e.preventDefault();return
  }
  if(e.target===menu||e.target===$('gain'))return
  const q=future||eye
  switch(e.key.toLowerCase()){
   case '0':reset();break
   case 'm':setMeasure(!measuring);break
   case 'h':$('mark').click();break
   case 'n':$('north').click();break
   case 'v':$('level').click();break
   case 'arrowleft':case 'arrowright':case 'arrowup':case 'arrowdown':{
    stop()
    const x=e.key==='ArrowLeft'?-1:e.key==='ArrowRight'?1:0
    const y=e.key==='ArrowUp'?1:e.key==='ArrowDown'?-1:0
    eye=e.shiftKey?shifted(q,x*-31,y*31):{...q,a:q.a+.127*x,b:clamp(q.b+.081*y,.21,pi/2)}
    queue();break
   }
   case '+':case '=':$('in').click();break
   case '-':$('out').click();break
   case '[':change(-1);break
   case ']':change(1);break
   default:return
  }
  e.preventDefault()
 })
 window.addEventListener('resize',queue)
 new ResizeObserver(queue).observe(host)
 document.fonts.ready.then(()=>annotate())
}
async function init(){
 if(inBook)document.querySelector('.links').remove()
 if(unlock==='1')$('journey').textContent='选中地名，点「入景细看」回到三维雪夜。此处重游不会改变原来的游玩记录。'
 const {instance}=await WebAssembly.instantiate(bytes('wasm'))
 api=instance.exports
 setup()
 bind();details()
 draw(true)
 $('loading').hidden=true
 document.body.dataset.ready='1'
 if(!inBook&&location.hash){
  const p=replica.points.find(p=>encodeURIComponent(p.name)===location.hash.slice(1))
  if(p){setPoint(p);return}
 }
 settle=setTimeout(()=>draw(false),126)
}
init().catch(e=>{
 console.error(e)
 $('loading').textContent='沙盘未能展开。请用支持 WebAssembly 的浏览器打开。'
})
