// One timebase for the dry line on the soundtrack, the chin and the eyes of
// the listener. Advancing the greeting early lets the first sentence finish.
import tracks from './dialogue.json' with {type:'json'}

export const arrival=tracks.jinling[0]
export function dialogue(w){
 const ferry=w.scene==='boatman'
 if(!ferry&&w.scene!=='greet'&&w.scene!=='join'&&!(w.scene==='sip'&&!w.cups&&Number.isFinite(w.guestAt)))return null
 const key=ferry?'duzhou':'jinling'
 const [lead,hz,curve]=tracks[key]
 const sec=ferry||!Number.isFinite(w.guestAt)?w.t-lead:w.clock-w.guestAt
 if(sec<0||sec*hz>=curve.length)return null
 const frame=sec*hz,r=Math.floor(frame)
 const amplitude=((r+1-frame)*curve[r]+(frame-r)*(curve[r+1]||0))/255
 return {key,sec,amplitude,face:ferry?'ferryman':'guest'}
}
