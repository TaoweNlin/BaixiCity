// Frozen reference implementation for the active-set regression.
import {factor,solve} from '../packages/physics/src/human/algebra.js'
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
    for(let pass=0;pass<2*n+4;pass++){
       H.set(A);r.set(rhs)
       for(let i=0;i<n;i++){
          if(!pin[i])continue
          for(let j=0;j<n;j++){
             const offset=i>=j?n*i+j:n*j+i
             if(!pin[j])r[j]-=H[offset]*x[i]
             H[offset]=0
          }
          H[i*(n+1)]=1;r[i]=x[i]
       }
       factor(H,n);solve(H,r,free)
       let scale=1,id=-1,direction=0
       for(let j=0;j<n;j++){
          if(pin[j])continue
          const v=free[j]-x[j]
          const t=v>1e-10?(high[j]-x[j])/v:v< -1e-10?(low[j]-x[j])/v:2
          if(t<scale){scale=t;id=j;direction=v>0?-1:1}
       }
       for(let j=0;j<n;j++)if(!pin[j])x[j]+=scale*(free[j]-x[j])
       if(id>=0){
          pin[id]=direction;x[id]=direction<0?high[id]:low[id]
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
       pin[id]=0
    }
 }
}