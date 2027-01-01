import test from 'node:test'
import assert from 'node:assert/strict'
import {boxProjection} from '../src/human/tasks.js'
import {createJointSystem,makeSkeleton,humanProfile,factorNormal,solveNormal} from '../src/index.js'

test('joint solver agrees exactly with the ordered active-set projection and SPD factor',()=>{
 let key=191
 const random=()=>((key=(Math.imul(1664525,key)+1013904223)>>>0)/2147483648-1)
 const human=makeSkeleton(humanProfile())
 for(const n of [1,2,3,9,24,37,51,human.dims,63,64]){
   const compiled=createJointSystem(n),zeros=()=>new Float64Array(n)
   assert.ok(compiled)
   const plain=boxProjection({zeros,dims:n})
   const {matrix:A,rhs}=compiled,q=zeros(),lo=zeros(),hi=zeros(),a=zeros(),b=zeros()
   const scratch=new Float64Array(n*n)
   for(let v=0;v<5;v++){
     for(let i=0;i<n;i++){
       q[i]=random()
       let sum=0
       for(let j=0;j<i;j++){
         const s=v===2&&random()<0?0:random()/n
         A[i*n+j]=s
         sum+=Math.abs(s)
       }
       A[i*n+i]=sum+.9
       rhs[i]=random()*(v===0?.012:.23)
       lo[i]=q[i]-(v===3?.008:.15)
       hi[i]=q[i]+(v===4?.006:.11)
     }
     scratch.set(A)
     plain(scratch,rhs,q,lo,hi,a)
     compiled.project(q,lo,hi,b)
     assert.deepEqual(b,a)
     assert.deepEqual(A,scratch)
     factorNormal(scratch,n);solveNormal(scratch,rhs,a)
     compiled.solve(b)
     assert.deepEqual(A,scratch)
     assert.deepEqual(b,a)
   }
 }
 assert.equal(createJointSystem(65),null)
 assert.equal(createJointSystem(0),null)
})
