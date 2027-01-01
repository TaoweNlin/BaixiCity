// A ball joint linking two material points. Three scalar PGS rows
// converge poorly on long tools, so solve the 3x3 effective mass as a
// single block and limit the vector norm of the transmitted force.
// Forces act at a common site. Internal reactions cannot create net
// force or torque and are never counted as ground support.
import {vec,axes,clamp} from './skeleton.js'
import {row,solve,add,dot,factor} from './algebra.js'
const zero=vec()
export function socketBlock(rig){
 const {byName:B,zeros}=rig
 const diag=new Float64Array(9),rhs=new Float64Array(3),work=new Float64Array(3)
 const J=axes.map(zeros),z=axes.map(zeros)
 const a=vec(),b=vec(),site=vec(),bias=vec(),lambda=new Float64Array(3)
 const record={id:'',distance:0,force:vec(),limited:false}
 let limit=0,soft=0,dt=0
 function open(M,link,h){
    const A=B[link.body],peer=B[link.other]
    if(!A||!peer||A===peer)throw Error('Unknown or identical socket hosts')
    const k=link.stiffness??40000,d=link.damping??195
    if(!(k>0&&d>=0&&Number.isFinite(k+d)))throw Error('Invalid socket stiffness')
    dt=h;soft=1/(dt*(d+dt*k))
    limit=dt*(link.maxForce??170)
    rig.point(A,link.local||zero,a)
    rig.point(peer,link.at||zero,b)
    record.id=link.id||A.id+'-'+peer.id;record.distance=a.distanceTo(b)
    record.limited=false;lambda.fill(0);record.force.setScalar(0)
    site.lerpVectors(a,b,.5)
    bias.subVectors(b,a).multiplyScalar(k/(d+dt*k)).clampLength(0,link.speed??1.6)
    for(let i=0;i<3;i++){
       row(rig,A,site,axes[i],J[i].fill(0))
       row(rig,peer,site,axes[i],J[i],-1)
       solve(M,J[i],z[i])
       for(let j=0;j<=i;j++)diag[i*3+j]=dot(J[i],z[j])+(i===j?soft:0)
    }
    factor(diag,3)
    return record
 }
 function solveBlock(v){
    for(let i=0;i<3;i++)rhs[i]=bias.getComponent(i)-dot(J[i],v)-soft*lambda[i]
    solve(diag,rhs,work)
    for(let i=0;i<3;i++)work[i]+=lambda[i]
    const s=clamp(limit/Math.max(1e-12,Math.hypot(work[0],work[1],work[2])),0,1)
    record.limited=s<1
    for(let i=0;i<3;i++){
       const x=work[i]*s
       add(v,z[i],x-lambda[i])
       lambda[i]=x
    }
    record.force.fromArray(lambda).multiplyScalar(1/dt)
 }
 return {open,solve:solveBlock,record}
}