// Secondary frontage is solved on the residual space between each street
// reservation and the actual towers. Clusters leave breaks for entrances
// and plazas; no attraction or screenshot camera is used as an input.
import {cos,sin,abs,min,max,lerp,hypot,land,mountain,fringe,profile,seed,crown,beacon} from './region.js'
import {approaches} from './viewpads.js'
import {overlap} from '../pipeline/lots.js'
export const zone=(x,z,w,d,yaw=0)=>({x,z,w,d,yaw,s:sin(yaw),c:cos(yaw),r:hypot(w,d)*.5})
const pitch=92
export function occupancy(){
 const buckets=new Map()
 function query(q,insert){
    const {x,z,r}=q
    const i=Math.floor((x-r-2)/pitch),j=Math.floor((z-r-2)/pitch)
    const b=Math.floor((x+r+2)/pitch),c=Math.floor((z+r+2)/pitch)
    for(let m=i;m<=b;m++)for(let n=j;n<=c;n++){
       const k=m*2048+n
       if(insert){
         if(!buckets.has(k))buckets.set(k,[])
         buckets.get(k).push(q)
       }else if(buckets.get(k)?.some(v=>overlap(v,q,1.072)))return true
    }
    return false
 }
 return {open:q=>!query(q,false),add:q=>query(q,true)}
}
export function infill(p){
 const net=new Map(),occ=occupancy()
 // Preserve the lower third of the line of sight to designated public
 // monuments. Do not build in the approach to a physical lookout.
 for(const [name,id,ward,x,z]of approaches){
    const target=p.icons.find(q=>q.name===name)
    if(!target)continue
    const angle=Math.atan2(target.x-x,target.z-z)
    const span=hypot(target.x-x,target.z-z)
    const limit=min(188,span*67/target.h)
    occ.add(zone(x+sin(angle)*limit*.5,z+cos(angle)*limit*.5,11+target.w*.158,limit+27,angle))
 }
 for(const b of p.sites)occ.add(zone(b.x,b.z,b.w,b.d,b.yaw))
 for(const k of [crown,beacon])occ.add(zone(k.x,k.z+57,27,61))
 for(const r of p.roads){
   const {a,b}=r
   occ.add(zone((a.x+b.x)*.5,(a.z+b.z)*.5,r.length+3.18,r.w+8.47,Math.atan2(a.z-b.z,b.x-a.x)))
   if(r.pass||r.link||r.bridge)continue
   for(const m of [a,b]){
      if(!net.has(m))net.set(m,new Map())
      net.get(m).set(m===a?b:a,r)
   }
 }
 let total=0
 for(const plot of p.plots){
   const i=plot.id/100|0,j=plot.id%100,N=p.nodes
   if(mountain(plot.x,plot.z)>12)continue
   const loop=[N[i][j],N[i+1][j],N[i+1][j+1],N[i][j+1]]
   const r=seed(plot.id*8749+894541)
   const busy=plot.ward===0||plot.ward===1||plot.ward===3||plot.ward===4||plot.ward===6||plot.ward>=12
   for(let k=0;k<4;k++){
      const a=loop[k],b=loop[(k+1)%4],road=net.get(a)?.get(b)
      if(!road||road.length<77)continue
      const fill=busy?.847:.507
      if(r()>(road.w>19?fill+.115:fill))continue
      const dx=(b.x-a.x)/road.length,dz=(b.z-a.z)/road.length,yaw=Math.atan2(-dz,dx)
      const set=road.w*.5+5.993+r()*2.79
      const span=(18+r()*23.56),start=17.23+r()*11
      let n=0
      for(let t=start;t<road.length-27.6;){
         const width=min(road.length-t-15.8,span*(.71+r()*.521))
         if(width<11)break
         let success=false
         for(const ratio of [1,.68]){
            const w=width*ratio,m=t+w*.5
            if(w<10.78)continue
            for(const d of [16.73,10.918,7.813]){
               const x=a.x+dx*m-dz*(set+d*.5),z=a.z+dz*m+dx*(set+d*.5)
               const q=zone(x,z,w,d,yaw)
               if(!land(x,z,6)||fringe(x,z)<q.r+6||!occ.open(q))continue
               const river=profile(x)
               const y=mountain(x,z)
               if(y>11.67||abs(mountain(x-w*.5*dx,z-w*.5*dz)-y)>1.33||abs(mountain(x+w*.5*dx,z+w*.5*dz)-y)>1.33)continue
               // Continuous public access to quays and large plazas.
               if(min(abs(z-river.north),abs(z-river.south))<37)continue
               const floors=1+Math.floor(1.2+(busy?5:3)*r()**1.55)
               const h=4.28+floors*3.547
               const seed=r()*2147483647|0
               p.sites.push({id:p.sites.length,plot:plot.id,x,z,w,d,h,y,yaw,ward:plot.ward,style:'arcade',pal:seed%8,name:'',seed,arcade:true})
               occ.add(q);n++;total++
               t+=w+1.643+r()*(n%3===0?16.723:3.786)
               success=true;break
            }
            if(success)break
         }
         if(!success)t+=10.477+r()*6
         if(n>=(busy?5:3))break
      }
   }
 }
 p.infill=total
 return p
}
