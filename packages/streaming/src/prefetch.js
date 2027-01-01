// Prepare immutable vertex/index and instance allocations without adding
// nodes to the scene or calling their animation, LOD or camera updates.
// The ordinary registration and disposal paths own every resident buffer.
// Limits bound speculative work only. A rejected leaf always takes the full
// path on demand, exactly as if there had been no prefetch.
export async function prefetchGeometry(streams,roots,options={}) {
  const {maxBytes=96*1048576,maxInstances=48000,sliceMs=8,signal}=options
  const yieldMain=options.yieldMain??(()=>new Promise(resolve=>setTimeout(resolve,0)))
  const clock=()=>performance.now(),start=clock(),before=streams.geoBytes
  const seen=new Set(), buffer=streams.arena.buffer.size
  let elapsed=start,count=0,instances=0,vertices=0,stop=false
  const todo=[]
  for(const root of roots) {
    if(!root?.traverseVisible)continue
    root.traverseVisible(o=>{
      if(!o.isMesh||o.isSkinnedMesh||o.count===0||o.userData?.afWeights||o.afHLOD)return
      const g=o.geometry
      if(!g?.attributes?.position?.count || g.afGrowth || g.afSlices || g.isInstancedBufferGeometry ||
         g.attributes.position.isInterleavedBufferAttribute||Array.isArray(o.material))return
      todo.push(o)
    })
  }
  for(const o of todo) {
    if(signal?.aborted||streams.disposed){stop=true;break}
    const g=o.geometry, n=g.attributes.position.count
    if(!seen.has(g)){
      seen.add(g)
      if(!streams.geo.has(g.id)) {
        if(streams.geoBytes-before + n*48 + (g.index?.array?.byteLength??4*n)>maxBytes)continue
        streams.resources(g)
        count++;vertices+=n
      }
    }
    if(o.isInstancedMesh && streams.geo.has(g.id) && !streams.entries.has(o.id) &&
       instances + o.count<=maxInstances && 80*(streams.cursor+2*o.count+4)<=buffer) {
      const slot=streams.register(o,o.count,true)
      // Do not mark the placement as drawn or grant it motion history.
      // The registration owns its buffers through the usual eviction span.
      slot.prefetched=streams.serial
      instances+=o.count
    }
    if(clock()-elapsed>sliceMs){await yieldMain();elapsed=clock()}
  }
  return {geometries:count,vertices,instances,bytes:streams.geoBytes-before,
          candidates:todo.length,cancelled:stop,ms:Math.round(clock()-start)}
}

// Warm variants within reach of the next few seconds of travel. For an
// observer anywhere inside a ball of radius travel, the edge of a circular
// cell is in [d-travel,d+travel]. Only tiers intersecting that interval
// can be needed. This is independent of yaw, including a fast reversal.
export function planArrival(cells,eye,options={}){
  const {travel=32,scale=1,lead=0,margin=0,accept}=options
  if(!Number.isFinite(eye?.x)||!Number.isFinite(eye?.z)||!(travel>=0&&Number.isFinite(travel))||
     !(scale>0&&Number.isFinite(scale))||!(lead>=0&&Number.isFinite(lead))||
     !(margin>=0&&Number.isFinite(margin)))throw new RangeError('Invalid arrival footprint')
  const list=[]
  for(const c of cells){
    if(c.run||!c.base||!c.versions||typeof c.make!=='function'||accept&&!accept(c))continue
    const edge=Math.hypot(eye.x-c.x,eye.z-c.z)-c.radius
    const ahead=lead*(c.advance||0),end=c.reach??Infinity
    const near=scale*c.high+Math.min(ahead,c.high*.27)
    const mid=scale*c.mid+Math.min(1.799*ahead,c.mid*.19)
    if(!Number.isFinite(edge)||edge-travel>end+margin)continue
    for(let k=0;k<Math.min(2,c.base);k++){
      if(c.versions[k])continue
      const lo=k===0?-Infinity:near
      const hi=Math.min(end,k===0?near:mid)
      const gap=Math.max(0,edge-hi,lo-edge)
      if(gap<=travel+margin)list.push({cell:c,level:k,edge,gap})
    }
  }
  // Match original registration order at equal priorities.
  return list.sort((a,b)=>a.gap-b.gap||a.edge-b.edge||a.level-b.level)
}
// Publish only finished immutable variants. Visibility, placement, callbacks,
// and coverage handoff remain with the normal runtime selector. The caller
// explicitly opts in recipes free of simulation side effects. An active
// staged build can be resumed instead of creating a duplicate.
export async function primeArrival(plan,{admit,build,prime,signal,limit=Infinity,
  clock=()=>performance.now(),sliceMs=8,yieldMain=()=>new Promise(r=>setTimeout(r,0))}={}){
  const start=clock()
  let tick=start,completed=0,peak=0
  for(const item of plan){
    if(signal?.aborted||completed>=limit)break
    const {cell,level}=item
    if(cell.versions[level]||cell.run||admit&&!admit(item))continue
    const before=clock()
    const value=build?build(cell,level):cell.make(level)
    if(!value||typeof value.then==='function')throw new TypeError('A completed region variant is required')
    cell.versions[level]=value
    prime?.(value,item)
    completed++
    const t=clock()
    peak=Math.max(peak,t-before)
    if(t-tick>sliceMs){await yieldMain();tick=clock()}
  }
  return {planned:plan.length,completed,peak,ms:clock()-start,cancelled:!!signal?.aborted}
}
