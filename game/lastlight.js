// A deliberately addressed performance (#ending). This is a separate
// in-memory crossing. It never grants the lake bookmark or saves a story.
import {Passage} from './passage.js'
export function sampleReturn(){
 const g=new Passage()
 const wait=sec=>{while(sec>.001){const dt=Math.min(sec,.408);g.update(dt);sec-=dt}}
 const path=[1,0,2,3]
 for(let i=0;i<72&&g.stage!=='boatman';i++){
  if(g.timed)wait(g.timed-g.sceneTime+.036)
  else{
   if(g.stage==='look')g.choose(path[g.w.order.length])
   const linger=g.stage==='look'&&g.w.order.length===3
   const length=g.current.duration
   if(!g.down(!linger))throw Error('Missing gesture')
   wait(length+(linger?2.768:1.618))
   if(g.held)g.up(false)
  }
 }
 if(g.stage!=='boatman')throw Error('No return passage')
 // Begin the spoken scene at its first frame even on a slow display.
 g.to('boatman')
 return g.snapshot()
}
export function otherBank(saved){
 if(!saved?.everUnveiled)return sampleReturn()
 const g=new Passage(saved)
 g.w.boat=1
 g.to('boatman')
 return g.snapshot()
}
