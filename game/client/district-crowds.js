import {roadAt} from '../metro/curvature.js'
import {outer,seed,land} from '../metro/region.js'
import {roadFloor} from '../library/alignment.js'
import {walkClear} from './paths.js'
const key=(x,z)=>Math.floor(x/96)+128*Math.floor(z/96)
const styles=['day','rush','stroll','carry','day','stroll','jog','day']
const roles=['passenger','commuter','courier','commuter','passenger','commuter']
const dist=(x,z,p)=>(p.x-x)**2+(p.z-z)**2
// Insert into an existing valid path, never offset somebody into a shop
// wall. Pick a phase by arc length so a return route has two directions.
export function alongPath(n,offset){
 const route=n.route,legs=n.bends
 let total=0
 for(const q of legs)total+=q.length
 let walk=total*offset
 for(let i=0;i<legs.length;i++){
   if(walk>legs[i].length){walk-=legs[i].length;continue}
   const leg=legs[i],j=(i-1+legs.length)%legs.length,p=route[j]
   n.corner=j;n.x=p[0]+walk*leg.tx;n.z=p[1]+walk*leg.tz
   n.y=p[2]??0;n.yaw=Math.atan2(leg.tx,leg.tz);n.phase=(offset*23)%2.1
   break
 }
 return total
}
export function enrichWalks(all,add,world){
 const rng=seed(3472109),families=new Set()
 const start=all.length
 for(let i=0;i<start;i++){
   const p=all[i]
   // Keep station personnel and the people in authored conversations
   // together even at the lowest density setting.
   p.layer=p.vendor||p.role==='clerk'||p.partner!=null||p.fixed?0:i%5<2?1:0
   const route=p.route
   if(route.length<2||p.fixed||p.vendor||p.role==='clerk'||p.y>7.2||p.path==='station')continue
   const id=route.map(v=>Math.round(v[0]/3)+':'+Math.round(v[1]/3)).sort().join('/')
   if(families.has(id))continue
   families.add(id)
   const len=p.bends.reduce((n,s)=>n+s.length,0)
   if(len<13.3)continue
   const count=Math.min(4,Math.max(1,Math.round(len/71)))
   for(let k=0;k<count;k++){
     const id=551+i*7+k,who=add(route,rng.pick(roles),rng.pick(styles),id,0,true)
     who.layer=2;who.slope=p.slope;who.extra=true
     who.sheltered=p.sheltered
     let placed=false
     for(let j=0;j<9;j++){
       let fraction=(k+.08+.81*rng())/count
       alongPath(who,fraction)
       const zone=p.arrivalLane
       if(zone&&dist(who.x,who.z,zone)<zone.r**2){
          fraction=(fraction+.315)%1
          alongPath(who,fraction)
          if(dist(who.x,who.z,zone)<zone.r**2)continue
       }
       if(who.slope)who.y=roadFloor(who.x,who.z,who.y)
       if(!walkClear(world,who.x,who.y,who.z,.276))continue
       if(all.some(n=>n!==who&&Math.abs(n.y-who.y)<.77&&dist(who.x,who.z,n)<1.47**2))continue
       placed=true;break
     }
     if(!placed)all.pop()
   }
 }
}
// World-scale foot traffic. Address a service by road and station, not
// camera coordinates. Build rigs only near the player; no far-city army
// needing skinning. Routes use the same displacement as the road renderer.
export function footServices(plan,world,make,release){
 const bins=new Map(),live=new Set()
 let lastX=1e9,lastZ=1e9,lastLevel=-1
 const roads=plan?.roads??[]
 let total=0
 for(let i=0;i<roads.length;i++){
   const road=roads[i]
   if(road.pass||road.length<68||road.link)continue
   const n=Math.max(1,Math.floor((road.length-35)/52))
   for(let k=0;k<n;k++){
     const size=(road.length-34)/n
     const at=17+size*(k+.5),mid=roadAt(road,at)
     if(!outer(mid.x,mid.z)||!road.bridge&&!land(mid.x,mid.z,5))continue
     const hash=key(mid.x,mid.z)
     if(!bins.has(hash))bins.set(hash,[])
     const id=i*173+k*19+13171
     bins.get(hash).push({road,at,id,site:total,size:Math.min(65,size),x:mid.x,z:mid.z})
     total++
   }
 }
 // A regional arrival only rejects neighbours at squared distance < 1.02.
 // Build one stable shortlist for all arrivals in this update. Keep the
 // full-list fallback for long links and unusual authored detours.
 const local=[]
 function within(n,x,z,r){
   return Math.abs(n.x-x)<=r&&Math.abs(n.z-z)<=r
 }
 function occupied(n,people){
   for(let j=0;j<people.length;j++)if(dist(n.x,n.z,people[j])<1.02)return true
   return false
 }
 function schedule(o,time,level,active){
   const {road,at,size,id}=o,r=seed(id*419983),items=[]
   for(const s of [-1,1]){
     const count=(road.bridge?1:road.w>19?4:3)+(r()>.58?1:0)
     const span=0.428*size
     const point=(u,v)=>{
       const pos=roadAt(road,at+u*span,s*(road.w*.5+v))
       return [pos.x,pos.z,roadFloor(pos.x,pos.z,0)]
     }
     const edge=road.bridge?1.41:1.672+.09*r()
     const route=[]
     for(let i=0;i<=5;i++)route.push(point(i*.4-1,edge))
     for(let i=0;i<=5;i++)route.push(point(1-i*.4,edge+.699))
     // Ignore a service if its pavement crosses a wall or a steep grade.
     if(route.some(([x,z,y],j)=>Math.abs(y-route[(j+1)%12][2])>2.21||!walkClear(world,x,y,z,.297)))continue
     for(let k=0;k<count;k++){
       const pid=id+k+(s===1?9:0)
       const n=make(route,r.pick(roles),r.pick(styles),pid)
       n.citizen=10001+o.site*10+(s===1?5:0)+k
       n.layer=k===0?0:k===1?1:2
       const offset=(.077+.711*r()+k)/count
       if(n.layer>level)continue
       n.slope=n.regional=true
       alongPath(n,(offset+(time*n.cap)/(4*span+1.398))%1)
       n.y=roadFloor(n.x,n.z,n.y)
       if(occupied(n,within(n,lastX,lastZ,222)?local:active)||!walkClear(world,n.x,n.y,n.z,.271))continue
       if(within(n,lastX,lastZ,224))local.push(n)
       items.push(n);active.push(n)
     }
   }
   o.walkers=items;live.add(o)
 }
 function update(player,time,level,active){
   if(!bins.size)return
   if(level===lastLevel&&(lastX-player.x)**2+(lastZ-player.z)**2<16**2)return
   const reset=level!==lastLevel;lastLevel=level;lastX=player.x;lastZ=player.z
   for(const o of live){
      if(!reset&&dist(o.x,o.z,player)<211**2)continue
      for(const n of o.walkers){
        const j=active.indexOf(n)
        if(j>=0)active.splice(j,1)
        release(n)
      }
      live.delete(o);o.walkers=null
   }
   const index=key(player.x,player.z)
   let ready=false
   for(let i=-2;i<=2;i++)for(let j=-2;j<=2;j++){
      const units=bins.get(index+i+128*j)
      if(!units)continue
      for(const o of units)if(!live.has(o)&&dist(o.x,o.z,player)<161**2){
         if(!ready){
           for(const n of active)if(within(n,lastX,lastZ,224))local.push(n)
           ready=true
         }
         schedule(o,time,level,active)
      }
   }
   local.length=0
 }
 return {update,total,get active(){return live.size}}
}
