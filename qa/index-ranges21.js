async()=>{
 const t=qa.look.native,s=t.streams,d=t.device,r=s.rangeCuller
 const planes=Array.from(s.viewData.subarray(0,96))
 if(!r?.stats.groups)return {planes,rows:[]}
 // Capture commands, slots and transforms from one submitted frame. Only
 // the range candidates are read. No full arena readback, no main pass edits.
 const rows=r.objects.map(b=>({name:b.geo.g.name,mask:b.geo.g.afIndexRanges.mask,code:r.windows?.entries.get(b)??0,
   total:b.length,padding:b.geo.g.afIndexRanges.padding,views:[]}))
 const output=r.windows?.output
 const words=4+32*28,size=rows.length*4*words*4
 const dst=d.createBuffer({size,usage:GPUBufferUsage.STORAGE|GPUBufferUsage.COPY_SRC})
 const read=d.createBuffer({size:size+(output?.size??0),usage:GPUBufferUsage.MAP_READ|GPUBufferUsage.COPY_DST})
 const shader=d.createShaderModule({code:`
 @group(0) @binding(0) var<storage,read> directory:array<vec4u>;
 @group(0) @binding(1) var<storage,read> cmd:array<u32>;
 @group(0) @binding(2) var<storage,read> slots:array<vec2u>;
 @group(0) @binding(3) var<storage,read> models:array<vec4u>;
 @group(0) @binding(4) var<storage,read> items:array<vec4u>;
 @group(0) @binding(5) var<storage,read_write> result:array<vec4u>;
 @compute @workgroup_size(32)
 fn grab(@builtin(workgroup_id) id:vec3u,@builtin(local_invocation_index) i:u32){
   let c=directory[id.x].x*25u+id.y*5u;
   let n=cmd[c+1u];let first=cmd[c+4u];let base=(id.x*4u+id.y)*225u;
   if(i==0u){result[base]=vec4u(cmd[c],n,cmd[c+2u],first);}
   if(i>=n||cmd[c]==0u){return;}
   let slot=slots[first+i];let out=base+1u+i*7u;
   for(var j=0u;j<3u;j++){result[out+j]=items[slot.x*5u+j];}
   for(var j=0u;j<4u;j++){result[out+3u+j]=models[(slot.y&1048575u)*5u+j];}
 }`})
 const pipe=d.createComputePipeline({layout:'auto',compute:{module:shader,entryPoint:'grab'}})
 const buffers=[r.directory,s.commands.buffer,s.visible.buffer,s.models.buffer,s.arena.buffer,dst]
 const bind=d.createBindGroup({layout:pipe.getBindGroupLayout(0),entries:buffers.map((buffer,binding)=>({binding,resource:{buffer}}))})
 const e=d.createCommandEncoder(),p=e.beginComputePass()
 p.setPipeline(pipe);p.setBindGroup(0,bind);p.dispatchWorkgroups(rows.length,4);p.end()
 e.copyBufferToBuffer(dst,0,read,0,size)
 if(output)e.copyBufferToBuffer(output,0,read,size,output.size)
 d.queue.submit([e.finish()])
 await read.mapAsync(GPUMapMode.READ)
 const u=new Uint32Array(read.getMappedRange()),f=new Float32Array(u.buffer)
 const savings=[0,0,0,0]
 for(let j=0;j<rows.length*4;j++){
   const at=j*words,count=u[at],n=u[at+1]
   if(!count||!n)continue
   const row=rows[j>>2],layer=j%4,v={layer,count,n,first:u[at+2],baseInstance:u[at+3],poses:Array.from(f.subarray(at+4,at+4+Math.min(n,32)*28))}
   if(output&&(row.code&(1<<layer))){
     const p=size/4+((row.code>>4)*4+layer)*20
     v.commands=Array.from(u.subarray(p,p+20))
     let actual=0
     for(let i=p;i<p+20;i+=5)actual+=u[i]*u[i+1]
     savings[layer]+=(n*count-actual)/3
   }
   row.views.push(v)
 }
 read.unmap();read.destroy();dst.destroy()
 return {planes,rows,savings}
}
