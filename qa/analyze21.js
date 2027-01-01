async()=>{
 const {look,game:g}=qa, t=look.native, s=t.streams,d=t.device
 const count=s.ring.length*100
 const gpu=d.createBuffer({size:count,usage:GPUBufferUsage.MAP_READ|GPUBufferUsage.COPY_DST})
 const enc=d.createCommandEncoder()
 enc.copyBufferToBuffer(s.commands.buffer,0,gpu,0,count)
 d.queue.submit([enc.finish()])
 await gpu.mapAsync(GPUMapMode.READ)
 const raw=new Uint32Array(gpu.getMappedRange())
 const dynamic={},owners=new Map()
 let k=0, bs=0
 for(let o of s.objects){
    const g=o.geometry,r=s.entries.get(o.id),u=o.userData
    const kind=g.afGrowth?'growth':u.afForest?'forest':g.afSlices?'slices':o.afHLOD?'hlod':o.parent?.userData.afStationary?'stationary':o.isInstancedMesh?'multi':'unit'
    if(!r?.tier){
      let a=o
      while(a.parent&&a.parent!==t.frame.scene)a=a.parent
      const k=a.name||'unnamed'
      let owner=owners.get(k)
      if(!owner)owners.set(k,owner={n:0,unit:0,bake:0,moving:0,clear:0,fade:0,baked:0,inst:0,flags:[],changes:0})
      owner.n++;owner.unit+=+!!r?.unit;owner.bake+=+!!r?.validBake;owner.moving+=+!r?.validBake
      owner.clear+=+!!r?.surface?.clear
      owner.inst+=+!!o.isInstancedMesh
      owner.fade+=+!!u.afTransit
      owner.baked+=+!!r?.primary?.geo.entry
      owner.changes+=+!!(o.instanceMatrix?.version>3)
      if(owner.flags.length<4)owner.flags.push([o.name,o.parent?.name,Object.keys(u).join('/')])
    }
    const name=kind+(r?.repeat?'':'-slow')
    const q=dynamic[name]??={objects:0,n:0,jobs:0,identity:0,touch:0,blend:0,groups:0,repeat:0}
    const count=o.isInstancedMesh?o.count:1
    q.objects++;q.n+=count;q.jobs+=Math.ceil(count/256)*(g.afSlices?.length??(u.afForest?1+u.afForest.last-u.afForest.first:g.afGrowth?3-g.afGrowth.lod:1))
    if(r?.unit)q.identity++
    if(r?.repeat)q.repeat++
    if(r?.primary?.geo.entry)q.touch++
    if(u.afTransit?.weight||u.afTransit?.cap<1)q.blend++
    if(o.parent?.userData.afStationary)q.groups++
 }
 const frusta=Array.from({length:5},()=>({active:0,drawn:0,base:0,impact:0,fans:0,mask:0,cost:0}))
 const sources=new Map()
 const by=new Map()
 for(const b of s.groups){
    const mat=b.mat,geo=b.geo.g
    let v=by.get(mat)
    if(!v)by.set(mat,v={name:mat.key,groups:0,active:0,shadow:0,main:0,water:0,n:0,tris:[],binds:0,priority:0,nameOf:geo.name})
    v.groups++
    if(b.n)v.active++
    v.n+=b.n;v.binds+=+!!b.geo.compiled;v.priority+=+!!b.geo.entry
    let mainTris=0,shTris=0,wtTris=0
    for(let layer=0;layer<5;layer++){
      const q=frusta[layer]
      const base=b.index*25+layer*5,n=raw[base+1],tri=n*raw[base]/3
      if(!layer||layer===4&&b.tide||layer>0&&layer<4&&b.shadows){
        q.base++
        if(b.n)q.active++
      }
      if(layer===0)mainTris+=tri
      if(layer>0&&layer<4)shTris+=tri
      if(layer===4)wtTris+=tri
      if(n){q.drawn++;q.impact+=tri}
      if(b.n===1&&n)q.fans++
      if(n&&b.geo.entry)q.mask++
      if(n&&b.geo.compiled)q.cost++
    }
    v.main+=mainTris;v.shadow+=shTris;v.water+=wtTris
    const cat=geo.name||mat.key
    let at=sources.get(cat)
    if(!at)sources.set(cat,at=[cat,0,0,0,0,0])
    at[1]+=mainTris+shTris+wtTris;at[2]+=mainTris;at[3]+=shTris;at[4]+=wtTris;at[5]++
 }
 gpu.unmap();gpu.destroy()
 const visit={}
 function walk(o,d=0){
   if(!o.visible)return
   const k=o.isSkinnedMesh?'skin':o.isBone?'bone':o.userData.afStationary?'fixed':o.isInstancedMesh?'instanced':o.isMesh?'mesh':o.isGroup?'group':'other'
   const a=visit[k]??={count:0,children:0,depth:0}
   a.count++;a.children+=o.children.length;a.depth=Math.max(d,a.depth)
   if(o.userData.afStationary||o.isBone&&o.bxDrawJoints)return
   for(const child of o.children)walk(child,d+1)
 }
 walk(t.frame.scene)
 const mats=[...by.values()].sort((x,y)=>(y.main+y.shadow+y.water)-(x.main+x.shadow+x.water)).slice(0,28)
 return {surfaces:s.assets?.stats?.(),owners:Object.fromEntries([...owners].sort((x,y)=>y[1].n-x[1].n).slice(0,70)),dynamic,frusta,sources:[...sources.values()].sort((x,y)=>y[1]-x[1]).slice(0,48),visit,mats,book:s.actor.stats(),sun:t.frame.sun,perf:s.stats(),timings:t.timer.snapshot().ms,draw:look.stats?.()?.performance}
}