// A section is a closed clockwise superellipse. Offsets use the analytic
// horizontal normal; window normals also follow taper, drift and twist.
import {T,sin,cos,lerp,clamp,unit,sub,cross,plus,pearl,satin,tube,white,curtain} from './form.js'

const power=(x,e)=>Math.sign(x)*Math.pow(Math.abs(x),e)
export function station(u,d,x,z,rx,rz,e,bearing,y){
 const c=cos(T*u),s=-sin(T*u),dx=power(c,2-e)/rx,dz=power(s,2-e)/rz
 const r=Math.hypot(dx,dz)
 const p=rx*power(c,e)+d*dx/r,q=rz*power(s,e)+d*dz/r
 const a=cos(bearing),b=sin(bearing)
 return [x+p*a+q*b,y,z-p*b+q*a]
}
const at=(v,u)=>typeof v==='function'?v(u):v
export class Shaft{
 constructor(m,shape,n){
   this.m=m;this.shape=shape;this.n=n
 }
 loop(v,d=0){
   return Array.from({length:this.n},(_,j)=>{
     const q=this.shape(j/this.n,v,d)
     return [q[0],q[2]]
   })
 }
 skin(tint,cols,levels,rows,lo,hi,d=0,from=0,to=1){
   const {m,shape,n}=this,g=m.page(curtain,tint)
   const steps=Math.ceil((to-from)*n)
   const normal=(u,v)=>{
     const h=.00004
     const a=sub(shape(u+h,v,d),shape(u-h,v,d)),b=sub(shape(u,v+h,d),shape(u,v-h,d))
     return unit(...cross(a,b))
   }
   const ring=j=>{
     const y=j/rows
     return Array.from({length:steps+1},(_,k)=>{
        const x=k/steps,u=lerp(from,to,x)
        const v=lerp(at(lo,u),at(hi,u),y)
        return {p:shape(u,v,d),uv:[cols*x,levels*y],n:normal(u,v)}
     })
   }
   let prev=ring(0)
   for(let j=1;j<=rows;j++){
     const next=ring(j)
     for(let k=0;k<steps;k++){
        const a=prev[k],b=prev[k+1],c=next[k+1],e=next[k]
        g.quad(a.p,b.p,c.p,e.p,white,[a.uv,b.uv,c.uv,e.uv],[a.n,b.n,c.n,e.n])
     }
     prev=next
   }
 }
 // A complete or partial skin that can step in height independently at
 // each end. Material and lights always share the same station positions.
 band(g,y0,d0,y1,d1,col,from=0,to=1,divisions=this.n){
   const n=Math.max(1,Math.ceil((to-from)*divisions))
   const p=(s,v,d)=>this.shape(s,at(v,s),at(d,s))
   for(let j=0;j<n;j++){
     const a=lerp(from,to,j/n),b=lerp(from,to,(j+1)/n)
     g.quad(p(a,y0,d0),p(b,y0,d0),p(b,y1,d1),p(a,y1,d1),at(col,(a+b)*.5))
   }
 }
 // Curved fins follow a developed path in storey space. A face, both
 // returns, the light and the endplates use identical cross-sections.
 sweep(track,half,y0,y1,d,color,n,edge=null,back=-.024,finish=pearl){
   const {m,shape}=this,{lod}=m
   const g=m.page(finish)
   const rail=m.page(satin)
   const slice=t=>{
      const u=at(track,t),r=at(half,t)
      const v=lerp(at(y0,u),at(y1,u),t)
      const radius=at(d,t)
      return {a:shape(u-r,v,radius),b:shape(u+r,v,radius),A:shape(u-r,v,back),B:shape(u+r,v,back),
         c:shape(u-r*.63,v,radius+.017),e:shape(u-r*.32,v,radius+.017)}
   }
   let p=slice(0)
   for(let i=1;i<=n;i++){
      const q=slice(i/n)
      g.quad(p.a,p.b,q.b,q.a,color)
      if(lod===0||lod===1&&edge){
        rail.quad(p.A,p.a,q.a,q.A,0x7299b2)
        g.quad(p.b,p.B,q.B,q.b,color)
        if(i===1)rail.quad(p.A,p.B,p.b,p.a,0x627f93)
        if(i===n)g.quad(q.B,q.A,q.a,q.b,color)
      }
      if(edge&&lod===0)m.page(tube).quad(p.c,p.e,q.e,q.c,edge)
      p=q
   }
 }
}
