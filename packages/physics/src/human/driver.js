import {listLoads,systemCenter} from './load.js'
import {makeSkeleton,vec,clamp,wrap} from './skeleton.js'
import {createDynamics} from './dynamics.js'
import {createTaskSolver} from './tasks.js'
import {admissible} from './limits.js'

// One physical instance and one target state. The IK has no access to
// the live velocities, matrices, skinning palette or contact impulses.
export function createHumanDriver(profile,referenceFactory){
 const k=makeSkeleton(profile),target=makeSkeleton(profile),sim=createDynamics(k)
 const fit=createTaskSolver(target),ref=referenceFactory(target)
 const refQ=k.zeros(),before=k.zeros(),targetV=k.zeros(),lo=k.zeros(),hi=k.zeros()
 const weights=fit.weights
 const com=vec(),comVelocity=vec(),deltaV=vec(),combined=vec(),attachment=vec()
 const localV={R:vec(),L:vec()}
 const handQ={L:null,R:null}
 const lastRotation={R:null,L:null}
 const capacity=k.dofs.map(d=>{
    const id=d.body.id
    return d.i<3?[1.93,8,21]:id==='pelvis'?[5.46,34,22]:
      /^(head|neck)/.test(id)?[5.57,49,23]:
      /^(lumbar|chest)/.test(id)?[4.61,32,25]:
      /^clavicle/.test(id)?[4.27,42,23]:
      /^(arm|fore|hand)/.test(id)?[8.33,69,26]:[11.45,142,43]
 })
 const lastFoot={R:vec(),L:vec()},lastHand={R:vec(),L:vec()}
 const state={ready:false,ticks:0,sim,rig:k,goal:target,reference:refQ}
 const order=['R','L']
 function reset(){
   state.ready=false;targetV.fill(0);state.ticks=0;handQ.L=handQ.R=null
   comVelocity.setScalar(0);localV.R.setScalar(0);localV.L.setScalar(0)
 }
 function prepare(cmd,h,scene={}){
   const loads=listLoads(scene.load)
   const {p,goals}=ref.build(cmd)
   const first=!state.ready
   if(!first)p[3]=refQ[3]+wrap(p[3]-refQ[3])
   admissible(target,p,lo,hi)
   before.set(refQ)
   if(first)refQ.set(p)
   else{
      // Warm-start from the prior posture. A new, nearly straight arm
      // must not erase its bend plane before it has acquired a new one.
      for(let i=0;i<refQ.length;i++){
         const delta=p[i]-refQ[i]
         refQ[i]+=clamp(delta*.26,i<3?-.04:-.1,i<3?.04:.1)
      }
   }
   fit.fit(refQ,p,goals,{load:loads,passes:first?12:(cmd.passes??4),prior:cmd.prior||weights,
     reserve:cmd.reserve,bounded:cmd.bounded,
     inertia:first?0:(cmd.inertia??.028)})
   if(first){
      sim.reset(refQ)
      for(const s of order){
         lastFoot[s].copy(target.byName['foot'+s].pos);lastHand[s].copy(target.byName['hand'+s].pos)
         lastRotation[s]=cmd.feet?.[s]?.rotation?.clone()??null
      }
   }else for(let i=0;i<refQ.length;i++){
      const [cap,acceleration,bandwidth]=capacity[i]
      const slope=clamp((refQ[i]-before[i])/h,-cap,cap)
      targetV[i]+=clamp((slope-targetV[i])*(1-Math.exp(-h*bandwidth)),-h*acceleration,h*acceleration)
   }
   const support={},tasks=[]
   const {byName:B}=target
   for(const side of order){
      const foot=cmd.feet?.[side],hand=cmd.hands?.[side]
      if(foot){
        const b=B['foot'+side],last=lastFoot[side]
        support[side]=foot.planted||foot.descending?{weight:foot.planted?foot.load:Math.max(.012,foot.load??0),landing:foot.descending&&!foot.planted,local:foot.supportAt,patch:foot.patch,knee:foot.knee,lowering:foot.lowering}:false
        const velocity=b.pos.clone().sub(last).multiplyScalar(1/h).clampLength(0,3.6)
        last.copy(b.pos)
        const spin=vec()
        if(lastRotation[side]){
           const dq=lastRotation[side].invert().premultiply(foot.rotation)
           const r=Math.hypot(dq.x,dq.y,dq.z)
           spin.set(dq.x,dq.y,dq.z).multiplyScalar((dq.w<0?-1:1)*(r<1e-6?2:2*Math.atan2(r,Math.abs(dq.w))/r)/h)
           spin.clampLength(0,8.5)
           lastRotation[side].copy(foot.rotation)
        }else lastRotation[side]=foot.rotation.clone()
        tasks.push({body:b.id,position:b.pos,velocity,spin,rotation:foot.rotation,planted:foot.planted,weight:1})
      }
      if(hand){
        const b=B['hand'+side],last=lastHand[side]
        const velocity=localV[side]
        deltaV.subVectors(b.pos,last).multiplyScalar(1/h).clampLength(0,3.65).sub(velocity)
        velocity.add(deltaV.multiplyScalar(1-Math.exp(-h*29)).clampLength(0,24*h))
        last.copy(b.pos)
        const w=hand.weight??1
        const task={body:b.id,position:b.pos,velocity,weight:w}
        if(hand.rotation){
           const spin=vec()
           if(handQ[side]){
              const dq=handQ[side].invert().premultiply(b.q)
              const r=Math.hypot(dq.x,dq.y,dq.z)
              spin.set(dq.x,dq.y,dq.z).multiplyScalar((dq.w<0?-1:1)*(r<1e-6?2:2*Math.atan2(r,Math.abs(dq.w))/r)/h)
              spin.clampLength(0,6)
              handQ[side].copy(b.q)
           }else handQ[side]=b.q.clone()
           task.rotation=b.q;task.spin=spin;task.angular=w*Math.min(7.62,.85+2.11*(hand.orient??.23))
        }else handQ[side]=null
        tasks.push(task)
      }else {handQ[side]=null;lastHand[side].copy(B['hand'+side].pos);localV[side].setScalar(0)}
   }
   for(const t of goals)if(t.track>0)tasks.push(t)
   systemCenter(target,loads,combined,attachment)
   if(first)com.copy(combined)
   deltaV.subVectors(combined,com).multiplyScalar(1/h).clampLength(0,1.8).sub(comVelocity)
   comVelocity.add(deltaV.multiplyScalar(1-Math.exp(-h*32)).clampLength(0,9.87*h))
   com.copy(combined)
   state.ready=true
   return {q:refQ,v:targetV,com,comVelocity,capture:cmd.capture,strength:cmd.strength??1,drive:cmd.drive??1,
     balance:cmd.balance,support,tasks,gain:cmd.gain,power:cmd.power,capacity:cmd.capacity}
 }
 function step(cmd,dt,scene={}){
    if(!(dt>0&&dt<=.12))throw RangeError('Invalid physical time step')
    const n=Math.max(1,Math.ceil(dt*120-1e-8)),h=dt/n
    for(let i=0;i<n;i++){
       const action=typeof cmd==='function'?cmd(h,i,n):cmd
       const control=prepare(action,h,scene)
       sim.advance(h,control,scene)
       state.ticks++
    }
    return sim.state
 }
 return Object.assign(state,{reset,prepare,step,fit,referenceFactory:ref})
}
