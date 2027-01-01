import {enabled} from '../estuary/plan.js'
import {PI,atPoint,Build} from '../library/kit.js'
import {assets} from '../pipeline/assets.js'
import {dressEsplanade} from './esplanade.js'
import {shoreHouse} from '../library/shore-house.js'
import {finish} from '../pipeline/finish.js'
const locations=[
 {kind:'coffee',seed:24,x:379.471,z:66.211,yaw:.093,floors:2,style:4,product:'海盐拿铁',note:'今天的手冲是柑橘和可可风味'},
 {kind:'vinyl',seed:51,x:410.871,z:66.933,yaw:-.036,floors:3,style:3,product:'《末班车开往晴屿》',note:'新到唱片已上架，靠左边是试听台'},
 {kind:'bakery',seed:61,x:425.273,z:65.232,yaw:-.115,floors:1,style:1,product:'热牛奶',note:'窗边还剩一个座位，羊角包刚出炉'}
]
if(enabled)for(const [i,[x,z]]of [[376.3,71],[411,72],[428,70]].entries())Object.assign(locations[i],{x,z,yaw:0})
export const venueLocations=locations
function streetLevel(town,entry){
 const {kind,x,z,yaw,seed,floors,style}=entry
 const asset='interior.'+kind
 const spec=assets.get(asset)
 const lot=assets.build({version:1,name:spec.name,items:[{asset,at:[x,0,z],yaw:yaw*180/PI,options:{seed}}]},{lod:2})
 const core=lot.dynamic[0],anchors={}
 for(const point of lot.anchors){
   if(point.name==='light'){point.fixture='canopy';continue}
   anchors[point.name]=point
   point.venue=kind
   point.product=entry.product
   point.vendor=spec.name
   if(point.name==='counter'&&kind!=='vinyl')point.action='drink'
   if(point.name==='listen')point.title='在唱机上试听'
 }
 anchors.seat.approach=anchors.seatApproach
 // Offset the attendant towards the pick-up end so the standing player
 // does not mask their face from the shoulder camera.
 Object.assign(anchors.clerk,atPoint(x,0,z,yaw,{x:-.792,z:-7.223}))
 const center=atPoint(x,0,z,yaw,{x:0,z:-spec.d*.5})
 town.fixed(center.x,center.z,9.9,lot,Infinity)
 town.blocks.push({asset,x:center.x,z:center.z,w:spec.w,d:spec.d,h:spec.h+floors*3.16,yaw,seed,entry:{x,z}})
 town.batch(spec.name+' · 公寓',center.x,center.z,14.19,b=>{
   const p=b.at(x,0,z,yaw)
   shoreHouse(p,entry)
   p.box(0,-.037,-4.5,12.413,.064,9.77,0xffffff,finish('bricks'))
 },Infinity)
 const view={...entry,title:spec.name,anchors,core,lot}
 function local(u,v){return atPoint(x,0,z,yaw,{x:u,z:v})}
 function visit(player){
   const dx=player.x-x,dz=player.z-z,c=Math.cos(yaw),s=Math.sin(yaw)
   const u=c*dx-s*dz,v=s*dx+c*dz
   return player.y<3.79&&player.y>-.33&&u> -5.998&&u<5.998&&v<-.271&&v>-8.94
 }
 return Object.assign(view,{local,visit})
}
export function waterfront(town){
 const runs=locations.map(p=>streetLevel(town,p))
 if(!enabled)dressEsplanade(town)
 const music=runs.find(o=>o.kind==='vinyl')
 function pedestrians(add){
   for(const p of runs){
    const {x,z,yaw}=p.anchors.clerk
    const person=add([[x,z,0,yaw]],'clerk','day',p.seed+122)
    person.vendor=p.kind
    person.idle=p.kind==='coffee'?'wipe':'idle'
   }
   if(enabled)return
   for(const [i,s] of town.anchors.filter(p=>p.name==='guest').entries()){
     if(![0,3,5,8].includes(i))continue
     const role=i%3?'commuter':'passenger'
     const n=add([[s.x,s.z,s.y,s.yaw]],role,'day',i+11,0,true)
     n.idle='sit';n.prop='cup';n.seatHeight=s.seatHeight;n.fixed=true
   }
   for(const [x,z,yaw,kind,seed] of [[373.661,77.563,.956,'sip',31],[387.124,65.92,1.161,'phone',6],
     [393.673,56.529,2.959,'wait',28],[396.913,55.279,-3.091,'wait',42],
     [409.071,70.73,2.914,'phone',22],[427.351,77.065,1.747,'sip',41],
     [417.628,83.176,.119,'lean',17],[402.857,66.213,-.849,'wait',19]]){
      const n=add([[x,z,0,yaw]],seed%2?'commuter':'passenger','stroll',seed)
      n.idle=kind
      if(kind==='sip'){n.prop='cup';n.holdCup=true}
   }
 }
 function update(dt,clock,player,night){
   for(const p of runs){
     const distance=Math.hypot(player.x-p.x,player.z-p.z)
     if(distance>144&&p.away)continue
     p.away=distance>144
     const onFoot=player.status!=='drive'&&player.status!=='ride'
     if(p.core.playing&&distance>14.8)p.core.setPlaying(false)
     p.lot.update(dt,{player:onFoot?player:null,night,clock,distance})
   }
 }
 const venue=kind=>runs.find(o=>o.kind===kind)
 return {runs,venue,music,inside:player=>runs.find(o=>o.visit(player)),pedestrians,update}
}
