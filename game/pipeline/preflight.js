import {Build} from '../library/kit.js'
import {prefetchGeometry,planArrival,primeArrival} from '@arcforge2/streaming/prefetch'
import {buildParking} from '../fleet/research/parking/index.js'
import {buildStreetside} from '../actors/streetside/index.js'
// The normal traffic warm-up constructs CPU meshes only. Pre-stage the
// largest shared vehicle buffers during loading. Lazy material choice,
// geometry page compilation, lights, draw order and LOD remain unchanged.
export async function primeTraffic(district,scene,streams,quality){
 const start=performance.now(),before=streams.geoBytes,forms=new Set()
 const add=o=>{
    const g=o.geometry,n=g?.attributes?.position?.count
    if(n>=7800&&o.isMesh&&!o.isSkinnedMesh&&o.name.startsWith('BX ')&&!streams.geo.has(g.id))forms.add(g)
 }
 scene.traverse(add)
 district.flow?.pool?.visitMoulds(add)
 const pending=[...forms].sort((a,b)=>b.attributes.position.count-a.attributes.position.count)
 const allowance=(quality==='high'?128:quality==='medium'?80:40)*1048576
 let count=0,vertices=0,last=start
 for(const g of pending){
    if(streams.geoBytes-before>=allowance)break
    streams.resources(g)
    count++;vertices+=g.attributes.position.count
    if(performance.now()-last>10){
       await new Promise(f=>setTimeout(f,0))
       last=performance.now()
    }
 }
 return {id:'traffic.buffers',ms:Math.round(performance.now()-start),count,vertices,bytes:streams.geoBytes-before}
}
// The same moulds appear in many cells. Prepare each used shape once
// while programs are compiling. No instance, light or collider is attached.
function sharedStreetMoulds(district){
 const counts=district.dressing?.report?.counts
 if(!counts)return 0
 const scratch=new Build()
 for(const kind of ['short','ev','loading'])if(counts['parking.'+kind]){
   for(const lod of [0,1])buildParking(scratch,{kind,lod})
 }
 if(counts['street.charger'])for(let seed=0;seed<=1;seed++)buildStreetside(scratch,{kind:'charger',seed,lod:0})
 return scratch.batches.size
}

// Prime only expensive cold shapes found on the main walking loop. No variant
// is attached to the world during baking. Simulation starts at the same tick,
// and the normal eviction policy still applies to high-detail street clutter.
export async function welcomeWalk(district,programs,report){
 const {quay,cells}=district
 const metric=[]
 const start=performance.now(),count=sharedStreetMoulds(district)
 metric.push({id:'street.shared',ms:Math.round(performance.now()-start),count})
 function bake(cell,level){
   if(cell.versions[level])return
   const t=performance.now()
   const model=cell.versions[level]??(cell.versions[level]=cell.make(level))
   programs.prime(model.root||model)
   metric.push({id:cell.id,lod:level,ms:Math.round(performance.now()-t)})
 }
 await report(78,'安排滨海线站台')
 for(const c of cells.cells)if(['pier0','pier1','site.orbit','promenade.skywalk','live.night'].includes(c.id)){
    if(c.base>1)bake(c,1)
    bake(c,0)
    c.evict=false
 }
 // One exemplar per actual shop/house family warms shared channel-letter
 // meshes and curved profiles. Reuse the regular model and the same material
 // registry. No second city graph is allocated for preflight.
 const prepared=new Set()
 for(const c of cells.cells){
    const family=c.id.split('@')[0]
    if(!c.base||prepared.has(family)||!(family.startsWith('habitat.')||
       family.startsWith('lanelet.')||family==='public.terminal'||family==='public.gallery'))continue
    prepared.add(family)
    if(c.base>1)bake(c,1)
    bake(c,0)
    if(family.startsWith('public.'))c.evict=false
    if(prepared.size%3===1)await report(79,'雕刻街区立体店招')
 }
 await report(79,'陈列海风步道橱窗')
 for(const venue of quay.runs){
    const t=performance.now()
    venue.core.setDistance(12)
    venue.core.setDistance(48)
    venue.core.setDistance(170)
    metric.push({id:venue.kind,ms:Math.round(performance.now()-t)})
 }
 for(const c of cells.cells)if(c.base>0){
   // Cold promenade models otherwise build on the same frame as lift-off.
   if(c.id==='滨海大道 · 海风公园'||c.id.startsWith('滨海大道 · 海滨橱窗 ')){
      if(c.base>1)bake(c,1)
      bake(c,0)
   }
   if(c.base>1&&c.id.startsWith('街坊 ·'))bake(c,1)
    if(c.id.startsWith('街角 ·')&&c.z>-80&&c.z<=75&&c.x>336&&c.x<450)bake(c,0)
   if(c.id.startsWith('lanelet.')&&c.z>-121&&c.x>350&&c.x<569)bake(c,0)
   if(c.id.startsWith('beacon.')&&c.x>235&&c.x<615&&c.z>-103)bake(c,1)
 }
 return metric
}

