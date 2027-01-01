export function steel(d,format){
 const geo=new Map(),mats=new Map(),objects=[]
 let pipeline,tex,edge
 function init(o){
   const source=o.material.userData.zxProgram
   const code=`
struct Frame {vp:mat4x4f,model:mat4x4f,eye:vec3f}
struct Draw {extra:array<vec4f,2>}
struct SurfaceIn {
 @builtin(position) clip:vec4f,
 @location(0) world:vec3f,@location(1) local:vec3f,@location(2) normal:vec3f,
 @location(3) vertexColor:vec4f,@location(4) uv:vec2f,@location(5) finish:vec2f
}
struct Surface {normal:vec3f,albedo:vec3f,metallic:f32,roughness:f32,alpha:f32,ao:f32,emission:vec3f}
@group(0) @binding(0) var<uniform> frame:Frame;
@group(0) @binding(1) var<uniform> mat:Draw;
@group(0) @binding(2) var tex0:texture_2d<f32>;
@group(0) @binding(3) var edge:sampler;
fn hashScalar(q:vec2f)->f32{return fract(sin(dot(q,vec2f(.72,.23)))*13.3);}
fn newSurface(i:SurfaceIn)->Surface{
 var s:Surface;s.albedo=i.vertexColor.rgb;s.normal=normalize(i.normal);return s;
}
@vertex fn vertex(@location(0) p:vec3f,@location(1) n:vec3f,@location(2) color:vec4f,@location(3) uv:vec2f,@location(4) finish:f32)->SurfaceIn{
 var o:SurfaceIn;
 let world=frame.model*vec4f(p,1.);
 o.clip=frame.vp*world;o.world=world.xyz;o.local=p;o.normal=(frame.model*vec4f(n,0.)).xyz;
 o.vertexColor=color;o.uv=uv;o.finish=vec2f(finish,0.);return o;
}
${source.wgsl}
@fragment fn fragment(i:SurfaceIn)->@location(0) vec4f {
 let s=architecture(i);
 let sun=normalize(vec3f(-.48,.86,.92));
 let v=normalize(frame.eye-i.world);
 let n=s.normal;
 let h=normalize(sun+v);
 let glint=pow(max(0.,dot(n,h)),52.)*(1.-s.roughness*.61);
 let diffuse=vec3f(.57,.62,.69)+vec3f(.84,.86,.78)*max(0.,dot(n,sun));
 return vec4f(max(vec3f(0.),diffuse*s.albedo*s.ao+s.emission+glint*mix(vec3f(.069),s.albedo,s.metallic)*1.7),1.);
}`
   const module=d.createShaderModule({code})
   const attrs=['float32x3','float32x3','float32x4','float32x2','float32'].map((format,i)=>({format,offset:[0,12,24,40,48][i],shaderLocation:i}))
   pipeline=d.createRenderPipeline({layout:'auto',vertex:{module,entryPoint:'vertex',buffers:[{arrayStride:52,attributes:attrs}]},fragment:{module,entryPoint:'fragment',targets:[{format}]},primitive:{topology:'triangle-list',cullMode:'none'},depthStencil:{format:'depth32float',depthWriteEnabled:true,depthCompare:'greater-equal'}})
   const {width,height,data}=source.textures[0].image
   tex=d.createTexture({size:[width,height],format:'rgba8unorm',usage:GPUTextureUsage.TEXTURE_BINDING|GPUTextureUsage.COPY_DST})
   d.queue.writeTexture({texture:tex},data,{bytesPerRow:4*width},[width,height])
   edge=d.createSampler({minFilter:'linear',magFilter:'linear'})
 }
 function buffer(data,flag){
    const b=d.createBuffer({size:Math.ceil(data.byteLength/4)*4,usage:flag|GPUBufferUsage.COPY_DST})
    d.queue.writeBuffer(b,0,data)
    return b
 }
 function mesh(g){
    if(geo.has(g))return geo.get(g)
    const {position:p,normal:n,color:c,uv,finish:f}=g.attributes
    const v=new Float32Array(p.count*13)
    for(let i=0;i<p.count;i++)v.set([p.getX(i),p.getY(i),p.getZ(i),n.getX(i),n.getY(i),n.getZ(i),c.getX(i),c.getY(i),c.getZ(i),c.getW(i),uv.getX(i),uv.getY(i),f.getX(i)],13*i)
    const pair=[buffer(v,GPUBufferUsage.VERTEX),buffer(Uint32Array.from(g.index.array),GPUBufferUsage.INDEX)]
    geo.set(g,pair)
    return pair
 }
 return (pass,scene,vp,eye)=>{
   let k=0
   scene.traverseVisible(o=>{
      const zx=o.material?.userData?.zxProgram
      if(!o.isMesh||!zx||zx.id!=='qinglan.props')return
      if(!pipeline)init(o)
      const [v,i]=mesh(o.geometry)
      const frame=new Float32Array(36)
      frame.set(vp.elements);frame.set(o.matrixWorld.elements,16);frame.set(eye.toArray(),32)
      const mat=new Float32Array(32)
      zx.dynamic(mat)
      const f=objects[k++]??={}
      f.buf??=buffer(frame,GPUBufferUsage.UNIFORM)
      f.mat??=buffer(mat.subarray(16,24),GPUBufferUsage.UNIFORM)
      d.queue.writeBuffer(f.buf,0,frame);d.queue.writeBuffer(f.mat,0,mat.subarray(16,24))
      f.bind??=d.createBindGroup({layout:pipeline.getBindGroupLayout(0),entries:[{binding:0,resource:{buffer:f.buf}},{binding:1,resource:{buffer:f.mat}},{binding:2,resource:tex.createView()},{binding:3,resource:edge}]})
      pass.setPipeline(pipeline);pass.setBindGroup(0,f.bind);pass.setVertexBuffer(0,v);pass.setIndexBuffer(i,'uint32');pass.drawIndexed(o.geometry.index.count)
   })
 }
}
