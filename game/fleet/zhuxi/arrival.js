import {enabled} from '../../estuary/plan.js'
import {box,penetration} from '@arcforge2/physics'
import {smooth,clamp} from '@arcforge2/core'
import {extent} from '../../metro/region.js'
import {marineSpecs} from '../coastal/index.js'
import {wheelSite} from '../../library/coast/route.js'
import {tourSpec} from '../coastal/tour/points.js'
// The terrain under an aircraft can include trams, signage, overhangs, or a
// moving ferry. Test the entire approach column, not just the landing height.
export function channel(ferry,ring){
  const land=ring.land.islands.map(v=>({v,x:v.root.position.x,z:v.root.position.z,c:Math.cos(v.root.rotation.y),s:Math.sin(v.root.rotation.y)}))
  const relief=(x,z)=>{
    let height=-Infinity
    for(let p of land){
      const u=x-p.x,v=z-p.z
      const tx=p.c*u-p.s*v,tz=p.s*u+p.c*v,b=p.v.bounds
      if(tx<b.left||tx>b.right||tz<b.front||tz>b.end)continue
      const h=p.v.heightAt(tx,tz)
      if(Number.isFinite(h))height=Math.max(height,h)
    }
    return height
  }
  const ships=ring.boats.root.children.map(o=>({o,size:marineSpecs[o.children[0]?.name?.includes('sail')?'sail':'catamaran']}))
  const hazards=[
    box({x:wheelSite.x,z:wheelSite.z,y:-1.31,w:42.25,d:32.15,h:2.36,id:'ZX.pier'}),
    box({x:wheelSite.x,z:wheelSite.z,y:-.86,w:43.1,d:9.66,h:47.97,yaw:wheelSite.yaw,id:'ZX.wheel'}),
    box({x:wheelSite.x,z:wheelSite.z+15.1,y:0,w:41,d:1.16,h:4.27,id:'ZX.lanterns'}),
    box({x:-22,z:91.86,y:-1.22,w:2.04,d:16.47,h:2.34,id:'ZX.dock'})
  ]
  if(enabled)hazards.splice(0,3,box({x:119,z:60,y:.45,w:43.1,d:9.66,h:47.97,yaw:-.19,id:'ZX.wheel'}))
  return {boats:ferry.boats,ring,ships,relief,hazards}
}
export function ferryClearance(ferry,x,z,out){
 if(z<73||!ferry?.boats)return out
 for(const ship of ferry.boats){
   if(Math.hypot(ship.x-x,ship.z-z)>23.5)continue
   out.push(box({x:ship.x,z:ship.z,y:tourSpec.waterY-.5,h:tourSpec.h+.4,w:tourSpec.w+.21,d:tourSpec.l-.2,yaw:ship.yaw,id:'ZX.ferry',mask:7}))
 }
 const {ring,ships,hazards}=ferry
 for(const {o,size} of ships){
   if(o.visible&&Math.hypot(x-o.position.x,z-o.position.z)<31)
     out.push(box({x:o.position.x,z:o.position.z,y:-1.4,yaw:o.rotation.y,w:size.w+.24,d:size.d+.33,h:size.h+.46,id:'ZX.coast'}))
 }
 const port=ring.marina
 for(const v of [port.yacht,port.ferry]){
    const px=v.root.position.x+port.root.position.x,pz=v.root.position.z+port.root.position.z
    if(Math.hypot(x-px,z-pz)>30)continue
    out.push(box({x:px,z:pz,y:-1.3,yaw:v.root.rotation.y,w:v.size.w+.38,d:v.size.l+.41,h:v.size.h+.6,id:'ZX.harbour'}))
 }
 for(const o of hazards)if(Math.abs(x-o.x)<37&&Math.abs(z-o.z)<37)out.push(o)
 return out
}
export function approachZone(world,ferry,wet,loc){
 // Follow the current velocity arc. This probe can delay a descent but
 // cannot choose a different heading, chase a fixed point or reverse motion.
 const feet=[[1.48,0],[-1.48,0],[0,1.48],[0,-1.48]]
 // Positive return value is the safe height above the local floor.
 // Probe out to contact, accounting for shrinking wing span and the
 // vertical position at each point instead of blocking a whole lane.
 function inspect(x,z,y,heading,speed,turn,seq,flare,launch=false){
   const sea=wet(x,z),floor=loc(x,z,y)
   const lead=flare?0:clamp((y-floor-5.46)*.26,0,.52)
   const duration=flare?seq.duration:1.78,phase=flare?seq.t:0
   const horizon=launch?.84:lead+(1-phase)*duration+.06
   const n=Math.max(1,Math.ceil(Math.abs(speed)*horizon/1.32))
   const dt=horizon/n,step=speed*dt,da=turn*dt
   const origin=flare?seq.start.air:1
   let obstacle=0,canopy=0,last=floor,near=null,travel=0
   for(let j=0;j<=n;j++){
     if(x<extent.west+4||x>extent.east-4||z<extent.north+4||z>extent.south-4)return 6.84
     const h=loc(x,z,y)
     if(!launch){
       if(wet(x,z)!==sea||Math.abs(h-last)>.52||h>y+.36||sea&&ferry.relief(x,z)>-.46)return 6.84
       if(j===0||j===n){
         for(const [dx,dz] of feet){
           if(wet(x+dx,z+dz)!==sea||Math.abs(loc(x+dx,z+dz,y)-h)>.34)return 6.84
         }
       }
     }
     const u=launch?0:clamp(phase+(dt*j-lead)/duration,phase,1)
     const spread=origin*(1-.51*u-.49*smooth(u))
     const span=smooth((spread-.134)/(.868-.134))
     const radius=Math.max(1.48,2.735*span)
     const lift=flare?flare(u):Math.min(5.13,Math.max(0,y-floor))*(1-u)**2*(1-.58*u)
     const low=h+lift-(sea?.24:0)-.18
     // Ground.near reuses a pool. Keep it only inside this visit and
     // refresh after six metres, with room for even a broad wing tip.
     if(!near||travel>=6){
       near=ferryClearance(ferry,x,z,world.near(x,z,10,Math.max(y,h+8)+2.41).boxes)
       travel=0
     }
     for(const o of near){
       const top=o.y+o.h
       // The foliage is much wider than a roadside tree's solid trunk.
       // Leave room above it when lifting or waiting for a clear lane.
       if(o.id==='tree'&&span>.43&&Math.abs(o.x-x)<5.3&&Math.abs(o.z-z)<5.3){
         canopy=Math.max(canopy,Math.min(11.3,top-h+5.9))
       }
       if(!(o.mask&5)||o.y>Math.max(y,h+5.46)+1.94||top<h+.083||top<low)continue
       const at=Math.max(o.y+.03,Math.min(y+.96,top-.013))
       if(!penetration(x,z,radius,o,at))continue
       // Rise over low gantries and vessels. A high roof is not a ramp.
       obstacle=Math.max(obstacle,top-h<11.5?Math.max(6.84,top-h+1.44):6.84)
     }
     last=h;travel+=Math.abs(step)
     x+=Math.sin(heading+.5*da)*step;z+=Math.cos(heading+.5*da)*step
     heading+=da
   }
   return launch||obstacle?Math.max(canopy,obstacle):0
 }
 return {inspect}
}

