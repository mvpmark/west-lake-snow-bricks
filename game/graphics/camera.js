import { Vector3, CatmullRomCurve3 } from 'three'
import { ascend,beat } from '../zenith.js'
import { viewFromBoat } from '../sailing.js'
import { footView } from '../shore.js'
import { route, heading, lerp, mix, clip, ease, smooth, PI } from '../passage.js'
const Z=[0,0,1]
export const v3=a=>new Vector3(...a)
export const rot=([x,y,z],a)=>[x*Math.cos(a)-y*Math.sin(a),x*Math.sin(a)+y*Math.cos(a),z]
export const plus=(p,q)=>p.map((a,i)=>a+q[i])
const diff=(p,q)=>p.map((a,i)=>a-q[i])
function shot(p,target,fov,options={}){
 return {p,target,fov,density:.00392,white:0,hide:'',deck:0,ink:0,snow:1,reverse:0,...options}
}
export function boatAt(g,reduced=false){
 const w=g.w,s=w.scene,t=w.clock
 const k=route(w.boat,w.order,w.lean)
 const back=s==='boatman'?ease(w.t,1.46,8.52):['unveil','mirror','share','garden'].includes(s)?1:0
 const h=heading(w.boat,w.order,w.lean)+back*PI
 const amount=(reduced?.191:1)
 k[2]=.015*amount*Math.sin(t*1.59+.519)
 const place=xyz=>plus(k,rot(xyz,h))
 return {center:k,yaw:h,pitch:.0094*Math.sin(t*1.641)*amount,roll:.0137*Math.sin(t*1.342)*amount,place}
}

export const excursions=[
 {name:'雪汀',center:[1,0,5],r:104,a:.316,b:.215,lo:23,hi:361,fov:31},
 {name:'清喜阁',center:[0,-.5,5.628],r:24.125,a:-.116,b:.087,lo:10.4,hi:57,fov:36},
 {name:'檐铃',center:[-7.36,-6.08,6.831],r:2.11,a:-.747,b:.025,lo:.915,hi:11.39,fov:34},
 {name:'酒席',center:[0,.273,3.086],r:2.418,a:-.186,b:.322,lo:1.953,hi:3.82,fov:42},
 {name:'芥舟',center:[12.45,-53.993,1.019],r:7.621,a:.94,b:.304,lo:3.65,hi:23,fov:33},
 {name:'苏堤',center:[-594,-535,4.21],r:2559,a:1.68,b:.547,lo:119,hi:4612,fov:39},
 {name:'孤山',center:[341,968,18],r:1584,a:.245,b:.578,lo:149,hi:2890,fov:34},
 {name:'西湖',center:[-100,-217,0],r:6002,a:-.21137176635,b:1.567,lo:661,hi:10861,fov:46}
]
export function freshTour(index=0){
 const item={...excursions[index],index}
 const aspect=typeof window!=='undefined'?window.innerWidth/window.innerHeight:1.6
 if(index===5){
  if(aspect<1.196)Object.assign(item,{a:.103,b:1.227,center:[-594,-651,4.21],r:aspect<1?3542:4337})
  else item.r=Math.max(item.r,3890/aspect)
 }else if(index===6){
  if(aspect<1.156)Object.assign(item,{a:-.864,b:1.021,center:[372,910,18],r:aspect<1?2370:2830})
  else item.r=Math.max(item.r,2442/aspect)
 }else if(index===7&&aspect<.87)item.r=Math.min(item.hi,item.r*(1+clip(1-aspect)*1.215))
 return item
}
export function tourShot(tour,aspect){
 const {r,a,b,center,fov,index}=tour
 const offs=rot([0,-r*Math.cos(b),r*Math.sin(b)],a)
 const p=plus(center,offs);p[2]=Math.max(1.14,p[2])
 const density=clip((index>4?.274:.58)/r,.000019,.0048)
 return shot(p,center,fov+(aspect<1?13:0),{density,snow:index<5?.643:.146+.447*(1-ease(r,18,136)),white:index>4?.087:.003,ink:index===7?ease(r,580,3390)*.798:0,excursion:true})
}

