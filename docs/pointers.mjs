// PDF-space callouts. Each target in a plate is a visible pixel in the
// workshop ID buffer, never an estimated corner of a projected bounding box.
const W=419,H=262
const emphasis={
 龙骨:1,描金舷:63,安橹:296,毳衣:442,蓑笠:391,挑灯:309,
 斗拱:3890,下瓦:744,脊吻:3492,匾联:6179,
 迎客:249,对坐:286,看火:330,五瓣:26,花心:27,点蕊:28,风板:20
}
export function callout(studio,row,layer,w=1190,h=789){
 const ids=studio.hits
 const xScale=260/h,left=(W-w*xScale)/2,sy=y=>(y+.5)*xScale+1,sx=x=>(x+.5)*xScale+left
 const hits=new Map(layer.map(p=>[p.id,{id:p.id,count:0,part:p,sumX:0,sumY:0}]))
 const mask=new Uint8Array(W*H)
 for(let i=0;i<ids.length;i++){
  const id=ids[i]
  if(!id)continue
  const x=i%w,y=(i/w)|0
  mask[(sx(x)|0)+(sy(y)|0)*W]=1
  const p=hits.get(id)
  if(p){p.count++;p.sumX+=x;p.sumY+=y}
 }
 const pool=Array.from(hits.values()).filter(p=>p.count)
 pool.sort((a,b)=>b.count-a.count)
 if(!pool.length)throw Error('invisible '+row.stem)
 const preferred=emphasis[row.label]
 const prominent=pool.find(p=>p.id===preferred&&p.count>=12)
 const same=pool.find(p=>row.show.some(z=>z.id===p.id)&&p.count>=Math.min(318,pool[0].count*.18))
 const chosen=prominent||same||pool[0]
 const {id,count,part}=chosen,cx=chosen.sumX/count,cy=chosen.sumY/count
 let x0,y0,d=Infinity
 for(let i=0;i<ids.length;i++){
  if(ids[i]!==id)continue
  const x=i%w,y=(i/w)|0
  let dist=Math.hypot(x-cx,y-cy)
  for(const r of [1,2,3,4,6]){
   const t=r*w
   if(ids[i+r]!==id||ids[i-r]!==id||ids[i+t]!==id||ids[i-t]!==id)dist+=1.5+6/r
  }
  if(dist<d){d=dist;x0=sx(x);y0=sy(y)}
 }
 let score=Infinity,result=null
 const dense=(x,y)=>mask[(x|0)+(y|0)*W]
 // Allow clean lateral routing on wide assemblies and vertical routing
 // when the part is a tiny pin right in the centre of the assembly.
 for(let endY=19;endY<=243;endY+=5)for(let endX=37;endX<=382;endX+=5){
  if(endY<33&&(endX<68||endX>292)||endY>234&&(endX<52||endX>292))continue
  const sign=endX>x0?1:-1
  const mid=endX-sign*35,dx=mid-x0,dy=endY-y0
  if(dx*sign<-3)continue
  const length=Math.hypot(dx,dy)
  if(length<23)continue
  let cost=length+.28*Math.abs(Math.abs(dx)-Math.abs(dy))+.24*Math.abs(dx)
  if(cost>=score)continue
  for(let j=-11;j<=11&&cost<score;j+=2)for(let k=-28;k<=28;k+=2)if(dense(endX+k,endY+j))cost+=18
  for(let j=6;j<length&&cost<score;j+=1.25)if(dense(x0+j*dx/length,y0+j*dy/length))cost+=.919
  if(cost<score){score=cost;result={x:x0,y:y0,m:mid,u:endX,v:endY,id,count,label:part.label}}
 }
 if(!result)throw Error('no target '+row.stem)
 return result
}
