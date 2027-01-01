// Frozen-view submission audit. Readback and "ideal" batches are only an
// upper bound here; the renderer never reads command counts to choose a draw.
async({trials=9,widths=[-1,4,1,0]}={})=>{
 const {device:d,streams:s,targets:t,frame:f}=qa.look.native
 if(!d.features.has('timestamp-query'))throw Error('timestamps required')
 const U=GPUBufferUsage
 const n=s.ring.length*100
 const copy=d.createBuffer({size:n,usage:U.COPY_DST|U.MAP_READ})
 const encoder=d.createCommandEncoder()
 encoder.copyBufferToBuffer(s.commands.buffer,0,copy,0,n)
 d.queue.submit([encoder.finish()])
 await copy.mapAsync(GPUMapMode.READ)
 const cmds=new Uint32Array(copy.getMappedRange().slice(0));copy.destroy()
 const shadow=d.createTexture({size:[f.shadowMap.width,f.shadowMap.height],format:'depth32float',usage:GPUTextureUsage.RENDER_ATTACHMENT})
 const z=shadow.createView()
 const classes=['shadow0','shadow1','shadow2','shell0','opaque0']
 const formats=['rgba8unorm','rgba8unorm','rgba16float','rg16float']
 const views=classes.map((k,i)=>{
    const b=s.bundles.get(k),bit=i<3?2<<i:1,list=i===4?s.opaque:i===3?s.envelopes:s.shadowGroups
    const has=g=>g.n&&(g.n!==g.fixedCount||!!(g.mask&bit))
    const real=g=>cmds[g.index*25+(i<3?(i+1)*5:0)+1]>0
    const kind=k.slice(0,-1)
    const sets=widths.map(w=>{
      let runs=0,items=[]
      if(w<0){for(const r of b.runs)if(r.groups.some(has)){items.push(...r.groups);runs++}}
      else if(!w){items=list.filter(real);runs=1}
      else for(let j=0;j<list.length;j+=w){
        const rows=list.slice(j,j+w)
        if(rows.some(has)){items.push(...rows);runs++}
      }
      const e=d.createRenderBundleEncoder({colorFormats:i===4?formats:[],depthStencilFormat:'depth32float'})
      s.record(e,kind,i<3?i:0,items)
      return {b:e.finish(),nums:[w,runs,items.length]}
    })
    const unfiltered=list.filter(g=>g.n&&g.n!==g.fixedCount)
    return {sets,k,stat:{all:list.length,active:list.filter(g=>g.n).length,runs:sets.map(r=>r.nums),regular:unfiltered.length,noHit:unfiltered.filter(g=>!real(g)).length,maskedOut:list.filter(g=>real(g)&&!has(g)).length}}
 })
 const l=views.length,v=widths.length,count=2*l*v*(trials+1)
 const query=d.createQuerySet({type:'timestamp',count})
 const result=d.createBuffer({size:count*8,usage:U.COPY_SRC|U.QUERY_RESOLVE})
 const read=d.createBuffer({size:count*8,usage:U.COPY_DST|U.MAP_READ})
 try{
  let q=0,order=[]
  for(let i=0;i<=trials;i++){
   const e=d.createCommandEncoder()
   for(let j=0;j<v;j++){
     const u=(i+j)%v;order.push(u)
     for(let k=0;k<l;k++){
       const colors=k===4?t.gbuf.map(view=>({view,loadOp:'clear',storeOp:'store'})):[]
       const depth={view:k<3?z:t.depth,depthClearValue:k<3?1:0,depthLoadOp:k===4?'load':'clear',depthStoreOp:'store'}
       const p=e.beginRenderPass({colorAttachments:colors,depthStencilAttachment:depth,timestampWrites:{querySet:query,beginningOfPassWriteIndex:q++,endOfPassWriteIndex:q++}})
       p.executeBundles([views[k].sets[u].b]);p.end()
     }
   }
   d.queue.submit([e.finish()])
   await d.queue.onSubmittedWorkDone()
  }
  const e=d.createCommandEncoder()
  e.resolveQuerySet(query,0,count,result,0)
  e.copyBufferToBuffer(result,0,read,0,count*8)
  d.queue.submit([e.finish()])
  await read.mapAsync(GPUMapMode.READ)
  const t0=new BigUint64Array(read.getMappedRange())
  const ms=widths.map(()=>classes.map(()=>[]))
  for(let i=v;i<order.length;i++)for(let j=0;j<l;j++){
   const p=(i*l+j)*2
   ms[order[i]][j].push(Number(t0[p+1]-t0[p])*1e-6)
  }
  const mean=x=>+(x.reduce((p,y)=>p+y,0)/x.length).toFixed(3)
  const timings=ms.map(rows=>rows.map(mean))
  return {stats:views.map(v=>v.stat),timings,classes,widths,summary:{counts:views.map(v=>[v.k,v.stat.all,...v.stat.runs.map(r=>r[2])]),timings}}
 }finally{query.destroy();result.destroy();read.destroy();shadow.destroy()}
}