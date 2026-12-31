// The interactive map and the Blender table use this same set of primitives.
// Coordinates are in tabletop pitches. +X east, +Y north, +Z away from the tray.
// [centre x,y,bottom,width,depth,height,cos,sin,sRGB,finish,round,group]
export const stride=12
export const styles=['瓷','漪','金','灯','漆','林']
export const classes=['湖','岸','草木','漆匣']
const GOLD=0xe4ac53,BRASS=0x975a2c,COLD=0x305365,INK=0x18334a,RED=0xb43322,
      WHITE=0xf5f4e9,ICE=0xd7e7ed,YELLOW=0xffb04b,JADE=0x3a787c,TEAL=0x205358
const halfPi=Math.PI/2
const clamp=u=>Math.min(1,Math.max(0,u))
function mix(a,b,t){
 const k=clamp(t)
 let out=0
 for(let i=0;i<=16;i+=8)out|=Math.round(((a>>i)&255)*(1-k)+((b>>i)&255)*k)<<i
 return out
}
function grain(i,j,n=0){
 let v=Math.imul(i+8911,41911)+Math.imul(j+39,746773)+n*856819
 v=Math.imul(v^v>>>16,0x45d9f3b)
 v=Math.imul(v^v>>>16,0x45d9f3b)
 return ((v^v>>>16)>>>0)/4294967296
}
export function world(site,e,n){
 return [(e-site.centre[0])/site.pitch,(n-site.centre[1])/site.pitch]
}
export function visitors(site){
 const angle=site.points[0].angle,a=Math.cos(angle),b=Math.sin(angle)
 // The boat starts at (412, -586) in the pavilion frame. Rotate into EN.
 return [...site.points,{x:412*a+586*b,y:412*b-586*a,kind:'舟',name:'一芥舟',angle:angle+.769557699+halfPi}].map(mark=>{
  const [u,v]=world(site,mark.x,mark.y)
  return {...mark,u,v,i:Math.floor(u+site.size/2),j:Math.floor(v+site.size/2)}
 })
}
export function assemble(site,data,gain=4,enamel=0x077677){
 const size=site.size,R=size/2,count=size*size
 if(data.length!==count*4||gain<1||gain>8||gain%1)throw new Error('地形数据不完整')
 const points=visitors(site)
 const height=new Float32Array(count)
 const dm=new Uint16Array(count)
 const kind=new Uint8Array(count)
 const tone=new Float32Array(count)
 const keep=new Uint8Array(count)
 const used=new Uint8Array(count)
 const blocks=[]
 let group=0
 const box=(x,y,z,w,d,h,rgb,finish=0,a=0)=>{
  blocks.push(x,y,z,w,d,h,Math.cos(a),Math.sin(a),rgb,finish,0,group)
 }
 const disc=(x,y,z,w,h,rgb,finish=0)=>blocks.push(x,y,z,w,w,h,1,0,rgb,finish,1,group)
 for(let p=0;p<count;p++){
  dm[p]=data[4*p]+256*data[4*p+1]
  kind[p]=data[4*p+2]
  tone[p]=data[4*p+3]/255
  // One plate is .4 pitch. Low islands sit on a single white bank.
  height[p]=kind[p]===0||kind[p]===6?0:.40*Math.max(1,Math.round(dm[p]*gain/(4*site.pitch)))
 }
 const protect=(x,y,r)=>{
  for(let i=Math.floor(x+R-r);i<=Math.ceil(x+R+r);i++)for(let j=Math.floor(y+R-r);j<=Math.ceil(y+R+r);j++){
   if(i>=0&&j>=0&&i<size&&j<size&&(x-i+R-.5)**2+(y-j+R-.5)**2<=r*r)keep[i+size*j]=1
  }
 }
 for(const p of points)protect(p.u,p.v,p.kind==='舟'?2.2:p.kind.endsWith('堤')?1.7:1.95)
 for(const en of site.stones)protect(...world(site,...en),.86)
 for(const path of site.rails)for(const en of path)protect(...world(site,...en),.79)
 // Black lacquer with a brass sight at every ten pitches, a red inlay on
 // the north edge and four turned feet. A dark floor fills the plate seams.
 group=19
 box(0,0,-3.02,size+4,size+4,1.7,0x0d2130,4)
 box(0,0,-1.32,size+3.88,size+3.88,.2,GOLD,2)
 box(0,0,-1.12,size+3.88,size+3.88,.84,0x143247,4)
 box(0,0,-.28,size+1,size+1,.075,0x244250,4)
 for(const s of [-1,1]){
  for(const f of [-1,1]){
   disc(s*(R-3),f*(R-3),-4.82,5,1.8,INK,4)
   disc(s*(R-3),f*(R-3),-4.64,5.027,.31,GOLD,2)
   disc(s*(R+1),f*(R+1),.065,1.35,.354,GOLD,2)
   disc(s*(R+1),f*(R+1),.419,.8,.099,INK,4)
   disc(s*(R+1),f*(R+1),.518,.35,.097,GOLD,2)
  }
  for(let j=0;j<=1;j++){
   const a=j*halfPi
   const ledge=(x,y,z,w,d,h,rgb,finish=2)=>box(j?y:x,j?x:y,z,w,d,h,rgb,finish,a)
   ledge(0,(R+1)*s,-.28,size+(j?-.10:3.8),1.9,.49,INK,4)
   ledge(0,(R+.23)*s,.21,size+.29,.109,.053,GOLD)
   ledge(0,(R+1.81)*s,.21,size+2,.142,.049,BRASS)
   for(let i=-15;i<=15;i++)ledge(i*5,(R+.922)*s,.21,i?.147:.42,i%2?.43:.96,.042,!i&&!j&&s===1?RED:GOLD)
  }
 }
 for(const s of [-1,1])box(.505*s,R+1,.269,.22,1.65,.19,RED,4,s*.67)
 // Use the smallest exposed number of courses on each column. Coplanar
 // water cells share larger plates. Studs remain independent of that tiling.
 for(let j=0;j<size;j++)for(let i=0;i<size;i++){
  const p=i+j*size
  if(used[p])continue
  const k=kind[p],z=height[p],t=tone[p],s=grain(i,j)
  const water=k===0||k===6
  const wantX=water?(s<.68?3:2):k===5||k===4?1:s<.475?2:1
  const wantY=water?(s<.23?1:2):k===5||k===4?1:s>.67?2:1
  const like=q=>kind[q]===k&&height[q]===z&&!used[q]&&Math.abs(tone[q]-t)<(water?.167:.137)
  let w=1,d=1
  while(w<wantX&&i+w<size&&like(p+w))w++
  if(wantY>1&&j+1<size){
   d=2
   for(let r=0;r<w;r++)if(!like(p+size+r))d=1
  }
  const u=i+w/2-R,v=j+d/2-R
  for(let r=0;r<w;r++)for(let f=0;f<d;f++)used[p+r+f*size]=1
  let c
  if(water){
   group=16
   c=mix(0x63bcc1,0x215d86,t*.91+.09*s)
   box(u,v,-.201,w-.019,d-.019,.201,c,1)
  }else{
   group=17
   const h=dm[p]*.1
   const edge=k===5||k===4||k===3
   const m=clamp((t-.39)*1.17+clamp(h/90)*.24)
   c=edge?mix(0xf0f4ed,0xc8d2b8,s*.61):mix(0xe0eaef,0x65999b,m)
   if(h>55)c=mix(c,WHITE,clamp((h-55)/121)*.9)
   if(k===2)c=mix(c,0xb4cbb9,.36)
   c=mix(c,WHITE,grain(i,j,7)*.158)
   let low=z
   if(!i||!j||i+w===size||j+d===size)low=0
   for(let a=0;a<w;a++)low=Math.min(low,height[p+a-size]||0,height[p+a+size*d]||0)
   for(let a=0;a<d;a++)low=Math.min(low,height[p+a*size-1]||0,height[p+a*size+w]||0)
   let top=z-.4
   while(top>.001){
    const b=top<=low+.01?-.201:Math.max(-.201,top-1.2)
    box(u,v,b,w-.023,d-.023,top-b-.005,mix(0x366478,0xbad1db,top/z*.91))
    top=b
   }
   box(u,v,Math.max(0,z-.4),w-.017,d-.017,.4,c)
   if(z<.41)box(u,v,-.201,w-.027,d-.027,.201,0x55868b)
  }
  for(let a=0;a<w;a++)for(let b=0;b<d;b++){
   const x=i+a,y=j+b,q=x+y*size
   if(keep[q])continue
   const noise=grain(x,y,19),X=x+.5-R,Y=y+.5-R
   group=water?16:17
   if(water){
    if(noise<.227&&((x+2*y)%3===0||t<.175))disc(X,Y,z,.578,.132,mix(c,0xb8eef0,.127),1)
    continue
   }
   if(k===5){
    disc(X,Y,z,.671,.195,s>.75?0xecbe6d:0xe6d9b0,s>.75?2:0)
    continue
   }
   const grove=clamp((tone[q]-.49)*2.74)*clamp(1.5-dm[q]/1370)
   if(noise<grove*.38&&k!==4){
    group=18
    const f=grain(x,y,37)
    const green=f>.65?TEAL:JADE
    disc(X,Y,z,.8,.48,green,5)
    disc(X,Y,z+.48,.624,.35,mix(green,ICE,.174),5)
    disc(X,Y,z+.83,.418,.201,f>.29?WHITE:green)
   }else if(grain(x,y,22)>.09)disc(X,Y,z,.58,.177,mix(c,WHITE,.129))
  }
 }
 // The little monuments are symbols at their measured centres. Deliberately
 // exaggerated widths keep the three lights, roof levels and bridges legible.
 function at(x,y){
  return height[Math.floor(x+R)+Math.floor(y+R)*size]
 }
 for(const [index,p] of points.entries()){
  group=index+1
  const {u,v,angle:a,kind:k}=p
  const c=Math.cos(a),s=Math.sin(a)
  let b=at(u,v)
  p.seat=b
  const start=blocks.length
  const bar=(x,y,z,w,d,h,color,m=0,angle=0)=>box(u+x*c-y*s,v+x*s+y*c,b+z,w,d,h,color,m,a+angle)
  const dot=(x,y,z,w,h,color,m=0)=>disc(u+x*c-y*s,v+x*s+y*c,b+z,w,h,color,m)
  const post=(z,w,h,color,m=0)=>dot(0,0,z,w,h,color,m)
  if(k==='亭'){
   bar(0,0,0,2.23,1.89,.22,WHITE)
   bar(0,0,.22,1.95,1.61,.17,GOLD,2)
   bar(0,0,.39,1.48,1.24,.87,YELLOW,3)
   for(const x of [-.81,0,.81])for(const y of [-.67,.67])dot(x,y,.39,.164,.86,RED)
   bar(0,0,1.25,2.33,1.93,.236,RED)
   bar(0,0,1.486,2.43,2.03,.18,TEAL)
   bar(0,0,1.666,2.24,1.85,.161,WHITE)
   bar(0,0,1.827,1.44,1.16,.377,RED)
   bar(0,0,2.204,1.87,1.49,.177,TEAL)
   bar(0,0,2.381,1.74,1.373,.167,WHITE)
   bar(0,0,2.548,1.37,.894,.164,ICE)
   bar(0,0,2.712,1.12,.49,.19,GOLD,2)
   for(const side of [-1,1])dot(side*.52,0,2.902,.236,.179,GOLD,2)
   for(const x of [-1.054,1.054])for(const y of [-.878,.878]){
    dot(x,y,1.08,.19,.17,YELLOW,3)
    dot(x,y,1.827,.244,.19,WHITE)
   }
  }else if(k==='塔'||k==='塔心'){
   const north=k==='塔'
   const n=north?7:5
   post(-Math.min(1.62,b+.18),2.4,.09+Math.min(1.62,b+.18),INK,4)
   post(.09,2.31,.24,WHITE)
   post(.33,2.17,.23,GOLD,2)
   for(let l=0;l<n;l++){
    const z=.56+l*.816,r=(north?1.24:1.62)-l*(north?.127:.093)
    post(z,r,.46,north?0xf3d196:0xbe7847,2)
    for(let t=0;t<8;t++){
     const a=t*halfPi*.5
     dot(Math.cos(a)*r*.49,Math.sin(a)*r*.49,z+.1,.097,.26,north?BRASS:INK)
    }
    post(z+.46,r*(north?1.32:1.11),.165,north?TEAL:BRASS)
    post(z+.625,r*(north?1.25:1.058),.191,WHITE)
   }
   post(.56+n*.816,north?.379:.87,north?.54:.191,GOLD,2)
   if(north)post(1.10+n*.816,.15,.61,GOLD,2)
  }else if(k==='岛'){
   // Follow the pier centrelines through the inner pool. A round joint
   // closes the short gap left by the larger pavilion in the map.
   const posts=[]
   for(const line of site.rails){
    let last
    for(const en of line){
     const [x,y]=world(site,...en)
     if(!posts.some(([X,Y])=>Math.hypot(x-X,y-Y)<.298)){
      posts.push([x,y])
      disc(x,y,0,.303,.643,BRASS)
      disc(x,y,.643,.33,.092,WHITE)
     }
     if(last){
      const [X,Y]=last,d=Math.hypot(x-X,y-Y),a=Math.atan2(y-Y,x-X)
      box((x+X)*.5,(y+Y)*.5,.44,d+.048,.362,.129,RED,0,a)
      box((x+X)*.5,(y+Y)*.5,.569,d+.044,.382,.091,ICE,0,a)
      for(const t of [-1,1]){
       const dx=t*Math.sin(a)*.159,dy=-t*Math.cos(a)*.159
       for(let i=0,n=Math.ceil(d/.54);i<=n;i++)disc(X+(x-X)*i/n+dx,Y+(y-Y)*i/n+dy,.66,.062,.17,RED)
       box((x+X)*.5+dx,(y+Y)*.5+dy,.83,d+.061,.076,.067,RED,0,a)
      }
     }
     last=[x,y]
    }
   }
   for(const en of [[124,-795],[107,-829]]){
    const [x,y]=world(site,...en)
    disc(x,y,.438,.865,.27,RED)
    disc(x,y,.708,.678,.31,YELLOW,3)
    disc(x,y,1.018,.965,.185,TEAL)
    disc(x,y,1.203,.759,.106,WHITE)
    disc(x,y,1.309,.39,.189,GOLD,2)
   }
  }else if(k==='潭'){
   for(const en of site.stones){
    const [x,y]=world(site,...en)
    disc(x,y,0,.88,.282,ICE)
    disc(x,y,.282,.568,.514,YELLOW,3)
    for(let j=0;j<5;j++){
     const a=2*Math.PI*j/5
     disc(x+.276*Math.cos(a),y+.276*Math.sin(a),.282,.146,.514,COLD)
    }
    disc(x,y,.796,.735,.185,WHITE)
    disc(x,y,.981,.352,.202,GOLD,2)
    disc(x,y,1.183,.16,.256,WHITE)
   }
  }else if(k==='梅'){
   post(-.365,.439,1.32,BRASS)
   for(let r=0;r<5;r++){
    const a=r*2*Math.PI/5
    const x=Math.sin(a),y=Math.cos(a)
    dot(x*.319,y*.319,.63,.35,.61,BRASS)
    dot(x*.624,y*.624,1.14,.781,.503,r%2?0xe55344:RED)
    dot(x*.624,y*.624,1.643,.485,.182,r%2?ICE:0xffb1a4)
   }
   post(.814,.659,1.01,RED)
   post(1.824,.379,.171,YELLOW,2)
  }else if(k==='舟'){
   bar(0,0,0,3.34,1.06,.31,INK)
   bar(0,0,.31,3.92,1.191,.198,enamel)
   bar(0,0,.508,3.52,1.01,.094,0xce8644)
   for(const t of [-1,1]){
    bar(0,t*.509,.602,3.88,.163,.269,WHITE)
    bar(t*1.89,0,.508,.31,.932,.28,enamel)
    bar(t*1.91,0,.788,.387,1.14,.179,WHITE)
   }
   dot(-.874,0,.602,.626,.862,JADE)
   dot(-.874,0,1.464,.417,.354,0xffca69)
   dot(-.874,0,1.818,.871,.149,GOLD,2)
   dot(.381,0,.602,.628,.639,WHITE)
   dot(.381,0,1.241,.423,.354,0xffca69)
   dot(.381,0,1.595,.49,.235,INK)
   dot(1.379,0,.602,.102,.837,BRASS)
   dot(1.379,0,1.439,.414,.42,YELLOW,3)
   dot(1.379,0,1.859,.431,.102,RED)
   bar(-1.96,-.49,.978,2.82,.146,.131,BRASS,0,.349)
  }else{
   // The centre remains over the OSM water gap, even if it lies near a seam.
   b=0
   for(const d of [-1,1]){
    bar(1.02*d,0,.141,.751,1.07,.439,0xa9b0af)
    bar(1.02*d,0,.58,.758,1.143,.205,ICE)
    for(const side of [-1,1]){
     dot(1.02*d,side*.48,.785,.219,.362,GOLD,2)
     dot(1.02*d,side*.48,1.147,.227,.124,WHITE)
    }
   }
   bar(0,0,.58,1.281,1.061,.386,GOLD,2)
   for(const d of [-1,1])bar(0,d*.48,.966,1.421,.18,.236,RED)
   bar(0,0,.966,1.354,.746,.119,WHITE)
  }
  p.top=0
  for(let i=start;i<blocks.length;i+=stride)p.top=Math.max(p.top,blocks[i+2]+blocks[i+5])
 }
 return {blocks:new Float32Array(blocks),points,height,kind,dm}
}
