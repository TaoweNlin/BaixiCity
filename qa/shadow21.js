// Standalone CSM replay. Evaluate on a stopped #audit page after one complete
// frame. No scene mutation, motion, new visibility decisions or uploads.
// All timed passes write private depth maps. "ideal" uses exact same-frame
// mask readback for profiling only. A game must do this entirely on the GPU.
async({trials=12,warm=3}={})=>{
 const t=qa.look.native,d=t.device,s=t.streams,f=t.frame
 if(!d.features.has('timestamp-query'))throw Error('timestamp-query missing')
 if(!s.useIndirect||!s.batched)throw Error('requires bundled indirect scene')
 const layers=f.shadowCount||3,width=f.shadowMap.width,height=f.shadowMap.height
 await d.queue.onSubmittedWorkDone()
 const frame=f.frameIndex,base=t.timer.snapshot()?.ms
 const rows=Array.from({length:layers},(_,layer)=>({
    layer,world:[],actors:[],groups:[],counts:{},names:new Map(),bundles:0
 }))
 const scratch=[],keep=a=>(scratch.push(a),a)
 const storage=GPUBufferUsage.STORAGE|GPUBufferUsage.COPY_SRC
 const download=GPUBufferUsage.COPY_DST|GPUBufferUsage.MAP_READ
 const buffer=(size,usage)=>keep(d.createBuffer({size,usage}))
 const nearest=(w=width,h=height)=>keep(d.createTexture({size:[w,h],format:'depth32float',
    usage:GPUTextureUsage.RENDER_ATTACHMENT|GPUTextureUsage.TEXTURE_BINDING})).createView()
 const desc={colorFormats:[],depthStencilFormat:'depth32float'}
 const mode=m=>/^z\.(back|front|none)\.(false|true)$/.exec(m?.label||'')
 const baseDepth={format:'depth32float',depthWriteEnabled:true,depthCompare:'less',depthBias:1,depthBiasSlopeScale:1.354}
 const primitive=new Map()
 const solid=pipe=>{
   const hit=mode(pipe)
   if(!hit||hit[2]!=='false')return pipe
   if(primitive.has(pipe))return primitive.get(pipe)
   const alt=d.createRenderPipeline({label:'qa / immutable full coverage '+hit[1],
     layout:s.materials.layout.opaqueLayout,
     vertex:{module:s.materials.shadows,entryPoint:'shadowVertex',buffers:[{arrayStride:32,attributes:[
       {shaderLocation:0,offset:0,format:'float32x3'},{shaderLocation:1,offset:12,format:'snorm16x2'},
       {shaderLocation:2,offset:16,format:'float32x2'},{shaderLocation:3,offset:24,format:'float16x4'}
     ]}]},primitive:{cullMode:hit[1]},depthStencil:baseDepth})
   primitive.set(pipe,alt)
   return alt
 }
 // Collect the actual world and character bundles from their graph node.
 // The actor encoder also issues short direct runs alongside cached bundles.
 let cursor=0
 const recording={beginRenderPass(){
   const row=rows[cursor++],bank=s.bundles.get('shadow'+row.layer)
   if(!bank?.runs?.length)throw Error('no rendered shadow groups')
   const pages=new Map(bank.runs.map(r=>[r.bundle,r.groups]))
   const p={executeBundles(bundles){
      const a=Array.from(bundles)
      if(!a.length)return
      if(!pages.has(a[0])){row.actors.push(pass=>pass.executeBundles(a));return}
      for(const b of a){
        row.world.push(b)
        row.groups.push(...pages.get(b))
      }
   },end(){}}
   for(const name of ['setPipeline','setBindGroup','setVertexBuffer','setIndexBuffer','draw','drawIndexed','drawIndirect','drawIndexedIndirect','setScissorRect','setViewport']){
     p[name]=(...args)=>row.actors.push(pass=>pass[name](...args))
   }
   return p
 }}
 t.graph.getPass('shadow-csm').execute({encoder:recording,stamp:()=>undefined})
 if(cursor!==layers||rows.some(row=>!row.world.length))throw Error('CSM capture failed')
 const readPass=async(code,buffers,n,size,dispatch)=>{
   const out=buffer(size,storage),read=buffer(size,download)
   const module=d.createShaderModule({code})
   const pipe=d.createComputePipeline({layout:'auto',compute:{module,entryPoint:'main'}})
   const bind=d.createBindGroup({layout:pipe.getBindGroupLayout(0),entries:[...buffers,{buffer:out}].map((resource,binding)=>({binding,resource}))})
   const e=d.createCommandEncoder(),p=e.beginComputePass()
   p.setPipeline(pipe);p.setBindGroup(0,bind)
   p.dispatchWorkgroups(...dispatch)
   p.end()
   e.copyBufferToBuffer(out,0,read,0,size)
   d.queue.submit([e.finish()])
   await read.mapAsync(GPUMapMode.READ)
   const result=new Uint32Array(read.getMappedRange()).slice(0,n)
   read.unmap()
   return result
 }
 try{
   const n=s.ring.length
   const data=await readPass(`
   @group(0) @binding(0) var<storage,read> args:array<u32>;
   @group(0) @binding(1) var<storage,read> slots:array<vec2u>;
   @group(0) @binding(2) var<storage,read_write> usageOut:array<vec4u>;
   @compute @workgroup_size(64)
   fn main(@builtin(global_invocation_id) i:vec3u){
      if(i.x>=${n}u){return;}
      let at=i.x*25u+(i.y+1u)*5u;
      let triangles=args[at]/3u;
      let count=args[at+1u];
      let first=args[at+4u];
      var partial=0u;
      for(var j=0u;j<count;j++){
         if(slots[first+j].y>=1048576u){partial++;}
      }
      usageOut[i.y*${n}u+i.x]=vec4u(triangles,count,partial,first);
   }`,[{buffer:s.commands.buffer},{buffer:s.visible.buffer}],layers*n*4,layers*n*16,[Math.ceil(n/64),layers])
   if(frame!==f.frameIndex)throw Error('run on a fixed #audit frame only')
   const left=nearest(),right=nearest()
   const probes=[],summaries=[]
   const add=(label,execute,load=false,vertex=false,view=left,clear=1)=>probes.push({label,execute,load,vertex,view,clear})
   const policy=s.materials.shadowPolicy||0
   let shell=null
   const record=(row,groups,replace=false,flags=policy,phase='shadow')=>{
     const out=d.createRenderBundleEncoder(desc)
     const recorder=Object.create(s)
     recorder.materials=Object.assign(Object.create(s.materials),{shadowPolicy:flags,indexStages:{shadow:flags&2,shell:flags&4}})
     if(!replace)recorder.record(out,phase,row.layer,groups)
     else{
       // Preserve the original draw order, IDs, active windows, bindings and
       // zero-count draws. Only full non-alpha commands can use no fragment.
       let pipe,last
       const use=p=>{if(last!==p){out.setPipeline(p);last=p}}
       const proxy={
         setPipeline(p){pipe=p},
         setBindGroup(...args){out.setBindGroup(...args)},
         setVertexBuffer(...args){out.setVertexBuffer(...args)},
         setIndexBuffer(...args){out.setIndexBuffer(...args)},
         drawIndexedIndirect(buffer,offset){
           const g=Math.floor(offset/100),ptr=(row.layer*n+g)*4
           const full=buffer===s.commands.buffer&&data[ptr+1]&&data[ptr+2]===0
           use(full?solid(pipe):pipe)
           out.drawIndexedIndirect(buffer,offset)
         },
         drawIndexed(...args){use(pipe);out.drawIndexed(...args)}
       }
       recorder.record(proxy,'shadow',row.layer,groups)
     }
     const a=[out.finish()]
     return p=>p.executeBundles(a)
   }
   const render=(e,view,execute,load=false,vertex=false,timestampWrites,clear=1)=>{
      const p=e.beginRenderPass({colorAttachments:[],depthStencilAttachment:{view,depthLoadOp:load?'load':'clear',depthClearValue:clear,depthStoreOp:'store'},timestampWrites})
      if(vertex)p.setScissorRect(0,0,1,1)
      execute(p)
      p.end()
   }
   for(const row of rows){
     const {layer,groups,world,actors,counts,names}=row
     const stat=(target,at)=>{
       const tris=data[at],count=data[at+1],fade=data[at+2]
       target.draws++
       if(!count)return
       target.active++;target.instances+=count;target.triangles+=tris*count
       target.fading+=tris*fade
       if(!fade){target.full++;target.solid+=tris*count}
       else if(fade<count)target.mixed++
     }
     const entry=()=>({draws:0,active:0,instances:0,triangles:0,full:0,solid:0,mixed:0,fading:0})
     let current=null
     const runs=[]
     for(const g of groups){
       const m=g.mat,match=mode(m.shadow),key=match?(match[2]==='true'?'alpha':'opaque'):'custom'
       const name=m.surface?.label||m.key,at=(layer*n+g.index)*4
       if(!names.has(name))names.set(name,{name,...entry()})
       stat(names.get(name),at);stat(counts[key]??=entry(),at)
       if(!current||current.key!==key){current={key,groups:[]};runs.push(current)}
       current.groups.push(g)
     }
     const scene=p=>p.executeBundles(world)
     const character=p=>{for(const f of actors)f(p)}
     const all=p=>{scene(p);character(p)}
     const fresh=record(row,groups),ideal=record(row,groups,true,0)
     const baseline=record(row,groups,false,0)
     const alternatives=policy?[['baseline',baseline],['index',record(row,groups,false,2)],
        ['rigid',record(row,groups,false,1)],['combined',fresh]]:[]
     // Compare the reference depth image with an otherwise identical replay.
     const compare=async(candidate,ref=baseline,a=left,b=right,w=width,h=height,clear=1)=>{
     const e=d.createCommandEncoder()
     render(e,a,ref,false,false,undefined,clear);render(e,b,candidate,false,false,undefined,clear)
     d.queue.submit([e.finish()])
     const delta=await readPass(`
       @group(0) @binding(0) var a:texture_depth_2d;
       @group(0) @binding(1) var b:texture_depth_2d;
       @group(0) @binding(2) var<storage,read_write> mismatches:array<atomic<u32>>;
       @compute @workgroup_size(8,8)
       fn main(@builtin(global_invocation_id) i:vec3u){
         if(any(i.xy>=textureDimensions(a))){return;}
         let p=vec2i(i.xy);
         if(bitcast<u32>(textureLoad(a,p,0))!=bitcast<u32>(textureLoad(b,p,0))){atomicAdd(&mismatches[0],1u);}
       }`,[a,b],1,4,[Math.ceil(w/8),Math.ceil(h/8)])
     return delta[0]
     }
     const depthMismatches={scene:await compare(scene)}
     for(const [label,replay] of alternatives)depthMismatches[label]=await compare(replay)
     if(layer===0&&s.envelopes?.length){
        const w=t.targets.w,h=t.targets.h
        const a=nearest(w,h),b=nearest(w,h)
        const ref=record(row,s.envelopes,false,0,'shell')
        const packed=record(row,s.envelopes,false,policy,'shell')
        shell={width:w,height:h,groups:s.envelopes.length,
          eligible:s.envelopes.filter(g=>(g.mat.indexStages&4)&&g.geo.passIndex&&!g.geo.compiled).length,
          depthMismatches:await compare(packed,ref,a,b,w,h,0)}
        add('prepass/baseline',ref,false,false,a,0)
        add('prepass/combined',packed,false,false,a,0)
     }
     const packed=groups.filter(g=>(g.mat.indexStages&2)&&g.geo.passIndex&&!g.geo.compiled)
     const welded=entry()
     for(const g of packed)stat(welded,(layer*n+g.index)*4)
     summaries.push({layer,groups:groups.length,sceneBundles:world.length,actorCommands:actors.length,counts,welded,
       idealDepthMismatches:await compare(ideal),depthMismatches,top:[...names.values()].sort((a,b)=>b.triangles-a.triangles).slice(0,12)})
     const prefix='s'+layer+'/'
     add(prefix+'all',all)
     add(prefix+'all-vtx',all,false,true)
     add(prefix+'scene',scene)
     add(prefix+'actors',character,true)
     add(prefix+'one-bundle',fresh)
     for(const [label,replay] of alternatives)add(prefix+label,replay)
     add(prefix+'ideal',ideal)
     add(prefix+'ideal-vtx',ideal,false,true)
     for(const vertex of [false,true]){
       let load=false
       for(const {key,groups:list} of runs){
         add(prefix+key+(vertex?'-vtx':''),record(row,list),load,vertex)
         load=true
       }
     }
   }
   const count=probes.length*2,bytes=count*8,frames=[]
   const query=keep(d.createQuerySet({type:'timestamp',count}))
   const result=buffer(bytes,GPUBufferUsage.QUERY_RESOLVE|GPUBufferUsage.COPY_SRC)
   const read=buffer(bytes,download)
   for(let k=0;k<trials+warm;k++){
     if(frame!==f.frameIndex)throw Error('frame advanced during shadow exercise')
     const e=d.createCommandEncoder()
     for(let j=0;j<probes.length;j++){
       const {execute,load,vertex,view,clear}=probes[j]
       render(e,view,execute,load,vertex,{querySet:query,beginningOfPassWriteIndex:2*j,endOfPassWriteIndex:2*j+1},clear)
     }
     e.resolveQuerySet(query,0,count,result,0)
     e.copyBufferToBuffer(result,0,read,0,bytes)
     d.queue.submit([e.finish()])
     await read.mapAsync(GPUMapMode.READ)
     const raw=new BigInt64Array(read.getMappedRange())
     if(k>=warm)frames.push(probes.map((_,j)=>Number(raw[2*j+1]-raw[2*j])*1e-6))
     read.unmap()
     if(t.errors?.length)throw Error(t.errors.join(' / '))
   }
   const labels=probes.map(p=>p.label)
   const ms={}
   frames.forEach(values=>labels.forEach((k,j)=>ms[k]=(ms[k]||0)+values[j]/frames.length))
   return {base,width,height,frame,policy,indexStats:s.materials.passIndices?.stats,shell,layers:summaries,fastPipelines:primitive.size,ms,labels,frames}
 }finally{
   for(const a of scratch)a.destroy()
 }
}
