// Document three comparable trajectories with no elapsed-time judgement.
import {Passage,need,warmEnough} from '../game/passage.js'
import {replay,resting} from '../game/heart.js'
import {writeFileSync,mkdirSync} from 'node:fs'
import assert from 'node:assert/strict'
const lines=[]
for(const x of [0,.5,1]){
 const g=new Passage(),samples=[]
 g.to('share')
 g.down(false,true)
 g.slide(x)
 const sample=()=>samples.push([+g.w.t.toFixed(2),...g.w.temperature.map(v=>+v.toFixed(4)),g.w.mind.mode])
 sample()
 for(let i=0;i<80;i++){
  if(i===10)g.up()
  g.update(.1)
  sample()
 }
 assert.equal(warmEnough(g.w),x===.5)
 assert.deepEqual(replay(g.w.events),resting)
 const result={x,samples,need:need(g.w)}
 lines.push(result)
 console.log(x,samples[10],samples[11],samples[60])
}
mkdirSync('docs/plates',{recursive:true})
writeFileSync('docs/plates/heat.json',JSON.stringify(lines)+'\n')
