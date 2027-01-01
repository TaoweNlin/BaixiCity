// Left/right use the player's frame while looking into the wall. Normals
// point into solid matter. All distances are metres in the XZ plane.
// This module has no renderer, combat, character or scene dependencies.
const eps=1e-6
export const station=(f,p)=>(p.x-f.x)*f.rx+(p.z-f.z)*f.rz
export const separation=(f,p)=>(f.x-p.x)*f.nx+(f.z-p.z)*f.nz
export function wallPoint(f,u,offset=0){
 return {x:f.x+u*f.rx-offset*f.nx,z:f.z+u*f.rz-offset*f.nz}
}
export function wallMember(f,u){
 let best=Infinity,member
 for(const span of f.members){
   const d=Math.max(span.lo-u,u-span.hi,0)
   if(d<best){member=span.box;best=d}
 }
 return member
}
export function makeFace(x,z,nx,nz,span,h,box,k){
 const length=Math.hypot(nx,nz)
 if(!(length>0&&span>0&&h>0&&[x,z,nx,nz,span,h].every(Number.isFinite)))throw new Error('Degenerate cover '+box.id)
 nx/=length;nz/=length
 return {key:box.id+'~'+k,x,z,nx,nz,rx:-nz,rz:nx,yaw:Math.atan2(nx,nz),
    span,height:h,box,members:[{box,lo:-span,hi:span}],left:null,right:null}
}
function planes(b,h){
 const c=Math.cos(b.yaw||0),s=Math.sin(b.yaw||0),w=b.w*.5,d=b.d*.5
 return [[c,-s,w,d],[-c,s,w,d],[s,c,d,w],[-s,-c,d,w]].map(([x,z,half,span],k)=>
    makeFace(b.x-x*half,b.z-z*half,x,z,span,h,b,k))
}
function join(a,b,t){
 if(a.low!==b.low||Math.abs(a.height-b.height)>t.rise||
    a.nx*b.nx+a.nz*b.nz<.999999||Math.abs(separation(a,b))>t.plane)return false
 const offset=station(a,b)
 if(Math.abs(offset)>a.span+b.span+t.seam)return false
 const lo=Math.min(-a.span,offset-b.span),hi=Math.max(a.span,offset+b.span)
 const shift=(hi+lo)*.5
 for(const slot of b.members)a.members.push({box:slot.box,lo:slot.lo+offset,hi:slot.hi+offset})
 for(const slot of a.members){slot.lo-=shift;slot.hi-=shift}
 a.members.sort((p,q)=>p.lo-q.lo)
 a.span=(hi-lo)*.5;a.x+=shift*a.rx;a.z+=shift*a.rz
 a.height=Math.max(a.height,b.height)
 return true
}
export const coverStandards=Object.freeze({minHeight:.82,high:1.455,minWidth:.72,rise:.064,seam:.168,plane:.027,corner:.055})
export function compileCover(solids,base=0,options={}){
 const t={...coverStandards,...options},edges=[],owners=new Map()
 for(const b of solids){
   if(!b.cover||b.active===false||b.rayOnly||b.y>base+.18)continue
   const height=(b.y??base)+b.h-base
   if(height<t.minHeight)continue
   for(const f of planes(b,height)){
     if(2*f.span<t.minWidth)continue
     f.low=height<t.high
     edges.push(f)
   }
 }
 // Union all coplanar intervals before deciding if a corner is open. A row
 // of cases does not contain a firing position at every join.
 for(let i=0;i<edges.length;i++){
   for(let j=i+1;j<edges.length;){
     if(!join(edges[i],edges[j],t)){j++;continue}
     edges.splice(j,1);j=i+1
   }
 }
 for(const f of edges){
   for(const {box} of f.members){
     let faces=owners.get(box)
     if(!faces)owners.set(box,faces=[])
     faces.push(f)
   }
 }
 for(const f of edges)for(const s of [-1,1]){
   const tip=wallPoint(f,s*f.span)
   const end=wallMember(f,s*f.span)
   const other=owners.get(end).find(g=>g!==f&&
      (g.nx*f.rx+g.nz*f.rz)*s<-.999&&
      Math.abs(separation(g,tip))<t.corner&&
      Math.abs(station(g,tip)+s*g.span)<t.corner)
   if(other)f[s<0?'left':'right']=other.key
 }
 const map=new Map(edges.map(f=>[f.key,f]))
 return {edges,owners,adjacent:(f,s)=>map.get(s<0?f.left:f.right)}
}
