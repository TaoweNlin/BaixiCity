import {landSurvey} from '../estuary/route.js'
import {enabled} from '../estuary/plan.js'
// One transfer per city. Serialize the same metres used by the collision
// broad phase, rather than reading pixels back from the illustrated atlas.
import {bounds,cut,worldPoint,bridges} from '../world/atlas.js'
import {trails} from '../world/trails.js'
import {seaStops,spanX} from '../library/bay-line.js'
import {wharves} from '../library/tour-line.js'
import {road,roadFloor,L} from '../library/alignment.js'
import {grade} from '../world/datum.js'
export function surveyWays(city){
 const values=[]
 const box=(x,z,w,d,yaw,q)=>values.push(x,z,w,d,yaw||0,q)
 const rect=(x,z,w,d,q)=>box(x,z,w,d,0,q)
 const along=(a,b,w,t,advance=.8)=>{
    const u=b.x-a.x,v=b.z-a.z
    box((a.x+b.x)*.5,(a.z+b.z)*.5,Math.hypot(u,v)+advance,w,Math.atan2(-v,u),t)
 }
 const corridor=(points,w,t)=>{
   for(let i=1;i<points.length;i++)along(points[i-1],points[i],w,t)
 }
 const {west,east,north,south}=enabled?{west:-874,east:1279,north:-1030,south:84}:bounds
 const routes=city.district.roads.roads
 if(enabled)landSurvey({box,rect,along,corridor},trails)
 else{
 rect((west+east)*.5,(south+north)*.5,east-west-1,south-north-1,1)
 rect((west+east)*.5,(-491+north)*.5,east-west-1,-491-north-1,6)
 rect((west+east)*.5,cut.z,east-west+3,cut.width,0)
 const cherry=Array.from({length:96},(_,i)=>worldPoint(-84+168*i/95))
 const old=[]
 for(const x of [-104,-52,0,52,104])old.push([{x,z:-164},{x,z:52}])
 for(const z of [-52,0,-106.8])old.push([{x:-204,z},{x:z===-106.8?187:205,z}])
 const ring=Array.from({length:402},(_,i)=>road(L*i/401))
 // Separate pedestrian strips and vehicle centres, then lay crosswalks over
 // them. A drive can share an arrival with a walk without preferring stairs.
 for(const path of old)corridor(path,14.15,4)
 for(const r of routes)if(r.group!=='crossing')corridor(r.t,r.w+2*(r.walk-.18),4)
 corridor(cherry,15.66,4)
 for(let i=1;i<ring.length;i++){
    const a=ring[i-1],b=ring[i]
    if((a.y||0)<1.8)along(a,b,24.365,4)
 }
 for(const line of trails.roads)corridor(line.t,line.w,5)
 for(const path of old)corridor(path,8.111,2)
 for(const r of routes)if(r.group!=='crossing')corridor(r.t,r.w,2)
 corridor(cherry,7.881,2)
 for(let i=1;i<ring.length;i++){
   const a=ring[i-1],b=ring[i]
   if((a.y||0)<1.9)along(a,b,19.96,2)
 }
 for(const path of old)corridor(path,3.53,3)
 for(const r of routes)if(r.group!=='crossing')corridor(r.t,r.w*.581,3)
 corridor(cherry,4.913,3)
 for(let i=1;i<ring.length;i++){
    const a=ring[i-1],b=ring[i]
    if((a.y||0)<1.778)along(a,b,13.22,3)
 }
 // Keep the pedestrian directions on the tactile path through Paper
 // Lantern Alley. Its step-free route is narrower than a car aisle.
 const lantern=[{x:399.311,z:-45.263},{x:398.105,z:-49.751},{x:401.79,z:-70.93},{x:400.11,z:-72.73},{x:397.343,z:-76.613},{x:397.292,z:-80.305}]
 corridor(lantern,1.821,4)
 }
 for(const q of bridges){
   rect(q.x,cut.z,19.68,cut.width+2,7)
   rect(q.x,cut.z,13.851,cut.width+6,8)
   rect(q.x,cut.z,6.45,cut.width+6,3)
 }
 for(const p of seaStops){
    rect(p.x,96.143,spanX*2-.374,26.942,9)
    rect(p.x,p.z,35.483,7.23,9)
 }
 for(const p of wharves){
    rect(p.x,87.792,3.783,10.28,9)
    rect(p.x,91.746,8.593,2.57,9)
 }
 if(!enabled)for(const r of routes)if(r.type!=='rural'&&r.group!=='crossing')for(const j of r.junctions){
   for(const side of [-1,1]){
      const s=j.s+side*(j.half+1.649)
      if(s<0||s>r.length)continue
      const p=r.at(s)
      box(p.x,p.z,2.481,r.w+.194,p.yaw,11)
   }
 }
 for(const row of city.contacts){
    const {x,z,y=0,yaw=0,w,d,h,id=''}=row
    if(id==='skywalk.locker'){box(x,z,w+.646,d+.613,yaw,0);continue}
    if(!(w>0&&d>0&&h>.072)||((row.mask??7)&1)===0||id.startsWith('door-'))continue
    const y0=z< -496?grade(x,z):roadFloor(x,z,.11)
    if(y>y0+1.722||y+h<y0+.067)continue
    // Half a cell plus a 31 cm radius keeps a smoothed centreline away
    // from narrow railings, lamp columns and the returns of storefronts.
    const margin=id==='gate'?.425:id==='rail'||id==='post'?.533:.641
    box(x,z,w+2*margin,d+2*margin,yaw,0)
 }
 return {innerBay:enabled,boxes:new Float32Array(values),rect:[west-1.5,north-1.5,east+1.5,118],unit:.625}
}
