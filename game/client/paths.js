// Pedestrian corridors use the same oriented walk volumes as the player.
// Author only the junctions and desired side of the street. A small visibility
// graph around blockers keeps detours local and preserves the authored loop.
const clearance=.342
const sq=x=>x*x
const passable=(q,y)=>q.mask&1&&q.y<y+1.746&&q.y+q.h>y+.061
const near=(q,x,z,r=clearance)=>{
 const u=x-q.x,v=z-q.z
 return Math.abs(u*q.c-v*q.s)<q.w*.5+r&&Math.abs(u*q.s+v*q.c)<q.d*.5+r
}
function anchor(p,world){
 const [x,z,y=0,yaw=0]=p
 const group=world.near(x,z,4).boxes.filter(q=>passable(q,y))
 const free=(x,z)=>!group.some(q=>near(q,x,z,clearance+.047))
 if(free(x,z))return p
 // Relocate blocked seats/stands before tracing either neighbouring edge.
 for(let j=1;j<=22;j++){
   const r=j*.125,n=Math.max(12,Math.ceil(6.28*r/.17))
   for(let i=0;i<n;i++){
    const a=i*6.28318530718/n
    const u=x+r*Math.sin(a),v=z+r*Math.cos(a)
    if(free(u,v))return [u,v,y,yaw]
   }
 }
 return p
}
function visible(a,b,solids,width){
 const dx=b[0]-a[0],dz=b[1]-a[1]
 for(let i=0;i<solids.length;i++){
   const q=solids[i]
   const sx=a[0]-q.x,sz=a[1]-q.z
   const x=sx*q.c-sz*q.s,z=sx*q.s+sz*q.c
   const w=q.w*.5+width,d=q.d*.5+width
   const u=dx*q.c-dz*q.s,v=dx*q.s+dz*q.c
   if(Math.min(x,x+u)>w||Math.max(x,x+u)<-w||Math.min(z,z+v)>d||Math.max(z,z+v)<-d)continue
   let lo=0,hi=1
   if(Math.abs(u)>1e-6){
     const k=1/u
     lo=Math.max(lo,-x*k-w*Math.abs(k));hi=Math.min(hi,-x*k+w*Math.abs(k))
   }
   if(Math.abs(v)>1e-6){
     const k=1/v
     lo=Math.max(lo,-z*k-d*Math.abs(k));hi=Math.min(hi,-z*k+d*Math.abs(k))
   }
   if(lo<=hi)return false
 }
 return true
}
function detour(a,b,world){
 const dx=b[0]-a[0],dz=b[1]-a[1]
 const distance=Math.sqrt(dx*dx+dz*dz)
 if(distance<.02)return []
 const baseY=a[2]??0,c=dx/distance,s=dz/distance
 const mx=(a[0]+b[0])*.5,mz=(a[1]+b[1])*.5
 const box=world.near(mx,mz,distance*.5+4.3).boxes
 // Reject buildings before searching. Projections are measured in metres
 // along and across this route rather than world X and Z.
 const group=[]
 for(const q of box){
   if(!passable(q,baseY))continue
   const x=q.x-mx,z=q.z-mz
   const v=Math.abs(q.c*c-q.s*s),u=Math.abs(q.s*c+q.c*s)
   if(Math.abs(x*c+z*s)>.5*(distance+q.w*v+q.d*u)+4.47)continue
   if(Math.abs(x*s-z*c)>.5*(q.w*u+q.d*v)+4.47)continue
   group.push(q)
 }
 if(visible(a,b,group,clearance))return []
 const nodes=[a,b]
 for(const q of group){
  for(let k=0;k<4;k++){
    const rx=(k&1?1:-1)*(q.w*.5+clearance+.124)
    const rz=(k&2?1:-1)*(q.d*.5+clearance+.124)
    const x=q.x+rx*q.c+rz*q.s,z=q.z+rz*q.c-rx*q.s
    const lateral=(x-mx)*s-(z-mz)*c
    if(Math.abs(lateral)>3.96||Math.abs((x-mx)*c+(z-mz)*s)>distance*.5+3.35)continue
    if(!group.some(v=>near(v,x,z,clearance+.006)))nodes.push([x,z,baseY])
  }
 }
 const count=nodes.length
 const cost=new Float32Array(count),visited=new Uint8Array(count),last=new Int16Array(count)
 cost.fill(Infinity);cost[0]=0;last.fill(-1)
 for(let pos=0;pos<count;pos++){
   let pick=-1,weight=Infinity
   for(let j=0;j<count;j++)if(!visited[j]&&cost[j]<weight){pick=j;weight=cost[j]}
   if(pick<0||pick===1)break
   visited[pick]=1
   const u=nodes[pick]
   for(let j=1;j<count;j++){
     if(visited[j])continue
     const v=nodes[j]
     const d=Math.hypot(v[0]-u[0],v[1]-u[1])
     const across=((v[0]-mx)*s-(v[1]-mz)*c)
     const candidate=weight+d+.089+.098*across*across
     if(candidate>=cost[j]||!visible(u,v,group,clearance))continue
     cost[j]=candidate;last[j]=pick
   }
 }
 const path=[]
 for(let i=last[1];i>0;i=last[i])path.unshift(nodes[i])
 if(!path.length)return []
 // Quadratic corners cut at most 9 cm into the extra 12.4 cm safety margin.
 const points=[]
 for(let j=0;j<path.length;j++){
   const u=path[j-1]||a,v=path[j],w=path[j+1]||b
   const pre=Math.max(.001,Math.hypot(u[0]-v[0],u[1]-v[1]))
   const post=Math.max(.001,Math.hypot(w[0]-v[0],w[1]-v[1]))
   const k=Math.min(.321,.35*pre,.35*post)
   if(k<.145){points.push(v);continue}
   for(const t of [0,.5,1]){
     const q=k*sq(1-t)/pre,r=k*t*t/post
     points.push([v[0]+q*(u[0]-v[0])+r*(w[0]-v[0]),v[1]+q*(u[1]-v[1])+r*(w[1]-v[1]),baseY])
   }
 }
 return points
}
export function streetPlan(stations,world,start=0){
 if(!world)return {route:stations,origin:start}
 const stops=stations.map(v=>anchor(v,world))
 const route=[]
 let origin=0
 for(let j=0;j<stops.length;j++){
   if(j===start)origin=route.length
   const p=stops[j]
   route.push(p)
   if(stops.length>1)route.push(...detour(p,stops[(j+1)%stops.length],world))
 }
 return {route,origin}
}
// Use this cheap post-test only for the small avoidance offset. It prevents a
// pedestrian sidestepping through a planter while passing the player.
const blocksWalk=q=>(q.mask&1)&&q.id!=='traffic'&&q.id!=='coupe'&&q.id!=='scooter'
// Ground.near returns a scratch array containing the complete static cell
// set and every nearby vehicle. A walking query needs a boolean only. Read
// those same cells directly and filter moving blockers once per fixed step.
// Duplicate cell entries cannot affect a boolean intersection result.
export function walkField(ground){
 const moving=[],tiles=new WeakMap()
 let px=0,pz=0,scoped=false
 function reset(player){
   if(ground.combatSpace)return ground
   scoped=!!player
   if(scoped){px=player.x;pz=player.z}
   moving.length=0
   for(const q of ground.dynamic)if(blocksWalk(q)){
     // Retain every dynamic volume that could enter any 96 m query.
     // The exact original test below still owns the final decision.
     const limit=98+Math.max(3,q.d*.53)
     if(!scoped||Math.abs(q.x-px)<=limit&&Math.abs(q.z-pz)<=limit)moving.push(q)
   }
   return probe
 }
 // Ground stores moving doors and vehicles separately. For immutable
 // geometry split each crowded eight-metre bucket into lazy 2 m windows.
 // A window may extend one tile beyond the source cell on either side,
 // giving at most six distinct query tiles along each axis per list.
 function windowOf(list,ix,iz){
   let cell=tiles.get(list)
   if(!cell||cell.count!==list.length){
     cell={count:list.length,slots:[]}
     tiles.set(list,cell)
   }
   const k=(ix&7)*8+(iz&7)
   let subset=cell.slots[k]
   if(subset)return subset
   const x=ix*2+1,z=iz*2+1
   subset=cell.slots[k]=[]
   for(let j=0;j<list.length;j++){
     const q=list[j],u=x-q.x,v=z-q.z
     // Project the one-metre square half extents onto both box axes.
     // Add the full supported radius and a conservative roundoff margin.
     const margin=Math.abs(q.c)+Math.abs(q.s)+.50001
     if(Math.abs(u*q.c-v*q.s)<=q.w*.5+margin&&Math.abs(u*q.s+v*q.c)<=q.d*.5+margin)subset.push(q)
   }
   return subset
 }
 function probe(x,y,z,r){
   const radius=.682,grid=ground.grid
   const i0=Math.floor((x-radius)*.125),i1=Math.floor((x+radius)*.125)
   const j0=Math.floor((z-radius)*.125),j1=Math.floor((z+radius)*.125)
   for(let i=i0;i<=i1;i++)for(let j=j0;j<=j1;j++){
      const source=grid.get(j*2048+i)
      if(!source)continue
      const list=source.length>=10&&r<=.5?windowOf(source,Math.floor(x*.5),Math.floor(z*.5)):source
      for(let k=0;k<list.length;k++){
         const q=list[k]
         if(passable(q,y)&&blocksWalk(q)&&near(q,x,z,r))return false
      }
   }
   const nearby=scoped&&(Math.abs(x-px)>96||Math.abs(z-pz)>96)?ground.dynamic:moving
   for(let i=0;i<nearby.length;i++){
     const q=nearby[i],limit=radius+Math.max(3,q.d*.53)
     if(nearby!==moving&&!blocksWalk(q))continue
     if(Math.abs(q.x-x)<limit&&Math.abs(q.z-z)<limit&&passable(q,y)&&near(q,x,z,r))return false
   }
   return true
 }
 return {reset}
}
export function walkClear(world,x,y,z,r=.226){
 if(typeof world==='function')return world(x,y,z,r)
 for(const q of world.near(x,z,.682).boxes)if(passable(q,y)&&blocksWalk(q)&&near(q,x,z,r))return false
 return true
}
