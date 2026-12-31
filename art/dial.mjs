// Build the sample animation from exactly the transition function in the game.
import {turn,resting,labels,opText,effectText,modes as positions} from '../game/heart.js'
import {tokens} from '../game/passage.js'
import {writeFileSync,mkdirSync} from 'node:fs'
const path=[
 ['take','coals'],['hold','coals'],['hold','shiver',true],['release','shiver',true],
 ['hush','shiver'],['return','shiver'],['take','shiver'],['release','shiver',true],['hush','']
]
let state=resting,angle=3*Math.PI/4
const moments=[{at:1,name:'照见 · 初始',id:0,angle}]
for(const [op,call,done=false] of path){
 const edge=turn(state,{op,call,done})
 state=edge.next
 const id=positions.indexOf(state.mode)
 const a=3*Math.PI/4-id*Math.PI/2
 const delta=a-angle
 angle+=Math.atan2(Math.sin(delta),Math.cos(delta))
 const name=(tokens[call]||'无事')+' · '+opText[op]+' · '+labels[state.mode]
 moments.push({at:moments.length*48+1,id,angle,name,effect:effectText[edge.effect]})
}
mkdirSync('work',{recursive:true})
writeFileSync('work/dial.json',JSON.stringify(moments))
