import {factor,solve,dot,add} from './algebra.js'
// Find the closest attainable ground wrench. The eight rays at a heel
// or toe form an inscribed friction cone, so no solution can exceed the
// circular Coulomb limit. The first six rows are momentum. At an
// actuator ceiling extra rows share the same contact-force basis.
function whiten(S,x){
 const d=x.length
 for(let i=0;i<d;i++){
   let t=x[i]
   for(let j=0;j<i;j++)t-=S[i*d+j]*x[j]
   x[i]=t*S[i*(d+1)]
 }
}
export function coneProjector(rank=6){
 const block=()=>new Float64Array(rank)
 const rays=[],active=[],whitened=block(),residual=block()
 const sides=8,cos=[],sin=[]
 for(let i=0;i<sides;i++){const a=i*2*Math.PI/sides;cos.push(Math.cos(a));sin.push(Math.sin(a))}
 // A feasible wrench has many realisations. A sparse cone fit alone
 // can push the shoes in opposite directions at the friction limit.
 // Resolve the same wrench a second time with a minimum load norm.
 const smooth=Array.from({length:10},()=>new Float64Array(3))
 const normal=new Float64Array(rank*rank),target=block(),dual=block(),check=block()
 function redistribute(supports,count){
   target.fill(0)
   let sum=0
   for(const [i,c] of supports.entries()){
      c.index=i
      sum+=c.lambda[1]
      for(let j=0;j<3;j++)add(target,c.project[j],c.lambda[j])
   }
   if(sum<1e-7)return
   for(let i=0;i<count;i++){
      const a=rays[i],p=a.raw
      p.set(a.contact.project[1])
      add(p,a.contact.project[0],a.x);add(p,a.contact.project[2],a.z)
      a.use=true
   }
   for(let iteration=0;iteration<12;iteration++){
      normal.fill(0)
      for(let i=0;i<count;i++){
         const a=rays[i]
         if(!a.use)continue
         const p=a.raw
         for(let j=0;j<rank;j++)for(let k=0;k<=j;k++)normal[rank*j+k]+=p[j]*p[k]
      }
      for(let i=0;i<rank;i++)normal[(rank+1)*i]+=1e-10
      factor(normal,rank);solve(normal,target,dual)
      for(let i=0;i<supports.length;i++)smooth[i].fill(0)
      let changed=0
      for(let i=0;i<count;i++){
         const a=rays[i],amount=dot(a.raw,dual)
         if(a.use!==(amount>0)){a.use=amount>0;changed++}
         if(!a.use)continue
         const out=smooth[a.contact.index]
         out[0]+=a.x*amount;out[1]+=amount;out[2]+=a.z*amount
      }
      if(!changed)break
   }
   check.set(target)
   for(let i=0;i<supports.length;i++)for(let j=0;j<3;j++)add(check,supports[i].project[j],-smooth[i][j])
   if(dot(check,check)<1e-14)for(let i=0;i<supports.length;i++)supports[i].lambda.set(smooth[i])
 }
 const K=new Float64Array(rank*rank),b=block(),result=block()
 const rhs=Array.from({length:rank+1},(_,n)=>b.subarray(0,n))
 const x=Array.from({length:rank+1},(_,n)=>result.subarray(0,n))
 return function project(S,r,supports,limit){
   whitened.set(r);whiten(S,whitened)
   let count=0
   for(const c of supports){
      c.lambda.fill(0)
      for(let i=0;i<sides;i++){
         let a=rays[count]
         if(!a)a=rays[count]={d:block(),raw:block()}
         a.contact=c;a.f=0;a.enabled=false;a.x=c.mu*cos[i];a.z=c.mu*sin[i]
         const {d}=a
         d.set(c.project[1])
         add(d,c.project[0],a.x);add(d,c.project[2],a.z)
         whiten(S,d)
         a.magnitude=Math.sqrt(dot(d,d))
         for(let j=0;j<rank;j++)d[j]/=a.magnitude
         count++
      }
   }
   active.length=0
   for(let iteration=0;iteration<rank*3+3;iteration++){
      residual.set(whitened)
      for(const a of active)add(residual,a.d,a.f)
      let next,min=-.000000001
      for(let i=0;i<count;i++){
         const a=rays[i]
         if(a.enabled)continue
         const slope=dot(a.d,residual)
         if(slope<min){min=slope;next=a}
      }
      if(!next||active.length>=rank)break
      next.enabled=true;active.push(next)
      for(let k=0;k<=rank;k++){
        const n=active.length
        if(!n)break
        for(let i=0;i<n;i++){
           const d=active[i].d
           b[i]=-dot(d,whitened)
           for(let j=0;j<i;j++)K[i*n+j]=dot(d,active[j].d)
           K[i*n+i]=1+1e-10
        }
        factor(K,n);solve(K,rhs[n],x[n])
        let cut=-1,t=1
        for(let i=0;i<n;i++){
           if(result[i]>0)continue
           const u=active[i].f/Math.max(1e-11,active[i].f-result[i])
           if(u<=t){t=u;cut=i}
        }
        for(let i=0;i<n;i++)active[i].f+=(result[i]-active[i].f)*t
        if(cut<0)break
        const drop=active.splice(cut,1)[0];drop.f=0;drop.enabled=false
      }
   }
   let total=0
   for(const a of active){
      const v=Math.max(0,a.f/a.magnitude),p=a.contact.lambda
      p[0]+=v*a.x;p[1]+=v;p[2]+=v*a.z;total+=v
   }
   redistribute(supports,count)
   const s=total>limit?limit/total:1
   for(const c of supports)for(let j=0;j<3;j++)add(r,c.project[j],c.lambda[j]*=s)
 }
}
