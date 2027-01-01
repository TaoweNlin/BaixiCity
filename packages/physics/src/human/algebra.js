// Lower-triangular symmetric systems. Factoring once permits application
// of the *same* inverse inertia to every contact and angular stop.
export function factor(A,n){
 for(let j=0;j<n;j++){
   const r=j*n
   for(let k=0;k<=j;k++){
     const row=k*n
     let s=A[r+k]
     for(let l=0;l<k;l++)s-=A[r+l]*A[row+l]
     A[r+k]=j===k?1/Math.sqrt(Math.max(1e-12,s)):s*A[row+k]
   }
 }
}
export function solve(L,b,x){
 const n=b.length
 for(let i=0;i<n;i++){
   const row=i*n
   let v=b[i]
   for(let j=0;j<i;j++)v-=x[j]*L[row+j]
   x[i]=v*L[row+i]
 }
 for(let i=n-1;i>=0;i--){
   let v=x[i]
   for(let j=i+1;j<n;j++)v-=x[j]*L[j*n+i]
   x[i]=v*L[i*n+i]
 }
 return x
}
export function outer(A,u,set,k,n){
 for(let a=0;a<set.length;a++){
   const i=set[a],row=i*n,s=u[i]*k
   if(s===0)continue
   for(let b=0;b<=a;b++){
     const j=set[b]
     A[row+j]+=s*u[j]
   }
 }
}
export function dot(a,b){
 let f=0
 for(let i=0;i<a.length;i++)f+=a[i]*b[i]
 return f
}
export function add(a,b,k){
 for(let i=0;i<a.length;i++)a[i]+=b[i]*k
}
// Scalar component of the linear or angular velocity Jacobian.
export function row(rig,body,pos,axis,out,scale=1){
 const {dofs}=rig
 for(const i of body.chain){
    const {worldAxis:w,angular:a,body:link}=dofs[i]
    if(!pos){if(a)out[i]+=scale*axis.dot(w);continue}
    if(!a){out[i]+=scale*axis.dot(w);continue}
    const x=pos.x-link.pos.x,y=pos.y-link.pos.y,z=pos.z-link.pos.z
    out[i]+=scale*(axis.x*(w.y*z-w.z*y)+axis.y*(w.z*x-w.x*z)+axis.z*(w.x*y-w.y*x))
 }
 return out
}
