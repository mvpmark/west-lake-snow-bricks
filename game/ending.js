import { Dial } from './mechanism.js'
import { Possibility, template } from './possibility.js'
import { icon } from './pages.js'
import { labels, effectText, opText, imagine, resting } from './heart.js'
import { tokens, sights, route, clip, lerp, mix, smooth, ease, TAU } from './passage.js'
import { Coda } from './coda.js'
import { beat } from './zenith.js'

const $=id=>document.getElementById(id)
const written=[
 ['open','照见',.293,.329,'眼前有什么，可以重新看。'],
 ['attend','应缘',.699,.346,'火微就拢火，客来就举盏。事未了，仍可专注。'],
 ['tied','系于相',.757,.788,'另一声已到，手里的旧事却遮住了它。有松手的路。'],
 ['blank','守白',.228,.768,'有事可应时，把一片白守到底，白也可能成为所住。']
]
const links=[
 ['open','attend',.364,.064,.572,.059,'应',.49],
 ['attend','open',.591,.499,.419,.51,'放手',.47],
 ['attend','attend',.941,-.099,1.006,.486,'仍需',.494],
 ['attend','tied',.903,.446,.969,.676,'景已变',.511],
 ['tied','open',.536,.767,.445,.657,'松开',.36],
 ['open','blank',.074,.37,.044,.644,'合眼',.484],
 ['blank','open',.371,.654,.38,.545,'睁眼',.497],
 ['tied','tied',.948,.801,.897,1.098,'',.5],
 ['open','open',-.017,.367,.181,-.122,'',.5],
 ['blank','blank',.052,.663,.051,1.133,'',.5],
 ['tied','attend',.606,.547,.672,.513,'',.5],
 ['attend','blank',.388,.239,.618,.921,'',.5],
 ['tied','blank',.664,1.045,.339,.903,'',.5]
]
const activeKey=(a,b)=>a+'-'+b
const keyOf=e=>activeKey(e.from.mode,e.to.mode)
const xy=(box,x,y)=>[box[0]+x*box[2],box[1]+y*box[3]]
const bez=(points,t)=>{
 const [a,b,c,d]=points,n=1-t
 return [0,1].map(i=>n*n*n*a[i]+3*n*n*t*b[i]+3*n*t*t*c[i]+t*t*t*d[i])
}
const momentNames={
 handle:'移炉',shiver:'舟子',fingers:'手冷',winter:'雪夜',coals:'拢火',line:'一痕',point:'一点',seed:'一芥',people:'两三粒',walk:'踏雪',invite:'入席',
 cup1:'一大白',cup2:'二大白',cup3:'三大白',name:'问姓',return:'下船',near:'暖己',both:'共暖',far:'递火',verse:'柱联',scrape:'足迹',echo:'檐铃'
}
const change={handle:'shiver',coals:'paddle',line:'wind',point:'wind',seed:'wind',people:'wind',walk:'voices',invite:'wine',cup1:'pour',cup2:'pour',cup3:'ask',name:'home',return:'wake',near:'shiver',both:'shiver',far:'fingers',verse:'step',scrape:'step',echo:'step'}
const storyOf=e=>e.from.hand||e.to.hand||e.input.call
const captions={
 handle:'握着铜炉，寻一处安放。',coals:'把手拢在炉边，护住一点火。',line:'等雾开到能看清堤的轮廓。',point:'认出远处的亭灯。',seed:'再远一点，自己也只是一芥。',people:'回过身，才见舟子也在雪里。',
 walk:'走在未走完的路上。',invite:'回应两位客人的招呼。',cup1:'接过第一盏，回敬那一声欢喜。',cup2:'借客人的眼，见雪中来客。',cup3:'退开来看，席上又多了一人。',name:'将别，才想起问姓名。',return:'有人在等，一起归舟。',near:'护住自己这双手。',both:'把暖意留在两双手之间。',far:'把铜炉移向握橹的手。',scrape:'数一数雪里浅浅的鞋印。',verse:'抬头看联，山水也成了眼睛。',echo:'停步听一声铃。'
}
function sideBySide(e){
 const hand=storyOf(e)
 switch(e.input.op){
  case 'hold':{
   const next=!e.input.call||e.input.call===hand?change[hand]||'wind':hand
   return [imagine(e,{call:next}),'仍然按住，换一件眼前事']
  }
  case 'take':return [imagine(e,{op:'hush'}),'同一刻，若只守着白雪']
  case 'release':return [imagine(e,{op:'hold'}),'同一刻，若仍然按住']
  case 'hush':return e.input.call?[imagine(e,{call:''}),'若眼下无事待应']:[imagine(e,{call:'shiver'}),'若此刻舟子还冷']
  default:return [imagine(e,{op:'hush'}),'若仍合眼']
 }
}
function sentence(e){
 const a=storyOf(e),call=e.input.call
 const after=tokens[call]||'四下无事'
 switch(e.effect){
  case 'do':return captions[a]||'事还在，继续用心。'
  case 'stay':return '此刻没有别的请求。留在这里，也可以是自在的。'
  case 'carry':return a==='coals'?'松了手，炭火依旧明亮。':a==='walk'?'脚步停下，路没有白走。':a.startsWith('cup')?'放下空碗，相遇已经发生。': ['near','both','far','handle'].includes(a)?'松开把手，暖意仍在。':'手上已经空了，这一步还留在湖里。'
  case 'rest':return e.input.op==='hush'&&!e.input.call?'合眼听一会儿雪。眼下没有别的事待应。':e.scene==='path'?'脚步歇了，雪地里还留着来时的印子。':'暂歇不妨。需要时，仍可以重新伸手。'
  case 'veil':return '「'+after+'」还在，合眼让它暂时从眼前消失。'
  case 'notice':return '眼一睁，刚才的人与事还在。'
  case 'screen':return '「'+after+'」，旧动作却让新信号模糊了。'
  default:return '看见了，正要回应。'
 }
}
function frame(e){
 return '<div class="math"><span>'+labels[e.from.mode]+'</span>'+icon('right')+'<span>'+labels[e.to.mode]+'</span></div>'+
  '<div class="explain">'+(tokens[e.input.call]||'四下无事')+'　·　'+opText[e.input.op]+'</div><p>'+sentence(e)+'</p>'
}
export class Ending{
 constructor(host){
  this.host=host
  this.pane=$('end')
  this.canvas=$('stars')
  this.ctx=this.canvas.getContext('2d')
  this.pulse=0
  this.choice=-1
  this.coda=new Coda(this)
  this.coda.attach()
  this.pane.addEventListener('click',e=>{
   const b=e.target.closest('[data-note]')
   if(!b)return
   const a=b.dataset.note
   if(a==='run'){
    if(this.playing){this.pauseHistory();return}
    if(this.choice===this.history.length-1)this.choice=0
    this.study(false,true);return
   }
   this.playing=false
   if(a==='trial')this.experiment()
   if(a==='dial'&&this.mode==='trial'&&this.trial){
    this.dial??=new Dial(this)
    this.dial.show(this.trial)
    return
   }
   if(a.startsWith('try.'))this.experiment(a.slice(4))
   if(a==='letter'){this.host.reader.show('letter');return}
   if(a==='read'){this.host.reader.show('meaning');return}
   if(a==='back'){this.view('intro');return}
   if(a==='review'){this.review();return}
   if(a==='share'){this.host.g.to('share');return}
   if(a==='tour'){this.host.tourBegin();return}
   if(a==='again'){this.host.newRun();return}
   if(a==='before'||a==='after'){
    this.choice=(this.choice+(a==='after'?1:-1)+this.history.length)%this.history.length
    this.study(false)
   }
   if(a==='switch')this.study(!this.swapped)
   if(a==='actual')this.study(false)
   if(a==='nextTime')this.study(true)
   if(a.startsWith('node.')){
    const id=a.slice(5)
    this.node(id)
   }
  })
  const select=e=>{if(e.target.id==='history')this.pauseHistory()}
  this.pane.addEventListener('focusin',select)
  this.pane.addEventListener('pointerdown',select)
  this.pane.addEventListener('change',e=>{
   if(e.target.id==='history'){this.choice=+e.target.value;this.study(false)}
  })
 }
 get history(){return this.host.g.w.events}
 reset(continueShot=false){
  this.coda.reset(continueShot)
  this.pane.hidden=true
  this.pane.innerHTML=''
  this.active=null;this.mode='';this.swapped=false;this.playing=false
  this.focus=null;this.pulse=0
  this.lastEdge=null;this.trial=null;this.clicked=0
  this.canvas.style.display='none'
  this.ctx.clearRect(0,0,this.canvas.width,this.canvas.height)
 }
 link(title,id,key,cls='simple'){
  return '<button class="'+cls+'" data-note="'+id+'">'+title+(key?icon(key):'')+'</button>'
 }
 enter(measure=false){
  if(!measure)this.coda.releasePlates()
  this.pane.inert=measure
  this.pane.hidden=false
  this.canvas.style.display='block'
  this.pane.innerHTML=`
  <button id="letter" class="simple" data-note="letter">${icon('book')}留一笺</button>
  <div id="grapharea">
   <div class="model-title"><i></i>一念的状态机<i></i></div>
   ${written.map(([mode,name,x,y])=>'<button class="star" aria-label="查看'+name+'" data-note="node.'+mode+'" style="--gx:'+x*100+'%;--gy:'+y*100+'%">'+name+'</button>').join('')}
   ${this.coda.keys()}
   <div class="graph-legend"><span></span>这一程<i></i>另一种可能</div>
  </div>
  <div class="reflection"></div>`
  this.view('intro')
  this.resize()
 }
 resize(){
  if(!this.pane.hidden&&$('grapharea')){
   const b=$('grapharea').getBoundingClientRect()
   this.box=[b.x,b.y,b.width,b.height]
   this.radius=Number.parseFloat(getComputedStyle(this.pane.querySelector('.star')).width)/2
   if(this.mode==='intro')this.coda.reflow()
  }
 }
 setText(html){
  const card=this.pane.querySelector('.reflection')
  const focus=card.contains(document.activeElement)&&document.activeElement.matches(':focus-visible')?document.activeElement:null
  const key=focus?.dataset?.note
  const where=card.scrollTop
  card.innerHTML=html
  if(key)card.querySelector('[data-note="'+key+'"]')?.focus({preventScroll:true})
  else if(focus?.id==='history')$('history')?.focus({preventScroll:true})
  card.scrollTop=this.playing?where:0
  if(this.mode!=='intro')this.coda.stop()
  const changed=this.pane.dataset.place!==this.mode
  this.pane.dataset.place=this.mode
  if(changed||this.mode==='intro')this.resize()
  for(const state of this.pane.querySelectorAll('.star'))state.classList.toggle('selected',state.dataset.note==='node.'+this.focus)
 }
 view(mode){
  if(mode!=='intro')return
  this.active=null;this.focus=null;this.mode=mode;this.choice=-1
  this.setText(this.coda.card())
 }
 review(){
  this.choice=this.history.findIndex(e=>e.effect==='do'&&e.from.hand==='coals')
  if(this.choice<0)this.choice=this.history.findIndex(e=>e.effect==='do')
  this.study(false)
 }
 pauseHistory(){
  if(!this.playing)return
  this.playing=false
  const button=this.pane.querySelector('[data-note=run]')
  if(button)button.innerHTML='循迹回放'+icon('next')
 }
 playStep(clock){
  if(!this.playing||this.mode!=='study'||clock<this.nextStep)return
  if(this.choice>=this.history.length-1){this.pauseHistory();return}
  this.choice++
  this.study(false,true)
 }
 study(swapped,playing=false){
  this.playing=playing
  this.choice=clip(this.choice,0,this.history.length-1)
  const e=this.history[this.choice], [alt,question]=sideBySide(e)
  this.active=swapped?alt:e;this.swapped=swapped
  this.focus=this.active.to.mode
  this.pulse=this.host.g.w.clock
  this.mode='study'
  this.nextStep=this.pulse+(e.effect==='stay'?1.67:2.42)
  const stamp=d=>String(Math.floor(d/60)).padStart(2,'0')+'′'+String(Math.floor(d)%60).padStart(2,'0')+'″'
  const op=this.history.map((ev,i)=>{
   let title=momentNames[storyOf(ev)]||'湖上'
   return '<option value="'+i+'"'+(i===this.choice?' selected':'')+'>'+stamp(ev.at)+'　'+title+' · '+opText[ev.input.op]+'</option>'
  }).join('')
  this.setText(`
   <div class="journal-top">${this.link('回全图','back','back')}${this.link(playing?'暂停':'循迹回放','run',playing?'pause':'next')}${this.link('读经','read','book')}</div>
   <div class="scrub">${this.link('','before','back','orb')}<select id="history" aria-label="选择你走过的一刻">${op}</select>${this.link('','after','right','orb')}</div>
   <div class="compare"><button data-note="actual" class="${!swapped?'chosen':''}">刚才</button><button data-note="nextTime" class="${swapped?'chosen':''}">假如</button><button data-note="trial">试拼</button></div>
   <p class="prompt">${swapped?question:'当时的你　·　'+(momentNames[storyOf(e)]||'湖上')}</p>
   ${frame(this.active)}
   <div class="study-actions">${this.link(swapped?'看回刚才':'改一个条件','switch','cycle','primary')}${this.link('再会舟子','share','right')}</div>`)
  this.pane.querySelector('[data-note="before"]').setAttribute('aria-label','上一刻')
  this.pane.querySelector('[data-note="after"]').setAttribute('aria-label','下一刻')
 }
 experiment(op=''){
  if(this.choice<0)this.choice=Math.max(0,this.history.findIndex(e=>e.effect==='do'&&e.from.hand==='coals'))
  if(!this.trial||!op)this.trial=new Possibility(this.history[this.choice])
  const test=this.trial
  if(op==='keep')test.commit()
  else if(op==='back')test.back()
  else if(op==='clear')test.clear()
  else if(op&&op!=='resume')test.change(op)
  this.active=test.edge
  this.swapped=true;this.playing=false
  this.mode='trial';this.focus=this.active.to.mode;this.pulse=this.host.g.w.clock
  this.setText(template(test,icon,(...args)=>this.link(...args)))
  if(op&&op!=='resume')this.host.music.snap(op==='keep')
 }
 node(id){
  const entry=written.find(n=>n[0]===id)
  if(!entry)return
  if(this.focus===id&&this.mode==='node'){this.view('intro');return}
  this.mode='node';this.focus=id;this.playing=false
  let which=this.history.findIndex(e=>e.to.mode===id&&e.from.mode!==id)
  if(id==='attend')which=this.history.findIndex(e=>e.effect==='do')
  const seen=which!==-1
  const sample=id==='tied'?this.history.findIndex(e=>e.effect==='do'):this.history.findIndex(e=>e.input.op==='take')
  const event=seen?this.history[which]:sideBySide(this.history[Math.max(0,sample)])[0]
  this.active=event
  this.pulse=this.host.g.w.clock
  this.setText(`<div class="journal-top">${this.link('回全图','back','back')}${this.link('读经','read','book')}</div>
   <h3 class="subhead">${entry[1]}</h3><p>${entry[4]}</p>
   <div class="explain divider">${seen?'这一程，你曾经过':'这一程没走过的一条路'}</div>
   ${frame(event)}
   <div class="study-actions">${this.link(seen?'看当时':'试这一念','review','right','primary')}${this.link('再会舟子','share','right')}</div>`)
  this.pane.querySelector('[data-note="review"]').onclick=ev=>{ev.stopPropagation();this.choice=seen?which:sample;this.study(!seen)}
 }

