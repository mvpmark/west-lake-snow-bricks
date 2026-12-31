import {icon} from './pages.js'
import {lacquers} from './kits.js'

function print(b){
 const {name,steps,quote,key}=b.kit,v=b.view
 // Keep the framing of the physical turntable, including zoom and any
 // off-axis composition the player has chosen. No DOM or HUD is captured.
 const page=document.createElement('canvas'),aspect=b.canvas.clientWidth/b.canvas.clientHeight
 const side=aspect>=1.33
 const scale=Math.sqrt(2690000/aspect)
 const h=Math.round(scale),w=Math.round(aspect*h)
 const gap=Math.round(Math.min(w,h)*.067)
 const width=page.width=w+2*gap,height=page.height=h+gap*5.16
 const ctx=page.getContext('2d'),r=Math.max(width,height)*.72,lit=b.night.on,light=b.light&&!lit
 const bg=ctx.createRadialGradient(width*.54,height*.459,0,width*.54,height*.459,r)
 if(lit){bg.addColorStop(0,'#25475c');bg.addColorStop(.52,'#0b2334');bg.addColorStop(1,'#030b18')}
 else if(light){bg.addColorStop(0,'#f9f6ea');bg.addColorStop(1,'#ccd7d8')}
 else{bg.addColorStop(0,'#375867');bg.addColorStop(.55,'#183341');bg.addColorStop(1,'#091722')}
 ctx.fillStyle=bg;ctx.fillRect(0,0,width,height)
 const ink=light?'#183642':'#fff5de',edge=light?'#926b37':'#dfbc80'
 ctx.strokeStyle=edge;ctx.lineWidth=1.54;ctx.globalAlpha=.669
 ctx.strokeRect(.39*gap,.39*gap,width-.78*gap,height-.78*gap)
 ctx.beginPath()
 ctx.moveTo(gap*1.125,height-2.131*gap);ctx.lineTo(width-1.125*gap,height-2.131*gap)
 ctx.stroke();ctx.globalAlpha=1
 ctx.drawImage(b.studio.draw(v,w,h),gap,2.616*gap)
 if(lit){ctx.save();ctx.translate(gap,2.616*gap);b.night.draw(ctx,w,h);ctx.restore()}
 function line(text,x,y,colour,em,align='left',font='Snow',weight=500){
  ctx.textAlign=align;ctx.font=weight+' '+em*gap+'px '+font+',serif'
  ctx.fillStyle=colour
  ctx.fillText(text,x*gap,y*gap,width-2.4*gap)
 }
 const piece=b.studio.parts[v.focus-1]
 const no=String(b.index+1).padStart(2,'0')
 const pos=width/gap,foot=height/gap
 const book=b.mode==='fine'?b.fine.plan:null
 const info=book?'手放 '+book.added+'　补齐 '+(book.present-book.added)+'　共 '+book.total+' 件':(piece?'零件 '+String(piece.id).padStart(4,'0')+'　·　'+piece.label:
   (b.mode==='view'?'全 '+steps.length+' 层':b.built+' / '+steps.length+' 层')+'　·　'+b.studio.parts.length.toLocaleString('en-US')+' 件')
 line(name,1.05,2.127,ink,1.489,'left','Writing',400)
 line((lit?'提灯看雪':'积木西湖')+'　/　'+no,pos-1.075,1.399,edge,.475,'right',undefined,700)
 line(info,pos-1.075,2.078,ink,.432,'right')
 const hull=key==='boat'?'　·　'+lacquers[b.choice][0]:''
 const bottom=piece?steps[piece.layer][0]+hull:quote
 line(bottom,1.12,foot-1.112,ink,bottom.length>18&&!side?.39:.474)
 line('湖心亭看雪'+(!piece?hull:''),pos-1.107,foot-1.121,edge,.458,'right')
 ctx.fillStyle='#b04230'
 const start=name.length*1.489+1.224
 ctx.fillRect(start*gap,.936*gap,.632*gap,1.221*gap)
 line('张',start+.316,1.477,'#fff3d6',.531,'center','Writing')
 line('岱',start+.316,2.003,'#fff3d6',.531,'center','Writing')
 return page
}
export async function postcard(bench){
 const dialog=bench.card
 if(dialog.open||!bench.ready)return
 dialog.innerHTML='<div><p>正在冲印</p><button aria-label="收起明信片">'+icon('close')+'</button></div>'
 const close=dialog.querySelector('button')
 close.onclick=()=>dialog.close()
 dialog.showModal()
 let url
 const token=dialog.firstElementChild
 dialog.onclose=()=>{
  if(url)URL.revokeObjectURL(url)
  dialog.replaceChildren()
  if(bench.ready)bench.invalidate()
 }
 try{
  await document.fonts.ready
  await new Promise(r=>requestAnimationFrame(r))
  if(!dialog.open||dialog.firstElementChild!==token)return
  const c=print(bench)
  const blob=await new Promise(r=>c.toBlob(r,'image/png'))
  if(!dialog.open||dialog.firstElementChild!==token)return
  const image=document.createElement('img')
  image.alt=bench.kit.name+' · 积木西湖明信片'
  image.src=url=URL.createObjectURL(blob)
  const a=document.createElement('a')
  a.textContent='保存明信片'
  a.href=url;a.download='湖心亭看雪 · '+bench.kit.name+'.png'
  dialog.firstElementChild.replaceChildren(image,close,a)
  close.focus()
 }catch{
  if(dialog.open&&token===dialog.firstElementChild)dialog.querySelector('p').textContent='冲印未完成，可以稍后再试。'
 }
}