// The blossom district is already modelled and non-evictable. Allocating
// its original atlas and meshes on a fast fly-by used to stall submission.
// Submit one hidden frame before revealing the game. No simulation tick,
// pose change or input is consumed. Normal visibility resumes in finally.
export function flightResidency(district,programs){
 const cell=district.cells.cells.find(c=>c.id==='杏花里')
 const high=cell&&(cell.versions[0]??=cell.make(0))
 const street=high?.root
 if(street)programs.prime(street)
 return async(game,look)=>{
   const start=performance.now(),was=[],attached=street&&!street.parent
   const {hero,gear,a,city}=game
   const frame=look.native.frame
   try{
     if(attached)look.scene.add(street)
     for(const group of [gear.carrier,gear.sling])group.traverse(part=>{
       if(!part.visible){was.push(part);part.visible=true}
     })
     look.draw(city,hero,a,game.clock)
     await look.native.device.queue.onSubmittedWorkDone()
   }finally{
     if(attached)street.removeFromParent()
     for(const part of was)part.visible=false
     frame.reset()
   }
   return {id:'flight.bay',ms:Math.round(performance.now()-start)}
 }
}

// First arrival must not build the district, all street templates and
// resident rigs on the same input frame. Use the same visible geometry
// during boarding, without advancing simulation, the camera controller or
// any character. Restore the player's camera even on a lost device.
export async function prepareStreet(game,look,origin){
 if(!origin||look.quality==='low')return null
 const {cam}=look,{city,hero,a}=game,d=city.district,n=look.native
 if(!d||Math.hypot(a.x-origin.x,a.z-origin.z)<28)return null
 const time=performance.now(),start=cam.position.clone(),orientation=cam.quaternion.clone()
 const fov=cam.fov,opt=cam.userData
 const visitor={...a,x:origin.x,z:origin.z,y:origin.y??0,yaw:origin.yaw,status:'free'}
 const dx=Math.sin(origin.yaw),dz=Math.cos(origin.yaw)
 let park
 try{
   cam.position.set(visitor.x-4.25*dx,visitor.y+1.76,visitor.z-4.25*dz)
   cam.lookAt(visitor.x,visitor.y+1.34,visitor.z)
   cam.userData={...opt,scope:false,updateStep:0,flying:0,blur:0}
   cam.fov=Math.max(64,Math.min(88,fov));cam.updateProjectionMatrix();cam.updateMatrixWorld()
   n.frame.reset()
   for(let pass=0;pass<18;pass++){
      d.prepare(cam,visitor,look)
      if(!d.cells.stats.queued&&!d.metro.status.queued)break
   }
   park=game.people.reserve(visitor,look.quality)
   look.draw(city,hero,visitor,game.clock)
   await n.device.queue.onSubmittedWorkDone()
 }finally{
   park?.()
   cam.userData=opt;cam.position.copy(start);cam.quaternion.copy(orientation)
   cam.fov=fov;cam.updateProjectionMatrix();cam.updateMatrixWorld()
   d.prepare(cam,a,look)
   n.frame.reset()
 }
 return {id:'arrival',ms:Math.round(performance.now()-time)}
}

// Use the same immutable district variants as the normal entry. Rotation
// may expose hundreds of blocks in a single frame. Warm their buffers while
// the loading card is still up, without moving the player, camera or clock.
export async function prefetchTurn(game,look) {
 const {a,city}=game, {streams}=look.native
 const choices=[],{cells}=city.district
 // Only pure district recipes. A base layer has already authored each
 // collision surface, marker and trigger. Dynamic actors stay detached.
 const recipes=/^(?:inlet\.|estuary\.deck\.|promenade\.|pavement\.|harborWall\.|bayedge\.|nightmarket\.|avenue\.|两岸 · 行道林 )/
 const plan=planArrival(cells.cells,a,{travel:36,scale:1.22,lead:6,accept:c=>recipes.test(c.id)})
 const arrivals=await primeArrival(plan,{
   build:(c,k)=>cells.approach.demand(c,k),
   prime:(value,p)=>{
     const root=value.root||value
     streams.materials.prime(root)
     choices.push({root,edge:p.edge})
   }
 })
 for(const c of cells.cells){
   if(c.active||c.run)continue
   const edge=Math.hypot(c.x-a.x,c.z-a.z)-c.radius
   if(edge>1400||edge>c.reach+145&&!c.skyline)continue
   const k=Math.min(c.base,edge<c.high*1.22?0:edge<c.mid*1.22?1:2)
   const held=c.versions[k]||c.versions[c.base]
   if(held&&!held.update)choices.push({root:held.root||held,edge})
 }
 choices.sort((x,y)=>x.edge-y.edge)
 const stat=await prefetchGeometry(streams,choices.map(x=>x.root),{maxBytes:128*1048576,maxInstances:92000})
 await streams.materials.ready()
 return {id:'turn',arrivals,...stat}
}
