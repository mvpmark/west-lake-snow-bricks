import assert from 'node:assert/strict'
import { Passage, valid } from '../game/passage.js'

export const prefix='westlake.taoan.v3.'
export function lastTurn(){
 const g=new Passage()
 for(let n=0;g.stage!=='mirror'&&n<66;n++){
  if(g.stage==='look')g.choose([3,1,0,2][g.w.order.length])
  if(g.timed)g.advance()
  else{
   let left=g.current.duration+2.42
   g.down(true)
   while(left>0){g.update(Math.min(left,.82));left-=.82}
  }
 }
 const data=g.snapshot()
 assert.equal(g.stage,'mirror')
 assert.ok(valid(data))
 return data
}
export async function resume(page,prefs={}){
 const data=lastTurn()
 await page.evaluate(({prefix,data,prefs})=>{
  localStorage.setItem(prefix+'settings',JSON.stringify({quality:'paper',muted:true,reduced:true,...prefs}))
  localStorage.setItem(prefix+'lake','true')
  localStorage.setItem(prefix+'journal',JSON.stringify(data))
 },{data,prefix,prefs})
 await page.reload({waitUntil:'load'})
 await page.evaluate(()=>document.fonts.ready)
 await page.locator('#start')[process.env.TOUCH?'tap':'click']()
 await page.locator('[data-note="trial"]').waitFor()
 return data
}
