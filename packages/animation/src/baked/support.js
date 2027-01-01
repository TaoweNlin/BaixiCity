// Bake a support hull per skin-weight group. Under a common affine transform
// no strictly interior sample can become the sole support of a plane. Keep
// every collinear/tied sample and original ordering for moving contact pins.
export function bakeSupportHull(points){
 const keep=new Uint8Array(points.length),groups=new Map()
 for(let i=0;i<points.length;i++){
   const {y,z,w}=points[i]
   if(!Number.isFinite(y)||!Number.isFinite(z)||!Number.isFinite(w))throw RangeError('Invalid support point')
   if(!groups.has(w))groups.set(w,[])
   groups.get(w).push(i)
 }
 for(const group of groups.values()){
   group.sort((a,b)=>points[a].z-points[b].z||points[a].y-points[b].y)
   const stack=[]
   for(const direction of [1,-1]){
     stack.length=0
     for(let n=0;n<group.length;n++){
       const i=group[direction>0?n:group.length-1-n],c=points[i]
       while(stack.length>1){
         const a=points[stack[stack.length-2]],b=points[stack[stack.length-1]]
         const cross=(b.z-a.z)*(c.y-a.y)-(b.y-a.y)*(c.z-a.z)
         // An uncertain sign should always retain the sample.
         if(cross>=-1e-13)break
         stack.pop()
       }
       stack.push(i)
     }
     for(const i of stack)keep[i]=1
   }
 }
 const indices=[]
 for(let i=0;i<keep.length;i++)if(keep[i])indices.push(i)
 return Uint32Array.from(indices)
}
