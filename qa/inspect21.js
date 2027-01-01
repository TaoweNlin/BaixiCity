// Diagnostic only, executed in a separate, pointer-lock protected audit page.
()=>{
 const {look,game:g}=qa, t=look.native,s=t.streams
 const groups={},byName=new Map(),samples=new Map(),roots=new Set(),names=[]
 const inc=(k,n=1)=>{groups[k]=(groups[k]||0)+n}
 for(const [id,r] of s.entries){
  const o=r.object,u=o.userData,a=o.parent
  if(r.last!==s.serial && r.page?.last!==s.serial)continue
  const name=a?.name||o.name||'unnamed'
  const type=!o.isInstancedMesh?'solo':a?.afPacket?'fixed':a?.userData?.afStationary?'still':'other'
  roots.add(a);inc(type)
  inc(type+'.n',o.count||1)
  if(r.frozen)inc(type+'.frozen')
  if(r.repeat)inc(type+'.repeat')
  if(r.unit)inc(type+'.unit')
  if(a?.afSurvey)inc(type+'.survey')
  if(r.primary?.tide)inc(type+'.tide')
  if(r.primary?.geo.entry)inc(type+'.touch')
  if(r.primary?.mat.clear)inc(type+'.clear')
  if(u.afBand&&u.afBand!==a?.userData?.bxEdge)inc(type+'.extraBand')
  if(u.afTransit?.weight||u.afTransit?.cap<1)inc(type+'.blending')
  if(r.primary?.mat.cast)inc(type+'.cast')
  let v=byName.get(name)
  if(!v)byName.set(name,v={type,name,kind:a?.type,n:0,instances:0,count:a?.children?.length||0})
  v.n++;v.instances+=o.count||1
  if(!samples.has(a))samples.set(a,{kind:type,ok:true,bands:new Set(),extras:0,count:0})
  let m=samples.get(a);m.count++;m.bands.add(u.afBand)
  if(o.afHLOD||!r.repeat||!r.unit||u.afForest||u.afWeights||u.headlights||!o.visible||!o.material.visible||!o.isInstancedMesh||!o.count||o.geometry.afGrowth||o.geometry.afSlices)m.ok=false
 }
 for(let [a,m] of samples){
    inc(m.kind+'.roots')
    const full=a.children.length===m.count
    if(!full)inc(m.kind+'.partial',m.count)
    if(m.ok&&full)inc(m.kind+'.full',m.count)
    if(m.ok&&full&&m.bands.size<=1)inc(m.kind+'.simple',m.count)
    if(m.kind==='fixed'&&m.count>25)names.push([a.name,m.count,m.bands.size,m.ok,a.children.length])
 }
 const materials=new Map(),reduction={cohorts:{},distribution:{}}
 for(const b of s.groups){
   const m=b.mat
   let v=materials.get(m)
   if(!v) materials.set(m,v={name:m.key,groups:0,active:0,shadow:0,tide:0,n:0,tris:0,binds:0,priority:0})
   v.groups++
   if(!b.n)continue
   const n=b.n,index=b.length||0
   v.n+=n;v.tris+=Math.floor(index*n/3);v.active++;v.shadow+=+b.shadows;v.tide+=+b.tide
   v.binds+=+!!b.geo.compiled;v.priority+=+!!b.geo.entry
   const k=n===1?'one':n<5?'small':n<32?'grouped':'bulk'
   let l=reduction.distribution[k]??={count:0,n:0,geo:0,tris:0}
   l.count++; l.n+=n;l.geo+=index/3|0;l.tris+=index*n/3|0
 }
 reduction.cohorts=[...materials.values()].sort((a,b)=>b.active-a.active).slice(0,25)
 reduction.materials=materials.size
 const times=t.timer?.snapshot?.()?.ms
 return {stats:s.metric,reduction,world:g.city.district?.metro?.stats?.staticWorld,groups,roots:roots.size,byName:[...byName.values()].sort((a,b)=>b.n-a.n).slice(0,60),names,meters:g.location,keys:{native:Object.keys(t),hero:Object.keys(g.hero),actors:Object.keys(s.actor||{}),frame:Object.keys(t.frame),district:Object.keys(g.city.district),people:Object.keys(g.people),streams:Object.keys(s)},times,
    sources:Object.fromEntries(['opaque','shadowGroups','forward','tideGroups','envelopes','transparent','living','lamps','objects','groups'].map(k=>[k,s[k]?.length])),
    trace:{recorded:s.recorded,reused:s.reused,draws:s.indirectDraws,kept:s.keptPackets,changed:s.changedPackets}}
}
