// Fixed-speed motion probe on the live loadouts and heads. Positive Z is
// travel in the local frame. Report the mean body axis relative to vertical.
import assert from 'node:assert/strict'
import {Scene} from 'three'
import {setup} from '../output/hostile/setup.js'
import {makeHostiles} from '../game/raid/hostile/index.js'
import {cast,actor} from '../output/hostile/journey.js'
await setup()
const group=makeHostiles({scene:new Scene(),ground:0}),actors=cast.map((_,i)=>actor(i))
await group.prime(actors)
for(const m of actors)group.spawn(m)
let t=0
for(const [stage,pace] of [['rest',0],['walk',1.6],['run',3.57],['settle',0]]){
 const res=actors.map(()=>({forward:0,deg:0,chest:0,barrel:0,min:180,max:-180}))
 for(let frame=0;frame<142;frame++){
   for(const m of actors){
     const n=pace*(m.rank==='boss'?.625:m.rank==='elite'?1.073:1)
     m.speed=m.vz=n;m.z+=n/60;m.gait=pace?stage:'idle';m.gaitPower=pace/3.57
   }
   group.tick(1/60,actors,t+=1/60)
   if(frame<42)continue
   for(const [i,m] of actors.entries()){
     const {body}=group.inspect(m).rig,stats=res[i]
     const hip=body.map.hip.pos,high=body.map.head.pos,rib=body.map.chest.pos
     const deg=Math.atan2(high.z-hip.z,high.y-hip.y)*180/Math.PI
     stats.deg+=deg/100;stats.forward+=(high.z-hip.z)*10
     stats.chest+=Math.atan2(rib.z-hip.z,rib.y-hip.y)*1.8/Math.PI
     stats.barrel+=Math.asin(m.shootDir.y)*1.8/Math.PI
     stats.min=Math.min(stats.min,deg);stats.max=Math.max(stats.max,deg)
     assert.ok(Number.isFinite(deg)&&Math.abs(deg)<45)
   }
 }
 console.log(stage,res.map((v,i)=>[actors[i].citizen,...Object.values(v).map(n=>+n.toFixed(2))]))
}
group.dispose()
