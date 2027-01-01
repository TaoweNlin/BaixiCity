// Only ground around the mountain plots needs decking-scale vertices.
// Red refinement inside the plot and edge splits in the neighbouring
// triangles share vertex IDs, including across differently sized cells.
import {mountain} from './region.js'
import {rim} from '../world/edge-grade.js'
import {detailGrade} from './grading.js'

export function refineHillsides(pos,colors,uv,idx){
 const planned=typeof location==='undefined'||!location.hash.includes('classic17')
 const detail=new Map(),edges=new Map()
 const key=(a,b)=>a<b?a*16777216+b:b*16777216+a
 function midpoint(a,b){
   const id=key(a,b),old=edges.get(id)
   if(old!==undefined)return old
   const i=pos.length/3
   const X=3*a,Z=3*b,x=.5*(pos[X]+pos[Z]),z=.5*(pos[X+2]+pos[Z+2])
   // The adjoining field tile follows the coarse segment between survey
   // knots. A new vertex on this edge must split that segment, including its
   // original height bias. Sampling mountain() here produces a different curve.
   const side=pos[X]===pos[Z]&&(x===rim.left||x===rim.right)&&z>=rim.north&&z<=rim.river
   const top=pos[X+2]===pos[Z+2]&&z===rim.north&&x>=rim.left&&x<=rim.right
   const y=(side||top) ? .5*(pos[X+1]+pos[Z+1]):mountain(x,z,true)-.075
   pos.push(x,y,z);uv.push(0,-3)
   for(let c=0;c<3;c++)colors.push(.5*(colors[X+c]+colors[Z+c]))
   edges.set(id,i)
   return i
 }
 function refine(out,a,b,c,level){
   if(!level){out.push(a,b,c);return}
   const u=midpoint(a,b),v=midpoint(b,c),w=midpoint(c,a)
   refine(out,a,u,w,level-1);refine(out,u,b,v,level-1)
   refine(out,w,v,c,level-1);refine(out,u,v,w,level-1)
 }
 function join(a,b,c){
   const u=edges.get(key(a,b))
   if(u!==undefined){join(a,u,c);join(u,b,c);return}
   const v=edges.get(key(b,c))
   if(v!==undefined){join(b,v,a);join(v,c,a);return}
   const w=edges.get(key(c,a))
   if(w!==undefined){join(c,w,b);join(w,a,b);return}
   idx.push(a,b,c)
 }
 let next=0
 const patches=[]
 for(let i=0;i<idx.length;i+=6){
    const m=idx[i],p=m*3,q=idx[i+2]*3
    let depth=-1
    if(pos[p+2]<-1030&&pos[p+2]>=-3980&&uv[m*2+1]===-3){
       const x=.5*(pos[p]+pos[q]),z=.5*(pos[p+2]+pos[q+2])
       depth=detailGrade(x,z,Math.max(pos[p+1],pos[q+1],pos[idx[i+1]*3+1],pos[idx[i+5]*3+1]))
    }
    // Split the actual ground below the hillside paths instead of
    // floating a second layer of paving above the surrounding district.
    if(planned&&pos[p+2]<-457&&pos[p+2]>-909&&uv[m*2+1]===-3){
       const x=(pos[p]+pos[q])*.5,z=(pos[p+2]+pos[q+2])*.5
       if(x< -759&&x> -887)depth=x> -862&&x< -772&&z< -478&&z>-756?3:0
       if(x>933&&x<1265&&z<-641)depth=x>945&&x<1241&&z>-836&&z< -679?2:0
    }
    if(depth<0){
       for(let j=0;j<6;j++)idx[next++]=idx[i+j]
    }else{
       const raw=[]
       refine(raw,m,idx[i+1],idx[i+2],depth)
       refine(raw,m,idx[i+4],idx[i+5],depth)
       patches.push({m,raw})
    }
 }
 idx.length=next
 for(const {m,raw} of patches){
   const start=idx.length
   for(let j=0;j<raw.length;j+=3)join(raw[j],raw[j+1],raw[j+2])
   if(idx.length-start>6)detail.set(m,[start,idx.length])
 }
 return detail
}

// Use the rendered triangle, including the seam of two resolution levels,
// for plant roots, material checks and foundation diagnostics.
export function bedHeight(P,U,I,range,x,z,soil){
 for(let j=range[0];j<range[1];j+=3){
    const a=I[j],b=I[j+1],c=I[j+2],m=a*3,n=b*3,t=c*3
    const u=x-P[m],v=z-P[m+2]
    const dx=P[n]-P[m],dz=P[n+2]-P[m+2],ex=P[t]-P[m],ez=P[t+2]-P[m+2]
    const inv=1./(dx*ez-dz*ex)
    const s=(ez*u-ex*v)*inv,r=(dx*v-dz*u)*inv
    if(s<-.0005||r<-.0005||s+r>1.0005)continue
    const dy=P[n+1]-P[m+1],ey=P[t+1]-P[m+1]
    if(soil){
       soil.rock=U[2*a]*(1-s-r)+s*U[2*b]+r*U[2*c]
       soil.dx=(ez*dy-dz*ey)*inv;soil.dz=(dx*ey-ex*dy)*inv
       soil.steep=soil.dx*soil.dx+soil.dz*soil.dz
    }
    return P[m+1]+s*dy+r*ey
 }
 return null
}
