// Read the current, frozen #audit draw list. All G-buffer/depth writes
// target private QA textures. No requestAnimationFrame, controls or camera edits.
async({programs,trials=12})=>{
 const t=qa.look.native,d=t.device,s=t.streams,w=t.targets.w,h=t.targets.h
 if(!d.features.has('timestamp-query')||!s.useIndirect)throw Error('needs timestamp-query + indirect')
 await d.queue.onSubmittedWorkDone()
 const frame=t.frame.frameIndex
 const alive=g=>g.n&&(g.n!==g.fixedCount||(g.mask&1))
 const opaque=(s.multi?.opaque??s.opaque).filter(alive),rows=[],lines={},meta={}
 const formats=['rgba8unorm','rgba8unorm','rgba16float','rg16float']
 for(const g of opaque){
   const pipe=g.mat?.surface,name=pipe?.label||''
   const match=/^(leaves\.bay\.1|arbor\.sapwood)\.(none|back|front)\.0\.0\.[01]\.0\.1$/.exec(name)
   let kind='world'
   if(!g.multi&&match&&g.mat.detailed){
     const opt=match[1]==='leaves.bay.1'?'leaf':'bark'
     const info=meta[opt]??={selected:0,filtered:0,draws:0}
     info.draws++
     const data=g.geo.compiled||g.geo
     if(!data.bind||data.bind===s.assets.neutral){
       kind=opt
       info.selected++
       if(lines[opt]&&lines[opt]!==match[2])throw Error('mixed culling mode')
       lines[opt]=match[2]
     }else info.filtered++
   }
   let last=rows.at(-1)
   if(last?.kind!==kind){last={kind,list:[]};rows.push(last)}
   last.list.push(g)
 }
 if(!lines.leaf)throw Error('No neutral canopies in camera')
 const bindings=s.materials.layout.detailedLayout,shader={}
 for(const [key,src] of Object.entries(programs)){
   const cullMode=lines[key.endsWith('Leaf')?'leaf':'bark']
   if(!cullMode)continue
   const module=d.createShaderModule({label:'Probe '+key,code:'diagnostic(off, derivative_uniformity);\n'+src})
   const problems=(await module.getCompilationInfo()).messages.filter(a=>a.type==='error')
   if(problems.length)throw Error(key+' '+problems.map(v=>v.lineNum+' '+v.message).join(' / '))
   shader[key]=await d.createRenderPipelineAsync({
     label:key,layout:bindings,
     vertex:{module,entryPoint:'meshVertex',buffers:[{arrayStride:32,attributes:[
       {shaderLocation:0,offset:0,format:'float32x3'},{shaderLocation:1,offset:12,format:'snorm16x2'},
       {shaderLocation:2,offset:16,format:'float32x2'},{shaderLocation:3,offset:24,format:'float16x4'}]}]},
     fragment:{module,entryPoint:'fragment',targets:formats.map(format=>({format}))},
     primitive:{cullMode},depthStencil:{format:'depth32float',depthWriteEnabled:true,depthCompare:'greater-equal'}
   })
 }
 function record(list,override,phase='opaque'){
   const e=d.createRenderBundleEncoder({colorFormats:phase==='shell'?[]:formats,depthStencilFormat:'depth32float'})
   const proxy=override?new Proxy(e,{get(target,key){
     if(key==='setPipeline')return ()=>target.setPipeline(override)
     return target[key].bind(target)
   }}):e
   s.record(proxy,phase,0,list)
   return e.finish()
 }
 const z=record(s.envelopes.filter(alive),null,'shell')
 for(const row of rows){
   row.default=record(row.list)
   for(const [key,pipeline] of Object.entries(shader))if(key.toLowerCase().endsWith(row.kind))row[key]=record(row.list,pipeline)
 }
 const plans=[{name:'base'},{name:'neutral',leaf:'plainLeaf',bark:'plainBark'},
    {name:'compact',leaf:'smallLeaf',bark:'smallBark'},{name:'early',leaf:'earlyLeaf',bark:'smallBark'},
    {name:'relief',leaf:'reliefLeaf',bark:'smallBark'},{name:'both',leaf:'bothLeaf',bark:'smallBark'}]
 for(const plan of plans)plan.draws=rows.map(r=>r[plan[r.kind]]??r.default)
 const keep=[],track=v=>(keep.push(v),v)
 const buffer=(size,usage)=>track(d.createBuffer({size,usage}))
 const target=()=>[...formats,'depth32float'].map(format=>track(d.createTexture({size:[w,h],format,
   usage:GPUTextureUsage.RENDER_ATTACHMENT|GPUTextureUsage.TEXTURE_BINDING})).createView())
 const U=GPUBufferUsage,download=U.COPY_DST|U.MAP_READ
 try{
   const A=target(),B=target()
   const mismatch=buffer(20,U.STORAGE|U.COPY_SRC|U.COPY_DST),downloadBits=buffer(20,download)
   const code=`
    @group(0) @binding(0) var baseA:texture_2d<f32>;
    @group(0) @binding(1) var normalA:texture_2d<f32>;
    @group(0) @binding(2) var lightA:texture_2d<f32>;
    @group(0) @binding(3) var velocityA:texture_2d<f32>;
    @group(0) @binding(4) var depthA:texture_depth_2d;
    @group(0) @binding(5) var baseB:texture_2d<f32>;
    @group(0) @binding(6) var normalB:texture_2d<f32>;
    @group(0) @binding(7) var lightB:texture_2d<f32>;
    @group(0) @binding(8) var velocityB:texture_2d<f32>;
    @group(0) @binding(9) var depthB:texture_depth_2d;
    @group(0) @binding(10) var<storage,read_write> diff:array<atomic<u32>>;
    fn test(x:vec4f,y:vec4f,j:u32){if(any(bitcast<vec4u>(x)!=bitcast<vec4u>(y))){atomicAdd(&diff[j],1u);}}
    @compute @workgroup_size(8,8)
    fn main(@builtin(global_invocation_id) v:vec3u){
      if(any(v.xy>=textureDimensions(depthA))){return;}
      let p=vec2i(v.xy);
      test(textureLoad(baseA,p,0),textureLoad(baseB,p,0),0u);
      test(textureLoad(normalA,p,0),textureLoad(normalB,p,0),1u);
      test(textureLoad(lightA,p,0),textureLoad(lightB,p,0),2u);
      test(textureLoad(velocityA,p,0),textureLoad(velocityB,p,0),3u);
      if(bitcast<u32>(textureLoad(depthA,p,0))!=bitcast<u32>(textureLoad(depthB,p,0))){atomicAdd(&diff[4],1u);}
    }`
   const pipe=d.createComputePipeline({layout:'auto',compute:{module:d.createShaderModule({code}),entryPoint:'main'}})
   const group=d.createBindGroup({layout:pipe.getBindGroupLayout(0),entries:[...A,...B,{buffer:mismatch}].map((resource,binding)=>({binding,resource}))})
   const queryCount=2*rows.length*plans.length
   const q=track(d.createQuerySet({type:'timestamp',count:queryCount}))
   const values=buffer(queryCount*8,U.QUERY_RESOLVE|U.COPY_SRC),read=buffer(queryCount*8,download)
   function render(e,b,draws,id=-1){
     const pre=e.beginRenderPass({colorAttachments:[],depthStencilAttachment:{view:b[4],depthLoadOp:'clear',depthStoreOp:'store',depthClearValue:0}})
     pre.executeBundles([z]);pre.end()
     const step=id<0?draws.length:1
     for(let k=0;k<draws.length;k+=step){
       const i=2*(rows.length*id+k)
       const pass=e.beginRenderPass({colorAttachments:formats.map((_,j)=>({view:b[j],loadOp:k?'load':'clear',storeOp:'store'})),
          depthStencilAttachment:{view:b[4],depthLoadOp:'load',depthStoreOp:'store'},
          timestampWrites:id<0?undefined:{querySet:q,beginningOfPassWriteIndex:i,endOfPassWriteIndex:i+1}})
       pass.executeBundles(step===1?[draws[k]]:draws);pass.end()
     }
   }
   const differences={}
   for(const plan of plans){
     const e=d.createCommandEncoder()
     if(plan===plans[0])render(e,A,plan.draws)
     render(e,B,plan.draws)
     e.clearBuffer(mismatch)
     const p=e.beginComputePass()
     p.setPipeline(pipe);p.setBindGroup(0,group);p.dispatchWorkgroups(Math.ceil(w/8),Math.ceil(h/8));p.end()
     e.copyBufferToBuffer(mismatch,0,downloadBits,0,20)
     d.queue.submit([e.finish()])
     await downloadBits.mapAsync(GPUMapMode.READ)
     differences[plan.name]=Array.from(new Uint32Array(downloadBits.getMappedRange()))
     downloadBits.unmap()
     if(t.errors?.length)throw Error(t.errors.join(' / '))
   }
   const frames=[]
   for(let k=0;k<trials+2;k++){
      if(t.frame.frameIndex!==frame)throw Error('Run the probe on a frozen #audit frame')
      const e=d.createCommandEncoder()
      for(let j=0;j<plans.length;j++){
        const id=(j+k*5)%plans.length
        render(e,A,plans[id].draws,id)
      }
      e.resolveQuerySet(q,0,queryCount,values,0)
      e.copyBufferToBuffer(values,0,read,0,queryCount*8)
      d.queue.submit([e.finish()])
      await read.mapAsync(GPUMapMode.READ)
      const v=new BigInt64Array(read.getMappedRange()),sample={}
      plans.forEach((plan,i)=>{
        const fields=sample[plan.name]={leaf:0,bark:0,world:0}
        rows.forEach((row,j)=>{
           const at=2*(i*rows.length+j)
           fields[row.kind]+=Number(v[at+1]-v[at])*1e-6
        })
      })
      read.unmap()
      if(k>=2)frames.push(sample)
      if(t.errors?.length)throw Error(t.errors.join(' / '))
   }
   const ms={}
   for(const {name} of plans){
      const sums=ms[name]={leaf:0,bark:0,world:0}
      for(const { [name]:fields } of frames)for(const k in fields)sums[k]+=fields[k]/frames.length
   }
   return {frame,w,h,meta,ms,differences,frames}
 }finally{for(const a of keep)a.destroy()}
}
