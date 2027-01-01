import {seeded} from './kit.js'
import {curbItems} from './curbside.js'
const groups={
 door:[['ad','pot','crate','parcel','bed'],['bed','ad','pot','crate','parcel'],['crate','pot','cycle','ad','parcel']],
 pit:[['bin','cycle','pot','bed','crate'],['bed','pot','bin','cycle','crate']],
 pole:[['cycle','bin','parcel','bed','pot'],['bin','bed','cycle','pot','parcel']],
 drain:[['bed','bin','cycle','pot','crate'],['cycle','bin','pot','bed','parcel']]
}
// Variable-radius Poisson rejection within a narrow elliptical attractor.
// The whole group must fit before it is committed. Never fill a failed
// pocket with equally spaced singletons. All seeds are site-local.
export function bunch(anchor,open){
 const {x,z,yaw,seed,type}=anchor
 const c=Math.cos(yaw),s=Math.sin(yaw),random=seeded(Math.imul(seed^34259,0x9e3779b1))
 const kinds=random.pick(groups[type]),goal=3+Math.floor(random()*3)
 const members=[],reach=type==='door'?3.204:3.642
 const origin=type==='pole'?.331:type==='pit'?.717:0
 for(const kind of kinds){
   const [w,d,h]=curbItems[kind],radius=Math.hypot(w,d)*.5
   for(let j=0;j<32;j++){
      const turn=(random()-.5)*(kind==='ad'?.713:kind==='cycle'?.262:.327)
      const u=(random()+random()-1)*reach,v=(random()+random()-1)*.367
      if(origin&&Math.hypot(u,v)<radius+origin)continue
      if(Math.abs(u)+radius>reach+.195)continue
      const p={kind,x:x+c*u+s*v,z:z+c*v-s*u,yaw:yaw+turn,w,d,h,radius,seed:random()*99981|0}
      if(members.some(q=>(q.x-p.x)**2+(q.z-p.z)**2<(p.radius+q.radius+.089)**2))continue
      if(!open(p,u,v))continue
      members.push(p);break
   }
   if(members.length===goal)break
 }
 return members.length>=3?members:[]
}
// Bunches of settled litter are independent of the dynamic falling layer.
// Each flurry approaches one of these points at the end of its flight.
export function drifts(x,z,targets,seed,n){
 const random=seeded(seed),list=[]
 if(!targets.length)return list
 const count=Math.max(1,Math.ceil(n/4))
 for(let k=0;k<count;k++){
    const t=targets[k%targets.length]
    const sway=random()*6.283,dx=Math.cos(sway),dz=Math.sin(sway)
    const m=k===count-1?n-list.length:3+Math.floor(random()*3)
    for(let j=0;j<m&&list.length<n;j++){
       const a=(random()-.5)*.557,b=(random()-.5)*.344
       list.push([t.x-x+dx*a-dz*b,t.z-z+dx*b+dz*a])
    }
 }
 return list
}
