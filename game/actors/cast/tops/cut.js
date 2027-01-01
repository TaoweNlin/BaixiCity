// Pattern coordinates use the drafting sheet. A strip runs from the top
// down a garment and around it from the front to the right. The single
// Y inversion at export gives a counter-clockwise exterior.
import {rgb} from '../core.js'
export const pi=Math.PI,tau=Math.PI*2,signs=[-1,1]
export const mix=(a,b,t)=>a+(b-a)*t
export const clamp=(t,a=0,b=1)=>Math.max(a,Math.min(b,t))
export function ramp(a,b,x){const t=clamp((x-a)/(b-a));return t*t*(3-2*t)}
export const bell=t=>Math.exp(-t*t)
export const spot=(x,y,w,h)=>bell(x/w)*bell(y/h)
export const tint=(c,k)=>{const a=rgb(c);return [a[0]*k,a[1]*k,a[2]*k]}
export const dye=(a,b,k)=>{a=rgb(a);b=rgb(b);return a.map((v,i)=>mix(v,b[i],k))}
export const lerp3=(a,b,t)=>a.map((v,i)=>mix(v,b[i],t))
export const add=(a,b,f=1)=>a.map((v,i)=>v+f*b[i])
export const unit=v=>{const n=Math.hypot(...v)||1;return v.map(x=>x/n)}
export const cross=([x,y,z],[u,v,w])=>[y*w-z*v,z*u-x*w,x*v-y*u]
export function skin(a,b,t){
 if(t<=.001)return a
 if(t>=.999)return b
 const value={}
 for(const [entry,k] of [[a,1-t],[b,t]]){
   if(typeof entry==='string')value[entry]=(value[entry]||0)+k
   else for(const [name,v] of Object.entries(entry))value[name]=(value[name]||0)+v*k
 }
 return value
}
export function torso(F,y){
 const a=ramp(F?247:255,F?312:351,y)
 const b=ramp(F?304:351,F?341:426,y)
 return skin(skin('chest','spine',a),'hip',b)
}
// Monotone cubic drafting curves preserve narrow ring spacing, even
// where a full sleeve turns abruptly into a gathered band.
export function profile(rows){
 const end=rows.length-1
 const slopes=rows.slice(1).map((p,i)=>p.map((v,j)=>(v-rows[i][j])/(p[0]-rows[i][0])))
 const tangent=rows.map((p,i)=>p.map((_,j)=>{
    const a=slopes[Math.max(0,i-1)][j],b=slopes[Math.min(end-1,i)][j]
    return a*b>0?2*a*b/(a+b):0
 }))
 return y=>{
   let n=0
   while(n<end-1&&rows[n+1][0]<y)n++
   const a=rows[n],b=rows[n+1],span=b[0]-a[0]
   const t=clamp((y-a[0])/span),s=1-t
   const out=[]
   for(let i=1;i<a.length;i++)out.push(mix(a[i],b[i],t*t*(3-2*t))+span*t*s*(s*tangent[n][i]-t*tangent[n+1][i]))
   return out
 }
}
export function grid(b,columns,rows,sample,reverse=false,loop=false){
 const width=columns+(loop?0:1)
 let prev
 for(let j=0;j<=rows;j++){
   const current=[]
   for(let i=0;i<width;i++){
     const [p,c,w,edge=1]=sample(i/columns,j/rows,i,j)
     current.push(b.v(...p,c,w,{uv:[i/columns,j/rows],edge}))
   }
   if(prev)for(let i=0;i<columns;i++){
      const k=(i+1)%width
      if(reverse)b.q(prev[k],current[k],current[i],prev[i])
      else b.q(prev[i],current[i],current[k],prev[k])
   }
   prev=current
 }
}
export function ring(b,columns,rows,sample,reverse=false){
 grid(b,columns,rows,(u,v,i,j)=>sample(u*tau,v,i,j),reverse,true)
}
// A flat patch with rolled edges. Local u runs from the left seam to
// the right seam, v from the top to the bottom of the pocket or tag.
export function welt(b,nu,nv,point,base,dark,reverse=false){
 const rampU=[0,.09,.91,1],rampV=[0,.06,.94,1]
 grid(b,nu,nv,(u,v,i,j)=>{
    u=nu===3?rampU[i]:u;v=nv===3?rampV[j]:v
    const edge=i===nu||j===nv||i===0||j===0
    const [p,w]=point(u,v,edge?0:1)
    return [p,edge?dark:tint(base,1+.09*(1-u)),w,.5]
 },reverse)
}
export function stroke(b,n,line,colour,reverse=false){
 grid(b,1,n,(u,v)=>{
   const [p,w]=line(v,u-.5)
   return [p,typeof colour==='function'?colour(v,u):colour,w,0]
 },reverse)
}
export function cord(b,n,sides,track,width,tone){
 const path=Array.from({length:n+1},(_,j)=>track(j/n))
 let axis=[0,0,1]
 const rows=path.map(([p,w],j)=>{
   const dir=unit(add(path[Math.min(n,j+1)][0],path[Math.max(0,j-1)][0],-1))
   if(Math.abs(axis[0]*dir[0]+axis[1]*dir[1]+axis[2]*dir[2])>.98)axis=[1,0,0]
   const U=unit(cross(dir,axis))
   axis=unit(cross(U,dir))
   return [p,w,U,axis]
 })
 ring(b,sides,n,(a,t,i,j)=>{
   const [p,w,U,V]=rows[j],r=typeof width==='function'?width(t):width
   return [add(add(p,U,r*Math.sin(a)),V,r*Math.cos(a)),tint(tone,.83+.29*Math.cos(a)),w,.16]
 })
}
