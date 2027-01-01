import * as T from 'three'
import {TextureBank} from '@arcforge2/gpu'
import {studioWGSL} from './light.js'
import {instantiate,snapshot} from './scene.js'

const depthFormat='depth24plus'
const vertex={arrayStride:64,attributes:['float32x3','float32x3','float32x4','float32x2','float32x4']
  .map((format,shaderLocation)=>({format,shaderLocation,offset:[0,12,24,40,48][shaderLocation]}))}
const stages=GPUShaderStage.VERTEX|GPUShaderStage.FRAGMENT
const atlas=2048
const clamp=(x,lo,hi)=>Math.min(hi,Math.max(lo,x))
export function createExhibit(engine,ui){
 const {canvas}=ui,{device:d,context,format}=engine
 const uniform=d.createBuffer({size:64*4,usage:GPUBufferUsage.UNIFORM|GPUBufferUsage.COPY_DST})
 const shared=new Float32Array(64)
 const makeSurface=(format,width,height,sampleCount=1,read=false)=>d.createTexture({
   size:[width,height],format,sampleCount,usage:GPUTextureUsage.RENDER_ATTACHMENT|(read?GPUTextureUsage.TEXTURE_BINDING:0)
 })
 const shade=makeSurface('depth32float',atlas,atlas,1,true)
 const depthView=shade.createView()
 const compare=d.createSampler({compare:'less-equal',minFilter:'linear',magFilter:'linear'})
 const module=engine.createShaderModule('Urban / studio',studioWGSL)
 const frameBinding={binding:0,visibility:stages,buffer:{type:'uniform'}}
 const shadowLayout=d.createBindGroupLayout({entries:[frameBinding]})
 const mainLayout=d.createBindGroupLayout({entries:[frameBinding,
  {binding:1,visibility:GPUShaderStage.FRAGMENT,texture:{sampleType:'depth'}},
  {binding:2,visibility:GPUShaderStage.FRAGMENT,sampler:{type:'comparison'}}]})
 const paintLayout=d.createBindGroupLayout({entries:[
   ...[0,1,2].map(binding=>({binding,visibility:GPUShaderStage.FRAGMENT,texture:{sampleType:'float'}})),
   {binding:3,visibility:GPUShaderStage.FRAGMENT,sampler:{type:'filtering'}}]})
 const pipeline=(kind,glass=false)=>{
   const shadow=kind==='shadow',floor=kind==='room'
   const layout=d.createPipelineLayout({bindGroupLayouts:floor?[mainLayout]:[shadow?shadowLayout:mainLayout,paintLayout]})
   const target={format}
   if(glass)target.blend={color:{operation:'add',srcFactor:'src-alpha',dstFactor:'one-minus-src-alpha'},
     alpha:{operation:'add',srcFactor:'one',dstFactor:'one-minus-src-alpha'}}
   const depthStencil={format:shadow?'depth32float':depthFormat,depthWriteEnabled:!glass&&!floor,depthCompare:floor?'always':'less'}
   if(shadow){depthStencil.depthBias=2;depthStencil.depthBiasSlopeScale=1.32}
   return d.createRenderPipeline({label:'Studio / '+kind,layout,depthStencil,multisample:{count:shadow?1:4},
     vertex:{module,entryPoint:shadow?'depth':floor?'room':'model',buffers:floor?[]:[vertex]},
     fragment:{module,entryPoint:shadow?'mask':floor?'floorLight':'solid',targets:shadow?[]:[target]},
     primitive:{topology:'triangle-list',cullMode:'none'}})
 }
 const sunPipe=pipeline('shadow'),plain=pipeline('body'),glass=pipeline('glass',true),ground=pipeline('room')
 const group=(layout,list)=>d.createBindGroup({layout,entries:list.map((resource,binding)=>({resource,binding}))})
 const lit=group(mainLayout,[{buffer:uniform},depthView,compare])
 const direct=group(shadowLayout,[{buffer:uniform}])
 const sun=new T.Vector3(.69,1.6,1.06).normalize()
 const lv=new T.OrthographicCamera(-1.97,1.97,1.97,-1.97,.1,10)
 const camera=new T.PerspectiveCamera(29,1,.025,32)
 const focus=new T.Vector3(),vp=new T.Matrix4()
 camera.coordinateSystem=lv.coordinateSystem=T.WebGPUCoordinateSystem
 lv.position.copy(sun).multiplyScalar(4);lv.lookAt(focus);lv.updateProjectionMatrix();lv.updateMatrixWorld()
 vp.multiplyMatrices(lv.projectionMatrix,lv.matrixWorldInverse).toArray(shared,16)
 sun.toArray(shared,52)
 function upload(bytes,use){
   const b=d.createBuffer({size:bytes.byteLength,usage:use,mappedAtCreation:true})
   new Uint8Array(b.getMappedRange()).set(new Uint8Array(bytes.buffer,bytes.byteOffset,bytes.byteLength))
   b.unmap();return b
 }
 function bind(source){
   const data=snapshot(source)
   const images=new TextureBank(d)
   let vb,ib
   try{
     vb=upload(data.vertices,GPUBufferUsage.VERTEX)
     ib=upload(data.indices,GPUBufferUsage.INDEX)
     const batches=[]
     for(const draw of data.batches){
       const color=images.get(draw.map),normal=images.get(draw.normalMap),roughness=images.get(draw.packed)
       const tiling=draw.map?.wrapS===T.RepeatWrapping
       const slots=group(paintLayout,[color,normal,roughness,tiling?images.rep:images.edge])
       batches.push({slots,start:draw.start,count:draw.count,glass:draw.glass})
     }
     return {vb,ib,images,batches,extent:data.extent,floor:data.floor,
        tri:data.indices.length/3,vertices:data.vertices.length/16,
        dispose(){vb.destroy();ib.destroy();images.dispose();source.dispose?.()}}
   }catch(err){vb?.destroy();ib?.destroy();images.dispose();throw err}
 }
 let asset=null,ms,depth,msView,zView,yaw=0,pitch=.24,zoom=1,key='',dirty=true,spin=false,raf=null
 let width=0,height=0,last=0,stopped=false
 function size(){
    const ratio=Math.min(2,devicePixelRatio||1)
    const w=Math.max(2,Math.round(canvas.clientWidth*ratio)),h=Math.max(2,Math.round(canvas.clientHeight*ratio))
    if(w===width&&h===height)return
    width=canvas.width=w;height=canvas.height=h
    ms?.destroy();depth?.destroy()
    ms=makeSurface(format,w,h,4);msView=ms.createView()
    depth=makeSurface(depthFormat,w,h,4);zView=depth.createView()
 }
 function render(){
    if(!asset||stopped||!canvas.clientWidth||!canvas.clientHeight)return
    size()
    const ex=asset.extent,ratio=width/height
    camera.aspect=ratio
    const ry=Math.hypot(ex.x,ex.z)*.5
    const extent=Math.max(.46,ry/ratio,ex.y*.5*Math.cos(pitch)+ry*Math.abs(Math.sin(pitch)))
    const balance=key.startsWith('street.')?.78:.81
    const radius=(extent/Math.tan(camera.fov*Math.PI/360)/balance+.52)/zoom
    const spread=radius*Math.cos(pitch)
    camera.position.set(Math.sin(yaw)*spread,Math.sin(pitch)*radius,Math.cos(yaw)*spread)
    camera.lookAt(focus);camera.updateProjectionMatrix();camera.updateMatrixWorld()
    vp.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse)
    vp.toArray(shared,0);vp.invert().toArray(shared,32)
    camera.position.toArray(shared,48)
    shared.set([ex.x*.5,ex.y*.5,ex.z*.5,asset.floor,width,height,0,0],56)
    d.queue.writeBuffer(uniform,0,shared)
    const command=d.createCommandEncoder({label:'Urban / preview'})
    function parts(pass,shadow){
      pass.setVertexBuffer(0,asset.vb);pass.setIndexBuffer(asset.ib,'uint32')
      pass.setPipeline(shadow?sunPipe:plain);pass.setBindGroup(0,shadow?direct:lit)
      let clear=false
      for(const r of asset.batches){
        if(r.glass&&shadow)continue
        if(!clear&&r.glass){pass.setPipeline(glass);clear=true}
        pass.setBindGroup(1,r.slots)
        pass.drawIndexed(r.count,1,r.start)
      }
      pass.end()
    }
    const zAttachment=view=>({view,depthLoadOp:'clear',depthStoreOp:'store',depthClearValue:1})
    if(dirty){
      asset.images.prepare(command)
      const shadow=command.beginRenderPass({colorAttachments:[],depthStencilAttachment:zAttachment(depthView)})
      parts(shadow,true)
      dirty=false
    }
    const view=command.beginRenderPass({colorAttachments:[{view:msView,resolveTarget:context.getCurrentTexture().createView(),
       loadOp:'clear',clearValue:[.91,.94,.92,1],storeOp:'discard'}],depthStencilAttachment:zAttachment(zView)})
    view.setPipeline(ground);view.setBindGroup(0,lit);view.draw(3)
    parts(view,false)
    d.queue.submit([command.finish()])
 }
 function tick(now){
   raf=null
   if(stopped||!asset||document.hidden)return
   if(spin&&!pointers.size&&last)yaw+=Math.min(.045,(now-last)*.001)*.42
   last=now
   render()
   if(spin)request()
 }
 function request(){if(raf===null&&!stopped)raf=requestAnimationFrame(tick)}
 function reset(){
   const isStreet=key.startsWith('street.'), actor=key.startsWith('character.')
   yaw=key==='character.trainer'?1.19:actor?.43:isStreet?-.34:key==='fleet.transform'?-1.1:key.startsWith('fleet.')?1.007:.61
   pitch=actor?.1:isStreet?.147:key.startsWith('fleet.')?.238:.19
   zoom=key.startsWith('fleet.')&&key!=='fleet.transform'?1.16:1;last=0;request()
 }
 function clear(){asset?.dispose();asset=null;dirty=true}
 function select(k,o={}){
   clear()
   const started=performance.now()
   const source=instantiate(k,o)
   try{asset=bind(source)}catch(e){source.dispose?.();throw e}
   key=k;dirty=true;reset();render()
   ui.stats({triangles:asset.tri,vertices:asset.vertices,draws:asset.batches.length,ms:performance.now()-started})
   canvas.dataset.asset=key
 }
 const pointers=new Map()
 const pointNodes=()=>[...pointers.values()]
 const gap=()=>{const [a,b]=pointNodes();return a&&b?Math.hypot(a.x-b.x,a.y-b.y):0}
 const watch=new ResizeObserver(request)
 watch.observe(canvas)
 canvas.style.touchAction='none'
 canvas.addEventListener('pointerdown',e=>{
   if(e.button!==0)return
   pointers.set(e.pointerId,{x:e.clientX,y:e.clientY})
   canvas.setPointerCapture(e.pointerId)
 })
 canvas.addEventListener('pointermove',e=>{
   const p=pointers.get(e.pointerId)
   if(!p)return
   const prior=gap(),dx=e.clientX-p.x,dy=e.clientY-p.y
   p.x=e.clientX;p.y=e.clientY
   if(prior>0)zoom=clamp(zoom*gap()/prior,.56,2.72)
   else{yaw-=dx*.009;pitch=clamp(pitch+dy*.007,-.64,1.43)}
   request()
 })
 for(const k of ['pointerup','pointercancel','lostpointercapture'])canvas.addEventListener(k,e=>pointers.delete(e.pointerId))
 canvas.addEventListener('wheel',e=>{e.preventDefault();zoom=clamp(zoom*Math.exp(-e.deltaY*.00145),.56,2.72);request()},{passive:false})
 canvas.addEventListener('dblclick',reset)
 document.addEventListener('visibilitychange',()=>{if(!document.hidden){last=0;request()}})
 return {select,clear,reset,spin(v){spin=!!v;last=0;request()},
    dispose(){stopped=true;watch.disconnect();if(raf!==null)cancelAnimationFrame(raf);clear();uniform.destroy();ms?.destroy();depth?.destroy();shade.destroy()}}
}
