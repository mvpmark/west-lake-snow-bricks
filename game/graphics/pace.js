// Use intervals between presented scene frames, never the clock of the
// story or the audio. A single long decode/render or resuming a hidden tab
// must not lower quality. Restoring a level takes a longer stable interval.
export class Pace{
 constructor(paper){
  this.paper=paper
  this.pressure=0
  this.last=0
  this.reset()
 }
 reset(){
  this.count=this.blocked=this.fast=this.seconds=0
 }
 sample(t){
  const previous=this.last
  this.last=t
  const ms=t-previous
  if(!previous||ms<=0||ms>620){this.reset();return false}
  this.count++
  this.seconds+=ms*.001
  if(ms>(this.paper?[78,106,151]:[42,56,112])[this.pressure])this.blocked++
  if(ms<(this.paper?42:24))this.fast++
  const down=this.pressure<2&&this.count>=12&&this.seconds>=.91&&this.blocked/this.count>=.63
  const up=this.pressure>0&&this.seconds>=4.86&&this.fast/this.count>=.834
  if(up||down){
   this.pressure+=down?1:-1
   this.reset()
   return true
  }
  if(this.seconds>=1.25&&this.fast/this.count<.834&&this.count>=12||this.seconds>5.68)this.reset()
  return false
 }
}
