// Every observation is taken on a full scene submission. A generated half-frame
// must never count towards the 30 Hz scene budget. Avoid reallocating all the
// render targets in response to one dropped callback or shader compilation.
const scales=[1,.9,.8,.72]
export class ResolutionBudget{
 constructor(){this.reset()}
 reset(){
   this.level=0;this.changes=0;this.average=0;this.stable=0
   this.sinceChange=0;this.wait=4200;this.pause()
 }
 pause(){this.last=null;this.span=0;this.n=0;this.late=0;this.stable=0}
 get scale(){return scales[this.level]}
 ratio(w,h,base){
   return Math.min(1,Math.max(this.scale,240/Math.max(1,Math.min(w,h)*base)))
 }
 sample(now,interleaved=false){
   if(!Number.isFinite(now))return false
   const dt=this.last==null?0:now-this.last
   this.last=now
   if(dt<=0||dt>220){
     this.pause();this.last=now;return false
   }
   this.sinceChange+=dt
   this.span+=dt;this.n++
   if(dt>38.5)this.late++
   if(this.span<1650||this.n<14)return false
   this.average=this.span/this.n
   const pressure=this.average>37.2 && this.late/this.n>.32
   // On a 60 Hz panel an interleaved real frame naturally lands every ~33ms.
   const fast=this.average<28.9||interleaved&&this.average<34.1&&this.late/this.n<.042
   this.stable=fast?this.stable+this.span:0
   this.span=0;this.n=0;this.late=0
   const prior=this.level
   if(pressure&&this.sinceChange>=1650&&this.level<scales.length-1){
     this.level++
     if(this.sinceChange<3200&&this.changes)this.wait=Math.min(24000,this.wait*2)
   }else if(this.level>0&&this.stable>=this.wait)this.level--
   if(prior===this.level)return false
   this.changes++;this.sinceChange=0;this.pause()
   return true
 }
 stats(){return {scale:this.scale,ms:Math.round(this.average*10)/10,changes:this.changes}}
}