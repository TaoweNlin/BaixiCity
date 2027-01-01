import {addDetail} from '../estuary/route.js'
import {enabled,hosted} from '../estuary/plan.js'
import {roadAt} from '../metro/curvature.js'
import {coast as coastZ,profile,extent} from '../metro/region.js'
import {ledges} from '../metro/decks.js'
import {trails} from '../world/trails.js'
import {farmPlots,turbines} from '../world/datum.js'
import {legs,wharves} from '../library/tour-line.js'
import {L,road} from '../library/alignment.js'
import {worldPoint,cut,bounds} from '../world/atlas.js'
import {roads} from '../world/routes.js'
// Both the handheld chart and the full city atlas are projections of these
// metre-space paths. No radar-only copies of roads or building positions.
const curves=new WeakMap()
const polygon=(points,close=false)=>{
 const p=new Path2D()
 for(const [i,q] of points.entries())if(i===0)p.moveTo(q.x,q.z);else p.lineTo(q.x,q.z)
 if(close)p.closePath()
 return p
}
const plot=(p,x,z,w,d,yaw=0)=>{
 const c=Math.cos(yaw),s=Math.sin(yaw)
 for(let i=0;i<4;i++){
  const u=i===1||i===2?.5*w:-.5*w,v=i>1?.5*d:-.5*d
  const a=x+u*c+v*s,b=z-u*s+v*c
  if(i===0)p.moveTo(a,b);else p.lineTo(a,b)
 }
 p.closePath()
}
const rail=polygon([{x:-79,z:-23},{x:74,z:-23}])
const inner=polygon(Array.from({length:404},(_,i)=>road(L*i/403)),true)
const ground=new Path2D()
for(const x of [-104,-52,0,52,104]){ground.moveTo(x,-164);ground.lineTo(x,52)}
for(const z of [-52,0,-106.8]){ground.moveTo(-204,z);ground.lineTo(z===-106.8?187:205,z)}
const cherry=polygon(Array.from({length:100},(_,i)=>worldPoint(168*(i/99-.5))))
const transit=new WeakMap()
function lineRoute(loop){
 if(transit.has(loop))return transit.get(loop)
 const path=polygon(Array.from({length:Math.ceil(loop.size/5)},(_,i)=>loop.at(i*5*loop.step)),true)
 transit.set(loop,path)
 return path
}
function islandContour(data){
 const a=new Path2D()
 for(const island of data){
   const p=island.field
   const center=island.root.position,h=island.root.rotation.y
   const c=Math.cos(h),r=Math.sin(h)
   const corners=[]
   for(let i=0;i<88;i++){
     const a=Math.PI*2*i/88,x=Math.cos(a)*p.w*.5,z=Math.sin(a)*p.d*.5
     let low=.54,high=1
     for(let j=0;j<6;j++){
       const t=(low+high)*.5
       if(p.height(x*t,z*t)>.1)low=t;else high=t
     }
     corners.push({x:center.x+(x*c+z*r)*low,z:center.z+(z*c-x*r)*low})
   }
   a.addPath(polygon(corners,true))
 }
 return a
}

