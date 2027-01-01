import {clamp} from './skeleton.js'
import {solve,factor,add,dot} from './algebra.js'
import {coneProjector} from './wrench.js'

// Configurable peak moments (Nm) for the game controller at 57 kg.
// They bound active drive, not passive stop/contact impulses. Capacities
// scale with measured lever lengths. No world-space root actuator exists.
const envelope={
 lumbar:[93,171,128],chest:[81,136,111],neck:[24,29,22],head:[14,18,17],
 clavicle:[44,49],arm:[67,57,39],fore:[49,18],hand:[12,14],
 thigh:[229,176,104],shin:[192],foot:[48,121,52]
}
export function strengthProfile(rig){
 const {profile:p}=rig
 const mass=p.mass/57,arm=(p.upper+p.lower)/.506,leg=(p.thigh+p.shin)/.907
 const torso=(p.waist.length()+p.chest.length())/.413
 const scale={lumbar:torso,chest:torso,neck:p.head.length()/.14,head:p.head.length()/.14,
    clavicle:arm,arm,fore:arm,hand:arm,thigh:leg,shin:leg,foot:leg}
 return Float64Array.from(rig.dofs,d=>{
    if(d.i<6)return 0
    const name=d.body.id.replace(/[LR]$/,'')
    return mass*scale[name]*envelope[name][d.i-d.body.first]
 })
}
// A saturated joint adds a row to the contact problem. The pressure
// distribution can move within a planted sole or redistribute between
// feet before less important tasks (a free arm) are allowed to yield.
// Solve the resulting mixed inequality problem by a primal active set.
export function createActuators(rig){
 const {dims:n,zeros}=rig,capacity=strengthProfile(rig)
 const row=Array.from({length:n},zeros),basis=Array.from({length:n},zeros)
 const bound=zeros(),limit=zeros(),known=new Uint8Array(n),valid=new Uint8Array(n)
 const scratch=zeros(),free=zeros(),order=[0,1,2,3,4,5],sign=zeros()
 const pool=new Map()
 function workspace(m){
   let pack=pool.get(m)
   if(!pack){
      const vec=()=>new Float64Array(m)
      const contacts=Array.from({length:10},()=>({project:[vec(),vec(),vec()]}))
      pool.set(m,pack={S:new Float64Array(m*m),r:vec(),x:vec(),targets:contacts,list:[],project:coneProjector(m)})
   }
   return pack
 }
 function apply(M,W,U,desired,effort,cmd,record,h,contacts,base,impulseLimit,H,rhs){
    const power=Math.max(0,cmd.power??1)*(cmd.strength??1)
    let peak=0
    for(let i=6;i<n;i++){
       limit[i]=capacity[i]*power*Math.max(0,cmd.capacity?.[i]??1)
       peak=Math.max(peak,Math.abs(effort[i])/Math.max(.001,limit[i]))
    }
    record.unconstrained=record.maxTorque
    record.peakRatio=peak;record.saturated=0;record.saturationError=0
    if(peak<=1)return
    for(let k=0;k<6;k++){
       row[k]=H[k];basis[k]=U[k];bound[k]=0
    }
    order.length=6;valid.fill(0);known.fill(0)
    solve(W,rhs,free)
    for(let iter=0;iter<31;iter++){
       let i=-1,violation=1.000002
       for(let k=6;k<n;k++){
          if(known[k])continue
          const ratio=Math.abs(effort[k])/Math.max(1e-9,limit[k])
          if(ratio>violation){i=k;violation=ratio}
       }
       if(i>=0){
          if(!valid[i]){
             for(let j=0;j<n;j++)row[i][j]=j<=i?M[i*n+j]:M[j*n+i]
             solve(W,row[i],basis[i]);valid[i]=1
          }
          sign[i]=Math.sign(effort[i]);bound[i]=sign[i]*limit[i]
          order.push(i);known[i]=1
       }else if(iter===0)break
       const size=order.length
       const {S:K,x,r,project,list,targets}=workspace(size)
       for(let j=0;j<size;j++){
          const k=order[j]
          r[j]=base[k]+h*bound[k]-dot(row[k],free)
          for(let m=0;m<=j;m++)K[size*j+m]=dot(row[k],basis[order[m]])
       }
       list.length=0
       for(let j=0;j<contacts.length;j++){
          const t=targets[j],c=contacts[j]
          t.lambda=c.lambda;t.mu=c.mu
          for(let a=0;a<3;a++)for(let m=0;m<size;m++)t.project[a][m]=c.vectors[a][order[m]]
          list.push(t)
       }
       factor(K,size)
       project(K,r,list,impulseLimit)
       solve(K,r,x)
       desired.set(free)
       for(let k=0;k<size;k++)add(desired,basis[order[k]],x[k])
       scratch.set(base)
       for(const c of contacts)for(let k=0;k<3;k++)add(scratch,c.vectors[k],c.lambda[k])
       let excess=0
       record.rootResidual=0
       for(let j=0;j<n;j++){
          let impulse=-scratch[j]
          const off=j*n
          for(let k=0;k<=j;k++)impulse+=M[off+k]*desired[k]
          for(let k=j+1;k<n;k++)impulse+=M[k*n+j]*desired[k]
          if(j<6)record.rootResidual=Math.max(record.rootResidual,Math.abs(impulse))
          else{
             effort[j]=impulse/h
             excess=Math.max(excess,Math.abs(effort[j])-limit[j])
          }
       }
       // Release an active bound if its multiplier points inward.
       let drop=-1,wrong=.00001
       for(let k=6;k<size;k++){
          const u=order[k],v=sign[u]*x[k]
          if(v>wrong){wrong=v;drop=k}
       }
       if(drop>=0&&iter<17){
          known[order[drop]]=0;order.splice(drop,1)
       }else if(excess<.0001)break
    }
    record.saturated=order.length-6;record.maxTorque=0
    for(let i=6;i<n;i++){
       const value=clamp(effort[i],-limit[i],limit[i])
       record.saturationError=Math.max(record.saturationError,Math.abs(effort[i]-value))
       effort[i]=value;record.maxTorque=Math.max(record.maxTorque,Math.abs(value))
    }
 }
 return {apply,capacity}
}