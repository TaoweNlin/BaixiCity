import * as T from 'three'
import {Build,PI,TAU,disposeBuilt} from '../library/kit.js'
import {coast} from '../metro/region.js'
import {windbreaks} from './windbreaks.js'
import {soundings,tidalBanks,breakerProfile} from '../pipeline/littoral.js'
import {lantern} from '../library/keeper.js'
import {createArchipelago} from '../shops/research/land/index.js'
import {buildMarine,createWake} from '../fleet/coastal/index.js'
export const seaLevel=-.86
// Each island has a separate geological profile and littoral shelf. Leave a
// navigable channel between the breakwater and the first exposed reef.
export const coastPlan=[
 {profile:'terrace',seed:282,x:-54.5,z:235,w:108,d:74,h:16,lod:1,yaw:2.934,density:.864,pads:[{x:0,z:12,w:22,d:12,y:10.28,blend:7}]},
 {profile:'ridge',seed:452,x:-249,z:404,w:181,d:122,h:44,lod:1,yaw:2.89},
 {profile:'crag',seed:53,x:148,z:377,w:90,d:70,h:23,lod:1,yaw:3.41,density:.63},
 {profile:'terrace',seed:212,x:312,z:296,w:143,d:95,h:26,lod:1,yaw:2.71,density:.938,pads:[{x:19,z:11,w:24,d:13,y:16.1,blend:8}]},
 {profile:'ridge',seed:48,x:-37,z:554,w:416,d:218,h:77,lod:2,yaw:3.572},
 {profile:'terrace',seed:99,x:268,z:518,w:247,d:148,h:72,lod:2,yaw:2.75},
 {profile:'headland',seed:513,x:-491,z:501,w:239,d:141,h:64,lod:2,yaw:3.316},
 {profile:'crag',seed:189,x:-509,z:267,w:136,d:92,h:26,lod:1,yaw:2.871},
 {profile:'ridge',seed:308,x:-786,z:362,w:313,d:229,h:91,lod:2,yaw:3.692},
 {profile:'headland',seed:120,x:765,z:420,w:262,d:178,h:57,lod:2,yaw:2.924}
]
export function islands({surveyed=false}={}){
 // The city water shader draws each breaker once from the shared bed.
 // Independent island viewers can still request the original mesh skirt.
 const chain=createArchipelago({islands:surveyed?coastPlan.map(o=>({...o,foam:false})):coastPlan})
 chain.root.position.y=seaLevel
 const shore=tidalBanks(chain.root,coast)
 const chart=soundings(coastPlan,chain.islands,coast),contour=breakerProfile(coast)
 const p=coastPlan[0],b=new Build()
 lantern(b.at(p.x+12*Math.sin(p.yaw),10.28,p.z+12*Math.cos(p.yaw),p.yaw),{lod:1})
 const q=coastPlan[3],a=q.yaw
 lantern(b.at(q.x+19*Math.cos(a)+11*Math.sin(a),16.1,q.z-19*Math.sin(a)+11*Math.cos(a),a),{lod:1})
 const dunes=windbreaks(b,coast)
 const built=b.finish({name:'塔影岛 · 灯台与岸林'})
 chain.root.add(built.root)
 const proxies=chain.proxies.map(q=>({...q,y:q.y+seaLevel}))
 const anchors=built.anchors.map(q=>({...q,y:q.y+seaLevel}))
 // All ten islands share their surveyed sea bed. Keep their shore,
 // rock and canopy geometry in the same camera projection at all ranges.
 return {root:chain.root,islands:chain.islands,proxies,anchors,chart,contour,shore,dunes,dispose(){disposeBuilt(built.root);chart.dispose();contour.dispose();shore.dispose();chain.dispose()}}
}
// Curved paths on the XZ plane. Boats make full circuits, not teleports at
// either end of view. Long legs run adjacent to the shore.
export const routes=[
 ['sail',12,88,-96,119,48,8,.036,2.792],
 ['sail',11,95,64,121,41,9,-.035,-.538],
 ['catamaran',42,13,-258,217,97,16,.053,1.641],
 ['sail',16,184,-631,158,43,17,.052,3.364],
 ['catamaran',49,99,493,219,99,12,-.049,.599],
 ['sail',82,21,342,214,39,9,.052,3.277],
 ['sail',87,122,649,231,39,12,-.044,1.4]
]
export function flotilla(){
 const group=new T.Group(),items=[]
 group.name='泊位外 · 近海航线'
 for(const [kind,seed,tilt,cx,cz,a,zRadius,rate,phase] of routes){
  const b=new Build(),obj=new T.Group()
  buildMarine(b,{kind,seed,lod:1})
  const frame=b.finish({name:'近海 / '+kind})
  const wake=createWake({kind})
  obj.add(frame.root,wake.root);group.add(obj)
  const rot=(tilt/180-0.5)*.139
  items.push({obj,wake,frame,cx,cz,a,zRadius,rate,phase,cs:Math.cos(rot),sn:Math.sin(rot)})
 }
 function update(dt,clock,x,z){
  for(const {obj,wake,frame,cx,cz,a,zRadius,rate,phase,cs,sn} of items){
    const t=clock*rate+phase,c=Math.cos(t),s=Math.sin(t)
    const px=cx+c*a*cs-s*zRadius*sn,pz=cz+c*a*sn+s*zRadius*cs
    obj.visible=(px-x)**2+(pz-z)**2<394*394
    if(!obj.visible)continue
    const vx=(-s*a*cs-c*zRadius*sn)*rate,vz=(-s*a*sn+c*zRadius*cs)*rate
    obj.position.set(px,seaLevel,pz);obj.rotation.y=Math.atan2(vx,vz)
    frame.root.rotation.z=.026*Math.sin(.864*clock+cx)
    frame.root.position.y=.073*Math.sin(1.456*clock+cx)
    wake.update(dt,{clock,speed:Math.hypot(vx,vz)})
  }
 }
 return {root:group,update,dispose(){for(const s of items){s.wake.dispose();disposeBuilt(s.frame.root)}group.clear();group.removeFromParent()}}
}
