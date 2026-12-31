// Workshop printing press. Re-use the browser's WASM materials, cameras and
// mould IDs. Only the previously seated layers receive a monochrome wash.
// Run with node docs/diagrams.mjs and python3 docs/assembly.py.
import {readFileSync as read,mkdirSync,writeFileSync as write,existsSync} from 'node:fs'
import {execFileSync} from 'node:child_process'
import {join} from 'node:path'
import assert from 'node:assert/strict'
import {lakeArchive} from '../game/graphics/read.js'
import {cabinets} from '../game/kits.js'
import {Studio,cleanView} from '../game/graphics/studio.js'
import {callout} from './pointers.mjs'
const dest=process.env.DIAGRAM_DIR||'work/diagrams'
const filter=(process.env.SHEETS||'').split(',').filter(Boolean)
const scale=Number(process.env.PROOF||1)
mkdirSync(dest,{recursive:true})
const archive=await lakeArchive(new Uint8Array(read('static/huxin.snow')))
const {instance}=await WebAssembly.instantiate(read('static/lake.wasm'))
globalThis.document={createElement:()=>({getContext:()=>({putImageData(){}})})}
globalThis.ImageData=class {}
const q=new Studio(instance.exports,archive)
const guide=[]
let sum=0
// IDs from the same inventory exported for Pieces.csv. Prefer a distinctive
// part of a costume or building to repeated trim on plates with many shapes.
const specimen={
 龙骨:[1,2,5,9],铺板:[223,239,243,265],描金舷:[51,53,54,63],
 毳衣:[428,434,442,444],蓑笠:[366,367,390,391],挑灯:[306,307,309,333],
 台基:[3516,3517,3670,3673],斗拱:[3890,3892,3896,3906],下檐:['檐底','梁','檐椽','圆砖'],
 下瓦:[733,744,1661,1686],脊吻:[2550,2568,3272,3492],设案:['小案','干果','坐垫','果盘'],
 迎客:[247,249,251,263],对坐:[272,273,286,288],看火:[319,321,330,339]
}
// Alternate angles for the second viewport. The main camera continues to
// face the same side of the kit across steps.
const main={
 boat:[2.08,.527],hall:[.427,.399],guest:[.31,.576],
 plum:[-.36,.424],bell:[.49,.017],pine:[-.42,.312]
}
const alt={
 boat:[-1.076,.923],hall:[-.715,.69],guest:[-.536,.813],plum:[.387,.933],bell:[-.798,-.64],pine:[.534,.655]
}
const stepAngles={
 描金舷:[1.14,.278],系缆:[1.76,1.068],安橹:[-1.056,.58],
 毳衣:[2.94,.215],蓑笠:[2.181,.095],挑灯:[1.897,.348],暖炉:[-.526,.35],
 斗拱:[-.56,-.132],花窗:[-.474,.21],匾联:[-.19,.059],立柱:[-.621,.353],
 点灯:[-.722,.218],悬铎:[-.73,-.22],阁身:[-.291,.234],铺毡:[.09,1.23],
 迎客:[.504,.186],对坐:[-.481,.191],看火:[-.289,.163],沸水:[-.742,.223],备酒:[.843,.287],
 五瓣:[-.884,.316],花心:[-.815,.326],风板:[.38,.037],铃舌:[.213,-.29],点金:[.816,.469],吊扣:[-.442,.176]
}
// An isolated stud can be less than a millimetre in print. On sparse
// courses show an actual assembled detail in the secondary window.
const details={
 'hall-3':['一扇花窗',.352,.069],
 'hall-4':['一组斗拱',-.71,.209],
 'hall-11':['一盏灯',.32,.151],
 'hall-12':['一枚铎',.57,.081],
 'plum-4':['花心',-.052,.415],
 'plum-5':['五蕊',-.869,.305],
 'plum-6':['花上雪',-.581,.038]
}
function detail(stem,j,seats){
 const detail=details[stem]
 if(!detail)return ''
 const [caption,yaw,pitch]=detail
 let sample
 if(stem.startsWith('plum'))sample=seats.filter(p=>p.id>=25&&p.id<=33)
 else if(stem==='hall-11')sample=seats.filter(p=>p.id>=5880&&p.id<=5904)
 else{
  const key=j===2?'Lattice':j===3?'Dougong':'WindMain'
  const source=seats.find(p=>p.key===key).source
  sample=seats.filter(p=>p.source===source&&p.layer===j)
 }
 assert.ok(sample.some(p=>p.layer===j),stem)
 const full=q.parts
 q.parts=sample
 draw(stem+'-detail',{...cleanView(q.kit),seats:sample,group:j,yaw,pitch,zoom:1.036},676,438,'detail')
 q.parts=full
 return caption
}
function draw(stem,view,w,h,mode,layer=-1){
 const path=join(dest,stem+'.png')
 if(process.env.CONTINUE&&existsSync(path))return
 // 2x2 supersampling, including the silhouettes of a single bead.
 w=Math.round(w*scale)*2;h=Math.round(h*scale)*2
 const saved=q.parts
 if(mode==='cumulative')q.parts=q.parts.filter(p=>p.layer<=layer)
 q.last=null
 q.draw(view,w,h)
 q.parts=saved
 const pixels=new Uint8ClampedArray(q.buffer,q.out,4*w*h),ids=q.hits
 const now=new Uint8Array(saved.length+1)
 let count=0,area=0,xmin=w,ymin=h,xmax=0,ymax=0
 if(layer>=0)for(const p of q.groups[layer])now[p.id]=1
 for(let i=0;i<ids.length;i++){
  const id=ids[i]
  if(!id){pixels[i*4+3]*=mode==='sample'?.82:mode==='new'?.31:.583;continue}
  const x=i%w,y=Math.floor(i/w)
  if(x<xmin)xmin=x
  if(x>xmax)xmax=x
  if(y<ymin)ymin=y
  if(y>ymax)ymax=y
  area++
  if(mode!=='cumulative')continue
  const k=i*4
  if(!now[id]){
   const s=pixels[k]*.252+pixels[k+1]*.546+pixels[k+2]*.202
   const edge=ids[i-1]!==id||ids[i-w]!==id
   const m=s*(edge?.235:.333)
   pixels[k]=m+(edge?84:123)
   pixels[k+1]=m+(edge?111:146)
   pixels[k+2]=m+(edge?131:159)
  }else{
   count++
   if(!layer)continue
   const l=Math.max(1,Math.round(Math.min(w,h)/550)),t=l*w
   if(!now[ids[i-l]]||!now[ids[i+l]]||!now[ids[i+t]]||!now[ids[i-t]]){
    pixels[k]=pixels[k]*.24+171
    pixels[k+1]=pixels[k+1]*.23+78
    pixels[k+2]=pixels[k+2]*.16+28
   }
  }
 }
 assert.ok(area>0&&xmin>0&&xmax<w-1&&ymin>0&&ymax<h-1,[stem,area,xmin,ymin,xmax,ymax,w,h].join(' '))
 const target=path.slice(0,-4)+'-pending.png'
 execFileSync('convert',['-limit','thread','1','-size',w+'x'+h,'-depth','8','rgba:-',
  '-filter','Lanczos','-resize','50%','-depth','8','-define','png:compression-level=4',
  '-define','png:exclude-chunks=date,time','PNG32:'+target],{input:pixels})
 execFileSync('mv',[target,path])
 if(mode==='cumulative'){
  const ratio=(count*100/area).toFixed(2)
  console.log(stem,'new',ratio+'%',Math.round(100*area/(w*h))+'%','frame',xmin,ymin,w-xmax,h-ymax)
  assert.ok(count>0,'No new pieces visible on '+stem)
 }
}
function pick(layer,label){
 const hist=new Map()
 for(const part of layer){
  if(!hist.has(part.label))hist.set(part.label,[])
  hist.get(part.label).push(part.id)
 }
 const ids=specimen[label]||[...hist.keys()].slice(0,4)
 const show=ids.map(a=>{
  const p=layer.find(p=>typeof a==='string'?a===p.label:a===p.id)
  assert.ok(p,label+' '+a)
  const {id,label:name}=p
  return {id,name,n:hist.get(name).length}
 })
 assert.equal(new Set(show.map(o=>o.name)).size,show.length)
 return {show,kinds:hist.size}
}
for(const [kitIndex,kit]of cabinets.entries()){
 q.loadKit(kit)
 const {key,name,quote}=kit
 const heading={key,name,quote,steps:[],n:q.parts.length,frame:kitIndex*144+1}
 guide.push(heading);sum+=heading.n
 const base=cleanView(kit)
 let done=0
 for(const [j,layer]of q.groups.entries()){
  const [label,hint]=kit.steps[j],stem=key+'-'+(j+1)
  const {show,kinds}=pick(layer,label)
  done+=layer.length
  heading.steps.push({stem,label,hint,show,kinds,done,n:layer.length,first:layer[0].id,last:layer.at(-1).id})
  if(filter.length&&!filter.includes(stem)&&!filter.includes(key))continue
  const [yaw,pitch]=main[key],[a,b]=stepAngles[label]||alt[key]
  const now=q.parts.filter(p=>p.layer<=j),view={...base,yaw,pitch,group:j,seats:now,zoom:1.035}
  draw(stem,view,1190,789,'cumulative',j)
  const saved=q.parts
  q.last=null;q.parts=now
  q.draw(view,1190,789,{fast:true})
  q.parts=saved
  const row=heading.steps.at(-1)
  row.mark=callout(q,row,layer)
  row.detail=detail(stem,j,now)
  console.log(stem,row.mark.label,row.mark.id,row.mark.count)
  draw(stem+'-new',{...base,group:j,yaw:a,pitch:b,zoom:1.06},676,459,'new',j)
  for(const {name,id}of show){
   const faceAngle=({'毳衣':3.34,'蓑笠':2.605,'迎客':.778,'对坐':-.884,'看火':-.677})[label]
   const [u,v]=faceAngle!=null?[faceAngle+.371,.182]:
    name==='匾额题字'?[-.181,.089]:[.665,.51]
   draw(stem+'-'+id,{...base,alone:true,focus:id,yaw:u,pitch:v,zoom:1.137},283,217,'sample')
  }
 }
 assert.equal(done,heading.n)
}
assert.equal(sum,8411)
assert.equal(guide.reduce((n,k)=>n+k.steps.length,0),52)
write(join(dest,'layers.json'),JSON.stringify(guide,null,1))
console.log('Inventoried',sum)
