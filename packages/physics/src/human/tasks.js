import {vec,axes,quat,clamp,wrap} from './skeleton.js'
import {listLoads,systemCenter} from './load.js'
import {capsules} from './contact.js'
import {admissible,envelopes} from './limits.js'
import {factor,solve,row,outer} from './algebra.js'
const point=vec(),referencePoint=vec(),referenceRotation=quat(),error=vec(),rotation=quat(),zero=vec()
function angular(target,body){
 rotation.copy(body.q).invert().premultiply(target)
 if(rotation.w<0)rotation.set(-rotation.x,-rotation.y,-rotation.z,-rotation.w)
 const s=Math.hypot(rotation.x,rotation.y,rotation.z)
 return error.set(rotation.x,rotation.y,rotation.z).multiplyScalar(s>1e-10?2*Math.atan2(s,rotation.w)/s:2)
}
// Differential, damped whole-body IK. All requested positions, rotations,
// gaze and balance participate in a single joint space. The optimiser
// supplies a reference state, never the final skin matrices.
export function createTaskSolver(rig,system=null){
 const {dims:n,zeros,dofs}=rig
 if(system&&n!==system.dims)throw RangeError('Unexpected joint system size')
 const A=system?.matrix??new Float64Array(n*n),rhs=system?.rhs??zeros(),step=zeros(),J=zeros()
 const lo=zeros(),hi=zeros(),prior=zeros(),before=zeros(),all=dofs.map(d=>d.i)
 let loads=null,total=0
 const holdPoint=vec(),normalInBody=vec(),inverse=quat(),solePoint=vec()
 // Plane contact is a surface constraint. The material supporting a
 // rolling shoe changes during a solve. Re-evaluate the support map in
 // each Newton step, rather than driving the ankle itself into the floor.
 function planeContact(t,b){
    const c=t.plane
    normalInBody.copy(c.normal).applyQuaternion(inverse.copy(b.q).invert())
    let best=Infinity
    for(const v of c.cloud){
       if(c.bounds){
          const {min,max}=c.bounds
          rig.point(b,v,point)
          if(point.x<min.x||point.y<min.y||point.z<min.z||point.x>max.x||point.y>max.y||point.z>max.z)continue
       }
       const z=normalInBody.dot(v)
       if(z<best){best=z;solePoint.copy(v)}
    }
    if(!Number.isFinite(best))return
    if(c.width)solePoint.x=-clamp(normalInBody.x/.0017,-1,1)*c.width
    rig.point(b,solePoint,point)
    const gap=c.height-c.normal.dot(point)
    if(gap>0||!c.unilateral)equation(b,point,c.normal,gap,c.strength,t,null)
 }
 const held=new Uint8Array(n),self=capsules(rig)
 const Jx=zeros(),Jy=zeros(),Jz=zeros()
 let reduced=null
 const arms=dofs.filter(d=>/^(clavicle|arm|fore|hand|lumbar|chest|neck)/.test(d.name))
 const weights=Float64Array.from(dofs,d=>d.i<3?6:d.i<6?.53:/chest|lumbar|neck/.test(d.name)?.21:.059)
 function equation(body,site,axis,err,w,task,reference){
   J.fill(0)
   let set=all
   if(body){
     row(rig,body,site,axis,J)
     set=body.chain
   }else{
     for(const b of rig.parts)row(rig,b,b.com,axis,J,b.mass/total)
     for(const item of loads)if(item?.mass>0){
        const b=rig.byName[item.body]
        row(rig,b,rig.point(b,item.at||zero,holdPoint),axis,J,item.mass/total)
     }
   }
   if(reference){
     // Both ends are mobile. The object carried by the reference
     // palm shares its translational AND angular Jacobians. Nothing
     // in this equation pins either hand to the world.
     row(rig,reference,site?referencePoint:null,axis,J,-1)
     set=all
   }
   if(task.from!=null)for(const j of set)if(j<task.from)J[j]=0
   const amount=clamp(err,-.28,.28)*w
   for(const j of set)rhs[j]+=J[j]*amount
   outer(A,J,set,w,n)
 }
 // Orthogonal world axes share one site and one chain. Evaluate each angular
 // derivative once and accumulate X, Y and Z in the original arithmetic
 // order. Rotating reference sockets, planes and custom bases still use row().
 function cartesian(chain,site,weight,scale,from){
   const ax=weight*(scale?scale[0]:1),ay=weight*(scale?scale[1]:1),az=weight*(scale?scale[2]:1)
   const fx=clamp(error.x,-.28,.28)*ax,fy=clamp(error.y,-.28,.28)*ay,fz=clamp(error.z,-.28,.28)*az
   let start=0
   if(from!=null)while(start<chain.length&&chain[start]<from)start++
   for(let a=start;a<chain.length;a++){
     const i=chain[a],d=dofs[i],w=d.worldAxis
     let x=w.x,y=w.y,z=w.z
     if(site&&d.angular){
       const p=d.body.pos,u=site.x-p.x,v=site.y-p.y,t=site.z-p.z
       x=w.y*t-w.z*v;y=w.z*u-w.x*t;z=w.x*v-w.y*u
     }else if(!site&&!d.angular)x=y=z=0
     Jx[a]=x;Jy[a]=y;Jz[a]=z
     let force=rhs[i]
     if(ax>0)force+=x*fx
     if(ay>0)force+=y*fy
     if(az>0)force+=z*fz
     rhs[i]=force
     const sx=ax>0?x*ax:0,sy=ay>0?y*ay:0,sz=az>0?z*az:0
     const base=i*n
     for(let b=start;b<=a;b++){
       const addr=base+chain[b]
       let m=A[addr]
       if(sx!==0)m+=sx*Jx[b]
       if(sy!==0)m+=sy*Jy[b]
       if(sz!==0)m+=sz*Jz[b]
       A[addr]=m
     }
   }
 }
 function goal(t){
   const b=t.body?rig.byName[t.body]:null
   const ref=t.relativeTo?rig.byName[t.relativeTo]:null
   if(t.relativeTo&&!ref||t.body&&!b)throw Error('Unknown target frame')
   if(t.plane?.strength>0&&b)planeContact(t,b)
   if(t.position){
      if(!b)systemCenter(rig,loads,point,holdPoint)
      else rig.point(b,t.local||zero,point)
      // In a world-oriented two-point hold only the translation of the
      // reference socket follows the carrier. A rotating attachment
      // instead passes its entire offset in the reference frame.
      if(ref)rig.point(ref,t.relativeLocal||t.position,referencePoint)
      error.subVectors(ref?referencePoint:t.position,point)
      if(ref&&t.relativeLocal)error.add(t.position)
      // A bent arm can also satisfy a grip on the opposite side of the
      // shoulder. Leave a slack band for contact, then increase the
      // restoring moment only when the bend plane is actually escaping.
      let weight=t.weight??1
      // Unilateral contact always prevents penetration. A second
      // normal force can press a pad against that surface only after
      // its working face has turned toward the surface.
      if(t.capture&&t.rotation&&b){
         const w=clamp((Math.abs(t.rotation.dot(b.q))-t.capture)/(.949-t.capture),0,1)
         weight*=w*w*(3-2*w)
      }
      if(t.tension>0&&t.slack>0){
         const t1=clamp((error.length()-t.slack)/t.slack,0,1)
         weight+=t.tension*t1*t1*(3-2*t1)
      }
      if(b&&!ref&&!t.basis)cartesian(b.chain,point,weight,t.scale,t.from)
      else for(let j=0;j<3;j++){
        const strength=weight*(t.scale?t.scale[j]:1)
        if(strength>0){
           const axis=t.basis?.[j]||axes[j]
           equation(b,point,axis,error.dot(axis),strength,t,ref)
        }
      }
   }
   // An angular cone can span several individually valid joints. Act
   // only along the excess rotation and let both endpoints yield in the
   // same solve as hands, feet and their support planes. Setting a goal
   // on the end quaternion alone would also resist allowed motion.
   if(t.cone&&b&&ref&&t.cone.weight>0&&Math.abs(ref.q.dot(b.q))<t.cone.cosHalf){
      angular(ref.q,b)
      const d=error.length()
      if(d>t.cone.radians)equation(b,null,error.multiplyScalar(1/d),d-t.cone.radians,t.cone.weight,t,ref)
   }
   if(t.rotation&&b){
      angular(ref?referenceRotation.copy(ref.q).multiply(t.rotation):t.rotation,b)
      if(!ref)cartesian(b.chain,null,t.orient??.26,t.angular,t.from)
      else for(let j=0;j<3;j++){
        const strength=(t.orient??.26)*(t.angular?t.angular[j]:1)
        if(strength>0)equation(b,null,axes[j],error.getComponent(j),strength,t,ref)
      }
   }
 }
 function separation(body,site,dir,gap,b,pt,tool=false){
    const freeHand=body.id.startsWith('hand')&&!b.id.startsWith('hand')
    const clearance=(tool?.009:freeHand?.012:.005)-gap
    if(clearance<=0)return
    J.fill(0);row(rig,body,site,dir,J)
    row(rig,b,pt,dir,J,-1)
    const weight=tool?136:gap<0?31:5
    const amount=clamp(clearance,0,.04)*weight
    for(let i=0;i<n;i++){
       if(!J[i])continue
       rhs[i]+=J[i]*amount
       const off=i*n,scale=weight*J[i]
       for(let j=0;j<=i;j++)A[off+j]+=scale*J[j]
    }
 }
 function normal(q,goals,tuning){
   const bias=tuning.prior||weights,lambda=tuning.damping??.0066,inertia=tuning.inertia??.009
   A.fill(0);rhs.fill(0)
   for(let i=0;i<n;i++){
      const w=bias[i],a=i===3?wrap(prior[i]-q[i]):prior[i]-q[i]
      A[i*(n+1)]=w+lambda+inertia
      rhs[i]=w*a+inertia*(before[i]-q[i])
   }
   for(const t of goals)goal(t)
   if(tuning.motion){
      for(const m of tuning.motion){
         if(m.rotation){
            if(Math.abs(m.rotation.dot(m.body.q))>=m.dot)continue
            angular(m.rotation,m.body)
         }else error.subVectors(m.p,m.body.pos)
         const len=error.length()
         if(len<=m.limit)continue
         equation(m.body,m.rotation?null:m.body.pos,error.multiplyScalar(1/len),len-m.limit,m.w,m,null)
      }
   }
   if(tuning.self!==false)self(separation,loads,true)
   // A limited joint only contributes the part of a correction that it
   // can realise. On the next iteration its neighbours take the residual.
   envelopes(rig,q,lo,hi)
   // Intersect a live motor's travel interval with the anatomical stops
   // inside the reduced solve. If a moving stop overtakes the interval,
   // anatomy wins. Other links absorb the remaining contact error.
   if(tuning.interval){
      const {min,max}=tuning.interval
      for(let i=0;i<n;i++){
         const a=Math.max(lo[i],min[i]),b=Math.min(hi[i],max[i])
         if(a<=b){lo[i]=a;hi[i]=b}
         else if(min[i]>hi[i])lo[i]=hi[i]
         else hi[i]=lo[i]
      }
   }
   if(tuning.reserve>0){
      // A reach used for prolonged support needs reserve at both
      // ends of the range. A soft energy is zero in the interior.
      // The underlying anatomical stops and live impulses are unchanged.
      const level=tuning.reserve
      for(const d of arms){
         const i=d.i,gap=(hi[i]-lo[i])*(d.name.startsWith('hand')?.211:.152)
         const x=clamp(q[i],lo[i]+gap,hi[i]-gap)-q[i]
         if(!x)continue
         const w=level*(d.name.startsWith('hand')?1.06:/^(lumbar|chest|neck)/.test(d.name)?1.83:.47)
         A[i*(n+1)]+=w;rhs[i]+=x*w
      }
   }
   if(tuning.bounded){
      if(system){system.project(q,lo,hi,step);return}
      reduced??=boxProjection(rig)
      reduced(A,rhs,q,lo,hi,step)
      return
   }
   for(let i=0;i<n;i++){
      if((q[i]<=lo[i]+.0001&&rhs[i]<0)||(q[i]>=hi[i]-.0001&&rhs[i]>0)||held[i]){
         A[i*(n+1)]+=320
         held[i]=0
      }
   }
   if(system)system.solve(step)
   else{factor(A,n);solve(A,rhs,step)}
 }
 function fit(q,reference,goals,opts={}){
   loads=listLoads(opts.load);total=rig.profile.mass
   for(const item of loads)if(item?.mass>0)total+=item.mass
   prior.set(reference);before.set(q);held.fill(0)
   const amount=opts.amount??.862,passes=opts.passes??5
   for(let iter=0;iter<passes;iter++){
      rig.fk(q);normal(q,goals,opts)
      let big=0
      for(let i=0;i<n;i++){
         const limit=i<3?.094:.333
         let d=clamp(step[i]*amount,-limit,limit)
         const next=q[i]+d
         if(next<lo[i]||next>hi[i])held[i]=1
         d=clamp(next,lo[i],hi[i])-q[i]
         q[i]+=d
         big=Math.max(big,Math.abs(d))
      }
      admissible(rig,q,lo,hi)
      if(big<.00007)break
   }
   rig.fk(q)
   return q
 }
 return {fit,weights}
}


