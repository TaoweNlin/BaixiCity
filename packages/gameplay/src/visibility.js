// Optional WebGPU adapter for interactions with rendered objectives. No DOM,
// scene model or dependency on a particular renderer. Resolve a depth-only
// texture once at the shutter, using the projection from that SAME frame.
// Pixel origin is top-left. Both forward and reverse depth are supported.
const code=/* wgsl */`
struct Queries { rect:vec4f, bounds:vec4f };
@group(0) @binding(0) var image:texture_depth_2d;
@group(0) @binding(1) var<uniform> query:Queries;
@group(0) @binding(2) var<storage, read_write> summary:array<atomic<u32>,4>;
@compute @workgroup_size(8,8)
fn resolve(@builtin(global_invocation_id) id:vec3u){
 let offset=(vec2f(id.xy)+0.5)/12.-vec2f(1.);
 let uv=query.rect.xy+query.rect.zw*offset;
 if(dot(offset,offset)>1. || any(uv<vec2f(0.)) || any(uv>=vec2f(1.))){return;}
 let pixel=vec2i(uv*vec2f(textureDimensions(image)));
 let d=textureLoad(image,pixel,0);
 let near=query.bounds.x;
 let far=query.bounds.y;
 let reverse=near>far;
 atomicAdd(&summary[0],1u);
 if(select((d < near), (d > near), reverse)){atomicAdd(&summary[1],1u);}
 else if(select((d <= far), (d >= far), reverse)){atomicAdd(&summary[2],1u);}
 else {atomicAdd(&summary[3],1u);}
}
`
const cache=new WeakMap()
export function prepareVisibility(device){
  if(!cache.has(device)){
    const label='Objective visibility'
    const module=device.createShaderModule({label,code})
    cache.set(device,device.createComputePipeline({label,layout:'auto',compute:{module,entryPoint:'resolve'}}))
  }
  return cache.get(device)
}
export async function probeVisibility(device,view,{u,v,ru,rv,near,far}){
  if(![u,v,ru,rv,near,far].every(Number.isFinite)||ru<=0||rv<=0||near===far)throw Error('Invalid visibility probe')
  const program=prepareVisibility(device)
  const buffers=[]
  function make(label,size,usage){
    const b=device.createBuffer({label:'visibility.'+label,size,usage})
    buffers.push(b)
    return b
  }
  try{
    const args=make('query',32,GPUBufferUsage.UNIFORM|GPUBufferUsage.COPY_DST)
    const result=make('counts',16,GPUBufferUsage.STORAGE|GPUBufferUsage.COPY_SRC)
    const staging=make('read',16,GPUBufferUsage.COPY_DST|GPUBufferUsage.MAP_READ)
    device.queue.writeBuffer(args,0,new Float32Array([u,v,ru,rv,near,far,0,0]))
    const entries=[view,{buffer:args},{buffer:result}].map((resource,binding)=>({resource,binding}))
    const group=device.createBindGroup({layout:program.getBindGroupLayout(0),entries})
    const encoder=device.createCommandEncoder({label:'Objective visibility'})
    const pass=encoder.beginComputePass()
    pass.setPipeline(program)
    pass.setBindGroup(0,group)
    pass.dispatchWorkgroups(3,3)
    pass.end()
    encoder.copyBufferToBuffer(result,0,staging,0,16)
    device.queue.submit([encoder.finish()])
    await staging.mapAsync(GPUMapMode.READ)
    const [samples,occluded,matched,background]=new Uint32Array(staging.getMappedRange())
    staging.unmap()
    return {samples,occluded,matched,background,coverage:matched/Math.max(1,samples),blocked:occluded/Math.max(1,samples)}
  }finally{for(const b of buffers)b.destroy()}
}