 glint(p,r,a=1,c='255,215,143'){
  const ctx=this.ctx
  const gradient=ctx.createRadialGradient(p[0],p[1],0,p[0],p[1],r)
  gradient.addColorStop(0,'rgba('+c+','+a+')')
  gradient.addColorStop(.16,'rgba('+c+','+a*.49+')')
  gradient.addColorStop(.55,'rgba('+c+','+a*.128+')')
  gradient.addColorStop(1,'rgba('+c+',0)')
  ctx.fillStyle=gradient;ctx.fillRect(p[0]-r,p[1]-r,2*r,2*r)
 }
 circle(p,r,colour){
  const c=this.ctx
  c.beginPath();c.arc(p[0],p[1],r,0,TAU)
  c.fillStyle=colour;c.fill()
 }
 word(xy,t,size,opacity,hand=false,c='#ffe2a8'){
  const ctx=this.ctx
  ctx.save()
  ctx.textBaseline='middle';ctx.textAlign='center'
  ctx.globalAlpha*=clip(opacity);ctx.font='500 '+size+'px '+(hand?'Writing':'Snow')+',serif'
  ctx.shadowColor='#041420';ctx.shadowBlur=7;ctx.fillStyle=c
  ctx.fillText(t,xy[0],xy[1])
  ctx.restore()
 }
 plot(box){
  const centers=Object.fromEntries(written.map(([mode,_,x,y])=>[mode,xy(box,x,y)]))
  const curves=links.map(([start,end,b,c,d,e,label,v])=>({
   id:activeKey(start,end),pts:[centers[start],xy(box,b,c),xy(box,d,e),centers[end]],label,v,start,end
  }))
  return {centers,curves}
 }
 network(box,r,t,reveal=false,mini=false){
  const c=this.ctx
  const {curves,centers}=this.plot(box)
  const actual=new Set(this.history.map(keyOf))
  const visited=new Set(['open'])
  for(const e of this.history)visited.add(e.to.mode)
  const frac=t=>t-Math.floor(t)
  let ac=this.active?keyOf(this.active):''
  let pulse=clip((t-this.pulse)/1.35)
  const freeze=this.host.prefs.reduced
  if(mini){
   const e=this.history.at(-1)
   ac=e?keyOf(e):'';pulse=e?clip((t-e.at)/1.2):1
  }
  for(const [i,edge] of curves.entries()){
   const {id,pts,label}=edge
   const real=actual.has(id),lit=ac===id
   if(!real&&i>=7&&!lit)continue
   const ratio=reveal?ease(t,10.48+i*.243,12.887+i*.211):1
   if(ratio<.002)continue
   const line=lit?(this.swapped&&['study','trial'].includes(this.mode)&&!mini?'#adebff':'#ffedb6'):real?'#dcb46c':'#b3d4de'
   c.save()
   if(ac&&!mini&&!lit)c.globalAlpha*=.596
   c.save()
   c.lineWidth=lit?1.86:real?1.13:.87
   if(!real&&!lit)c.setLineDash(mini?[2.6,3]:[3,5])
   c.strokeStyle=line;c.globalAlpha*=lit?1:real?.744:.518
   c.beginPath();c.moveTo(...pts[0])
   if(ratio>=.999)c.bezierCurveTo(...pts[1],...pts[2],...pts[3])
   else for(let j=1;j<=Math.ceil(ratio*50);j++)c.lineTo(...bez(pts,j/50))
   c.stroke()
   if(lit||real){
    c.lineWidth=lit?7:4;c.globalAlpha*=.082;c.stroke()
   }
   c.restore()
   if(!mini&&(real||lit)){
    // Shared studs on a path are brighter if this trip went along it.
    const count=Math.max(8,Math.round(Math.hypot(pts[0][0]-pts[1][0],pts[0][1]-pts[1][1])/17+
     Math.hypot(pts[3][0]-pts[2][0],pts[3][1]-pts[2][1])/17))
    c.save()
    for(let j=1;j<count*ratio;j++){
     const q=bez(pts,j/count)
     this.circle([q[0],q[1]+1.38],lit?3.05:1.857,'#020e17')
     this.circle(q,lit?2.86:1.739,lit?line:'#bd8d53')
     this.circle([q[0]-.275,q[1]-.671],lit?1.161:.749,lit?'#fffef4':'#ffdd97')
    }
    c.restore()
   }
   if(ratio<.994){c.restore();continue}
   // Place an arrow at the point where a transition enters the receiver.
   let end=1
   while(end>.52){
    const p=bez(pts,end)
    if(Math.hypot(p[0]-pts[3][0],p[1]-pts[3][1])>r+5)break
    end-=.0195
   }
   const tip=bez(pts,end),tail=bez(pts,end-.039)
   c.save();c.translate(...tip);c.rotate(Math.atan2(tip[1]-tail[1],tip[0]-tail[0]))
   c.fillStyle=line;c.globalAlpha*=lit?1:real?.876:.56
   const a=mini?3.47:7.21
   c.beginPath();c.moveTo(0,0);c.lineTo(-a,-a*.438);c.lineTo(-a*.71,0);c.lineTo(-a,a*.438);c.fill()
   c.restore()
   if(label&&!mini&&(!reveal||t>15.62)){
    const pt=bez(pts,edge.v)
    const off=[[0,-13],[0,14],[7,-13],[10,-10],[2,14],[-9,-11],[11,11]][i]
    const space=box[2]<440?.78:1
    this.word([pt[0]+off[0]*space,pt[1]+off[1]*space],label,
     clip(r*.334,11.5,16),lit?1:real?.89:.683,false,line)
   }
   if((lit||(!ac&&real))&&!freeze){
    const position=lit&&pulse<1?pulse:frac(t*(.148+i*.015)+i*.698)
    const q=bez(pts,position)
    c.save();c.globalCompositeOperation='lighter'
    this.glint(q,(lit?19:9)*(mini?.573:1),lit?.97:.846)
    this.circle(q,lit?2.1:1.4,'#ffdb93')
    c.restore()
   }
   c.restore()
  }
  for(let i=0;i<4;i++){
   const [mode,label]=written[i],p=centers[mode]
   const lit=mini?mode===this.host.g.w.mind.mode:this.focus===mode
   const gold=visited.has(mode)
   const rgb=gold||lit?'249,207,126':'161,205,222'
   const angle=freeze?i*.41:t*.061+i*.378
   const rank=Math.max(0,this.host.g.w.order.indexOf(i))
   const fade=reveal?ease(t,10.826+rank*.372,12+rank*.397):1
   c.save()
   c.globalAlpha*=fade
   this.glint(p,r*2.682,lit?.431:gold?.191:.082,rgb)
   const stamps=$('enamel')
   if(stamps?.naturalWidth){
    c.save();c.translate(...p)
    if(reveal&&fade<1&&!freeze){
     c.rotate(.319*(1-fade)*(i%2?1:-1))
     c.translate(0,-r*2.34*(1-fade)**2)
     const f=.591+.409*fade+.114*Math.sin(fade*Math.PI)
     c.scale(f,f)
    }
    const side=r*(mini?2.243:2.406),crop=stamps.naturalWidth*.5
    c.shadowBlur=lit?21:8;c.shadowColor=lit?'rgba('+rgb+',.72)':'#000c18'
    c.shadowOffsetY=lit?1:3
    c.drawImage(stamps,i%2*crop,Math.floor(i/2)*crop,crop,crop,-side*.5,-side*.5,side,side)
    c.shadowBlur=0;c.shadowColor='transparent'
    this.circle([0,-r*.035],r*.712,lit?'#07141b30':gold?'#03161d5c':'#041c2a87')
    if(lit||gold&&!mini){
     c.beginPath();c.arc(0,-r*.03,r*.759,angle,angle+TAU*(lit?.786:.293))
     c.lineWidth=lit?1.985:1.173;c.strokeStyle=lit?'#fff2c9':'#edcf87';c.stroke()
     this.circle([.759*r*Math.cos(angle),-.03*r+.759*r*Math.sin(angle)],mini?1.31:2.31,lit?'#fff9eb':'#f9cd79')
    }
    if(lit&&!mini&&!freeze&&pulse<1){
     c.lineWidth=1.437;c.strokeStyle='rgba('+rgb+','+(1-pulse)+')'
     const d=r*(1.027+.256*pulse)
     c.beginPath()
     if(c.roundRect)c.roundRect(-d,-d,2*d,2*d,r*.165)
     else c.rect(-d,-d,2*d,2*d)
     c.stroke()
    }
    c.restore()
    if(reveal&&fade>.944&&!(this.clicked&(1<<i))){
     this.clicked|=1<<i
     if(!freeze&&t<14.62)this.host.music.snap(false)
    }
   }else{
   this.circle(p,r,'rgba(10,28,39,.931)')
   for(const [rad,lw,alpha,lo,hi] of [[r,1.07,lit?.99:.75,0,TAU],[r*.899,.7,.348,.113,6.04],[r*1.119,.98,.285,2.353,4.495],[r*1.189,.681,.33,-.592,.95]]){
    c.beginPath();c.arc(p[0],p[1],rad,angle+lo,angle+hi)
    c.lineWidth=lw;c.strokeStyle='rgba('+rgb+','+alpha+')';c.stroke()
   }
   this.circle([p[0]+r*Math.cos(angle),p[1]+r*Math.sin(angle)],mini?1.34:2.54,'rgb('+rgb+')')
   }
   if(mini)this.word(p,label,clip(r*(i===2?.499:.561),9.5,15.2),1,true,gold?'#ffe3aa':'#b4ced6')
   c.restore()
  }
 }
 // The heat already received stays visible after the stove has moved away.
 // A few cinders follow the actual stove. Cold breath starts at the face pivots.
 afterglow(W,H){
  const {lake,g,prefs}=this.host,boat=lake.lastView.boat
  const c=this.ctx,w=g.w,t=w.clock,sz=Math.min(W,H)
  const at=p=>{
   const [x,y,visible]=lake.locate(boat.place(p))
   return visible&&x>-.1&&x<1.1&&y>-.1&&y<1.1?[x*W,y*H]:null
  }
  const a=at([-.173+.063*w.stove,-.444-1.06*w.stove,.572])
  c.save()
  c.globalCompositeOperation='lighter'
  if(a){
   this.glint(a,sz*.096,.26,'252,117,37')
   if(!prefs.reduced){
    for(let j=0;j<18;j++){
     const z=(j*.173+t*(.421+.011*j))%1
     const x=a[0]+sz*(.017*Math.sin(j*51.347+z*6.25)-.033*z*z)
     const y=a[1]-sz*(z*(.079+.055*Math.sin(j*13.45)+.057*(g.g.direct?1:0)))
     const alpha=Math.max(0,.932-z)*(.721+.233*Math.sin(j+z*17.35))
     this.circle([x,y],clip(sz*.00169,.7,1.82)*(1-z*.725),'rgba(255,176,71,'+alpha+')')
    }
   }
  }
  for(let i=0;i<2;i++){
   const temp=w.temperature[i]
   const p=at(i?[.02,-1.567,1.422-.37*ease(w.stove,.275,.85)]:[-.124,-.263,.856+.133*(1-w.stove)])
   if(p)this.glint(p,sz*(.053+.043*temp),.189*temp,'255,146,53')
   if(!prefs.reduced){
    const mouth=at(i?[-.193,-1.983,1.867]:[-.178,.126,1.206])
    if(!mouth)continue
    const activity=1-ease(temp,.34,1)*.81
    const cycle=((t*.278+i*.636)%1)*2.219
    for(let k=0;k<14;k++){
     const q=cycle-k*.031
     if(q<0||q>=1)continue
     const x=mouth[0]+sz*((i?-1:1)*.063*q+Math.sin(k*19.1+q*3.473)*.017*q)
     const y=mouth[1]+sz*(-.073*q*q+Math.cos(k*.714+q*6.1)*.021*q)
     this.glint([x,y],sz*(.012+.079*q),Math.sin(Math.PI*q)*.068*activity,'206,231,243')
    }
   }
  }
  c.restore()
 }
 draw(W,H){
  const g=this.host.g,s=g.stage
  if(!['unveil','mirror','share'].includes(s)){
   if(this.canvas.style.display!=='none')this.canvas.style.display='none'
   return
  }
  const c=this.ctx
  this.canvas.style.display='block'
  if(s==='mirror'&&this.mode==='intro'&&!this.coda.repaint(g.w.clock))return
  c.clearRect(0,0,W,H)
  if(s==='unveil'){
   this.coda.draw(W,H,beat(g.w.t),this.host.prefs.reduced)
  }else if(s==='mirror'){
   if(this.mode==='intro'){this.coda.mirror(W,H,g.w.clock);return}
   this.playStep(g.w.clock)
   c.fillStyle='rgba(4,14,28,.335)';c.fillRect(0,0,W,H)
   if(this.box)this.network(this.box,this.radius,g.w.clock)
  }else{
   if(!g.w.quiet)this.afterglow(W,H)
   if(this.host.hidden||g.w.quiet)return
   const mobile=W/H<1.01
   const width=clip(W*.214,174,314),height=Math.min(width*.494,H*.225)
   const box=[(W-width)/2,mobile?H*.116:H*.043,width,height]
   const r=clip(Math.min(height*.181,width*.091),14,23.5)
   this.network(box,r,g.w.clock,false,true)
  }
 }
}
