// One plane in metres, three views. Blender's +Y follows the pavilion, the
// Sentinel crop is north-up and the HTML canvas has its Y axis downwards.
import orbit from '../art/site/orbit.json' with {type:'json'}
import {time,ease,clip,lerp,mix,PI,wrap} from './passage.js'
export { orbit }
const a=orbit.bearing,c=Math.cos(a),s=Math.sin(a)
export const local=([x,y,z=0])=>[x*c+y*s,y*c-x*s,z]
export const ground=([u,v,z=0])=>[u*c-v*s,u*s+v*c,z]
export const paper=(plane,[x,y])=>[plane.x+(x-orbit.centre[0])*plane.px,plane.y-(y-orbit.centre[1])*plane.px]
export const echo=(t,lo,hi,fade=.62)=>ease(t,lo,lo+fade)*(1-ease(t,hi-fade,hi))
export const quint=x=>{x=clip(x);return x*x*x*(10+x*(-15+6*x))}
export const flight=(x,a,b)=>quint((x-a)/(b-a))
export const beat=seconds=>35.6*seconds/time.unveil
export const overhead=8.18,negative=14.66,landed=18.78,verse=26.2
export function framing(w,h){
 const f=w/h
 const right=ease(f,1.08,1.489),bottom=1-ease(f,.809,1.08)
 const slide=1-right-bottom
 // The verse takes the side of the view on a wide screen, the space south
 // of the lake on a narrow one. Never crop the Su causeway on a phone.
 const px=Math.min(h/(4550+slide*1300),w/(4350+1877*right))
 return {px,x:w*(.5-.096*right),y:h*(.5-.081*bottom-.086*slide)}
}
export function loom(w,h,rest=false){
 const portrait=w/h<1.07
 const size=rest
  ?portrait?Math.min(w*.812,h*.386):Math.min(w*.498,h*(h<495?.647:.703))
  :Math.min(w*.865,h*.764)
 const x=rest&&!portrait?w*.301:w*.5
 const y=rest?portrait?h*.303:h*.499:h*(portrait?.455:.486)
 return {x,y,u:size/8.178}
}
// Orbit is 13 km square; the brass piece has a metric stop at 1200 m/u.
// Hold that ratio across the transition between the shot and the cut-out.
export function projected(w,h,t,reduced=false){
 const view=framing(w,h),stop=loom(w,h)
 const f=reduced?Number(t>=16.846):flight(t,negative,landed)
 return {
  x:lerp(view.x,stop.x,f),y:lerp(view.y,stop.y,f),
  px:view.px*Math.exp(f*Math.log(stop.u/(1200*view.px)))
 }
}
// Match the last physical eye of the ferryman, including the sign of the
// initial tilt. With the rotation settled, north stays up to within 1e−6.
export function ascend(boat,aspect,t,reduced){
 const goal=framing(aspect,1)
 const fixed=reduced?(t<2.258?0:t<4.88?3.716:t<7.23?6.821:12.6):t
 const face=boat.place([-.04,-2.183,1.774]),eye=boat.place([.242,-.119,1.521])
 const delta=eye.map((x,i)=>x-face[i])
 const start=Math.hypot(...delta)
 const theta=Math.atan2(delta[0],-delta[1])
 const elev=Math.asin(delta[2]/start)
 const b=theta+wrap(-a-theta)*ease(fixed,.354,overhead)-.536*echo(fixed,0,4.667,1.517)
 const pitch=lerp(elev,PI/2-1e-6,ease(fixed,.333,overhead))
 const perspective=lerp(46+21*clip((1.36-aspect)/.713),46,ease(fixed,.12,6.1))
 const final=.5/(goal.px*Math.tan(perspective*PI/360))
 const thrust=ease(fixed,.125,11.803)
 const d=start*Math.exp(Math.log(final/start)*thrust)
 const target=local([orbit.centre[0]+(aspect/2-goal.x)/goal.px,orbit.centre[1]+(goal.y-.5)/goal.px])
 const deck=mix(face,boat.place([-.044,-.386,.983]),ease(fixed,.157,3.929))
 const middle=mix(deck,[.43,-29.63,1.92],ease(fixed,4.24,7.52))
 const anchor=mix(middle,target,flight(fixed,7.342,11.791))
 const r=d*Math.cos(pitch)
 const point=[anchor[0]+Math.sin(b)*r,anchor[1]-Math.cos(b)*r,anchor[2]+d*Math.sin(pitch)]
 const density=lerp(.00412,.000033,1-Math.exp(-d/508))
 return {
  point,anchor,perspective,options:{
   hide:'',ink:ease(fixed,6.575,10.369)*.896,
   snow:1-ease(fixed,3.37,7.652),reverse:12.08*ease(fixed,.274,5.172),density,
   white:.112*thrust+.119*echo(fixed,4.753,10.447,2.73)
  }
 }
}
