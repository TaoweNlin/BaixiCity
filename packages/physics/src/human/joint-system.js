import {jointCode} from './joint-binary.js'

// One reusable numeric workspace per live motor. The inertia and the IK
// solve never overlap: both may assemble their equations directly in the
// same memory. No per-iteration allocation or dense matrix copy across JS.
let code
function compile(){
 if(code!==undefined)return code
 try{
   const bytes=typeof Uint8Array.fromBase64==='function'?Uint8Array.fromBase64(jointCode):Uint8Array.from(atob(jointCode),c=>c.charCodeAt(0))
   code=new WebAssembly.Module(bytes)
 }catch{code=null}
 return code
}
export function createJointSystem(n){
 if(!Number.isInteger(n)||n<1||n>64)return null
 const program=compile()
 if(!program)return null
 const api=new WebAssembly.Instance(program).exports
 const views=(offset,count=n)=>new Float64Array(api.memory.buffer,api.data()+8*offset,count)
 const matrix=views(0,n*n),rhs=views(4096),lower=views(4160),upper=views(4224),x=views(4288)
 function solve(out){
    api.linear(n)
    out.set(x)
    return out
 }
 function project(q,lo,hi,out){
    for(let i=0;i<n;i++){
       const v=i<3?.094:.333
       lower[i]=Math.max(-v,lo[i]-q[i])
       upper[i]=Math.min(v,hi[i]-q[i])
    }
    api.bounded(n)
    out.set(x)
    return out
 }
 return {dims:n,matrix,rhs,solve,project}
}
