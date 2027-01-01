import assert from 'node:assert/strict'
import {voyage,interval,legs} from '../game/library/tour-line.js'
import {X0,Z0,WIDTH,LENGTH,gates} from '../game/raid/quay/plan.js'
const half=WIDTH*.5, ticks=Math.ceil(2*interval*100)
function sample(restricted,index){
 const intrusion=[0,0,0]
 const zones=[X0,gates[0].x,gates[1].x,X0+LENGTH]
 let prior=null,maxStep=0,gap=Infinity,entered=0,held=0
 for(let i=0;i<ticks;i++){
   const q=voyage(i*.01,index,restricted)
   const dx=14*Math.abs(Math.sin(q.yaw))+4.2*Math.abs(Math.cos(q.yaw))
   const dz=14*Math.abs(Math.cos(q.yaw))+4.2*Math.abs(Math.sin(q.yaw))
   for(let j=0;j<3;j++){
     // The oriented hull is entirely within these stricter world bounds.
     const margin=Math.max(zones[j]-q.x-dx,q.x-dx-zones[j+1],Math.abs(q.z-Z0)-dz-half)
     if(margin<0){
       const x=q.x-(zones[j]+zones[j+1])*.5,z=q.z-Z0
       const s=Math.sin(q.yaw),c=Math.cos(q.yaw),extent=(zones[j+1]-zones[j])*.5
       if(Math.abs(x*s+z*c)<14+Math.abs(s)*extent+Math.abs(c)*half&&
          Math.abs(x*c-z*s)<4.2+Math.abs(c)*extent+Math.abs(s)*half)intrusion[j]++
     }
     gap=Math.min(margin,gap)
   }
   if(prior)maxStep=Math.max(maxStep,Math.hypot(q.x-prior.x,q.z-prior.z))
   if(q.leg===1&&q.departure>0&&restricted){
      assert.ok(!q.gate&&!q.station&&!q.stop&&!q.canEnter&&q.atSea)
      held++
   }
   if(q.canEnter){if(restricted)assert.equal(q.stop,'pineDock');entered++}
   if(!restricted)assert.equal(q.route,legs[q.leg])
   prior=q
 }
 assert.ok(entered>0&&maxStep<.36&&(!restricted||held>0))
 return {index,restricted,seconds:intrusion.map(t=>t/100),margin:+gap.toFixed(2),maxStep:+maxStep.toFixed(3)}
}
const runs=[0,1].flatMap(index=>[false,true].map(lock=>sample(lock,index)))
console.table(runs)
for(const r of runs){
 if(r.restricted)assert.ok(r.seconds.every(x=>x===0)&&r.margin>6)
 else assert.ok(!r.seconds[0]&&r.seconds[1]>6&&r.seconds[2]>35)
}
assert.equal(voyage(1,1).stop,'terminalDock')
assert.equal(voyage(10,1).canEnter,true)
