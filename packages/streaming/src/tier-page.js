// Spatial LOD sets in which the entire parent shares an interval.
// A tier page caches job templates only. Visibility, first and last level,
// shadow policy, history bank and the screen-space LOD test stay live.
const token=Symbol('arcforge2.tiers')
/**
 * Declare a set of static instance arrays with a shared, live LOD range.
 * Leaf transforms, attributes, band, geometry, cast/receive flags (except
 * a common varying castShadow), layer and ordering are sealed. Change the
 * range, common shadow flag and visibility on every frame as needed.
 * Re-seal after other authoring changes. Pages with a transition fall back
 * while the fade is live. Scene geometry remains the owner of all buffers.
 */
export function sealTierPage(owner){
  const a=owner?.children
  if(!owner?.userData?.afStationary||!owner.afPlacementEpoch||!a?.length) return owner
  owner[token]={epoch:owner.afPlacementEpoch,size:a.length}
  return owner
}
export function unsealTierPage(owner){
  if(owner)delete owner[token]
  return owner
}
function compile(s,owner,list,reg,lo,hi,cast,layers){
  const refs=[],batches=[],byBatch=new Map()
  let count=0,total=0
  for(let j=0;j<list.length;j++){
    const o=list[j],u=o.userData, r=o[reg], f=u.afForest
    if(!r?.tier || !r.unit || !r.validBake || r.bank!==s.entries || r.owner!==owner ||
       !f || r.epoch!==owner.afPlacementEpoch || f!==r.forestRef || f.first!==lo ||
       f.last!==hi || o.castShadow!==cast || !u.skipTide || u.headlights || u.afWeights ||
       u.afBand || u.afTransit?.weight || u.afTransit?.cap<1 ||
       !o.visible || !(o.layers.mask&layers) || o.count!==r.count || !r.count ||
       o.material!==r.src || !o.material.visible || o.geometry.afSlices || o.geometry.afGrowth ||
       o.afHLOD || r.matrices!==o.instanceMatrix || r.colors!==o.instanceColor ||
       r.mv!==r.matrices.version || (r.colors?.version??0)!==r.cv)return
    refs.push({r,n:r.count,receive:+!!o.receiveShadow})
    total+=r.count
    count+=(hi-lo+1)*Math.ceil(r.count/256)
    for(let k=lo;k<=hi;k++){
      const b=k?r.secondary:r.primary
      if(!b || s.ring[b.index]!==b || !b.mat.live || b.mat.clear || b.geo.released ||
         (cast||b.mat.cast)&&!b.shadows || b.geo.entry ||
         b.geo.g!==(k?f.asset.horizon:o.geometry) || b.mat!==(k?r.skyMat:r.surface))return
      const q=byBatch.get(b)
      if(q)q.n+=r.count
      else{const a={b,n:r.count};byBatch.set(b,a);batches.push(a)}
    }
  }
  const data=new Uint32Array(count*8)
  let p=0
  for(const m of refs){
    const r=m.r,u=r.object.userData,f=u.afForest
    const flags=(u.shadowOnly?4:0)+(u.spatialGrowth?32:0)+(u.smallPlants?64:0)+(u.afTrunk?256:0)+
      (f.old?1536:f.valley?8704:512)
    for(let k=lo;k<=hi;k++){
      const b=k?r.secondary:r.primary
      for(let j=0;j<m.n;j+=256){
        data[p++]=r.first+j
        data[p++]=Math.min(256,m.n-j)
        data[p++]=m.receive
        data[p++]=b.index
        data[p++]=flags+(cast||b.mat.cast?1:0)
        data[p++]=k;data[p++]=lo;data[p++]=0
      }
    }
  }
  return {owner,bank:s.entries,refs,batches,layers,cast,lo,hi,total,jobs:count,data,instances:total*(hi-lo+1)}
}
export function prepareTiers(s,owner,list,reg,layers,objects,offset){
  const key=owner?.[token]
  if(!key||key.epoch!==owner.afPlacementEpoch||list.length!==key.size)return false
  const first=list[0],u=first.userData,f=u.afForest
  if(!f || u.afTransit?.weight || u.afTransit?.cap<1)return false
  const lo=f.first,hi=f.last,cast=first.castShadow
  if((lo!==0&&lo!==1)||(hi!==0&&hi!==1)||lo>hi)return false
  const bank=s.tierCache??=new WeakMap()
  let p=bank.get(key)
  if(!p||p.bank!==s.entries||p.layers!==layers||p.cast!==cast||p.lo!==lo||p.hi!==hi){
    p=compile(s,owner,list,reg,lo,hi,cast,layers)
    if(!p)return false
    bank.set(key,p)
  }
  // A buffer can expire or be reallocated independently of the owner's
  // epoch. Confirm all indices before writing any count or job.
  for(let k=0;k<p.batches.length;k++){
    const {b}=p.batches[k]
    if(s.ring[b.index]!==b||!b.mat.live||b.geo.released||b.geo.entry){bank.delete(key);return false}
  }
  const previous=p.refs[0].r.last
  for(let k=0;k<list.length;k++){
    const o=list[k],r=p.refs[k].r
    if(o[reg]!==r||r.last!==previous||!r.tier){bank.delete(key);return false}
    objects[offset+k]=o
  }
  p.tiers=true
  p.stamp=s.serial+1
  s.blockStarts[offset]=p
  return true
}
export function emitTiers(s,p,jobs,base,out){
  const offset=base+(p.refs[0].r.last===s.serial-1?2:0)
  const target=s.jobs
  target.set(p.data,jobs*8)
  const end=jobs+p.jobs
  for(let i=jobs*8+2;i<end*8;i+=8)target[i]+=offset
  let active=0
  for(let i=0;i<p.batches.length;i++){
    const q=p.batches[i],b=q.b
    if(!b.n)active++
    b.n+=q.n;b.seen=s.serial
  }
  for(let i=0;i<p.refs.length;i++){
    const m=p.refs[i],r=m.r
    r.slot=offset+m.receive;r.last=s.serial
  }
  out.jobs=end;out.active=active;out.instances=p.instances
}
