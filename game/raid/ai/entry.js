import {spawns,point,FLOOR} from '../quay/plan.js'
import {V,range,bearing} from './signals.js'

// Prefer the marked reinforcement lane. If it is already occupied or in
// plain view, enter from a screened equipment bay on the same side.
export function reserveEntry(m,zone,arena,player,people,eye,forward,disconnected=false){
 // When the relay fails the reserve checks in at the far service lane.
 // Approach along the painted route instead of arriving already trained
 // on the player. The same clearance and camera tests still apply.
 if(disconnected&&zone<2){
   const flank=m.role==='flanker'
   const slot=zone===0?(flank?6:4):(flank?7:m.rank==='elite'?6:5)
   const side=zone===0?'left':'right'
   m={...m,...spawns[zone][slot],slot,disconnected:true,tactic:flank?side:'cover'}
 }
 const pick=V()
 let best=null,price=Infinity
 const left=m.tactic==='left'?-1:m.tactic==='right'?1:0
 const exit=[37,79,121][zone],edge=[9,48,88][zone]
 const rows=[m,...spawns[zone]]
 for(const b of arena.solids){
    if(!b.active||b.zone!==zone||b.kind!=='high'||b.style==='console')continue
    for(const s of [-1,1])rows.push(point(b.s+b.w*.5+.679,b.r+s*Math.max(.05,b.d*.5-.631)))
 }
 for(const p of rows){
    const sx=p.x-arena.bounds.west,dist=range(p,player)
    if(sx<edge||sx>exit||dist<7.44||!arena.clear(p.x,p.z,.43))continue
    if(people.some(n=>n.alive&&range(n,p)<2.24))continue
    pick.set(p.x,FLOOR+1.68,p.z)
    const screen=arena.segment(eye,pick,.024,.16)
    const off=((p.x-eye.x)*forward.x+(p.z-eye.z)*forward.z)/Math.max(.01,range(p,eye))
    const risk=screen?0:off<-.14?4:off<.49?9:25
    const side=left&&left*(p.z-102)<1.83?(disconnected?11:5):0
    const cost=range(m,p)*.51+Math.max(0,12.2-dist)*1.24+side+risk
    if(cost<price){price=cost;best=p}
 }
 return best?{...m,x:best.x,z:best.z,yaw:disconnected?m.yaw:bearing(best,player)}:m
}
