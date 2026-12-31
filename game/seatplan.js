// The number counts only parts actually seated by hand. A fill wraps the
// rest of a single layer, so its undo can restore the exact previous prefix.
// No group puzzle, story or other kit is completed along the way.
export class SeatPlan{
 constructor(groups,record={}){
  this.groups=groups
  this.total=groups.reduce((sum,layer)=>sum+layer.length,0)
  const hand=groups.map((g,i)=>{
   const n=record?.hand?.[i]
   return Number.isSafeInteger(n)?Math.max(0,Math.min(g.length,n)):0
  })
  const fill=groups.map((g,i)=>hand[i]<g.length&&record?.fill?.[i]===true)
  const level=Number.isSafeInteger(record?.level)&&groups[record.level]?record.level:0
  this.record={hand,fill,level}
 }
 get level(){return this.record.level}
 get layer(){return this.groups[this.level]}
 get added(){return this.record.hand.reduce((n,k)=>n+k,0)}
 get present(){return this.groups.reduce((n,_,i)=>n+this.count(i),0)}
 get current(){return this.layer[this.count()]||null}
 get filled(){return this.record.fill[this.level]}
 get done(){return this.present===this.total}
 count(i=this.level){return this.record.fill[i]?this.groups[i].length:this.record.hand[i]}
 seated(){return this.groups.flatMap((g,i)=>g.slice(0,this.count(i)))}
 visit(i){
  if(!Number.isSafeInteger(i))return
  const n=this.groups.length
  this.record.level=((i%n)+n)%n
 }
 next(){
  const n=this.groups.length
  for(let j=1;j<=n;j++){
   const i=(this.level+j)%n
   if(this.count(i)<this.groups[i].length){this.visit(i);return true}
  }
  return false
 }
 place(){
  const part=this.current
  if(part)this.record.hand[this.level]++
  return part
 }
 complete(){
  if(!this.current)return false
  this.record.fill[this.level]=true
  return true
 }
 undo(){
  if(this.filled)this.record.fill[this.level]=false
  else if(this.count())this.record.hand[this.level]--
  else return false
  return true
 }
 resetLayer(){
  this.record.fill[this.level]=false
  this.record.hand[this.level]=0
 }
}
