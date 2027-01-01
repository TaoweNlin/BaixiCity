import {listLoads} from './load.js'
import {quat,vec} from './skeleton.js'
// Reduced-coordinate multibody mass matrix. Each link contributes its
// translational Jacobian and its rotated inertia tensor. Angular momentum
// includes the gyroscopic term. A small directional derivative supplies
// Jdot*v, also for the two-axis swing coordinates of hip and shoulder.
const origin=vec(),tmp=vec(),local=quat(),tau=vec(),f=vec(),gyro=vec()
function velocity(rig,part,v,a,b){
 a.set(0,0,0);b.set(0,0,0)
 for(const i of part.chain){
   if(!v[i])continue
   const d=rig.dofs[i]
   a.addScaledVector(rig.derivative(i,part.com,tmp),v[i])
   if(d.angular)b.addScaledVector(d.worldAxis,v[i])
 }
}
export function massSystem(rig){
 const {dims:n,dofs,nodes}=rig
 const A=new Float64Array(n*n),Q=rig.zeros(),G=rig.zeros(),guess=rig.zeros()
 const vectors=()=>Array.from({length:n},()=>vec())
 const L=vectors(),W=vectors(),IW=vectors()
 const predicted=nodes.map(()=>({u:vec(),w:vec()}))
 const massCenter=vec(),velocityCenter=vec()
 const parts=[...nodes],attachments=[]
 function payload(load){
   parts.length=nodes.length
   for(const item of listLoads(load)){
      if(!item||item.mass===0)continue
      const host=rig.byName[item.body]
      if(!host||!Number.isFinite(item.mass)||item.mass<0)throw Error('Invalid attached mass')
      const id=parts.length
      const carried=attachments[id]??={com:vec(),center:vec(),localI:vec(),mass:0,omega:vec(),velocity:vec()}
      predicted[id]??={u:vec(),w:vec()}
      carried.host=host;carried.chain=host.chain
      carried.frame=item.frame
      carried.q=item.frame?(carried.rotated??=quat()):host.q
      carried.center.copy(item.at||origin);carried.mass=item.mass
      const k=item.mass*(item.radius??.09)**2*.4
      if(item.inertia){
         carried.localI.copy(item.inertia)
         const {x,y,z}=carried.localI
         if(!(Math.min(x,y,z)>0&&Number.isFinite(x+y+z)))throw Error('Invalid principal moments')
      }else carried.localI.set(k,k,k)
      parts.push(carried)
   }
 }
 function sync(){
   for(let i=nodes.length;i<parts.length;i++){
      const item=parts[i]
      rig.point(item.host,item.center,item.com)
      if(item.frame)item.q.copy(item.host.q).multiply(item.frame)
   }
 }
 function calc(q,v,gravity,load){
   payload(load)
   const eps=.000002
   for(let i=0;i<n;i++)guess[i]=q[i]+eps*v[i]
   rig.fk(guess)
   sync()
   for(let i=0;i<parts.length;i++){
      const h=predicted[i]
      velocity(rig,parts[i],v,h.u,h.w)
   }
   rig.fk(q)
   sync()
   A.fill(0);G.fill(0);Q.fill(0)
   massCenter.set(0,0,0);velocityCenter.set(0,0,0)
   let mass=0,kinetic=0,potential=0
   for(let k=0;k<parts.length;k++){
     const body=parts[k],{mass:m,com,chain,localI,velocity:u,omega:w}=body
     const prior=predicted[k]
     mass+=m
     local.copy(body.q).invert()
     u.set(0,0,0);w.set(0,0,0)
     for(let a=0;a<chain.length;a++){
        const i=chain[a],d=dofs[i]
        rig.derivative(i,com,L[i])
        W[i].copy(d.angular?d.worldAxis:origin)
        IW[i].copy(W[i]).applyQuaternion(local).multiply(localI).applyQuaternion(body.q)
        u.addScaledVector(L[i],v[i]);w.addScaledVector(W[i],v[i])
        const offset=i*n
        for(let b=0;b<=a;b++){
           const j=chain[b]
           A[offset+j]+=m*L[i].dot(L[j])+IW[i].dot(W[j])
        }
     }
     massCenter.addScaledVector(com,m);velocityCenter.addScaledVector(u,m)
     body.linearBias?.subVectors(prior.u,u).multiplyScalar(1/eps)
     body.angularBias?.subVectors(prior.w,w).multiplyScalar(1/eps)
     f.subVectors(prior.u,u).multiplyScalar(-m/eps)
     tau.subVectors(prior.w,w).multiplyScalar(-1/eps).applyQuaternion(local).multiply(localI).applyQuaternion(body.q)
     gyro.copy(w).applyQuaternion(local).multiply(localI).applyQuaternion(body.q)
     kinetic+=.5*(w.dot(gyro)+m*u.lengthSq())
     potential-=m*com.dot(gravity)
     tau.add(tmp.crossVectors(gyro,w))
     for(let j=0;j<chain.length;j++){
        const i=chain[j]
        G[i]+=m*L[i].dot(gravity)
        Q[i]+=L[i].dot(f)+W[i].dot(tau)
     }
   }
   massCenter.multiplyScalar(1/mass);velocityCenter.multiplyScalar(1/mass)
   system.mass=mass;system.kinetic=kinetic;system.potential=potential
   return system
 }
 const system={calc,A,Q,G,parts,massCenter,velocityCenter}
 return system
}
