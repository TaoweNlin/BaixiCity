import {quat,vec,clamp,wrap,axes} from './skeleton.js'
import {envelopes} from './limits.js'
import {factor,solve,row,outer,dot,add} from './algebra.js'
import {createActuators} from './actuation.js'
import {coneProjector} from './wrench.js'
import {soleSites,capsules,contactBias} from './contact.js'
const rotation=quat(),zero=vec(),tmp=vec(),site=vec(),anchor=vec(),separation=vec()
const {min,max,abs}=Math
const sides=['R','L']
// Floating-base whole body control. Optimise posture velocity and
// contact impulses together. The first SIX dynamics rows are equalities,
// not controllable motors. Eliminate the joints, then minimise the six
// momentum errors over compressive, friction-limited ground reactions.
// The actuator torque reconstructed below contains no root component.
export function createBalance(rig){
 const {dims:n,zeros,byName:B,dofs}=rig
 const W=new Float64Array(n*n),goal=zeros(),desired=zeros(),rhs=zeros(),J=zeros()
 const lo=zeros(),hi=zeros()
 const small=()=>new Float64Array(6)
 const six=Array.from({length:6},(_,i)=>i),all=Array.from({length:n},(_,i)=>i)
 const H=six.map(zeros),U=six.map(zeros),S=new Float64Array(36)
 const r=small(),chi=small(),reactions=new Map()
 const contacts=[],pool=[]
 const project=coneProjector(),self=capsules(rig),motorsFit=createActuators(rig)
 const lever=vec(),reciprocal=six.map(()=>vec()),components=small()
 const record={soles:{R:{},L:{}},capture:vec(),target:vec(),requested:vec(),maxTorque:0,error:0,rootResidual:0,contacts:0,reactions,desired}
 function equation(i,w,rate,dt){
   const current=state.v[i]
   const blend=1-Math.exp(-rate*dt)
   const speed=current+blend*(goal[i]-current)
   W[i*(n+1)]+=w;rhs[i]+=w*speed
 }
 function use(chain,value,weight){
    outer(W,J,chain,weight,n)
    for(const i of chain)rhs[i]+=weight*value*J[i]
 }
 function contact(b,location,key,amount,lower,mu){
    const gap=location.y-floor
    if(gap>.004||amount<=0)return
    const i=contacts.length
    let c=pool[i]
    if(!c)c=pool[i]={vectors:axes.map(zeros),project:axes.map(small),projInv:axes.map(small),lambda:new Float64Array(3),normal:0,weight:0}
    c.key=key;c.mu=mu;c.weight=amount
    contacts.push(c)
    const drift=contactBias(b,location,dt)
    for(let j=0;j<3;j++){
      const basis=c.vectors[j].fill(0)
      row(rig,b,location,axes[j],basis)
      for(let k=0;k<6;k++)c.project[j][k]=basis[k]
      const flow=scene.groundMotion
      const speed=j===1?(gap<0?min(1,-gap*.41/dt):-gap/dt):
        (flow?.getComponent(j)||0)+(j===2?location.x:-location.z)*(scene.turnRate||0)
      J.set(basis)
      use(b.chain,speed-drift.getComponent(j),(j===1?24000:8000)*clamp(1-max(0,gap-.0003)/.0037,0,1))
    }
 }
 // Horizontal components of angular momentum about the ground point
 // directly below the mass centre. Include swing limb and torso inertia,
 // not just linear COM velocity. The floating Y-X-Z axes form a dual basis.
 function captureTarget(base,system,reference){
    const {mass,massCenter:c}=system
    const h=max(.23,c.y-floor),omega=reference.omega
    lever.subVectors(B.pelvis.pos,c);lever.y=B.pelvis.pos.y-floor
    const a=dofs[3].worldAxis,b=dofs[4].worldAxis,d=dofs[5].worldAxis
    reciprocal[0].crossVectors(b,d);reciprocal[1].crossVectors(d,a);reciprocal[2].crossVectors(a,b)
    const inv=1/reciprocal[0].dot(a)
    for(let k=0;k<2;k++){
       const j=k?2:0
       components.fill(0)
       components[j]=lever.y
       components[1]=-lever.getComponent(j)
       for(let i=0;i<3;i++)components[i+3]=(k?reciprocal[i].x:-reciprocal[i].z)*inv
       J.fill(0)
       let free=0
       for(let i=0;i<6;i++){
          const gain=components[i]/(mass*h)
          add(J,H[i],gain);free+=base[i]*gain
       }
       const x=c.getComponent(j),u=dot(J,state.v)
       const delta=x+u/omega-reference.reference.getComponent(j)
       const pressure=reference.pressure.getComponent(j)+2.38*delta
       record.capture.setComponent(j,x+u/omega)
       record.target.setComponent(j,reference.reference.getComponent(j))
       record.requested.setComponent(j,pressure)
       const value=free+dt*9.81*(x-pressure)/h
       use(all,value,6600)
    }
 }
 let state,scene,dt,floor
 function seek(s,options,cmd,h,system,base,motors){
   state=s;scene=options;dt=h;floor=scene.floor??0
   const {q,v}=state,{A:M,mass,massCenter}=system
   contacts.length=0;reactions.clear()
   const omega=cmd.drive??1
   W.fill(0);rhs.fill(0)
   envelopes(rig,q,lo,hi)
   const weights=cmd.gain
   // Desired rates have units of m/s or rad/s. These are preferences,
   // never direct changes to the simulated body's position.
   for(let i=0;i<n;i++){
      const offset=i===3?wrap(cmd.q[i]-q[i]):cmd.q[i]-q[i]
      const linear=i<3
      const k=linear?8.7:i<6?10.2:16
      goal[i]=clamp((cmd.v?.[i]||0)+offset*k*omega,linear?-3.72:-16,linear?3.72:16)
      const w=(weights?.[i]??1)*(linear?mass:i<6?mass*.117:min(4.32,max(.172,M[i*n+i]*1.31)))
      equation(i,w,(linear?18.7:i<6?24:34)*omega,h)
      // Dampen only velocity directed *into* a stop. The former fixed
      // margin could catapult an almost straight limb on departure.
      if(i>=6){
         const gap=min(q[i]-lo[i],hi[i]-q[i])
         const boot=dofs[i].body.id.startsWith('foot')
         const knee=dofs[i].body.id.startsWith('shin')&&q[i]<.71
         const margin=(boot?.107:knee?.229:.043)+Math.min(.4,.0056*v[i]*v[i])
         if(gap<margin){
            const level=(1-gap/margin)**2
            const reach=Math.sqrt(2*97*Math.max(0,gap-.002))
            const sign=q[i]-lo[i]<hi[i]-q[i]?1:-1
            const rate=v[i]+(goal[i]-v[i])*(1-Math.exp(-34*h))
            const reserve=boot?.012:knee?.104:.002
            const stop=clamp(rate,(lo[i]+reserve-q[i])*35,(hi[i]-reserve-q[i])*35)
            if(stop!==rate||sign*rate<-reach*.43||sign*v[i]<-reach*.73||gap<reserve){
               const safe=sign*Math.max(-reach,sign*stop)
               const weight=level*(boot?24:knee?9.1:3.9)
               W[i*(n+1)]+=weight
               rhs[i]+=weight*safe
            }
         }
      }
   }
   for(let i=0;i<6;i++){
      const a=H[i]
      for(let j=0;j<n;j++)a[j]=i>=j?M[i*n+j]:M[j*n+i]
   }
   for(const side of sides){
     const foot=B['foot'+side],down=cmd.support?.[side]
     const amount=down===false?0:(down?.weight??.5)
     const surface=record.soles[side]
     surface.heel=surface.toe=Infinity
     soleSites(rig,foot,(p,part,sgn)=>{
        if(part)surface.toe=min(surface.toe,p.y-floor)
        else surface.heel=min(surface.heel,p.y-floor)
        // Catch a toe that reaches the floor before the predicted
        // heel, e.g. on a backwards step at the dorsiflexion stop.
        const clearance=p.y-floor
        if(down?.landing&&clearance<.061){
           row(rig,foot,p,axes[1],J.fill(0))
           const approach=dot(J,v)
           const limit=-min(.076+16*max(0,clearance),Math.sqrt(max(.002,14.7*clearance)))
           if(approach<limit+.061)use(foot.chain,max(approach,limit),444)
        }
        if(amount>0&&(!down?.patch||down.patch===(part?'toe':'heel')))
           contact(foot,p,side+(part?' toe':' heel')+sgn,amount,false,scene.friction??.87)
     })
     const knee=B['shin'+side]
     site.copy(knee.pos);site.y-=rig.profile.kneeRadius
     const gap=site.y-floor
     if(down?.lowering&&gap<.19){
        // Bound approach speed by the available stopping distance.
        // This soft velocity objective can ask all joints to share the
        // braking work. The contact still acts only at the ground.
        row(rig,knee,site,axes[1],J.fill(0))
        const rate=dot(J,v)
        const bound=-min(Math.sqrt(max(0,8.37*gap)),.019+14.2*max(0,gap))
        const margin=clamp((bound+.123-rate)/.123,0,1)
        if(margin>0)use(knee.chain,max(bound,rate),margin*margin*7400)
     }
     if(gap<.00081&&down?.knee)contact(knee,site,side+' knee0',down.knee,true,(scene.friction??.87)*.83)
   }
   if(!contacts.length)return null
   for(const task of cmd.tasks||[]){
      const body=B[task.body]
      if(!body)continue
      // Track a relative position, direction or plane under load.
      // The target can be a second moving link. Both Jacobians take
      // part in the same constrained velocity and actuator solve.
      if(task.track>0){
         const r=task.relativeTo?B[task.relativeTo]:null
         if(task.position){
            rig.point(body,task.local||zero,site)
            if(r){
               rig.point(r,task.relativeLocal||task.position,anchor)
               separation.subVectors(anchor,site)
               if(task.relativeLocal)separation.add(task.position)
            }else separation.subVectors(task.position,site)
            for(let j=0;j<3;j++){
               const weight=task.track*(task.scale?.[j]??1)
               if(!weight)continue
               const axis=task.basis?.[j]||axes[j]
               row(rig,body,site,axis,J.fill(0))
               if(r)row(rig,r,anchor,axis,J,-1)
               const rate=clamp(separation.dot(axis)*19,-1.42,1.42)
               const speed=dot(J,v)
               use(r?all:body.chain,speed+(rate-speed)*(1-Math.exp(-51*h)),weight)
            }
         }
         if(task.rotation){
            rotation.copy(body.q).invert().premultiply(task.rotation)
            if(r)rotation.premultiply(r.q)
            const norm=Math.hypot(rotation.x,rotation.y,rotation.z)
            tmp.set(rotation.x,rotation.y,rotation.z).multiplyScalar((rotation.w<0?-1:1)*(norm<1e-6?2:2*Math.atan2(norm,abs(rotation.w))/norm))
            for(let j=0;j<3;j++){
               const weight=task.track*(task.angular?.[j]??1)
               if(!weight)continue
               row(rig,body,null,axes[j],J.fill(0))
               if(r)row(rig,r,null,axes[j],J,-1)
               const rate=clamp(tmp.getComponent(j)*18,-6,6),speed=dot(J,v)
               use(r?all:body.chain,speed+(rate-speed)*(1-Math.exp(-43*h)),weight)
            }
         }
         continue
      }
      rig.point(body,task.local||zero,site)
      const delta=tmp.subVectors(task.position,site)
      const linear=body.id.startsWith('foot')
      for(let j=0;j<3;j++){
         row(rig,body,site,axes[j],J.fill(0))
         const rate=clamp((task.velocity?.getComponent(j)??0)+delta.getComponent(j)*(linear?35:21),-4,4)
         const speed=dot(J,v)+(rate-dot(J,v))*(1-Math.exp(-(linear?67:43)*h))
         use(body.chain,speed,linear?234:14*(task.weight??1))
      }
      if(task.rotation){
         rotation.copy(body.q).invert().premultiply(task.rotation)
         const r=Math.hypot(rotation.x,rotation.y,rotation.z)
         tmp.set(rotation.x,rotation.y,rotation.z).multiplyScalar((rotation.w<0?-1:1)*(r<.000001?2:2*Math.atan2(r,abs(rotation.w))/r))
         for(let j=0;j<3;j++){
           row(rig,body,null,axes[j],J.fill(0))
           const target=clamp((task.spin?.getComponent(j)??0)+tmp.getComponent(j)*(task.planted?31:24),-10,10)
           const velocity=dot(J,v)
           use(body.chain,velocity+(target-velocity)*(1-Math.exp(-65*h)),task.planted?30:task.angular??1.72)
         }
      }
   }
   // Let multiple proximal muscles absorb a closing contact before
   // the rigid constraint applies an impulse to a low-inertia wrist.
   if(scene.self!==false)self((a,p,axis,gap,b,q)=>{
      row(rig,a,p,axis,J.fill(0))
      row(rig,b,q,axis,J,-1)
      const incoming=dot(J,v),bound=clamp((.011-gap)*21,-.53,.61)
      if(gap>.017&&incoming>bound)return
      const k=clamp((.032-gap)/.029,0,1)
      const exit=max(bound,min(.01,incoming))
      use(all,exit,k*k*(gap<.006?79:13))
   },scene.load,true)
   if(scene.links)for(const link of scene.links){
      if(!link||link.maxForce<=0)continue
      const lead=B[link.other],follower=B[link.body]
      rig.point(lead,link.at||zero,site)
      rig.point(follower,link.local||zero,tmp)
      const w=239*clamp((link.maxForce??170)/90,0,1)
      for(let j=0;j<3;j++){
         const axis=axes[j]
         row(rig,follower,tmp,axis,J.fill(0))
         row(rig,lead,site,axis,J,-1)
         const speed=clamp((site.getComponent(j)-tmp.getComponent(j))*28,-.49,.49)
         use(all,speed,w)
      }
   }
   if(cmd.com){
      for(let i=0;i<3;i++){
         for(let j=0;j<n;j++)J[j]=H[i][j]/mass
         const rate=(cmd.comVelocity?.getComponent(i)??0)+
             clamp(cmd.com.getComponent(i)-massCenter.getComponent(i),-.12,.12)*(i===1?10:4.45)
         const speed=dot(J,v)+(rate-dot(J,v))*(1-Math.exp(-(i===1?22:11)*h))
         if(i===1){
           // Bias contact toward the support needed for a smooth COM
           // acceleration. Subtract the free (gravity + Jdot) momentum
           // first. The impulse solver still handles any actual impact.
           const level=base[1]/mass+h*9.81
           const requested=clamp(speed,level-4.7*h,level+4.7*h)
           use(all,requested,1870)
         }else use(all,speed,370)
      }
   }
   if(cmd.capture)captureTarget(base,system,cmd.capture)
   factor(W,n);solve(W,rhs,desired)
   for(let i=0;i<6;i++){
      solve(W,H[i],U[i])
      r[i]=base[i]-dot(H[i],desired)
      for(let j=0;j<=i;j++)S[6*i+j]=dot(H[j],U[i])
   }
   factor(S,6)
   const maxReaction=mass*9.81*dt*3.21
   project(S,r,contacts,maxReaction)
   for(const c of contacts)reactions.set(c.key,c.lambda)
   solve(S,r,chi)
   for(let j=0;j<6;j++)add(desired,U[j],chi[j])
   record.error=Math.sqrt(dot(r,chi))
   record.maxTorque=record.rootResidual=0;record.contacts=contacts.length
   // Inverse dynamics at the desired next velocity. Only the actuated
   // torques go to the forward solve. Contact forces are applied by the
   // actual unilateral solver, with the planned impulses as a warm start.
   for(let i=0;i<n;i++){
      let force=-base[i]
      for(let j=0;j<=i;j++)force+=M[i*n+j]*desired[j]
      for(let j=i+1;j<n;j++)force+=M[j*n+i]*desired[j]
      for(const c of contacts)for(let j=0;j<3;j++)force-=c.lambda[j]*c.vectors[j][i]
      if(i<6){
         record.rootResidual=max(record.rootResidual,abs(force));motors[i]=0
      }else{
         const m=force/h
         record.maxTorque=max(record.maxTorque,abs(m))
         motors[i]=m
      }
   }
   motorsFit.apply(M,W,U,desired,motors,cmd,record,h,contacts,base,maxReaction,H,rhs)
   return record
 }
 return {seek,record,capacity:motorsFit.capacity}
}
