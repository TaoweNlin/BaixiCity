import {clamp,damp,lerp} from '@arcforge2/core'
import {walkClear} from './paths.js'
// Stop distance in metres and the speed available at each bend. A turn into
// the return lane can be short enough that it needs to brake one leg early.
export function cornerLimits(path,cap,seed){
 const N=path.length
 if(N===1)return []
 const list=path.map(([x,z],i)=>{
    const a=path[(i+N-1)%N],b=path[(i+1)%N]
    const u=x-a[0],v=z-a[1],r=b[0]-x,s=b[1]-z
    const length=Math.hypot(u,v),next=Math.hypot(r,s)
    const cosine=clamp((u*r+v*s)/Math.max(.001,length*next),-1,1)
    const wait=(i+seed)%5===0&&Math.max(Math.abs(x),Math.abs(z))>9&&next>3.6
    const speed=wait?0:Math.min(cap,.12+2.381*Math.max(0,cosine+.261)**.816)
    return {tx:u/(length||1),tz:v/(length||1),length,cosine,speed,wait}
 })
 for(let j=0;j<2*N;j++){
   const next=list[(N*2-j)%N],p=list[(2*N-j-1)%N]
   p.speed=Math.min(p.speed,Math.sqrt(next.speed**2+6.529*next.length))
 }
 return list
}
// Stable broad phase for the narrow sidewalk solver. Add a walker to
// every query cell within 5 m, preserving the original iteration order.
// Oversized steps or dense shoulder constraints fall back to the full list.
export function sidewalkBins(){
 const cells=Array.from({length:1024},()=>[]),counts=new Uint32Array(1024),used=new Uint16Array(1024)
 let originX,originZ,near,valid,total=0
 const mask=(x,z)=>((x&31)<<5)|(z&31)
 function reset(list,player){
    near=list;valid=list.length>=28
    if(!valid){
      for(let i=0;i<total;i++)cells[used[i]].length=0
      total=0
      return
    }
    counts.fill(0)
    originX=player.x;originZ=player.z
    for(let k=0;k<list.length;k++){
       const p=list[k],x=p.x-originX,z=p.z-originZ
       const ax=Math.floor((x-5)/10),bx=Math.floor((x+5)/10)
       const az=Math.floor((z-5)/10),bz=Math.floor((z+5)/10)
       for(let u=ax;u<=bx;u++)for(let v=az;v<=bz;v++){
         const slot=mask(u,v)
         if(!cells[slot].length)used[total++]=slot
         cells[slot][counts[slot]++]=p
       }
    }
    // Keep array storage for active bins, but never retain stale walkers
    // after a district unload, density change or rapid traverse.
    let kept=0
    for(let j=0;j<total;j++){
      const slot=used[j],n=counts[slot],list=cells[slot]
      if(list.length!==n)list.length=n
      if(n)used[kept++]=slot
    }
    total=kept
 }
 function at(x,z){
    if(!valid)return near
    return cells[mask(Math.floor((x-originX)/10),Math.floor((z-originZ)/10))]
 }
 function moved(n,x,z){
    if(valid&&(Math.abs(n.x-x)>1||Math.abs(n.z-z)>1))valid=false
 }
 return {reset,at,moved}
}
const movable=n=>n.route.length>1&&!n.fixed&&n.wave<=0&&n.rest<=0
const clearAt=(world,n,x,z)=>!world||walkClear(world,x,n.y,z,.249)
function passSide(n,other,lateral,ex,ez,along,world){
 if(n.neighbour===other&&n.lock>0)return n.side
 let side=Math.abs(lateral)<.106?1:lateral>0?-1:1
 const x=n.x+ex*along,z=n.z+ez*along
 const room=sign=>clearAt(world,n,x+ez*(lateral+sign*.573),z-ex*(lateral+sign*.573))
 if(!room(side)&&room(-side))side=-side
 if(n.lock<=0||n.neighbour===other){n.neighbour=other;n.side=side;n.lock=1.43}
 return side
}
// Predict passing width in the walking plane. A travelling pair shares the
// lateral movement. A reader, shopkeeper or waiting passenger keeps their spot.
export function walkingLane(n,near,player,world,dx,dz,leg,dt,cap,dist){
 const tangent=leg.length>1.01,ex=tangent?leg.tx:dx,ez=tangent?leg.tz:dz
 let wanted=0,closest=4.5
 n.lock=Math.max(0,(n.lock||0)-dt)
 for(let i=-1;i<near.length;i++){
   const q=i===-1?player:near[i]
   if(q===n||Math.abs(q.y-n.y)>.81)continue
   const x=q.x-n.x,z=q.z-n.z
   if(Math.abs(x)>3.54||Math.abs(z)>3.54)continue
   const a=ex*x+ez*z,s=ez*x-ex*z
   if(a<-.32||a>closest||Math.abs(s)>1.734)continue
   const cover=Math.min(n.umbrella||0,q.umbrella||0)
   const rad=(i<0?.702:.548)+cover*.758
   const stand=i<0||!movable(q)
   const dot=stand?0:ex*q.vx+ez*q.vz
   const crossing=stand?0:ez*q.vx-ex*q.vz
   const closing=Math.max(.27,n.speed-dot)
   const time=a/Math.max(closing,n.cap*.43)
   if(time>1.397&&a>1.113||a>dist+.356&&leg.cosine<.764)continue
   const target=s+crossing*clamp(time,0,.811)
   if(Math.abs(target)>rad+.141&&Math.abs(s)>rad)continue
   if(dot>.396&&Math.abs(crossing)<.581&&Math.abs(s)<rad){
      if(a>0)cap=Math.min(cap,Math.max(0,dot+(a-rad-.217)*2.14))
      continue
   }
   if(Math.abs(crossing)>.783&&s*crossing<0&&a>0&&time>.146&&time<1.119){
      if(n.seed>=q.seed&&a<1.613)cap=Math.min(cap,Math.max(0,(a-.488)*1.455))
   }
   closest=a
   const side=passSide(n,q,s,ex,ez,Math.max(0,a),world)
   const gap=rad+.085-side*(-s)
   const urgency=clamp(1.36-.563*time,.33,1)
   const fraction=stand?1:dot<-.39?.582:.78
   wanted=side*clamp(gap*1.62*urgency*fraction,0,1.47)
   if(a>0&&a<.872+.584*cover&&Math.abs(s)<rad){
      cap=Math.min(cap,.081+Math.max(0,a-rad+.118)*2.464+n.cap*clamp(Math.abs(s)/rad,0,1)**2)
   }
 }
 // Blend velocity, not location. Keep in-flight avoidance through an
 // intermediate sample until the other person has cleared the shoulder.
 n.shift=lerp(n.shift||0,wanted,damp(wanted?11.53:6.28,dt))
 if(Math.abs(n.shift)<.007)n.shift=0
 n.avx=dx+ez*n.shift
 n.avz=dz-ex*n.shift
 return cap
}
// A final disc constraint prevents shoulder penetration at the crossing of
// two paths or at a stop. Check a short lateral step against static geometry.
export function personalSpace(n,near,player,world,x,z,dt,all=near){
 const goalX=x,goalZ=z
 for(let i=-1;i<near.length;i++){
   if(near!==all&&(Math.abs(x-n.x)>2.5||Math.abs(z-n.z)>2.5))
      return personalSpace(n,all,player,world,goalX,goalZ,dt)
   const q=i<0?player:near[i]
   if(q===n||Math.abs(q.y-n.y)>.81)continue
   const u=x-q.x,v=z-q.z
   if(Math.abs(u)>1.14||Math.abs(v)>1.14)continue
   const R=(i<0?.504:.452)+Math.min(n.umbrella||0,q.umbrella||0)*.682
   let d2=u*u+v*v
   if(d2>=R*R)continue
   const d=Math.sqrt(d2)||.0001
   const k=Math.min(R-d,dt*(i<0?3.28:1.91))/d
   const px=x+k*u,pz=z+k*v
   if(clearAt(world,n,px,pz)){x=px;z=pz}
   else if(Math.abs(u)>Math.abs(v)){
     if(clearAt(world,n,px,z))x=px
   }else if(clearAt(world,n,x,pz))z=pz
 }
 if(!clearAt(world,n,x,z)){
    if(clearAt(world,n,n.x,z))x=n.x
    else if(clearAt(world,n,x,n.z))z=n.z
    else{x=n.x;z=n.z}
 }
 n.vx=(x-n.x)/dt;n.vz=(z-n.z)/dt;n.x=x;n.z=z
}
