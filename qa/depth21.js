// Combine the actual frozen view under several order-preserving occluder
// selection policies. Timestamp all the geometry including the prepass.
async({n=24,zs=[0,1,2,3]}={})=>{
 const {streams:s,device:d,targets:t}=qa.look.native
 const U=GPUBufferUsage
 const sites=s.envelopes
 const flags=g=>g.envelope?0:g.mat.auxiliaryAlpha?2:1
 const stats=[0,1,2].map(j=>sites.filter(g=>flags(g)===j&&g.n).length)
 const formats=['rgba8unorm','rgba8unorm','rgba16float','rg16float']
 function record(which,groups){
   const e=d.createRenderBundleEncoder({colorFormats:which==='shell'?[]:formats,depthStencilFormat:'depth32float'})
   s.record(e,which,0,groups.filter(g=>g.n&&!(g.fixedCount===g.n&&!(g.mask&1))))
   return e.finish()
 }
 const ph=zs.map(z=>record('shell',sites.filter(g=>!flags(g)||(z&flags(g)))))
 const a=record('opaque',s.opaque)
 const scenes=ph.map((z,i)=>({name:['closed','rigid','enamel','combined'][zs[i]],z,a,time:[],depth:[],world:[]}))
 const count=scenes.length*4*(n+2)
 const query=d.createQuerySet({type:'timestamp',count})
 const result=d.createBuffer({size:count*8,usage:U.COPY_SRC|U.QUERY_RESOLVE})
 const read=d.createBuffer({size:count*8,usage:U.COPY_DST|U.MAP_READ})
 try{
   let q=0
   const stamp=()=>({querySet:query,beginningOfPassWriteIndex:q++,endOfPassWriteIndex:q++})
   const order=[]
   for(let c=0;c<n+2;c++){
      const e=d.createCommandEncoder()
      // Rotate order for every round, never replacing any visible geometry.
      for(let k=0;k<scenes.length;k++){
        const j=(k+c*3)%scenes.length
        order.push(j)
        const {z,a}=scenes[j]
        let p=e.beginRenderPass({colorAttachments:[],depthStencilAttachment:{view:t.depth,depthLoadOp:'clear',depthStoreOp:'store',depthClearValue:0},timestampWrites:stamp()})
        p.executeBundles([z]);p.end()
        p=e.beginRenderPass({colorAttachments:t.gbuf.map(view=>({view,loadOp:'clear',storeOp:'store'})),depthStencilAttachment:{view:t.depth,depthLoadOp:'load',depthStoreOp:'store'},timestampWrites:stamp()})
        p.executeBundles([a]);p.end()
      }
      d.queue.submit([e.finish()])
      await d.queue.onSubmittedWorkDone()
   }
   const e=d.createCommandEncoder()
   e.resolveQuerySet(query,0,count,result,0)
   e.copyBufferToBuffer(result,0,read,0,count*8)
   d.queue.submit([e.finish()])
   await read.mapAsync(GPUMapMode.READ)
   const v=new BigUint64Array(read.getMappedRange())
   for(let i=2*scenes.length;i<order.length;i++){
      const m=scenes[order[i]],base=i*4
      m.time.push(Number(v[base+3]-v[base])*1e-6)
      m.depth.push(Number(v[base+1]-v[base])*1e-6)
      m.world.push(Number(v[base+3]-v[base+2])*1e-6)
   }
   const av=a=>+(a.reduce((x,y)=>x+y,0)/a.length).toFixed(3)
   const rows=scenes.map(m=>[m.name,av(m.time),av(m.depth),av(m.world)])
   return {summary:{stats,rows:rows.sort((a,b)=>a[1]-b[1])},scenes:scenes.map(({name,time,depth,world})=>({name,time,depth,world}))}
 }finally{query.destroy();result.destroy();read.destroy()}
}