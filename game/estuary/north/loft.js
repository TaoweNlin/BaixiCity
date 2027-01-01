// A section is a curve in the survey frame. Re-sampling the same field
// supplies curtain walls, pressed metal profiles, deck skirts and contacts.
import {TAU} from '../../library/kit.js'
import {Walk,unit,sub,cross,lerp,plus,white,navy,satin,bronze,pearl} from '../heart/form.js'
const {sin,cos,max,min,abs,hypot,pow}=Math
const memo=new Map()
export const angle=(x,z,X,Z)=>Math.atan2(X-x,Z-z)
export function terrace(outline,cut=1.3,n=4){
 const c=[]
 for(let j=0;j<outline.length;j++){
    const p=outline[j]
    const toward=q=>{
      const x=q[0]-p[0],z=q[1]-p[1]
      const r=min(.382,cut/hypot(x,z))
      return [p[0]+x*r,p[1]+z*r]
    }
    const a=toward(outline[(j+outline.length-1)%outline.length]),v=toward(outline[(j+1)%outline.length])
    for(let i=0;i<=n;i++){
       const t=i/n,u=1-t
       c.push([u*u*a[0]+2*u*t*p[0]+t*t*v[0],u*u*a[1]+2*u*t*p[1]+t*t*v[1]])
    }
 }
 return new Walk(c)
}
export function hullField(h){
 if(memo.has(h.id))return memo.get(h.id)
 const near=h.id==='BL046',dir=near?1:-1
 const x=near?358.47:415.24,z=near?-537.651:-537.628
 const sk=new Walk(h.outline)
 // A smooth support function of the five lot planes rounds off the corners
 // without stretching a single edge outside its original setback.
 const bounds=sk.frames.map(f=>[f.n[0],f.n[2],(f.x-x)*f.n[0]+(f.z-z)*f.n[2]-.47])
 const N=768,radial=new Float64Array(N)
 for(let i=0;i<N;i++){
    const a=i*TAU/N,u=sin(a),v=cos(a)
    let s=0
    for(const [nx,nz,d]of bounds)s+=pow(max(0,(u*nx+v*nz)/d),5.897)
    radial[i]=pow(s,-1/5.897)
 }
 const R=a=>{
    const t=(a/TAU%1+1)%1*N,b=Math.floor(t)
    return lerp(radial[b%N],radial[(b+1)%N],t-b)
 }
 const bottom=near?12.24:11.72,top=h.h-(near?13.75:11.58)
 const n=near?22:14,pitch=(top-bottom)/n
 const scale=t=>.843+.091*sin(t*2.412)-.177*t*t
 const centre=t=>[x-dir*(1.616*t+.834*sin(t*3.15)),z-.884*t+.379*sin(t*4.41)]
 const at=(a,y,offset=0)=>{
    const t=(y-bottom)/(top-bottom)
    const r=R(a)*scale(t)+offset
    const drift=dir*.084*sin(t*2.862+a*2)
    const c=centre(t)
    return [c[0]+r*sin(a)+drift,y,c[1]+r*cos(a)]
 }
 const norm=(a,y,offset=0)=>unit(...cross(sub(at(a+.002,y,offset),at(a-.002,y,offset)),sub(at(a,y+.017,offset),at(a,y-.017,offset))))
 const crown=a=>top+1.882+(h.h-top-2.379)*(.5+.5*cos(a-dir*1.661))**1.09
 const roof=(a,t,d=0)=>{
    const Y=lerp(top,crown(a),t)
    return at(a,Y,d-.681*t*t)
 }
 const out={id:h.id,x,z,dir,near,bottom,top,at,norm,n,pitch,roof,crown,height:h.h,centre}
 memo.set(h.id,out)
 return out
}
export function cut(f,y,step,off=0){
 return Array.from({length:step},(_,i)=>{
    const p=f.at(TAU*i/step,y,off);return [p[0],p[2]]
 })
}
// Coherent parameter-space quads. Adjacent triangles share the same
// analytic surface normal when the design calls for seamless glass.
export function wall(m,f,glass,n){
 const q=m.page(glass)
 const {bottom,top,at,norm,pitch}=f
 const total=f.near?42:36,phase=f.near?34:107
 const count=m.lod===2?7:m.lod?12:17
 let prev
 for(let j=0;j<=count;j++){
   const y=lerp(bottom,top,j/count),now=[]
   const v=(y-bottom)/pitch+6
   for(let i=0;i<=n;i++){
      const a=TAU*i/n
      const k=q.vertex(at(a,y),norm(a,y),[total*i/n+phase,v],white)
      if(i&&j)q.idx.push(prev[i-1],prev[i],k,prev[i-1],k,k-1)
      now.push(k)
   }
   prev=now
 }
}
export function wrapTrim(m,f,y,d,w,h,tint=white,mat=pearl){
 const n=m.lod===0?80:m.lod===1?56:32
 const q=m.page(mat)
 let a=f.at(0,y,d),b=f.at(0,y,d-w),c=f.at(0,y+h,d-w),e=f.at(0,y+h,d)
 for(let j=1;j<=n;j++){
   const t=TAU*j/n
   const A=f.at(t,y,d),B=f.at(t,y,d-w),C=f.at(t,y+h,d-w),E=f.at(t,y+h,d)
   q.quad(a,A,E,e,tint)
   if(m.lod!==2||h>.19){
      q.quad(e,E,C,c,tint)
      q.quad(b,B,A,a,tint===white?0x96adbd:tint)
   }
   a=A;b=B;c=C;e=E
 }
}
export function swash(m,at,low,high,from,to,tint,mat=pearl,n=28,rev=false){
 const q=m.page(mat)
 const row=t=>[at(t,low(t),from),at(t,high(t),from),at(t,high(t),to),at(t,low(t),to)]
 let u=row(0)
 for(let i=1;i<=n;i++){
    const v=row(i/n)
    for(let k=0;k<4;k++){
       if(m.lod===2&&k===2)continue
       const j=(k+1)%4
       const c=k===0?tint:k===2?navy:tint===white?0xc1d2db:tint
       if(rev)q.quad(u[k],v[k],v[j],u[j],c)
       else q.quad(u[k],u[j],v[j],v[k],c)
    }
    u=v
 }
}
export function seam(m,at,lo,hi,tint,material,n){
 const q=m.page(material)
 for(let j=0;j<n;j++){
    const a=j/n,b=(j+1)/n
    q.quad(at(a,lo),at(a,hi),at(b,hi),at(b,lo),tint)
 }
}
export function pipe(m,at,radius,tint,mat=satin,n=32,sides=6){
 let p=at(0)
 for(let j=1;j<=n;j++){
    const q=at(j/n)
    m.pipe(p,q,radius,tint,mat,sides)
    p=q
 }
}
