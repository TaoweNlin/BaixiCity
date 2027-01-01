// Replay a fixed, real draw set. Separate passes perturb bandwidth and
// setup, so these timings rank shader candidates, never measure game FPS.
async({trials=11,kind='profile'})=>{
 const t=qa.look.native,{streams:s,device:d,targets:h}=t
 if(!d.features.has('timestamp-query'))throw Error('need timestamp-query')
 await d.queue.onSubmittedWorkDone()
 const entries=[],names=new Map()
 for(const [name,info]of s.materials.programs)names.set(info.order,name)
 const row=(name,order)=>({name,order,groups:[],count:0,first:[],matrices:0})
 let active=null
 for(const g of s.opaque) {
   if(!g.n||g.n===g.fixedCount&&!(g.mask&1))continue
   const id=g.mat.order
   if(!active||active.order!==id){
     active=row(names.get(id)||g.mat.surface?.label||g.mat.key,id)
     entries.push(active)
   }
   active.groups.push(g)
   active.count+=g.length/3*g.n
   if(active.first.length<4)active.first.push(g.geo.g.name||g.mat.key)
   active.matrices+=g.n
 }
 const formats=['rgba8unorm','rgba8unorm','rgba16float','rg16float']
 function record(which,groups){
   const depth=which==='shell'
   const e=d.createRenderBundleEncoder({colorFormats:depth?[]:formats,depthStencilFormat:'depth32float'})
   s.record(e,which,0,groups)
   return e.finish()
 }
 const shell=record('shell',s.envelopes)
 const runs=entries.map(item=>record('opaque',item.groups))
 const frames=[],n=(entries.length+2)*2
 const query=d.createQuerySet({type:'timestamp',count:n})
 const result=d.createBuffer({size:n*8,usage:GPUBufferUsage.QUERY_RESOLVE|GPUBufferUsage.COPY_SRC})
 const read=d.createBuffer({size:n*8,usage:GPUBufferUsage.COPY_DST|GPUBufferUsage.MAP_READ})
 const make=(e,i,withColor,clear=false)=>e.beginRenderPass({
   colorAttachments:withColor?h.gbuf.map(view=>({view,loadOp:clear?'clear':'load',storeOp:'store',clearValue:[0,0,0,0]})):[],
   depthStencilAttachment:{view:h.depth,depthLoadOp:!withColor?'clear':'load',depthStoreOp:'store',depthClearValue:0},
   timestampWrites:{querySet:query,beginningOfPassWriteIndex:i*2,endOfPassWriteIndex:i*2+1}
 })
 for(let i=0;i<trials+3;i++){
   const e=d.createCommandEncoder()
   let p=make(e,0,false)
   p.executeBundles([shell]);p.end()
   p=make(e,1,true,true);p.end()
   for(let j=0;j<runs.length;j++){
      p=make(e,j+2,true)
      if(kind==='vertex')p.setScissorRect(0,0,1,1)
      p.executeBundles([runs[j]]);p.end()
   }
   e.resolveQuerySet(query,0,n,result,0)
   e.copyBufferToBuffer(result,0,read,0,n*8)
   d.queue.submit([e.finish()])
   await read.mapAsync(GPUMapMode.READ)
   const a=new BigInt64Array(read.getMappedRange())
   if(i>=3)frames.push(Array.from({length:n/2},(_,j)=>Number(a[2*j+1]-a[2*j])*1e-6))
   read.unmap()
   if(t.errors?.length)throw Error(t.errors.join(' / '))
 }
 query.destroy();result.destroy();read.destroy()
 return {base:t.timer.snapshot()?.ms,frames,labels:['shell','clear',...entries.map(e=>e.name)],rows:entries.map(({groups,...meta})=>({...meta,draws:groups.length}))}
}