// Optional high-accuracy solve for contact retargeting. Bound coordinates
// become equalities in the next reduced solve. Once a free solution is
// feasible, inspect multiplier signs to release stops which should open.
// Keeps singular wrists and end-of-range ankles from simply clipping a
// full-space solution and discarding the residual at each iteration.
export function boxProjection({dims:n,zeros}){
 const H=new Float64Array(n*n),r=zeros(),free=zeros(),low=zeros(),high=zeros()
 const pin=new Int8Array(n)
 return function minimise(A,rhs,q,lo,hi,x){
    pin.fill(0);x.fill(0)
    for(let j=0;j<n;j++){
       const radius=j<3?.094:.333
       low[j]=Math.max(-radius,lo[j]-q[j])
       high[j]=Math.min(radius,hi[j]-q[j])
    }
    // Exactly one joint stop changes after each pivot. In the lower
    // factor, columns left of that joint stay valid except on its own
    // row. Rebuild that row and the trailing triangle in the original
    // arithmetic order. Always recompute the RHS from the original A.
    let pivot=-1
    for(let pass=0;pass<2*n+4;pass++){
       r.set(rhs)
       if(!pass){H.set(A);factor(H,n)}
       else{
         for(let i=0;i<n;i++){
            if(!pin[i])continue
            for(let j=0;j<n;j++)if(!pin[j])r[j]-=A[i>=j?n*i+j:n*j+i]*x[i]
            r[i]=x[i]
         }
         for(let i=pivot;i<n;i++){
            const base=i*n
            if(pin[i]){
              if(i===pivot){H.fill(0,base,base+i);H[base+i]=1}
              continue
            }
            for(let j=i===pivot?0:pivot;j<=i;j++){
              if(pin[j]){H[base+j]=0;continue}
              const row=j*n
              let s=A[base+j]
              for(let k=0;k<j;k++)s-=H[base+k]*H[row+k]
              H[base+j]=i===j?1/Math.sqrt(Math.max(1e-12,s)):s*H[row+j]
            }
         }
       }
       solve(H,r,free)
       let scale=1,id=-1,direction=0
       for(let j=0;j<n;j++){
          if(pin[j])continue
          const v=free[j]-x[j]
          const t=v>1e-10?(high[j]-x[j])/v:v< -1e-10?(low[j]-x[j])/v:2
          if(t<scale){scale=t;id=j;direction=v>0?-1:1}
       }
       for(let j=0;j<n;j++)if(!pin[j])x[j]+=scale*(free[j]-x[j])
       if(id>=0){
          pivot=id;pin[id]=direction;x[id]=direction<0?high[id]:low[id]
          continue
       }
       let worst=-1e-8
       for(let i=0;i<n;i++){
          if(!pin[i])continue
          let gradient=-rhs[i]
          for(let j=0;j<n;j++)gradient+=(i>=j?A[n*i+j]:A[n*j+i])*x[j]
          if(gradient*pin[i]<worst){worst=gradient*pin[i];id=i}
       }
       if(id<0)return
       pivot=id;pin[id]=0
    }
 }
}
