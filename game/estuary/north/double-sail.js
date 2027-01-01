import {roofFace} from './upper-skin.js'
// The two towers share fabricated mullions, not a repeated silhouette.
// A swept cladding shell rises through their opposing crown cuts.
import {TAU,PI} from '../../library/kit.js'
import {Mill,Walk,pearl,bronze,satin,lit,stone,white,navy,aqua,leaf,lerp,plus} from '../heart/form.js'
import {panel} from './azure.js'
import {dockBase,terraceBox} from './podium.js'
import {swash,seam,hullField,wall,wrapTrim,cut,pipe} from './loft.js'
import {radiusRect,ellipse} from '../civic/stencil.js'
const {sin,cos,abs,max,min}=Math
const tide=0x20cbf4,naval=0x105087,trim=0x1576b1,inn=0x48c9dd,milk=0xf4fbfb,gilt=0xebc577,amber=0xffb457,clear=0xb4dbeb
function spandrels(m,f){
 const {lod}=m
 const n=f.near?42:36
 const crown=f.top,start=f.bottom
 const sides=[23,16,9][lod]
 const line=m.page(satin),glass=m.page(lit)
 for(let j=0;j<n;j++){
   const a=j*TAU/n,heavy=j%(f.near?7:6)===0
   if(lod===2&&!heavy)continue
   const at=(t,u,d)=>f.at(a+u,lerp(start,crown,t),d)
   if(heavy){
      swash(m,at,()=>-.017,()=>.017,.29,-.058,naval,satin,sides)
      seam(m,(u,v)=>at(u,v,.305),-.006,.002,clear,satin,sides)
   }else{
      seam(m,(t,u)=>at(t,u,.076),-.0048,.0048,0x84bfdc,satin,sides)
      if(!lod&&j%3===2)seam(m,(t,u)=>at(t,u,.086),-.0013,.0014,aqua,lit,sides)
   }
 }
 // The fine sill is already in the glass shader at extreme distance.
 for(let j=1;j<f.n;j++){
    const y=start+j*f.pitch,d=j%5
    if(!d){
       wrapTrim(m,f,y-.134,.267,.34,.262,0xd5edf6,satin)
       wrapTrim(m,f,y-.211,.247,.331,.073,aqua,lit)
    }else if(!lod){
       const a=f.at(0,y,.093),c=58
       let p=a
       for(let i=1;i<=c;i++){
          const t=i*TAU/c,q=f.at(t,y,.093)
          line.quad(p,q,plus(q,[0,.091,0]),plus(p,[0,.091,0]),f.near?0x065183:0x25748d)
          p=q
       }
    }
 }
}
function crown(m,f,n){
 const {b,lod}=m
 const {crown,roof,dir,top}=f
 const ribbon=m.page(satin),oblique=m.page(pearl),glass=m.page(panel(!f.near))
 const walk=m.page(lit)
 const cap=[],contact=roofFace(f.id,lod)
 const half=lod===2?2:5
 for(let i=0;i<n;i++){
    const a=i*TAU/n,u=(i+1)*TAU/n
    const e=i/n,v=(i+1)/n
    for(let k=0;k<half;k++){
       const s=k/half,t=(k+1)/half
       const A=roof(a,s),B=roof(u,s),C=roof(u,t),D=roof(a,t)
       const x=e*42+36,X=v*42+36
       const y=7+(A[1]-top)*.29,Y=7+(B[1]-top)*.29
       glass.quad(A,B,C,D,white,[[x,y],[X,Y],[X,7+(C[1]-top)*.29],[x,7+(D[1]-top)*.29]])
    }
    const a0=roof(a,1,.207),b0=roof(u,1,.207)
    const c0=roof(u,1,-.839),d0=roof(a,1,-.839)
    const loft=(pt,n)=>plus(pt,[0,n,0])
    const A=loft(a0,.207),B=loft(b0,.207),C=loft(c0,.207),D=loft(d0,.207)
    oblique.quad(A,B,C,D,milk)
    contact(A,B,C,D)
    oblique.quad(loft(a0,-.544),loft(b0,-.544),B,A,white)
    ribbon.quad(D,C,loft(c0,-.855),loft(d0,-.855),naval)
    const p=roof(a,1,.231),q=roof(u,1,.231)
    walk.quad(loft(p,-.414),loft(q,-.414),loft(q,-.316),loft(p,-.316),aqua)
    // The skylight slopes with the rim. Lamellae and an inset rooflight
   // cover the mechanical floor when viewed from above.
   const centre=f.centre(1)
   const hub=[centre[0],top+(f.near?7.692:6.342),centre[1]]
   const iris=(p,k)=>{
      const z=lerp(p[2],hub[2],k),x=lerp(p[0],hub[0],k)
      return [x,lerp(p[1],hub[1],k)-.16+.381*sin(k*PI),z]
   }
   const U=iris(D,0),V=iris(C,0),W=iris(C,.789),X=iris(D,.789)
   const pitch=m.page(satin)
   pitch.quad(U,V,W,X,[0x4e8eb5,0x4e8eb5,0x689fc0][i%3])
   pitch.tri(X,W,hub,0xb8e2ee)
   contact(U,V,W,X);contact(X,W,hub)
   if(i%3===0)m.pipe(U,X,.074,milk,satin,6)
   if(lod!==2)for(let j=1;j<=4;j++){
      const a=iris(D,j*.145),b=iris(C,j*.145)
      m.pipe(a,b,.031,j===4?0x3ecbfa:navy,j===4?lit:satin,5)
   }
   m.pipe(X,W,.115,gilt,satin,7)
   m.pipe(plus(X,[0,.068,0]),plus(W,[0,.068,0]),.052,ice,lit,6)
   const c=f.at(a,top+.23,-1.144),d=f.at(u,top+.23,-1.144)
    ribbon.quad(loft(d0,-.817),loft(c0,-.817),d,c,0x366680)
    if(i%2===0&&lod!==2){
       m.pipe(f.at(a,top,.117),roof(a,.998,.117),.074,clear,satin,6)
       m.pipe(roof(a,.273,.191),roof(a,.954,.191),.027,ice,lit,5)
    }
    cap.push([c[0],c[2]])
 }
 m.cap(cap,top+.239,0x738e9e,stone)
 const [x,z]=f.centre(1)
 const p=b.at(x,top+.247,z,dir*.588)
 p.box(0,.768,0,7.664,1.541,4.516,0x326187,'ribs')
 p.box(0,1.588,0,7.912,.147,4.812,white,'coat')
 for(const s of [-1,1]){
    const q=p.at(s*2.212,1.617,0)
    q.rod(0,.198,0,1.634,.368,slate,'metal',0,0,true)
    q.rod(0,.407,0,1.494,.093,night,'grate',0,0,true)
    if(lod!==2){
       q.put('ring',0,.469,0,3.214,3.214,1,clear,'metal',PI*.5)
       for(let j=0;j<10;j++)q.at(0,.48,0,j*PI*.1).box(0,0,0,.062,.036,2.946,pewter,'metal')
       q.rod(0,.564,0,.191,.118,white,'metal')
    }
 }
 for(const i of [-1.46,-.427,.602]){
    const pos=roof(dir*1.592+i*.288,1,-.648)
    b.rod(pos[0],pos[1]+.265,pos[2],.121,.122,amber,'lit')
 }
 // The centrepiece and upper deck split the long front into readable tiers.
 wrapTrim(m,f,f.top-.202,.313,.384,.357,milk)
 wrapTrim(m,f,f.top-.314,.272,.382,.112,f.near?tide:inn,lit)
}
const slate=0x4c5f75,night=0x193d5c,pewter=0xafc4d1,ice=0x9af5fc
function sails(m,f){
 const {b,lod}=m,{dir,top,bottom,crown,at}=f
 const N=[46,32,17][lod]
 for(let face=0;face<=1;face++){
    const theta=t=>face*PI+dir*(face===0?(-1.248+2.488*t-.273*sin(PI*t)):(-.808+1.463*t+.354*sin(t*PI)))
    const lens=face?.691:1
    const high=face?top+.86:crown(theta(1))-.497
    const low=bottom+.142
    const w=t=>(.027+.091*sin(PI*t)**2+.039*(1-t))*lens
    const rising=(t,u,d)=>{
       const a=theta(t)+u
       const y=lerp(low,high,t)
       const k=Math.max(0,(y-top)/(high-top))
       return at(a,y,d-.637*k*k+.125*sin(t*PI))
    }
    swash(m,rising,t=>-1.38*w(t),t=>w(t)*1.127,.421,-.204,naval,satin,N)
    swash(m,rising,t=>-w(t)*1.126,t=>w(t)*.87,.827,.412,white,pearl,N)
    swash(m,rising,t=>-w(t)*1.21,t=>-w(t)*.927,.878,.579,f.near?0x51e3fe:0xffd571,lit,N)
    swash(m,rising,t=>w(t)*.87,t=>w(t)*1.116,.476,.35,gilt,satin,N)
    if(lod!==2)for(let i=0;i<3;i++){
       const d=(i-1)*.452
       seam(m,(t,u)=>rising(t,d*w(t)+u,.838),-.0017,.0017,i===1?0x92bfd9:0xc4dce9,satin,N)
    }
    // Secondary stays split from the primary spine at a common node. The
    // glass remains a single continuous surface beneath both members.
    const stay=(t,u,d)=>{
       const start=face?.374:.208,split=t*(.932-start)+start
       const a=theta(start)+dir*(face?-1.14:-.827)*t+u
       const y=lerp(low,Math.min(high,top-.391),split)
       return at(a,y,d+.135*sin(PI*t))
    }
    swash(m,stay,t=>-.038-.031*sin(PI*t),t=>.034+.017*cos(PI*t),.576,-.127,milk,pearl,N)
    seam(m,(t,u)=>stay(t,u,.595),-.021,-.009,ice,lit,N)
 }
}
export function doubleSail(b,h,lod){
 const stack=hullField(h),m=new Mill(b,h,lod),n=[84,64,39][lod]
 dockBase(m,stack)
 wall(m,stack,panel(!stack.near),n)
 spandrels(m,stack)
 wrapTrim(m,stack,stack.bottom+.13,.36,.51,.386,naval)
 wrapTrim(m,stack,stack.bottom+.483,.34,.54,.184,ice,lit)
 sails(m,stack)
 crown(m,stack,n)
 m.put()
}
export function sailWalls(h){
 const f=hullField(h)
 const rows=[{low:-.287,d:f.bottom+.287,p:h.outline}]
 for(let i=0;i<7;i++){
    const y1=lerp(f.bottom,f.top,i/7),y2=lerp(f.bottom,f.top,(i+1)/7)
    rows.push({low:y1,d:y2-y1,p:cut(f,(y1+y2)*.5,24,.156)})
 }
 rows.push({low:f.top,d:.24,p:cut(f,f.top,24)})
 return rows
}
export function sailCrown(t,h){
 const f=hullField(h),N=28
 for(let i=0;i<N;i++){
   const a=TAU*i/N,d=TAU*(i+1)/N
   const p=f.roof(a,1,-.227),q=f.roof(d,1,-.227)
   t.contacts.push({id:'sail.parapet',mask:7,x:(p[0]+q[0])*.5,y:f.top+.238,z:(p[2]+q[2])*.5,
       w:Math.hypot(q[0]-p[0],q[2]-p[2])+.082,d:.913,h:Math.min(p[1],q[1])-f.top-.146,yaw:Math.atan2(p[2]-q[2],q[0]-p[0])})
 }
 const [x,z]=f.centre(1)
 t.contacts.push({id:'sail.machine',x,y:f.top+.242,z,yaw:f.dir*.588,w:7.862,d:4.763,h:2.129})
}
