import {screenVtx,set,passColor,tex,dispatch,FrameTimer} from './device.js'
import {distribute,interpolate,present} from './frame-interpolation.wgsl.js'

// The browser owns the swap chain. Never retain a GPUCanvasTexture between
// callbacks. Only the two *real* tone-mapped colours survive presentation.
async function pipelines(d,format){
 const draw=(label,code)=>{
  const module=d.createShaderModule({label,code:screenVtx+code})
  return d.createRenderPipelineAsync({label,layout:'auto',
   vertex:{module,entryPoint:'screen'},fragment:{module,entryPoint:'pixel',targets:[{format}]}})
 }
 const label='白汐 / Motion ownership'
 const module=d.createShaderModule({label,code:distribute})
 const [motion,half,copy]=await Promise.all([
   d.createComputePipelineAsync({label,layout:'auto',compute:{module,entryPoint:'work'}}),
   draw('白汐 / Between real frames',interpolate),draw('白汐 / Present endpoint',present)
 ])
 return {motion,half,copy,sampler:d.createSampler({magFilter:'linear',minFilter:'linear'})}
}
// The frame generator is optional, even on devices that support WebGPU.
// Scope its validation errors locally; a failure must leave normal play intact.
async function checked(d,create){
 d.pushErrorScope('out-of-memory')
 d.pushErrorScope('validation')
 let task
 try{task=Promise.resolve(create())}catch(error){task=Promise.reject(error)}
 const [result,validation,memory]=await Promise.all([task,d.popErrorScope(),d.popErrorScope()])
 if(validation||memory)throw Error((validation||memory).message)
 return result
}
export class FrameGenerator{
 constructor(engine,inspect=false){
  this.engine=engine;this.d=engine.device;this.format=engine.format;this.inspect=inspect
  this.enabled=false;this.error='';this.pipe=null;this.warming=null
  this.serial=0;this.dead=false;this.ready=false;this.allocations=[];this.bytes=0
  this.real=0;this.generated=0;this.native=0;this.cuts=0;this.dropped=0;this.last='off'
  this.clear()
 }
 clear(){
  if(this.pending)this.dropped++
  this.armed=false;this.pending=false;this.lastIndex=-1;this.sequence=-1
 }
 fail(e){
  if(this.dead)return
  this.error=String(e?.message||e).slice(0,245)
  this.release()
  this.last='fallback'
  console.warn('白汐市 · 帧生成已回退',this.error)
 }
 enable(on){
  if(this.dead||this.enabled===on)return
  this.enabled=on
  if(!on){this.release();this.last='off';this.error='';return}
  this.last='warming'
  if(this.pipe||this.warming)return
  this.warming=checked(this.d,()=>pipelines(this.d,this.format)).then(pipe=>{
    if(!this.dead)this.pipe=pipe
  }).catch(e=>{if(this.enabled)this.fail(e)}).finally(()=>{this.warming=null})
 }
 resize(t,frame){
  this.release()
  this.t=t;this.frame=frame
 }
 allocate(){
  const {d,t,pipe,frame,format}=this,bytes=t.w*t.h*4
  if(bytes>Math.min(d.limits.maxStorageBufferBindingSize,d.limits.maxBufferSize)){
   this.fail('Screen exceeds the GPU motion buffer limit');return
  }
  const token=++this.serial
  const track=(kind,obj)=>{
    this.allocations.push(obj)
    this.bytes+=bytes
    return this.engine.resources.track(kind,obj,bytes,'fx-interpolation',obj.label)
  }
  this.building=true
  checked(d,()=>{
    const keys=track('buffer',d.createBuffer({label:'FG / Depth priorities',size:bytes,
       usage:GPUBufferUsage.STORAGE|GPUBufferUsage.COPY_DST}))
    const transform=d.createBuffer({label:'FG / Prior to current',size:64,usage:GPUBufferUsage.UNIFORM|GPUBufferUsage.COPY_DST})
    this.allocations.push(transform)
    this.bytes+=64
    this.engine.resources.track('buffer',transform,64,'fx-interpolation',transform.label)
    const colour=[0,1].map(i=>track('target',tex(d,'FG / Native '+i,t.w,t.h,format)).createView())
    const hdr=[t.present,t.past]
    const groups=hdr.map((view,i)=>{
      const a=[frame.uniform,t.flow,view,keys]
      return {
       warp:set(d,pipe.motion.getBindGroupLayout(0),[...a,hdr[1-i],transform]),
       mix:set(d,pipe.half.getBindGroupLayout(0),[...a,hdr[1-i],colour[1-i],colour[i],pipe.sampler]),
       exact:set(d,pipe.copy.getBindGroupLayout(0),[colour[i]])
      }
    })
    return {keys,colour,groups,transform,matrix:frame.vp.clone(),values:new Float32Array(16)}
  }).then(binding=>{
    if(token!==this.serial||this.dead)return
    this.binding=binding;this.ready=true;this.building=false
    if(this.inspect&&this.engine.timer.available&&!this.copyTimer)this.copyTimer=new FrameTimer(d,2)
  }).catch(e=>{if(token===this.serial)this.fail(e)})
 }
 release(){
  this.clear();this.serial++
  this.ready=false;this.building=false;this.binding=null
  for(const obj of this.allocations)this.engine.resources.release(obj)
  this.allocations.length=0;this.bytes=0
  this.copyTimer?.destroy();this.copyTimer=null
 }
 // One call per display tick. The world simulation and DOM are never skipped.
 // True means the newest real colour has just been presented, with no world draw.
 presentOrArm(allowed,dt){
  const frame=this.frame
  if(!this.enabled||!allowed||dt>=.1||!frame?.settings.taa||frame.settings.debug||this.error){
    this.clear();return false
  }
  if(!this.ready){
    if(this.pipe&&!this.building)this.allocate()
    return false
  }
  if(this.pending&&frame.history&&this.sequence+1===frame.frameIndex){
    const e=this.d.createCommandEncoder({label:'白汐 / Native endpoint'})
    this.copyTimer?.begin()
    this.blit(e,this.lastIndex,this.copyTimer)
    const after=this.copyTimer?.finish(e)
    this.d.queue.submit([e.finish()])
    after?.()
    this.native++;this.pending=false;this.last='native'
    return true
  }
  if(this.pending)this.clear()
  this.armed=true
  return false
 }
 blit(e,index,timer){
  const view=this.engine.context.getCurrentTexture().createView()
  const pass=e.beginRenderPass({label:'Present native frame',colorAttachments:[passColor(view)],timestampWrites:timer?.stamp('fgCopy')})
  pass.setPipeline(this.pipe.copy)
  pass.setBindGroup(0,this.binding.groups[index].exact)
  pass.draw(3);pass.end()
 }
 // Called only from the last render-graph pass, after TAA and film response.
 encode(display,e,t,timer,frame,current){
  this.real++
  if(!this.armed||!this.ready||!current||this.t!==t){
    this.clear()
    display.encode(e,t,this.engine.context.getCurrentTexture().createView(),timer,frame,current)
    this.native++
    this.last=this.error?'fallback':this.enabled&&!this.ready?'warming':'direct'
    return
  }
  this.armed=false
  const i=current-1,b=this.binding,bind=b.groups[i]
  display.encode(e,t,b.colour[i],timer,frame,current)
  const valid=this.lastIndex===1-i && frame.history && this.sequence+1===frame.frameIndex
    && this.grade===frame.grade && frame.dt>.0001 && frame.dt<.105
    && this.axis.dot(frame.axis)>.977 && this.eye.distanceToSquared(frame.eye)<16
    && Math.abs(this.fov-frame.cam.fov)<1.8
  if(valid){
    b.matrix.copy(frame.prevVP).invert().premultiply(frame.vp).toArray(b.values)
    this.d.queue.writeBuffer(b.transform,0,b.values)
    e.clearBuffer(b.keys)
    const warp=e.beginComputePass({label:'Interpolate / visibility',timestampWrites:timer.stamp('fgWarp')})
    warp.setPipeline(this.pipe.motion);warp.setBindGroup(0,bind.warp);dispatch(warp,t.w,t.h);warp.end()
    const view=this.engine.context.getCurrentTexture().createView()
    const mid=e.beginRenderPass({label:'Interpolate / half',colorAttachments:[passColor(view)],timestampWrites:timer.stamp('fgMix')})
    mid.setPipeline(this.pipe.half);mid.setBindGroup(0,bind.mix);mid.draw(3);mid.end()
    this.generated++;this.pending=true;this.last='generated'
  }else{
    if(this.lastIndex>=0)this.cuts++
    this.blit(e,i,timer);this.native++;this.last='seed'
  }
  this.axis??=frame.axis.clone();this.axis.copy(frame.axis)
  this.eye??=frame.eye.clone();this.eye.copy(frame.eye)
  this.grade=frame.grade;this.fov=frame.cam.fov
  this.lastIndex=i;this.sequence=frame.frameIndex
 }
 stats(){
  return {enabled:this.enabled,ready:this.ready,error:this.error,last:this.last,pending:this.pending,
    real:this.real,native:this.native,generated:this.generated,output:this.native+this.generated,
    dropped:this.dropped,cuts:this.cuts,bytes:this.bytes,copyMs:this.copyTimer?.snapshot()?.ms?.fgCopy}
 }
 dispose(){
  this.dead=true;this.release();this.pipe=null;this.t=null;this.frame=null
 }
}
