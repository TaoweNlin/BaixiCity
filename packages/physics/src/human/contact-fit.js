import {vec} from './skeleton.js'
import {admissible} from './limits.js'
import {createTaskSolver} from './tasks.js'

// Offline, orientation-preserving contact retarget. A plant is fixed
// in space. An assembly (tool, handle or steering wheel) can translate,
// but every socket has the same displacement. Free limbs are just hints.
// Solve on a dedicated rig. No animation clip or live motor is modified.
const origin=vec()
export function createContactFit(rig){
 const ik=createTaskSolver(rig),bias=ik.weights.slice(),{byName:B}=rig
 for(let i=0;i<bias.length;i++)bias[i]*=i<3?.55:.26
 function solve(source,setup){
   const {pins=[],assemblies=[],hints=[],seeds=[]}=setup
   const goals=[...hints],neutral=admissible(rig,source.slice())
   const get=t=>rig.point(B[t.body],t.local||origin)
   function correction(t){return get(t).sub(t.position)}
   function orientation(t){return t.rotation?B[t.body].q.angleTo(t.rotation):0}
   for(const t of pins)goals.push({weight:2650,orient:116,...t})
   for(const group of assemblies){
      const first=group[0]
      if(!first)throw Error('Empty socket assembly')
      for(const t of group){
         goals.push({weight:10,orient:.22,...t})
         if(t===first)continue
         // Remove the free translation analytically. Specifying the
         // displacement in world coordinates preserves sight/handle
         // orientation even when one wrist must give up some roll.
         goals.push({body:t.body,local:t.local,relativeTo:first.body,
            relativeLocal:first.local||origin,position:t.position.clone().sub(first.position),weight:5200})
      }
   }
   let best=null
   for(const s of [neutral,...seeds]){
      const q=admissible(rig,s.slice())
      ik.fit(q,neutral,goals,{bounded:true,passes:setup.passes??32,
        prior:setup.prior||bias,inertia:.001,damping:.012,self:setup.self})
      const plants=pins.map(t=>({gap:correction(t).length(),angle:orientation(t)}))
      const objects=assemblies.map(group=>{
         const offsets=group.map(correction)
         const shift=offsets.reduce((m,x)=>m.add(x),vec()).multiplyScalar(1/group.length)
         const grips=group.map((t,i)=>({gap:offsets[i].distanceTo(shift),angle:orientation(t)}))
         return {shift,grips}
      })
      let cost=0
      for(const t of plants)cost+=2650*t.gap**2+116*t.angle**2
      for(const obj of objects){
         cost+=10*obj.shift.lengthSq()
         for(const g of obj.grips)cost+=5200*g.gap**2+.22*g.angle**2
      }
      for(const h of hints){
         if(!h.body||h.relativeTo)continue
         if(h.position)cost+=(h.weight??1)*correction(h).lengthSq()
         if(h.rotation)cost+=(h.orient??.26)*orientation(h)**2
      }
      if(!Number.isFinite(cost))throw Error('Invalid retarget state')
      if(!best||cost<best.cost)best={q,plants,objects,cost}
   }
   rig.fk(best.q)
   return best
 }
 return {solve}
}