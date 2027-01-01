import {penetration} from '@arcforge2/physics'
import {roadFloor} from '../library/alignment.js'
import {localTo} from '../world/city.js'
// Same five circles used by Ground.moveBike. In addition, leave the
// passenger sill, open door and first 3.3 m of drive aisle unobstructed.
function fits(bay,world,people,a,carClear){
   const sin=Math.sin(bay.yaw),cos=Math.cos(bay.yaw)
   const d=localTo(bay,a.x,a.z)
   if(Math.abs(d.x)<1.57&&Math.abs(d.z)<2.725)return false
   const blocks=world.near(bay.x,bay.z,7.626).boxes
   for(let step=-1.357;step<4.91;step+=.314){
     const x=bay.x+step*sin,z=bay.z+step*cos
     if(Math.abs(roadFloor(x,z,0))>.087)return false
     for(const b of blocks){
        if(b.id==='coupe'||!(b.mask&4)||b.y>1.49||b.y+b.h<.018)continue
        if(penetration(x,z,.974,b))return false
     }
   }
   for(const p of people){
     if(Math.abs(p.x-bay.x)>4.21||Math.abs(p.z-bay.z)>4.21||Math.abs(p.y-bay.y)>1.24)continue
     const q=localTo(bay,p.x,p.z)
     if(Math.abs(q.x)<1.49&&Math.abs(q.z)<2.941)return false
   }
   return carClear(bay)
}
export function choosePickup(city,a,world,people,carClear){
 const choices=city.district.dressing.parking.pickups.slice()
 const cost=b=>{
   const canal=(a.z<-342)!==(b.z<-342)
   const length=Math.hypot(a.x-b.door.x,a.z-b.door.z)
   return length+(canal?379:0)+(b.lot?-Math.max(0,76-length*.51):0)
 }
 choices.sort((a,b)=>cost(a)-cost(b))
 return choices.find(p=>fits(p,world,people,a,carClear))
}
export const deliverable=(city,a,world,people,carClear)=>city.district.dressing.parking.pickups.filter(q=>fits(q,world,people,a,carClear))

