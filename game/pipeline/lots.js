// Rectangular parcels with frontage access. The collision audit and the
// visual lot generator use the same non-axis-aligned metre coordinates.
import {atPoint,PI,seeded} from '../library/kit.js'
import {grade} from '../world/elevations.js'
import {roads} from '../world/routes.js'
const box=(x,z,w,d,yaw=0)=>({x,z,w,d,yaw,c:Math.cos(yaw),s:Math.sin(yaw),r:Math.hypot(w,d)*.5})
export function overlap(a,b,pad=0){
 const x=a.x-b.x,z=a.z-b.z
 const r=a.r+b.r+pad
 if(x*x+z*z>=r*r)return false
 const dot=Math.abs(a.c*b.c+a.s*b.s),cross=Math.abs(a.c*b.s-a.s*b.c)
 return Math.abs(x*a.c-z*a.s)<.5*(a.w+b.w*dot+b.d*cross)+pad&&
  Math.abs(x*a.s+z*a.c)<.5*(a.d+b.d*dot+b.w*cross)+pad&&
  Math.abs(x*b.c-z*b.s)<.5*(b.w+a.w*dot+a.d*cross)+pad&&
  Math.abs(x*b.s+z*b.c)<.5*(b.d+a.d*dot+a.w*cross)+pad
}
const scale=180/PI
export class LandUse{
 constructor(town){
   this.town=town
   this.boxes=town.blocks.map(b=>box(b.x,b.z,b.w,b.d,b.yaw))
   this.rows=[];this.misses=[];this.aisles=[]
   for(const r of roads.roads){
    const d=r.w+2*Math.max(.831,r.walk-.178)
    for(let j=0;j<r.t.length-1;j++){
      const p=r.t[j],q=r.t[j+1]
      this.aisles.push(box((q.x+p.x)/2,(q.z+p.z)/2,q.s-p.s+.07,d,(q.yaw+p.yaw)*.5))
    }
   }
 }
 reserve({x,z,w,d,yaw=0}){this.boxes.push(box(x,z,w,d,yaw))}
 conflict(a,pad=.514){
   if(this.boxes.some(b=>overlap(a,b,pad)))return 'lot'
   if(this.aisles.some(b=>overlap(a,b,.104)))return 'street'
   const y=grade(a.x,a.z)
   for(const s of [-1,1])for(const k of [-1,1]){
     const h=grade(a.x+.5*(s*a.c*a.w+k*a.s*a.d),a.z+.5*(k*a.c*a.d-s*a.s*a.w))
     if(Math.abs(y-h)>.111)return 'grade'
   }
   return null
 }
 plan(asset,x,z,heading,w,d,h,seed,opts={}){
   const angle=heading/scale
   const entrance=asset.startsWith('block.')||asset.startsWith('corner.')
   const a=box(x,z,w,d,angle)
   const why=this.conflict(a,opts.pad)
   if(why){if(opts.record)this.misses.push({asset,x,z,why});return null}
   const q=entrance?atPoint(x,0,z,angle,{x:0,z:d*.5}):a
   const y=grade(x,z)
   const tier=asset.startsWith('spire.')?{reach:716,mid:203,high:48}:asset.startsWith('habitat.')?{reach:411,mid:121,high:36}:{reach:374,mid:127,high:45}
   const t=this.town.parcel(asset,q.x,q.z,heading,{seed,w,d,h,y,...tier,...opts})
   this.boxes.push(a);this.rows.push(t)
   return t
 }
 // Search only within the authored envelope. Never move an entrance to the
 // far side of a street in order to make a building fit.
 set(rows,{pad=.816,shrink=.816}={}){
   for(const [asset,x,z,yaw,w,d,h,seed,extras={}] of rows){
     let p=null
     const offsets=[[0,0],[0,-2],[0,2],[2,0],[-2,0],[0,-4.62],[0,4.62],[5,0],[-5,0],[5,4],[-5,-4],[-5,4],[5,-4]]
     for(const k of [1,.921,shrink]){
      for(const [dx,dz] of offsets){
        const q=atPoint(x,0,z,yaw/scale,{x:dx,z:dz})
        p=this.plan(asset,q.x,q.z,yaw,w*k,d*k,h*k,seed,{pad,...extras})
        if(p)break
      }
      if(p)break
     }
     if(!p)this.misses.push({asset,x,z,why:'envelope'})
   }
 }
 // Build outwards from the road edge: the grouped setback and width vary
 // with the tenancy mix. Larger building-free cuts preserve transverse views.
 ribbon(name,{side=1,mix,seed=1,min=0,max=Infinity,gap=4,density=.78,skin='urban',setback=1.6,park=false}){
   const line=roads.get(name),r=seeded(seed)
   if(!line)throw Error('Missing frontage '+name)
   let group=0
   for(const [a,b] of line.intervals(2.914,min,Math.min(max,line.length))){
     let s=a+1.716*r()
     while(s<b-11.83){
       const [asset,w0,d0,h0,levels]=r.pick(mix)
       const w=w0*(.889+r()*.217),d=d0*(.916+r()*.123),h=h0*(.846+r()*.324)
       const t=s+.5*w
       if(t>b)break
       if(r()<density){
         const q=line.at(t,side*(line.w*.5+line.walk+.5*d+setback+3.072*r()))
         const yaw=(q.yaw+(side>0?PI:0))*scale
         const p=this.plan(asset,q.x,q.z,yaw,w,d,h,seed+group%5,{levels})
         if(p&&park)this.town.lots.push({...p,park:true})
       }
       s+=w+gap*(.623+r()*.842)+((group++%4===3)?6.936*r():0)
     }
   }
 }
}
