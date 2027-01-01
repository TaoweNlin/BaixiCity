// ArcForge 2.1. Curves may be driven by time, gait phase or any continuous
// rig control. The clip contains values and tangents in interval units.
// Keeping these independent of frame rate allows a solver to retain its own
// clocks, contact constraints, facial animation and per-character proportions.
const finite=(x,name)=>{if(!Number.isFinite(x))throw RangeError('Invalid '+name);return x}
function topology(width,steps,quaternions){
 if(!Number.isSafeInteger(width)||width<1||!Number.isSafeInteger(steps)||steps<4||
    steps*width>0x3fffffe)throw RangeError('Invalid channel layout')
 const occupied=new Set()
 for(const j of quaternions){
   if(!Number.isSafeInteger(j)||j<0||j+4>width)throw RangeError('Invalid quaternion offset')
   for(let i=0;i<4;i++){
     if(occupied.has(j+i))throw RangeError('Overlapping quaternion channels')
     occupied.add(j+i)
   }
 }
}
function unit(a,j,sign=1){
 const x=a[j],y=a[j+1],z=a[j+2],w=a[j+3]
 const d=x*x+y*y+z*z+w*w
 if(!(d>1e-20)||!Number.isFinite(d))throw RangeError('Invalid quaternion sample')
 const k=sign/Math.sqrt(d)
 a[j]=x*k;a[j+1]=y*k;a[j+2]=z*k;a[j+3]=w*k
}
const dot=(a,i,j)=>a[i]*a[j]+a[i+1]*a[j+1]+a[i+2]*a[j+2]+a[i+3]*a[j+3]
export function bakeChannels({start=0,end=1,steps=128,width,loop=false,quaternions=[],evaluate}){
 topology(width,steps,quaternions)
 if(finite(end,'end')<=finite(start,'start'))throw RangeError('Invalid interval')
 const stride=2*width,data=new Float64Array((steps+1)*stride)
 const out=new Float64Array(width)
 for(let i=0;i<=steps;i++){
   const index=i*stride
   out.fill(NaN)
   evaluate(i===steps?end:start+(end-start)*i/steps,out)
   for(let k=0;k<width;k++)data[index+k]=finite(out[k],'channel '+k)
   for(const q of quaternions){
     const j=index+q
     unit(data,j,i&&dot(data,j-stride,j)<0?-1:1)
   }
 }
 const sign=new Int8Array(width).fill(1)
 if(loop){
   const last=steps*stride
   // A cyclic orientation may turn through 360 degrees, ending at -q.
   // Keep its unwrapped sign for the tangent on either side of the seam.
   for(const q of quaternions)if(dot(data,q,q+last)<0)sign.fill(-1,q,q+4)
   for(let j=0;j<width;j++){
     if(Math.abs(data[last+j]-sign[j]*data[j])>1e-7)throw RangeError('Discontinuous loop')
     data[last+j]=sign[j]*data[j]
   }
 }
 for(let j=0;j<width;j++){
   const read=k=>k<0?sign[j]*data[(k+steps)*stride+j]:k>steps?sign[j]*data[(k-steps)*stride+j]:data[k*stride+j]
   for(let i=0;i<=steps;i++){
     let d
     if(!loop&&(i===0||i===steps)){
       const a=i===0?1:-1
       d=a*(-25*read(i)+48*read(i+a)-36*read(i+2*a)+16*read(i+3*a)-3*read(i+4*a))/12
     }else if(!loop&&(i===1||i===steps-1)){
       const a=i===1?1:-1
       d=a*(-3*read(i-a)-10*read(i)+18*read(i+a)-6*read(i+2*a)+read(i+3*a))/12
     }else d=(read(i-2)-8*read(i-1)+8*read(i+1)-read(i+2))/12
     data[i*stride+width+j]=finite(d,'channel tangent')
   }
 }
 return {version:1,start,end,steps,width,loop:!!loop,quaternions:[...quaternions],data}
}

// Bind once per clip, then reuse the allocation-free sampler for every
// skeleton. Outside a clamped clip, callers can elect to use a live solver.
export function bindChannels(clip){
 const {version,start,end,steps,width,loop,quaternions,data}=clip
 if(version!==1||finite(end,'end')<=finite(start,'start'))throw RangeError('Invalid baked clip')
 topology(width,steps,quaternions)
 const stride=2*width,scale=steps/(end-start)
 if(!(data instanceof Float64Array)||data.length!==stride*(steps+1))throw RangeError('Invalid clip data')
 for(let j=0;j<data.length;j++)finite(data[j],'channel data')
 function sample(t,out,at=0){
   if(!Number.isFinite(t)||!Number.isSafeInteger(at)||at<0||out.length<at+width)throw RangeError('Invalid sample')
   let phase=(t-start)*scale
   if(loop)phase-=steps*Math.floor(phase/steps)
   else phase=Math.max(0,Math.min(steps,phase))
   const i=Math.min(steps-1,Math.floor(phase)),u=phase-i,lerp=u*u*(3-2*u)
   const a=u*(1-u)*(1-u),b=u*u*(u-1),p=i*stride,q=p+stride
   for(let j=0;j<width;j++){
     const x=data[p+j]
     out[at+j]=x+(data[q+j]-x)*lerp+a*data[p+width+j]+b*data[q+width+j]
   }
   for(let j=0;j<quaternions.length;j++)unit(out,at+quaternions[j])
   return out
 }
 return {width,start,end,loop,sample}
}
