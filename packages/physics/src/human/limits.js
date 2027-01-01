import {clamp,rad,alpha} from './skeleton.js'
// The admissible set depends on posture. Independent XYZ boxes would
// allow a shoulder to roll through the chest and a foot to yaw at an
// extended knee. Hinge coordinates never acquire a second rotation axis.
export function makeLimitJacobian(rig){
 return {lo:rig.zeros(),hi:rig.zeros(),lower:new Int16Array(rig.dims),upper:new Int16Array(rig.dims)}
}
function slope(a,b,v){
 const x=clamp((v-a)/(b-a),0,1)
 return rad*6*x*(1-x)/(b-a)
}
export function envelopes(rig,q,a,b,jac){
 for(const d of rig.dofs){a[d.i]=d.lo;b[d.i]=d.hi}
 const id=rig.byName
 for(const side of ['R','L']){
   const h=id['thigh'+side].first,k=id['shin'+side].first,f=id['foot'+side].first
   const u=id['arm'+side].first,e=id['fore'+side].first,w=id['hand'+side].first
   const knee=alpha(.16,1.24,q[k]),reach=alpha(.23,1.81,q[u])
   b[h]=(118+22*alpha(.10,1.59,q[k]))*rad
   a[h+1]=(-19-7*knee)*rad
   b[h+1]=(49+14*alpha(.08,1.38,q[h]))*rad
   const flex=alpha(1.78,2.48,q[h])
   a[h+2]=(-39+18*flex)*rad
   b[h+2]=(49+8*knee)*rad
   a[f]=(-12-7*knee)*rad;b[f]=(15+8*knee)*rad
   a[f+1]=(-21-15*knee)*rad
   const flat=alpha(26*rad,58*rad,Math.abs(q[f+1]))
   a[f+2]=(-19+8*flat)*rad;b[f+2]=(24-9*flat)*rad
   a[u+1]=(-12-44*reach)*rad
   a[u+2]=(-84+16*alpha(1.84,2.75,q[u]))*rad
   const carry=alpha(1.76,2.55,q[e])
   a[e+1]=(-84+8*carry)*rad
   b[e+1]=(88-8*carry)*rad
   const bent=alpha(.31,1.12,Math.abs(q[w+1]))
   a[w]=(-28+11*bent)*rad;b[w]=(34-13*bent)*rad
   if(jac){
      // Each moving boundary depends on a neighbouring coordinate.
      // Its stop must send an equal generalised impulse into that
      // coordinate too, e.g. ankle dorsiflexion as the knee straightens.
      const {lower:l,upper:r,lo,hi}=jac
      const K=slope(.16,1.24,q[k])
      r[h]=k;hi[h]=22*slope(.10,1.59,q[k])
      l[h+1]=k;lo[h+1]=-7*K
      r[h+1]=h;hi[h+1]=14*slope(.08,1.38,q[h])
      l[h+2]=h;lo[h+2]=18*slope(1.78,2.48,q[h])
      r[h+2]=k;hi[h+2]=8*K
      l[f]=r[f]=k;lo[f]=-7*K;hi[f]=8*K
      l[f+1]=k;lo[f+1]=-15*K
      const A=slope(26*rad,58*rad,Math.abs(q[f+1]))*Math.sign(q[f+1])
      l[f+2]=r[f+2]=f+1;lo[f+2]=8*A;hi[f+2]=-9*A
      l[u+1]=u;lo[u+1]=-44*slope(.23,1.81,q[u])
      l[u+2]=u;lo[u+2]=16*slope(1.84,2.75,q[u])
      l[e+1]=r[e+1]=e;lo[e+1]=8*slope(1.76,2.55,q[e]);hi[e+1]=-lo[e+1]
      const W=slope(.31,1.12,Math.abs(q[w+1]))*Math.sign(q[w+1])
      l[w]=r[w]=w+1;lo[w]=11*W;hi[w]=-13*W
   }
 }
}
// Project desired coordinates only. Simulated joint stops use unilateral
// impulses at the current coupled limit, including neighbouring links.
export function admissible(rig,q,lo=rig.zeros(),hi=rig.zeros()){
 for(let j=0;j<2;j++){
   envelopes(rig,q,lo,hi)
   for(let i=0;i<q.length;i++)q[i]=clamp(q[i],lo[i],hi[i])
   for(const side of ['R','L']){
     const a=rig.byName['arm'+side].first
     const r=Math.hypot(q[a],q[a+1]),bound=166*rad
     if(r>bound){q[a]*=bound/r;q[a+1]*=bound/r}
   }
 }
 return q
}
