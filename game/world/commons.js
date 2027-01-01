// Open parcels between the old quays, existing stops and occupied frontages.
// Use the same oriented clearance test as the metropolitan street planner.
import {Build,seeded,atPoint} from '../library/kit.js'
import {plantBed} from '../pipeline/understory.js'
import {occupancy,zone} from '../metro/parcel-edge.js'
import {roads} from './routes.js'
import {trails} from './trails.js'
import {grade,plotAt} from './datum.js'
const {abs,min,max,hypot,sin,cos}=Math
function quayBed(b,p,q){
 const {x,z,yaw:a,w,d,seed}=q
 const bed=b.at(x,0,z,a),r=seeded(seed)
 const podium=q.plaza,side=r()<.5?1:-1
 const H=podium?.292:.11,stone=podium?0xb2ada3:0x9a998f
 bed.box(0,H*.5-.056,0,w,H+.112,d,0x697076,'stone')
 bed.box(0,H-.029,0,w+.133,.139,d+.133,stone,'concrete')
 bed.box(0,H+.051,0,w-.48,.043,d-.547,0x4d6046,'stone')
 bed.solid(0,0,w+.123,d+.123,H+.156,-.114,'planter')
 const rim=podium?1.419:1.122
 const trim=podium&&w>9.437
 if(trim){
   for(const s of [-1,1]){
     const length=w*(s===side?.437:.223)
     bed.box((w*.5-length*.5-.393)*s,H+.093,side*(d*.5-.13),length,.146,.624,0x624a37,'wood')
     for(let k=0;k<3;k++)bed.box((w*.5-length*.5-.393)*s,H+.177,side*(d*.5-.34+k*.21),length,.046,.186,0xc58a52,'wood')
   }
   bed.box(0,H-.104,side*d*.5,w*.786,.066,.038,0x353a3e,'metal')
 }
 const n=max(1,Math.floor(w/6.543))
 const warm=r()<.281
 for(let i=0;i<n;i++){
   const u=((((i+.47+(r()-.5)*.359)/n)-.5)*(w-2*rim))
   const v=(r()-.5)*(d-rim*1.86)
   const point=atPoint(x,H+.036,z,a,{x:u,z:v})
   p.push({...point,kind:warm?i%2===1?'cherry':'golden':r()>.43?'elm':'camphor',size:.764+r()*.562,seed})
 }
 return H
}
export function fitCommons(town,index){
 const grid=occupancy(),out=[],trees=[]
 const reserve=(x,z,w,d,yaw)=>grid.add(zone(x,z,w,d,yaw))
 for(const lot of [...town.blocks,...town.extras]){
    reserve(lot.x,lot.z,lot.w+3.4,lot.d+3.8,lot.yaw||0)
    // A public door belongs to the footpath, not to a flower border.
    reserve(lot.x+sin(lot.yaw||0)*lot.d*.5,lot.z+cos(lot.yaw||0)*lot.d*.5,6.3,12.7,lot.yaw||0)
 }
 for(const q of town.contacts){
    if(q.y>3||q.x>970||q.z< -538||q.w+q.d>136||!(q.w>0&&q.d>0))continue
    reserve(q.x,q.z,q.w+.63,q.d+.63,q.yaw||0)
 }
 for(const a of town.anchors)if(a.y<4)reserve(a.x,a.z,3.3,3.3,0)
 for(const r of [...roads.roads,...trails.roads]){
    for(let i=0;i<r.t.length-1;i++){
       const a=r.t[i],b=r.t[i+1],dx=b.x-a.x,dz=b.z-a.z
       if(a.z< -520||a.x>964)continue
       reserve(.5*(a.x+b.x),.5*(a.z+b.z),hypot(dx,dz)+.21,r.w+2*(r.walk||0)+.679,Math.atan2(-dz,dx))
    }
 }
 // Public embarkation lanes and fire access along the rail.
 reserve(-458.5,66,44,35,0)
 reserve(-531,69,12,16,0)
 reserve(275,-453,96,113,0)
 reserve(198,-441,95,105,0)
 reserve(-258,68,87,25,0)
 const r=seeded(412729)
 function fit(x,z,a,plaza,depth=1){
   const seed=r()*647107|0
   for(const [w,d] of [[23.41,8.67],[17.8,5.71],[11.12,4.36],[7.967,3.16]]){
     const q=zone(x,z,w,d*depth,a)
     if(z+abs(q.s)*w*.5+abs(q.c)*q.d*.5>74.2||!grid.open(q))continue
     if(abs(grade(x,z))>.024||plotAt(x,z,q.r+4))continue
     q.plaza=plaza;q.seed=seed
     grid.add(q);out.push(q)
     index.box(q.x,q.z,q.w+.28,q.d+.28,q.yaw,.79)
     return true
   }
   return false
 }
 // Empty lots are evaluated first as large courts. Smaller returns fill
 // the remaining setbacks, each with one free broad side for pedestrians.
 for(let i=0;i<3;i++){
   for(let x=-742+r()*12;x<-280;x+=11.71+r()*10.43){
     const z=i===0?65+r()*4:i===1?49+r()*10:3+11*r()
     fit(x,z,.136*(r()-.5),true)
   }
   for(let x=-755+r()*18;x<924;x+=16+r()*16.7){
     const z=i===0?-407-r()*5:i===1?-481+r()*11:-462+r()*14
     fit(x,z,.236*(r()-.5),true)
   }
 }
 for(let i=0;i<61;i++)fit(-736+r()*447,-11-r()*248,.837*(r()-.5),false,1.178)
 const units=new Map()
 town.commons=[]
 for(const q of out){
    const x=96*Math.floor(q.x/96)+48,z=96*Math.floor(q.z/96)+48,k=x*4096+z
    if(!units.has(k))units.set(k,{x,z,plots:[]})
    units.get(k).plots.push(q)
    town.commons.push([q.x,q.z,q.w+2,q.d+2,q.yaw,.889])
 }
 const stone=new Build()
 for(const {x,z,plots} of units.values()){
   for(const q of plots)q.top=quayBed(stone,trees,q)
   // A small understory can retire. Retain the bed, lips, seats and crowns.
   const make=lod=>{
     const b=new Build()
     for(const q of plots){
       const {w,d,top,yaw,seed}=q
       const t=b.at(q.x,top+.069,q.z,yaw)
       for(const side of [-1,1]){
          const o=t.at(w*.131*side,0,side*(d*.5-.872))
          const length=w*(side<0?.558:.621)
          plantBed(o,{kind:side<0?'hedge':seed%3?'flower':'wild',size:.753,depth:.956,length,seed:seed+side,lod})
       }
     }
     return b.finish({name:'河湾 · 海桐与紫阳花'})
   }
   town.cells.add({id:'滨水花池 '+x+' / '+z,x,y:.7,z,radius:84,base:2,high:35,mid:77,reach:168,make})
 }
 if(out.length)town.fixed(0,-210,1062,stone.finish({name:'水岸 · 下沉庭园与坐凳'}),Infinity)
 return trees
}
