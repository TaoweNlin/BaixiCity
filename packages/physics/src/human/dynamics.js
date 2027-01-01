import {vec} from './skeleton.js'
import {listLoads,systemCenter} from './load.js'
import {massSystem} from './inertia.js'
import {admissible} from './limits.js'
import {factor,solve,row,dot} from './algebra.js'
import {createBalance} from './balance.js'
import {constraints} from './contact.js'
const gravity=vec(0,-9.81,0)
// Only measured contacts and external forces can accelerate the mass
// centre. There is no pelvis motor, including during loss of support.
export function createDynamics(rig){
 const {dims:n,dofs,zeros,byName:B}=rig,state=rig.makeState()
 const system=massSystem(rig),support=constraints(rig),controller=createBalance(rig)
 const rhs=zeros(),impulse=zeros(),work=zeros(),loss=zeros(),old=zeros()
 const lo=zeros(),hi=zeros(),motor=zeros()
 const loadPoint=vec()
 const load={pos:vec(),normal:0,available:0}
 let contacts=[],steps=0
 const record={com:vec(),v:vec(),payloadOffset:vec(),pressure:vec(),normal:0,energy:0,assist:vec(),moment:vec(),steps:0,force:0}
 const rotary=dofs.map(({name,i})=>{
   if(i<3)return [18,1,.51,1.7]
   if(i<6)return [22,.95,.065,1.12]
   if(/^(head|neck)/.test(name))return [31,1,.0037,.076]
   if(/^(lumbar|chest)/.test(name))return [31,1,.031,.46]
   if(/^clavicle/.test(name))return [34,.97,.008,.127]
   if(/^arm/.test(name))return [34,.94,.006,.24]
   if(/^fore/.test(name))return [38,.99,.004,.19]
   if(/^hand/.test(name))return [41,1,.001,.062]
   if(/^thigh/.test(name))return [34,1,.036,.59]
   if(/^shin/.test(name))return [38,1,.017,.42]
   return [38,1,.009,.184]
 })
 function reset(q,v){
   if(q)state.q.set(q);else state.q.fill(0)
   admissible(rig,state.q,lo,hi)
   if(v)state.v.set(v);else state.v.fill(0)
   old.set(state.q);impulse.fill(0);contacts=[];steps=0
   support.reset();load.available=0;load.normal=0
   rig.fk(state.q)
   record.com.copy(rig.com);record.v.set(0,0,0);record.payloadOffset.setScalar(0);record.normal=0;record.steps=0;record.plan=null;motor.fill(0);loss.fill(0)
 }
 function push(id,force,at){
   const b=B[id]
   if(!b)throw Error('Impulse target '+id)
   row(rig,b,at||b.com,force,impulse)
 }
 function forces(id,force,at,dt){
   const b=B[id]
   row(rig,b,at||b.com,force,rhs,dt)
 }
 function velocity(vel,body,site,direction){
   return dot(row(rig,body,site,direction,work.fill(0)),vel)
 }
 // Without a contact solution a free body may change shape, never
 // its linear or angular momentum. Use bounded implicit joint drives
 // in flight and passive viscous losses when motors are disabled.
 function airborne(M,goal,command,active,scene,mass,dt){
   const {q,v}=state
   motor.fill(0);loss.fill(0)
   for(let i=6;i<n;i++){
     const [rate,zeta,minI,strength]=rotary[i],j=(n+1)*i
     const gain=active*(command.gain?.[i]??1)
     const omega=rate*(command.drive??1),inertia=Math.max(minI,M[j])
     const k=gain*omega*omega*inertia,b=gain*inertia*2*zeta*omega
     const damping=scene.viscous===false?0:Math.max(.002,.128*inertia)
     const demand=k*(goal?goal[i]-q[i]:0)+b*(command.v?.[i]??0)
     const maxForce=(command.power??1)*strength*mass*9.81
     const predicted=demand-(b+dt*k)*v[i]
     const scale=Math.min(1,maxForce/Math.max(1e-9,Math.abs(predicted)))
     motor[i]=scale*demand;loss[i]=scale*(b+dt*k)
     rhs[i]+=dt*motor[i]
     M[j]+=dt*(loss[i]+damping)
   }
 }
 function advance(dt,command={},scene={}){
   const {q,v}=state,goal=command.q
   const gravityVector=scene.gravity||gravity
   const {A:M,Q,G,mass}=system.calc(q,v,gravityVector,scene.load)
   rhs.fill(0)
   for(let i=0;i<n;i++){
      const r=i*n
      for(let j=0;j<=i;j++){
        const mij=M[r+j]
        rhs[i]+=mij*v[j]
        if(j!==i)rhs[j]+=mij*v[i]
      }
      rhs[i]+=dt*(G[i]+Q[i])+impulse[i]
   }
   impulse.fill(0)
   const active=command.strength??(goal?1:0)
   const standing=active>0&&scene.floor!==false&&command.balance!==false
   const weight=mass*Math.max(0,-gravityVector.y)
   if(scene.forces)for(const f of scene.forces)forces(f.body,f.force,f.at,dt)
   const plan=standing&&goal?controller.seek(state,scene,command,dt,system,rhs,motor):null
   if(plan){
     loss.fill(0)
     for(let j=6;j<n;j++)rhs[j]+=dt*motor[j]
   }else airborne(M,goal,command,active,scene,mass,dt)
   factor(M,n);solve(M,rhs,v)
   contacts=support(M,state,plan?{...scene,reactions:plan.reactions}:scene,dt)
   record.plan=plan
   old.set(q)
   for(let i=0;i<n;i++)q[i]+=dt*v[i]
   // Numerical guard for limits that move while the joint is flexing.
   // The impulse pass is responsible for stopping an approaching link.
   admissible(rig,q,lo,hi)
   record.stopCorrection=0
   for(let i=0;i<n;i++){
     record.stopCorrection=Math.max(record.stopCorrection,Math.abs(q[i]-old[i]-v[i]*dt))
     v[i]=(q[i]-old[i])/dt
     motor[i]-=loss[i]*v[i]
   }
   rig.fk(q)
   let reaction=0
   load.pos.set(0,0,0)
   for(const c of contacts)if(c.other==='ground'){
      reaction+=c.lambda;load.pos.addScaledVector(c.at,c.lambda)
   }
   if(reaction>1e-9)load.pos.divideScalar(reaction)
   load.normal=reaction/dt;load.available=weight
   record.normal=load.normal;record.pressure.copy(load.pos);record.mass=mass
   record.assist.fromArray(motor);record.moment.fromArray(motor,3)
   systemCenter(rig,listLoads(scene.load),record.com,loadPoint)
   record.payloadOffset.subVectors(record.com,rig.com)
   record.v.copy(system.velocityCenter)
   record.energy=system.kinetic+system.potential;record.steps=++steps
   record.force=weight
   return state
 }
 return {rig,state,system,controller,advance,push,reset,velocity,motor,record,links:support.links,get contacts(){return contacts}}
}
