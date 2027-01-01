import {roofFace} from '../north/upper-skin.js'
import {skyGarden} from './sky-garden.js'
import {PI,TAU,seeded} from '../../library/kit.js'
import {Skin,ring} from '../shell.js'
import {shape,inside,perimeter,milk,dark} from './model.js'
import {balustrade} from '../ribbon.js'

function upperSurface(plane,g,from,base){
 const p=g.p,I=g.ix
 const at=i=>[p[I[i]*3],base+p[I[i]*3+1],p[I[i]*3+2]]
 for(let j=from;j<I.length;j+=3)plane(at(j),at(j+1),at(j+2))
}
function metalRoof(b,h,profile,p,ink,lod){
 const {facets,k,levels}=profile
 const y=levels.at(-1).hi,span=h.h-y,face=h.normal
 const upper=roofFace(h.id,lod)
 const steel=k==='villa'?ink.navy:ink.porcelain
 for(const [side,a,c,r]of facets){
   const t=shape(r)
   const u=(x,z)=>Math.min(1,Math.max(0,(x*face[1]-z*face[0]-a)/(c-a)))
   const height=(x,z)=>y+.05+(span-.05)*(side?1-u(x,z):u(x,z))
   const mat=side&&k==='shed'?'glass':k==='villa'?'tile':'ribs'
   const color=side&&k==='shed'?ink.glass:steel
   const facePage=p.part(color,mat),at=facePage.p.length,first=facePage.ix.length
   facePage.lid(t.p,height,t.holes)
   upperSurface(upper,facePage,first,h.y)
   const sign=side?1:-1,q=(span-.05)/(c-a),length=Math.hypot(1,q)
   for(let i=at;i<facePage.n.length;i+=3){
      facePage.n[i]=sign*face[1]*q/length;facePage.n[i+1]=1/length;facePage.n[i+2]=-sign*face[0]*q/length
   }
   perimeter(b,t,(ctx,L,j,A,B)=>{
      const x=height(...A),z=height(...B)
      const s=p.part(ink.navy,'paint')
      const u=A[0],v=A[1],end=B[0],d=B[1],nx=(v-d)/L,nz=(end-u)/L
      const i=s.point(u,y,v,0,0,nx,0,nz)
      s.point(end,y,d,L*.5,0,nx,0,nz)
      s.point(end,z,d,L*.5,(z-y)*.5,nx,0,nz)
      s.point(u,x,v,0,(x-y)*.5,nx,0,nz)
      s.ix.push(i,i+1,i+2,i,i+2,i+3)
      if(lod<2&&L>1.9)ctx.box(0,(x+z)*.5-.036,0,Math.hypot(L,z-x)+.01,.082,.163,milk,'metal',0,Math.atan2(z-x,L))
   })
 }
}
function hallRoof(b,h,profile,page,ink,lod){
 const t=profile.levels.at(-1)
 const {x,z,w,d}=t.r,H=h.h-t.hi
 const layers=lod===2?7:10,upper=roofFace(h.id,lod)
 const ratio=i=>Math.cos(i/layers*PI*.493)
 const level=i=>t.hi+H*Math.sin(i/layers*PI*.493)
 let previous=t.p
 for(let i=1;i<=layers;i++){
    const ring=t.p.map(([a,c])=>[x+(a-x)*ratio(i),z+(c-z)*ratio(i)])
    for(let j=0;j<ring.length;j++){
       const n=(j+1)%ring.length
       const s=page.part(j%5===1?ink.accent:i===1?ink.navy:ink.porcelain,j%5===1?'glass':'paint')
       const add=(pt,Y)=>s.point(pt[0],Y,pt[1],pt[0]*.2,pt[1]*.2,0,1,0)
       const k=add(previous[j],level(i-1))
       add(previous[n],level(i-1));add(ring[n],level(i));add(ring[j],level(i))
       s.ix.push(k,k+1,k+2,k,k+2,k+3)
       upperSurface(upper,s,s.ix.length-6,h.y)
       if(!lod&&j%5===0)b.line([previous[j][0],level(i-1),previous[j][1]],[ring[j][0],level(i),ring[j][1]],.059,ink.porcelain,'metal')
    }
    previous=ring
 }
 b.rod(x,h.h-.062,z,Math.max(w,d)*.013,.112,ink.navy,'coat')
}
export function rooftop(b,h,profile,p,ink,lod){
 const {k,levels}=profile,t=levels.at(-1),y=t.hi,H=h.h-y
 if(profile.facets?.length){
   p.cap(t,y,ink.roof,'metal')
   metalRoof(b,h,profile,p,ink,lod)
   return
 }
 if(k==='shell'){hallRoof(b,h,profile,p,ink,lod);return}
 const crown=H>1.89
 p.solid(t,y,Math.min(.165,H*.466),ink.roof,h.roof==='green'?'stucco':'stone')
 if(crown){
    const a=profile.style%3
    const [x,z,r]=profile.crown
    if(k==='spinnaker'||k==='crystal'||k==='veranda'){
       const wing=t.p.map(([u,v])=>[x+(u-x)*.93,z+(v-z)*.93])
       const top=([u,v])=>{
          const s=(u-t.r.x0)/t.r.w,c=(v-t.r.z0)/t.r.d
          const k0=k==='spinnaker'?(h.id==='BL046'?s:1-s):a===0?.746+.184*Math.cos((s+.14*c)*PI):a===1?1-c:s
          return y+.273+(H-.297)*(.228+.772*k0)
       }
       const cols=p.part(ink.glass,'glass'),roof=p.part(ink.porcelain,'coat')
       const make=(skin,a,c,y0,y1,y2,y3)=>{
          const i=skin.point(a[0],y0,a[1],0,0,0,0,1)
          skin.point(c[0],y1,c[1],1,0,0,0,1);skin.point(c[0],y2,c[1],1,1,0,0,1);skin.point(a[0],y3,a[1],0,1,0,0,1)
          skin.ix.push(i,i+1,i+2,i,i+2,i+3)
       }
       let a=wing.at(-1)
       for(const c of wing){
          const ya=top(a),yc=top(c)
          make(cols,a,c,y+.124,y+.124,yc-.239,ya-.239)
          make(roof,a,c,ya-.241,yc-.241,yc,ya)
          if(lod<2)b.box(c[0],(yc+y)*.5,c[1],.144,yc-y,.141,milk,'metal')
          a=c
       }
       const first=roof.ix.length
       roof.lid(wing,(x,z)=>top([x,z]))
       upperSurface(roofFace(h.id,lod),roof,first,h.y)
    }else if(r>1.2){
       b.box(x,y+H*.5,z,r*1.21,H,r*.91,ink.clad,'ribs')
       b.box(x,h.h-.07,z,r*1.23,.14,r*.967,ink.porcelain,'metal')
       b.solid(x,z,r*1.227,r*.951,H,y,'roof.lift')
    }
    return
 }
 skyGarden(b,h,profile,t,p,ink,lod)
}
