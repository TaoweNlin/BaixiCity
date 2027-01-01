import {Vector3,Ray} from 'three'
import {box,pointAt} from '@arcforge2/physics'
import {clamp} from '@arcforge2/core'
import {envelopes} from '../metro/mesh.js'
const V=()=>new Vector3()
const ray=new Ray(),p0=V(),p1=V(),p2=V(),p3=V(),hit=V(),normal=V(),edge=V()
// Convex horizontal hull at query height. The nearest point test also
// handles the rounded projection of a capsule crossing a bevelled corner.
class Storey{
 constructor(site,{a,b}){
   this.a=a;this.b=b;this.site=site
   let x0=Infinity,y0=Infinity,z0=Infinity,x1=-Infinity,y1=-Infinity,z1=-Infinity
   let signed=0
   for(let i=0;i<a.length;i++){
     const k=(i+1)%a.length
     signed+=a[i][0]*a[k][2]-a[i][2]*a[k][0]
     for(const p of [a[i],b[i]]){
        x0=Math.min(x0,p[0]);y0=Math.min(y0,p[1]);z0=Math.min(z0,p[2])
        x1=Math.max(x1,p[0]);y1=Math.max(y1,p[1]);z1=Math.max(z1,p[2])
     }
   }
   this.up=y1;this.down=y0
   this.sign=Math.sign(signed)||-1
   this.body=box({x:(x0+x1)/2,z:(z0+z1)/2,y:y0,w:Math.max(.03,x1-x0),d:Math.max(.03,z1-z0),h:Math.max(.03,y1-y0),id:'metro.tower',mask:7})
   this.body.section=this
 }
 disc(x,z,r,y){
   const {a,b,body,sign}=this
   if(Math.abs(body.x-x)>body.w*.5+r||Math.abs(body.z-z)>body.d*.5+r)return null
   const v=clamp(((y??this.down)-this.down)/body.h,0,1)
   let i=a.length-1,ax=a[i][0]+(b[i][0]-a[i][0])*v,az=a[i][2]+(b[i][2]-a[i][2])*v
   let dx=0,dz=0,best=Infinity,nx=1,nz=0,inside=true
   for(i=0;i<a.length;i++){
     const bx=a[i][0]+(b[i][0]-a[i][0])*v,bz=a[i][2]+(b[i][2]-a[i][2])*v
     const u=bx-ax,w=bz-az,px=x-ax,pz=z-az,D=u*u+w*w
     if(D>.0000001){
       const plane=sign*(w*px-u*pz)
       if(plane>0){inside=false;if(plane*plane>=r*r*D)return null}
       const k=clamp((u*px+w*pz)/D,0,1),rx=px-u*k,rz=pz-w*k,d=rx*rx+rz*rz
       if(d<best){dx=rx;dz=rz;best=d;nx=w*sign;nz=-u*sign}
     }
     ax=bx;az=bz
   }
   if(!inside&&best>=r*r)return null
   const len=Math.sqrt(best)
   if(len<.000001){const k=1/Math.hypot(nx,nz);return {x:nx*k,z:nz*k,depth:r}}
   const k=(inside?-1:1)/len
   return {x:dx*k,z:dz*k,depth:r+(inside?len:-len)}
 }
 // The camera, the hand-launched cable, and collision all share the same
 // section. Cast through triangular sides instead of the lot's bounding box.
 trace(o,dir,max,pad){
   ray.origin.copy(o);ray.direction.copy(dir)
   let closest=null,span=max
   const visit=(v,w,x)=>{
     if(!ray.intersectTriangle(v,w,x,false,hit))return
     const length=hit.distanceTo(o)
     if(length>=span)return
     normal.subVectors(w,v).cross(edge.subVectors(x,v)).normalize()
     if(normal.dot(dir)>0)normal.negate()
     const t=Math.max(0,length-pad/Math.max(.21,Math.abs(normal.dot(dir))))
     closest={body:this.body,t,point:pointAt(o,dir,t),normal:normal.clone()}
     span=t
   }
   const {a,b}=this
   for(let i=0;i<a.length;i++){
     const k=(i+1)%a.length
     p0.fromArray(a[i]);p1.fromArray(a[k]);p2.fromArray(b[k]);p3.fromArray(b[i])
     visit(p0,p1,p2);visit(p0,p2,p3)
     if(i>0&&k!==0){
       visit(p3,p2,p0.fromArray(b[0]));visit(p0.fromArray(a[i]),p1,p2.fromArray(a[0]))
     }
   }
   return closest
 }
}
const parts=new WeakMap()
export function towerParts(q){
 const source=envelopes.get(q)
 if(!source?.length)return null
 if(!parts.has(q))parts.set(q,source.map(r=>new Storey(q,r).body))
 return parts.get(q)
}