export function chart(game){
 const {city}=game
 if(curves.has(city))return curves.get(city)
 const structure=new Path2D(),outline=new Path2D(),shops=new Path2D()
 const parks=new Path2D(),forest=new Path2D(),quay=new Path2D(),regions=new Path2D()
 const main=new Path2D(),lane=new Path2D(),side=new Path2D(),alleys=new Path2D(),track=new Path2D()
 const district=city.district
 const field=new Path2D(),walk=new Path2D(),ferry=new Path2D(),parking=new Path2D(),water=new Path2D()
 const land=district.geography?.ground||[{x:(bounds.east+bounds.west)*.5,z:(bounds.north+84)*.5,w:bounds.east-bounds.west,d:84-bounds.north}]
 const border=Array.from({length:321},(_,i)=>extent.west+(extent.east-extent.west)*i/320)
 const banks=border.map(x=>({x,z:profile(x).north}))
 regions.addPath(polygon([{x:extent.west,z:extent.north},...banks,{x:extent.east,z:extent.north}],true))
 regions.addPath(polygon([...border.map(x=>({x,z:profile(x).south})),...border.slice().reverse().map(x=>({x,z:coastZ(x)}))],true))
 const metro=district.metro?.plan
 const fast=new Path2D(),streets=new Path2D(),span=new Path2D(),gardens=new Path2D(),plots=new Path2D(),tall=new Path2D(),peaks=new Path2D()
 if(metro){
   for(const r of metro.roads){
      const layer=r.bridge?span:r.w>17?fast:streets
      layer.moveTo(r.a.x,r.a.z)
      if(r.bend)for(let i=1;i<r.bend.n;i+=2){
         const p=roadAt(r,r.length*i/r.bend.n);layer.lineTo(p.x,p.z)
      }
      layer.lineTo(r.b.x,r.b.z)
   }
   for(const p of metro.parks)plot(gardens,p.x,p.z,p.w,p.d,p.yaw)
   for(const p of metro.sites)plot(p.name?peaks:p.h>106?tall:plots,p.x,p.z,p.w,p.d,p.yaw)
   for(const p of ledges){
      peaks.moveTo(p.x+p.r,p.z);peaks.arc(p.x,p.z,p.r,0,2*Math.PI);peaks.closePath()
   }
 }
 for(const b of district.town.blocks){
    if(enabled&&b.parcel)continue
    const layer=b.asset.startsWith('block.')||b.asset.startsWith('corner.')||b.asset.startsWith('lanelet.')||b.asset.startsWith('quarter.')?shops:b.asset.startsWith('beacon.')?outline:structure
    plot(layer,b.x,b.z,b.w,b.d,b.yaw)
 }
 if(!enabled)for(const list of [city.contacts]){
   for(const b of list){
    if(b.w<1.9||b.d<1.9||b.y>5.27||b.h<2.96||b.id==='boundary')continue
    if(b.x>237||b.x< -239||b.z< -235)continue
    if(/upper|tower|commercial|landmark|building|wall|podium|shop/.test(b.id))plot(structure,b.x,b.z,b.w,b.d,b.yaw)
   }
 }
 for(const s of city.stores){
   plot(shops,s.x-4.422*Math.sin(s.yaw),s.z-4.422*Math.cos(s.yaw),11.897,8.79,s.yaw)
 }
 for(const p of city.contacts)if(p.id==='tree'||p.id==='plant'||p.id==='planter'){
   if(p.id==='tree'){forest.moveTo(p.x+2.589,p.z);forest.arc(p.x,p.z,2.589,0,2*Math.PI);forest.closePath()}
   else plot(forest,p.x,p.z,p.w,p.d,p.yaw)
 }
 if(!enabled)for(const q of roads.roads){
    const p=q.lane>2?main:q.lane===1?alleys:q.w>8.54?lane:side
    p.addPath(polygon(q.t))
 }
 for(const p of district.town.lots)if(p.park)plot(parks,p.x,p.z,p.w,p.d,p.yaw)
 if(!enabled)for(const p of [{x:-151,z:-33,w:93,d:131},{x:-157,z:-137,w:74,d:48},{x:423,z:67,w:375,d:16}])plot(parks,p.x,p.z,p.w,p.d)
 for(const p of [{x:134,z:102,w:43,d:34},{x:-22,z:88,w:18,d:2.48},{x:22,z:76,w:19.62,d:14.75},{x:-26,z:93.84,w:1.71,d:12.76}])if(!enabled||p.x!==134)plot(quay,p.x,p.z,p.w,p.d)
 for(const p of farmPlots)if(!hosted(p.x,p.z))plot(field,p.x,p.z,p.w,p.d)
 for(const p of trails.roads)walk.addPath(polygon(p.t))
 for(const s of legs)ferry.addPath(polygon(s.points.filter((_,i)=>i%3===0)))
 for(const p of wharves)plot(quay,p.x,p.z+4.57,4.217,9.476)
 for(const q of district.town.map){
    if(q.shape==='rect')plot(({parks,quay,rail:track,shops,structure,parking,water})[q.kind]||structure,q.x,q.z,q.w,q.d,q.yaw)
    if(q.path)track.addPath(polygon(q.path))
 }
 const islands=city.ring.land.islands||[]
 const coast=islands.length?islandContour(islands):new Path2D()
 const route=lineRoute(district.bus.lanes[0].path)
 const result={fast,streets,span,gardens,plots,tall,peaks,regions,structure,outline,shops,parks,forest,quay,main,lane,side,alleys,inner,ground,cherry,rail,track,route,coast,water,field,walk,ferry,parking,turbines}
 if(enabled)addDetail(result,polygon,plot,city)
 curves.set(city,result)
 return result
}
