import {kernel, set, upload} from '@arcforge2/gpu'

// G-buffer source used by the planar compositor. Test the same lower four
// bits after rounding. Each lane loads a full 2x2 quad, clamping only the
// final column and row. No half-resolution sampling, history or readback.
export const planarConsumersWGSL = /* wgsl */ `
@group(0) @binding(0) var energy:texture_2d<f32>;
@group(0) @binding(1) var<storage,read_write> required:atomic<u32>;
var<workgroup> tileHit:atomic<u32>;

@compute @workgroup_size(16,8)
fn work(@builtin(global_invocation_id) gid:vec3u,
        @builtin(local_invocation_index) lane:u32){
  let dim=textureDimensions(energy);
  let p=gid.xy*2u;
  if(all(p<dim)){
    let q=min(p+vec2u(1u),dim-vec2u(1u));
    let raw=vec4f(textureLoad(energy,p,0).w,
                  textureLoad(energy,vec2u(q.x,p.y),0).w,
                  textureLoad(energy,vec2u(p.x,q.y),0).w,
                  textureLoad(energy,q,0).w);
    let kind=vec4i(round(raw))&vec4i(15);
    if(any(kind==vec4i(4))||any(kind==vec4i(8))){
      atomicStore(&tileHit,1u);
    }
  }
  workgroupBarrier();
  if(lane==0u&&atomicLoad(&tileHit)!=0u){atomicStore(&required,1u);}
}`

export function planarMaskWGSL(wordsPerBatch,instanceWord){
  if(!Number.isSafeInteger(wordsPerBatch)||wordsPerBatch<1||wordsPerBatch>65535||
     !Number.isSafeInteger(instanceWord)||instanceWord<0||instanceWord>=wordsPerBatch)
    throw new RangeError('Invalid indirect mirror layout')
  // The binding is restricted to the current active batch span. Main and
  // shadow counts, base offsets and the visibility lists are never touched.
  return /* wgsl */ `
@group(0) @binding(0) var<storage,read_write> required:atomic<u32>;
@group(0) @binding(1) var<storage,read_write> draws:array<u32>;

@compute @workgroup_size(128)
fn work(@builtin(global_invocation_id) gid:vec3u){
  if(atomicLoad(&required)!=0u){return;}
  let at=gid.x*${wordsPerBatch}u+${instanceWord}u;
  if(at<arrayLength(&draws)){draws[at]=0u;}
}`
}

// Optional optimization for renderers exposing their own indirect layout.
// The application must opt in only when the opaque G-buffer enumerates every
// possible consumer. Rear views and independent optical passes must bypass it.
export class PlanarConsumers {
  constructor(engineOrDevice,options={}){
    this.wordsPerBatch=options.wordsPerBatch??25
    this.instanceWord=options.instanceWord??21
    this.scope=options.scope??'water'
    this.resources=options.resources??engineOrDevice?.resources
    this.device=engineOrDevice.device??engineOrDevice
    const source=planarMaskWGSL(this.wordsPerBatch,this.instanceWord)
    this.scan=kernel(this.device,'Water · current view consumers',planarConsumersWGSL)
    this.mask=kernel(this.device,'Water · suppress unused mirror draws',source)
    this.flag=upload(this.device,'Water · consumer bit',4,0x80) // STORAGE | COPY_DST
    this.resources?.track('buffer',this.flag,4,this.scope,'Water · consumer bit')
    this.encoded=0
  }
  encode(encoder,targets,commands,timer){
    if(!this.flag||!commands?.buffer||!targets?.emission||targets.compact||
       commands.wordsPerBatch!==this.wordsPerBatch||commands.instanceWord!==this.instanceWord)return false
    const {w,h,emission,emissionTex}=targets
    const {buffer,batches}=commands
    const size=batches*this.wordsPerBatch*4
    if(!Number.isSafeInteger(batches)||batches<1||batches>65535*128||
       !Number.isSafeInteger(w)||!Number.isSafeInteger(h)||w<=0||h<=0||
       size>buffer.size||size>this.device.limits?.maxStorageBufferBindingSize||
       (buffer.usage&0x180)!==0x180||!emissionTex||emissionTex.format!=='rgba16float'||
       emissionTex.width!==w||emissionTex.height!==h||emissionTex.sampleCount!==1)return false
    if(this.input!==emission){
       this.scanSet=set(this.device,this.scan.getBindGroupLayout(0),[emission,this.flag],'Water · consumer source')
       this.input=emission
    }
    if(this.output!==buffer||this.bytes!==size){
       this.maskSet=set(this.device,this.mask.getBindGroupLayout(0),[this.flag,{buffer,size}],'Water · mirror list')
       this.output=buffer
       this.bytes=size
    }
    // Sequential dispatches are separate WebGPU synchronization scopes.
    // The bit is reset in the same command stream, including after a camera
    // cut or a rear-view frame. The following mirror pass sees this frame.
    encoder.clearBuffer(this.flag,0,4)
    const pass=encoder.beginComputePass({label:'Water · visible receiver test',timestampWrites:timer?.stamp?.('planarDemand')})
    pass.setPipeline(this.scan)
    pass.setBindGroup(0,this.scanSet)
    pass.dispatchWorkgroups(Math.ceil(w/32),Math.ceil(h/16))
    pass.setPipeline(this.mask)
    pass.setBindGroup(0,this.maskSet)
    pass.dispatchWorkgroups(Math.ceil(batches/128))
    pass.end()
    commands.refreshDebug?.(encoder)
    this.encoded++
    return true
  }
  dispose(){
    if(!this.flag)return
    if(this.resources)this.resources.release(this.flag)
    else this.flag.destroy()
    this.flag=this.input=this.output=this.scanSet=this.maskSet=this.scan=this.mask=null
  }
}
