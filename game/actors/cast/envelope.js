import {contactPlan} from './kinematics/contact.js'
// Bake the furthest garment point in each small YZ cell. Keep its four
// authored weights, so the safe passage follows both sides of a moving
// pleat and a pocket without imposing an arbitrary fixed width per sex.
export function coatSamples(kit){
 const bins=[new Map(),new Map()]
 for(const b of kit.parts){
   if(!['lower','jackets'].includes(b.section))continue
   for(let i=0;i<b.count;i++){
      const w=b.weights[i],label=typeof w==='string'?w:Object.keys(w).reduce((a,d)=>w[a]>w[d]?a:d)
      if(!/^(hip|spine|chest|thigh|knee)/.test(label))continue
      const x=b.points[i*3],y=b.points[i*3+1],z=b.points[i*3+2]
      if(y<kit.spec.arm[1]+32||y>kit.spec.knee[1]-32||Math.abs(x)<37)continue
      const slot=Math.round(y/11)*1000+Math.round(z/12)
      const grid=bins[+(x>0)]
      if(Math.abs(x)>(grid.get(slot)?.width??0)){
         const pos=kit.toWorld(x,y,z).toArray()
         grid.set(slot,{width:Math.abs(x),a:[...pos,typeof w==='string'?{[w]:1}:w]})
      }
   }
 }
 return bins.map(g=>Array.from(g.values(),v=>v.a))
}
export function clearance(rig,samples){
 // Compile the complete fitted coverage of each sleeve once. Projection
 // keeps both iterations, all seven probe stations and the same pivot arc.
 const fit=rig.spec.F,margin=fit?0:.003
 const lengths=[rig.map.elbow1.offset.length(),rig.map.hand1.offset.length()]
 const plan=samples.map(rows=>contactPlan(rig,rows))
 const solve=plan.map(({cloud},i)=>{
   const s=i?1:-1
   return cloud.bindLimb({
      side:s,upper:rig.map['elbow'+s].offset,fore:rig.map['hand'+s].offset,
      reach:rig.map['dip'+s+'_1'].rest.clone().sub(rig.map['hand'+s].rest).normalize(),
      lengths,radii:[fit?.071:.062,fit?.093:.082,fit?.091:.076,fit?.078:.071,.046+margin,.049+margin,.049+margin],
      forearm:[.58,.36,.77],extension:[.077,.138],influence:[.646,.485,.59],span:[-.82,.895],slack:-.014
   })
 })
 function avoid(i,ax,fy,hand,source,driver){
   solve[i](source,ax,fy,hand,1-Math.min(.998,driver.w.sit*1.55))
 }
 avoid.solvers=solve
 avoid.dispose=()=>{for(const p of plan)p.cloud.dispose()}
 return avoid
}
