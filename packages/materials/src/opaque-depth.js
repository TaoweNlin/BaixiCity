// Rigid occluders keep identical projection and temporal transitions.
// One unit of reverse Z bias leaves coplanar ties to the colour pass.
export const coverageDepthWGSL=/* wgsl */`
struct GroundDepth { @builtin(position) @invariant clip:vec4f, @location(0) @interpolate(flat) coverage:u32 }
@vertex fn groundDepth(v:Input)->GroundDepth{
 let slot=slots[v.slot];
 let model=models[slot.parent&1048575u];
 let base=itemPoint(items[slot.source],v.p);
 return GroundDepth(frame.vp*(model.matrix*base),slot.parent>>20u);
}
@fragment fn maskedDepth(i:GroundDepth) {
 if(frame.posts[0].w+frame.posts[1].w>.01||outOfLOD(i.clip.xy,i.coverage)){discard;}
}
`

export function createOpaqueDepth(device,module,layout,buffers) {
  const pipes = new Map()
  function get(cullMode){
    if(cullMode!=='back'&&cullMode!=='front'&&cullMode!=='none')return null
    if(!pipes.has(cullMode))pipes.set(cullMode,device.createRenderPipeline({
      label:'ArcForge / rigid coverage / '+cullMode, layout,
      vertex:{module,entryPoint:'groundDepth',buffers},
      fragment:{module,entryPoint:'maskedDepth',targets:[]},
      primitive:{cullMode},
      depthStencil:{format:'depth32float',depthWriteEnabled:true,depthCompare:'greater',depthBias:-1},
    }))
    return pipes.get(cullMode)
  }
  return (desc,m,cullMode,opaqueMap=false)=>{
    if(!desc||!m||m.transparent||m.alphaTest||(m.opacity??1)!==1||
        desc.mode||desc.dynamic||desc.customVertex||desc.transparent||
        m.userData?.dynamicColor||((desc.masks&1)&&!opaqueMap))return null
    return get(cullMode)
  }
}