export class Director{
 constructor(data){
  this.road=new CatmullRomCurve3(data.stroll.map(v3),false,'centripetal')
  this.road.arcLengthDivisions=520
 }
 walk(t){return this.road.getPointAt(clip(t)).toArray()}
 camera(g,aspect,pan={x:0,y:0},tour=null,reduced=false){
  const w=g.w,s=w.scene,sec=w.t,t=w.clock,close=g.heldImage
  const boat=boatAt(g,reduced)
  const {place}=boat
  const factor=reduced?.16:1
  const bob=.042*factor*Math.sin(t*.79)
  const portrait=clip((1.36-aspect)/.713)
  const above=place([0,-.1,.826])
  const vessel=(p,aim,fov,opts)=>shot(place(p),place(aim),fov,opts)
  const prow=()=>vessel([.174,.043,1.31+bob*.28],[.06,6.67,.991],50,{hide:'self'})
  const dining=()=>shot([0,-1.68,3.45+bob*.173],[0,.27,3.083],43,{hide:'self'})
  const eye=[12.45,-49.21,2.24]
  const plate=w.cups
  let view
  if(tour?.sail){
   const skiff=tour.sail
   boat.center=[skiff.x,skiff.y,boat.center[2]]
   boat.yaw=skiff.yaw
   boat.place=xyz=>plus(boat.center,rot(xyz,boat.yaw))
   view=viewFromBoat(skiff,boat,aspect)
  }else if(tour){
   view=tour.foot?footView(tour.foot,aspect,reduced):tourShot(tour,aspect)
   boat.center=[12.45,-53.993,0];boat.yaw=0
   boat.place=xyz=>plus(boat.center,xyz)
  } else switch(s){
   case 'night':{
    const u=ease(sec,0,11.4)
    const d=lerp(10.38,7.2,u)+portrait*2.3
    const p=rot([0,-d,lerp(3.11,1.913,u)+bob],lerp(-1.422,-.816,u))
    view=vessel(p,[0,.042,1.089],35,{density:.00251,snow:1.1,white:.054})
    break
   }
   case 'fire':{
    const u=ease(sec,0,4.6)
    view=vessel(mix([1.42,-2.11,1.986],[.438,.192,1.37],Math.max(u,close)),mix([-.141,1.97,.978],[.139,1.223,.607],.611*close+.389*u),lerp(50,40,close),{hide:u>.611||close>.58?'self':'',density:.00452})
    break
   }
   case 'cast':{
    const u=ease(sec,0,7.8)
    view=vessel([1.46+u*4.151+portrait,-4-u*4.83,1.789+u*1.602+bob],[-.372,2.423+.31*u,1.222],39,{density:lerp(.0047,.00243,u),white:u*.869,snow:1.184})
    break
   }
   case 'look':{
    const q=clip(close),u=ease(w.focusAge,0,6)
    const white=.623-q*.412
    if(w.sight===0){
     const p=plus(boat.center,[3,0,lerp(58,83,q)+u*2.4])
     view=shot(p,[-641,-128,5.46],lerp(27.6,18.04,q),{density:lerp(.001893,.000807,q),white:white+.082})
    } else if(w.sight===1){
     view=shot(place([1.722,-.317,4.56+.771*u]),[.37,.15,4.187],lerp(28.3,clip(3047/(Math.hypot(...boat.center)+1),5.18,18),q),{white,density:lerp(.00356,.001141,q)})
    } else if(w.sight===2){
     const dist=lerp(19,57,q)+u*.272
     view=vessel(rot([0,-dist*.312,dist*.94],.71+.38*u),[.186,-.097,.578],lerp(39.1,27,q),{white:.44+q*.288,density:.002869})
    } else {
     view=vessel(mix([-.873,3.464,2.016],[1.94,-1.21,3.912],q),[0,-.935,1.19],lerp(43,54,q),{white,density:.003314})
    }
    break
   }
   case 'glide':{
    const u=smooth(g.lead)
    const p=rot([0,-(7.38+portrait*3.24),2.04+1.49*u],lerp(.47,1.634,u)*([1,-1,-1,1][w.lastLook]))
    view=vessel(p,[.113,.671,.972],34,{white:.354,density:.002482})
    break
   }
   case 'land':{
    const u=ease(g.lead,0,.862)
    const v=ease(g.lead,.565,.946)
    const p=place([lerp(.619,.65,u),lerp(-23.51,-.18,u),lerp(4.16,1.63,u)+bob])
    view=shot(mix(p,eye,v),mix([.762,1,4.291],[12.46,-42.2,3.127],v),lerp(27,55,u),
      {white:(1.-u)*.583,density:.00392,hide:v>.52?'self':'',snow:.93})
    break
   }
   case 'path':{
    const u=w.trail,p=this.walk(u),a=this.walk(u+.123),j=g.moving*factor
    p[0]+=.033*Math.sin(u*PI*51)*j
    p[2]+=1.566+.03*Math.cos(u*PI*102)*j
    a[2]+=1.431
    let target=mix(a,[0,-4.12,5.194],.49*ease(u,.078,.767))
    if(u>.836)target=mix(target,[0,.311,3.17],ease(u,.836,1.))
    let fov=52
    if(w.spot!==null){
     const f=ease(w.focusAge,0,1.319),k=w.spot
     const focus=k===0?plus(this.walk(u+.038),[.193,0,.03]):k===1?[7.4,-6.056,6.892]:[1.876,-4.69,4.42]
     target=mix(a,focus,f)
     fov=lerp(52,[38,19,37][k],f)
    }
    view=shot(p,target,fov,{density:.004421,snow:.98})
    break
   }
   case 'greet':{
    const v=ease(sec,.14,6.51)
    view=shot([-.223*v,-2.837+.729*v-.19*portrait,3.968-.363*v],[-(.341+portrait*.264)*v,.376,3.105+.124*v],lerp(49,44,v))
    break
   }
   case 'join':
    view=shot([-.146,-2.111+.35*close-.164*portrait,3.577-.152*close],[-.31+.293*close-.29*portrait*(1-close),.272,3.14-.03*close],43)
    break
   case 'sip':{
    view=dining()
    if(plate===0){
     view.p[2]-=close*.032
     view.target[2]+=.203*close
     view.fov+=3.18*close
    }else if(plate===1){
     view=shot([-.815,-.061,3.352],[-.071,-1.311,3.136],47,{hide:'guest',deck:1})
    }else {
     const a=1.287+.089*ease(sec,0,6)+.151*close
     view=shot(plus(rot([0,-3.343-portrait*1.836,0],a),[0,.118,4.949+portrait*.48]),[0,-.121,2.931],43.68,{deck:1})
    }
    break
   }
   case 'refill':
    view=shot([.113+Math.sin(sec*1.32)*.018,-1.217,2.935],[.007,-.771,2.678],42,{hide:'self'})
    break
   case 'ask':
    view=shot([-.147,-1.679,3.375],[-.371,.132,3.224],46.33,{hide:'self'})
    break
   case 'answer':{
    const u=ease(sec,1.95,4.981)
    view=shot([-.039,-1.346,3.435],[lerp(-.933,.99,u),.226,3.361],30,{hide:'self'})
    break
   }
   case 'go':
    view=shot([0,-1.754,3.435],[0,-5.041,3.531],48)
    break
   case 'part':{
    const p=this.walk(w.trail)
    p[2]+=1.611+factor*.034*Math.sin(w.trail*79.39)
    const target=this.walk(w.trail-.166)
    target[2]+=1.282
    const x=ease(sec,7.145,10.712)
    view=shot(mix(p,place([.519,2.413,1.549]),x),mix(target,place([0,-1.042,1.087]),Math.max(x,ease(sec,6.071,8.54))),49,{hide:sec<8.526?'self':''})
    break
   }
   case 'boatman':{
    const u=ease(sec,2.52,8.42)
    view=vessel(mix([.677,2.418,1.581],[.242,-.119,1.521],u),mix([0,-1.158,1.211],[-.04,-2.183,1.774],u),46,{hide:u>.512?'self':''})
    break
   }
   case 'unveil':case 'mirror':{
    const lift=ascend(boat,aspect,s==='mirror'?35.6:beat(sec),reduced)
    view=shot(lift.point,lift.anchor,lift.perspective,lift.options)
    break
   }
   case 'share':{
    const q=w.stove
    const r=1.154+Math.max(0,1.153-aspect)*1.266
    view=vessel([-2.424*r,.635*r-.286,1.282+1.141*r+bob*.294],[-.117,-.791-.083*q,.994],52,{density:.00674})
    break
   }
   default:view=prow()
  }
  const allow=(!tour&&!['unveil','mirror'].includes(s))
  const dir=v3(diff(view.target,view.p)).normalize()
  if(allow){
   let yaw=pan.x
   dir.applyAxisAngle(v3(Z),yaw)
   let right=dir.clone().cross(v3(Z)).normalize()
   let altitude=Math.asin(clip(dir.z,-1,1))
   const tilt=clip(altitude+pan.y,-1.555,1.556)-altitude
   dir.applyAxisAngle(right,tilt)
   view.target=plus(view.p,dir.toArray())
   view.fov+=portrait*(s==='sip'&&plate===1?5:s==='look'&&w.sight<2?6:21)
  }
  return {...view,boat}
 }
}
