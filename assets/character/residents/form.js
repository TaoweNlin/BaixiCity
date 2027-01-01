// A section table is a dress form in neutral body metres. Slots contain
// elevation, half-width, half-depth, longitudinal centre, lateral centre,
// and a squircle exponent. A single evaluator fits panels, piping,
// embroidery, pocket openings and the silhouette to the same curved body.
import {V,TAU,ink,blend,saturate,ease} from './tailor.js'
export const signed=(x,k)=>Math.sign(x)*Math.abs(x)**k
export function table(rows){
 const n=rows.length
 const slopes=rows.map((p,i)=>{
   const a=rows[Math.max(0,i-1)],b=rows[Math.min(n-1,i+1)]
   return p.map((x,k)=>{
     if(!i||i===n-1)return (b[k]-a[k])/(b[0]-a[0])
     const l=(x-a[k])/(p[0]-a[0]),r=(b[k]-x)/(b[0]-p[0])
     return l*r<=0?0:2*l*r/(l+r)
   })
 })
 return y=>{
   let j=1
   while(j<n-1&&rows[j][0]<y)j++
   const a=rows[j-1],b=rows[j],l=b[0]-a[0],t=saturate((y-a[0])/l)
   const p=slopes[j-1],q=slopes[j],u=t*t*(3.-2.*t),f=l*t*(1.-t)
   const out=[y]
   for(let i=1;i<a.length;i++)out.push(ease(a[i],b[i],u)+f*((1.-t)*p[i]-t*q[i]))
   return out
 }
}
export function form(b,rows,{node,color,material=0,shape=null,n=b.size(36,18,9),steps=b.size(2,1,1),edge=1,emit=true}={}){
 const normalized=rows.map(([y,w,d,z=0,x=0,power=1])=>[y,w,d,z,x,power])
 const profile=table(normalized)
 const fit=(a,y,lift=0,section=profile(y))=>{
   const [,w,d,cz,cx,power]=section
   const sin=Math.sin(a),cos=Math.cos(a)
   const p={a,sin,cos,x:cx+w*signed(sin,power),y,z:cz+d*signed(cos,power),w,d,cz,cx,
      c:color,bone:node,grain:0,edge}
   if(shape)shape(p)
   if(typeof p.bone==='function')p.bone=p.bone(p)
   if(typeof p.c==='function')p.c=p.c(p)
   if(lift){
     const nx=sin*d,nz=cos*w,f=lift/(Math.hypot(nx,nz)||1)
     p.x+=f*nx;p.z+=f*nz
   }
   return p
 }
 const xy=(x,y,lift=0,face=1)=>{
   const row=profile(y)
   const s=(x-row[4])/Math.max(.00001,row[1])
   const a=Math.asin(signed(Math.max(-.9999,Math.min(.9999,s)),1./row[5]))
   const p=fit(face===1?a:Math.PI-a,y,0,row)
   p.z+=lift*face;return p
 }
 if(emit){
   let prior
   for(let j=0;j<normalized.length;j++){
     const count=j===normalized.length-1?1:steps
     for(let k=0;k<count;k++){
       const y=k?ease(rows[j][0],rows[j+1][0],k/count):rows[j][0]
       const row=k?profile(y):normalized[j],base=b.xyz.length/3
       for(let i=0;i<n;i++){
         const p=fit(i*TAU/n,y,0,row)
         b.vert(p.x,p.y,p.z,p.c,p.bone,material,p.grain,p.edge)
       }
       if(prior!==undefined)b.join(prior,base,n)
       prior=base
     }
   }
 }
 return {fit,xy,profile}
}
export function patch(b,color,cols,rows,evaluate,material=0,reverse=false,edge=.37){
 const first=b.xyz.length/3
 for(let j=0;j<=rows;j++){
   for(let i=0;i<=cols;i++){
      const p=evaluate(i/cols,j/rows)
      b.vert(p.x,p.y,p.z,p.ink??color??p.c,p.bone,material,p.grain??0,p.edge??edge)
      if(i&&j){
        const k=first+j*(cols+1)+i
        if(reverse)b.index.push(k-cols-2,k-1,k-cols-1,k-cols-1,k-1,k)
        else b.index.push(k-cols-2,k-cols-1,k-1,k-cols-1,k,k-1)
      }
   }
 }
}
export function strip(b,node,color,coords,width=.00157,material=ink,resolution=5,edge=.19){
 const path=coords.map(p=>{
   if(Array.isArray(p))return [p[0],p[1],p[2],p[3]??width,p[3]??width,p[4]??node,p[5]??color]
   const w=p.width??width
   return [p.x,p.y,p.z,w,w,p.bone??node,color??p.ink]
 })
 b.tube(node,color,path,resolution,material,null,1,edge)
}
export function line(b,color,count,fn,width=.00131,material=ink,sides=4,outline=0){
 const coords=[]
 for(let i=0;i<=count;i++)coords.push(fn(i/count))
 strip(b,coords[0].bone,color,coords,width,material,sides,outline)
}
export function welt(b,body,h,tint,width,material,a=0,z=TAU,lift=.0012){
 line(b,tint,b.size(46,21,9),f=>body.fit(ease(a,z,f),h,lift),width,material,4)
}
export function band(b,body,low,high,tint,material=0,{a=0,z=TAU,lift=.0012,n=b.size(28,16,8)}={}){
 patch(b,tint,n,b.size(3,1,1),(u,v)=>body.fit(ease(a,z,u),ease(low,high,v),lift+.0006*Math.sin(v*Math.PI)),material)
}
export const triGradient=(a,b,c,t)=>t<.5?blend(a,b,Math.max(0,2*t)):blend(b,c,Math.min(1,(t-.5)*2))

