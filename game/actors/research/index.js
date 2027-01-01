// Public entry for the native WebGPU forward character pass. It owns no
// canvas, camera, render targets or render passes. Caller owns submission.
import {fringeSize,frameFringe} from './fringe.js'
import {Matrix4,Vector3} from 'three'
import {classify,isInk,layouts,Kind,resident} from './mesh.js'
import {casterLevel} from './silhouette.js'
import {worldProbeBytes} from './probe-light.js'
import {createSurfaceLibrary} from '../../renderer/materials/index.js'
import {textileField} from './textile.js'
import {images} from './images.js'
import {program,shaderCode} from './program.js'
import {actorPages} from './draw-pages.js'
import {stablePoseRows} from '@arcforge2/animation/coverage'
import {skinMode,depthRangeSquared,coveredSurfaces} from './coverage.js'
const pixels=['clothPixel','facePixel','hairPixel','trimPixel','ledPixel','crowdPixel','lunePixel','tidePixel','festivalPixel','echoPixel','lunePixel','inkPixel']
const OUTLINE=11,FRAME=120,JOB=72,RIG=144
const canOwnPixels=pixels.map(name=>coveredSurfaces.includes(name))
const identity=new Matrix4()
const identityF32=new Float32Array(identity.elements)
const stub={x:0,y:0,z:0}
const day={key:[4.13,3.71,2.93],bounce:[.24,.235,.29],sky:[.42,.65,1.06],sun:[.47,.903,.467]}
const fill=(out,at,v,w=0)=>{
 out[at]=v.x??v.r??v[0]
 out[at+1]=v.y??v.g??v[1]
 out[at+2]=v.z??v.b??v[2]
 out[at+3]=w
}
const nextCapacity=n=>2**Math.ceil(Math.log2(Math.max(32,n)))
const ease=t=>.5-.5*Math.cos(Math.PI*Math.min(1,Math.max(0,t)))
function eyeCorrections(axis,out){
 const angle=-Math.atan2(axis.x,axis.z)*180/Math.PI
 const a=Math.abs(angle),u=ease(a/44)*(1-ease((a-44)/34))
 out[0]=angle>0?u:0;out[1]=angle<0?u:0
 out[2]=ease((a-50)/40)*(1-ease((a-90)/32))
}
function compile(device,options){
 const motion=options.motion===true
 const mode=skinMode(options),nearZ=mode===3,skin21=mode>=2
 const inputs=motion?[...layouts,...[5,6].map(shaderLocation=>({arrayStride:12,attributes:[{shaderLocation,offset:0,format:'float32x3'}]}))]:layouts
 const vs=GPUShaderStage.VERTEX,fs=GPUShaderStage.FRAGMENT
 const uniform={binding:0,visibility:vs|fs,buffer:{type:'uniform'}}
 const read=binding=>({binding,visibility:vs,buffer:{type:'read-only-storage'}})
 const camera=device.createBindGroupLayout({label:'actor/lights',entries:[uniform,
  {binding:1,visibility:fs,texture:{sampleType:'depth',viewDimension:'2d-array'}},
  {binding:2,visibility:fs,sampler:{type:'comparison'}},
  {binding:3,visibility:fs,buffer:{type:'uniform'}},
  {binding:4,visibility:fs,buffer:{type:'read-only-storage'}},
  {binding:5,visibility:fs,texture:{sampleType:'float',viewDimension:'2d'}},
  {binding:6,visibility:fs,sampler:{type:'filtering'}},
  ...[7,8].map(binding=>({binding,visibility:fs,buffer:{type:'read-only-storage'}})),
  {binding:9,visibility:fs,texture:{sampleType:'depth'}},
  {binding:10,visibility:fs,texture:{sampleType:'float'}},{binding:11,visibility:fs,buffer:{type:'uniform'}},
  ...[12,13].map(binding=>({binding,visibility:fs,texture:{sampleType:'float',viewDimension:'2d-array'}}))]})
 const shadow=device.createBindGroupLayout({label:'actor/cast',entries:[uniform]})
 const poses=device.createBindGroupLayout({label:'actor/motion',entries:(motion?[0,1,2,3,4,5]:[0,1,2]).map(read)})
 const shape=device.createBindGroupLayout({label:'actor/shape',entries:[read(0),read(1),
   {binding:2,visibility:fs,texture:{sampleType:'float',viewDimension:'2d'}},
   {binding:3,visibility:fs,sampler:{type:'filtering'}}]})
 const main=device.createPipelineLayout({label:'actor/forward',bindGroupLayouts:[camera,poses,shape]})
 const caster=device.createPipelineLayout({label:'actor/shadow',bindGroupLayouts:[shadow,poses,shape]})
 const module=device.createShaderModule({label:'Baixi • Azure forward',code:motion||skin21?shaderCode(motion,mode):program})
 const depth='depth32float',lean=options.fastSubmit!==false
 // Position and skin already live in separate vertex buffers. The first
 // 12 bytes of each skin record are unchanged, including the 24-byte stride.
 const casterInputs=lean?[layouts[0],{...layouts[2],attributes:layouts[2].attributes.slice(0,2)}]:inputs
 const prepass=nearZ?device.createRenderPipeline({label:'actor/opaque near depth',layout:caster,
   vertex:{module,entryPoint:'opaqueDepth',buffers:casterInputs},
   primitive:{topology:'triangle-list',frontFace:'ccw',cullMode:'none'},
   depthStencil:{format:depth,depthWriteEnabled:true,depthCompare:'greater-equal'},
   fragment:{module,entryPoint:'depthNoColour',targets:[
      {format:options.colorFormat||'rgba16float',writeMask:0},...(motion?[{format:'rg16float',writeMask:0}]:[])
   ]}}):null
 const cast=device.createRenderPipeline({label:'actor/sun silhouette',layout:caster,
   vertex:{module,entryPoint:lean?'castPosition':'castVertex',buffers:casterInputs},
   primitive:{topology:'triangle-list',cullMode:'none'},
   depthStencil:{format:depth,depthWriteEnabled:true,depthCompare:'less',depthBias:1,depthBiasSlopeScale:1.04}})
 const fringe=device.createRenderPipeline({label:'actor/bangs and neckline',layout:caster,
   vertex:{module,entryPoint:lean?'fringePosition':'fringeVertex',buffers:casterInputs},primitive:{topology:'triangle-list',cullMode:'none'},
   depthStencil:{format:depth,depthWriteEnabled:true,depthCompare:'greater'}})
 const pipelines=[]
 function state(kind,opaque=false){
  const slot=opaque?kind+pixels.length:kind
  if(pipelines[slot])return pipelines[slot]
  const transparent=kind===Kind.gauze,edge=kind===OUTLINE
  const target={format:options.colorFormat||'rgba16float'}
  if(transparent)target.blend={
   color:{srcFactor:'src-alpha',dstFactor:'one-minus-src-alpha',operation:'add'},
   alpha:{srcFactor:'one',dstFactor:'one-minus-src-alpha',operation:'add'}}
  const pixel=(opaque?'opaque_':'')+pixels[kind]
  const label='actor/'+pixel+(transparent?' transparent':'')
  const vertex={module,entryPoint:edge?'ink':'forward',buffers:inputs}
  // Each material has one existing pipeline. Only forward can specialise
  // its layout statically. Ink, silhouettes and fringe span many kinds.
  if(skin21&&!edge)vertex.constants={surfaceKind:kind}
  const value=device.createRenderPipeline({label,layout:main,
    vertex,
    primitive:{topology:'triangle-list',frontFace:'ccw',cullMode:edge?'front':'none'},
    depthStencil:{format:depth,depthWriteEnabled:!transparent,depthCompare:'greater-equal'},
    fragment:{module,entryPoint:pixel,targets:motion?[target,{format:'rg16float'}]:[target]}})
  pipelines[slot]=value
  return value
 }
 return {camera,shadow,poses,shape,state,cast,fringe,pipelines,skin21,mode,prepass}
}
function counters(){
 return {frames:0,geometries:0,skeletons:0,meshes:0,bones:0,drawCalls:0,shadowCalls:0,triangles:0,shadowTriangles:0,
  uploadBytes:0,writes:0,textureBytes:0,memoryBytes:0,staticBytes:0,prepareMs:0,drawCpuMs:0,shadowCpuMs:0,unknown:0}
}
const binding=(binding,buffer)=>({binding,resource:{buffer}})
const clock=()=>performance.now()
export function createCharacterPass(device,options={}){
 if(!device?.createRenderPipeline)throw new TypeError('createCharacterPass needs a WebGPU device')
 const layout=compile(device,options)
 const book=counters(),atlas=images(device,book),cache=new Map(),skeletons=new Map()
 book.skin21=layout.skin21;book.skinOpaque=layout.skin21;book.skinNear=!!layout.prepass;book.skinMode=layout.mode
 const nearest=[]
 const wardrobe=new WeakMap()
 const library=options.library||createSurfaceLibrary(device,{seed:options.seed??1728601,size:256})
 const fibre=atlas.get(textileField())
 const fibreSampler=device.createSampler({addressModeU:'repeat',addressModeV:'repeat',minFilter:'linear',magFilter:'linear',mipmapFilter:'linear',maxAnisotropy:2})
 const headState=new WeakMap(),priorDraw=new WeakMap(),visibility=new WeakMap()
 const motion=options.motion===true,fast=options.fastSubmit!==false
 const emptyShapes=new WeakMap()
 const commandCache=actorPages(device,options,book)
 const keepAddresses=(options.stableRows&&fast)?stablePoseRows():null
 const commands={list:[],depth:false,near:false,index:0,camera:null,batch:null}
 const prime={list:nearest,depth:false,near:true,index:0,camera:null,batch:null}
 let reusable=false
 let acceptHistory=false
 const xform=new Matrix4(),inverse=new Matrix4(),axis=new Vector3(),light=new Vector3()
 const camera=new Float32Array(FRAME),draws=[],shadows=[],packets=[],lod=new Uint8Array(3)
 const byMaterial=Array.from({length:13},()=>[])
 const storage=GPUBufferUsage.STORAGE|GPUBufferUsage.COPY_DST
 const persistent=[]
 function make(label,words,usage){
   const b=device.createBuffer({label:'actor/'+label,size:words*4,usage})
   book.memoryBytes+=words*4;persistent.push(b)
   return b
 }
 const zero=make('empty',4,storage)
 const blankConfig=make('inactive probes',28,GPUBufferUsage.UNIFORM)
 const blankField=make('inactive field',worldProbeBytes/4,GPUBufferUsage.STORAGE)
 const noLamps=make('inactive lamps',20,GPUBufferUsage.STORAGE)
 const emptyTile=make('inactive grid',49,GPUBufferUsage.STORAGE)
 const hdr=make('frame',FRAME,GPUBufferUsage.UNIFORM|GPUBufferUsage.COPY_DST)
 const depthGroup=device.createBindGroup({label:'actor/depth camera',layout:layout.shadow,entries:[binding(0,hdr)]})
 const fallback=device.createTexture({label:'actor/unshadowed',size:[1,1,3],format:'depth32float',usage:GPUTextureUsage.TEXTURE_BINDING})
 const headDepth=device.createTexture({label:'actor/fringe',size:[fringeSize,fringeSize,1],format:'depth32float',
   usage:GPUTextureUsage.TEXTURE_BINDING|GPUTextureUsage.RENDER_ATTACHMENT})
 const fringeView=headDepth.createView()
 book.fringeBytes=4*fringeSize*fringeSize;book.memoryBytes+=book.fringeBytes
 let portraitSlot=null
 const defaultCompare=device.createSampler({compare:'less-equal',minFilter:'linear',magFilter:'linear'})
 let cameraGroup=null,oldDepth=null,oldFilter=null,oldConfig=null,oldField=null,oldLights=null,oldGrid=null,oldSun=null
 const slots=[null,null]
 let batch=null,jobData=null,jobIDs=null,joints=null,accessories=null,groupBuffers=[]
 const localPackets=[]
 let localHeader=null,localGroup=null
 // Borrow the exact visible wardrobe, morph jobs, dynamic cloth streams
 // and the existing outer-cascade index buffers for one or two projectors.
 // The sun frame and its three matrices must never be overwritten here.
 const localLead={
   rig:null,triangles:0,draws:0,
   matrices(data){
     if(!localHeader){
       localHeader=make('local silhouette frame',FRAME,GPUBufferUsage.UNIFORM|GPUBufferUsage.COPY_DST)
       localGroup=device.createBindGroup({label:'actor/local depth camera',layout:layout.shadow,entries:[binding(0,localHeader)]})
     }
     device.queue.writeBuffer(localHeader,32*4,data)
   },
   draw(pass,index){render(pass,true,index,localPackets,localGroup)}
 }
 let disposed=false
 function allocate(njobs,nbones,nrig){
   if(!jobData||jobData.length<njobs*JOB||joints.length<nbones*16||accessories.length<nrig*RIG){
     jobData=new Float32Array(Math.max(jobData?.length??0,nextCapacity(njobs)*JOB))
     jobIDs=new Uint32Array(jobData.buffer)
     joints=new Float32Array(Math.max(joints?.length??0,nextCapacity(Math.max(256,nbones))*16))
     accessories=new Float32Array(Math.max(accessories?.length??0,nextCapacity(nrig)*RIG))
   }
   const bank=motion?book.frames&1:0
   const inputs=[jobData,joints,accessories]
   let thisFrame=slots[bank]
   if(!thisFrame||inputs.some((src,i)=>src.byteLength>thisFrame.buffers[i].size)){
     if(thisFrame)for(const b of thisFrame.buffers){book.memoryBytes-=b.size;b.destroy()}
     const buffers=inputs.map((a,k)=>device.createBuffer({label:['actor/draws','actor/bones','actor/attachments'][k]+' #'+bank,size:a.byteLength,usage:storage}))
     for(const a of inputs)book.memoryBytes+=a.byteLength
     slots[bank]=thisFrame={buffers,bind:null}
     if(slots[1-bank])slots[1-bank].bind=null
   }
   if(!thisFrame.bind){
     const resources=motion?[...thisFrame.buffers,...(slots[1-bank]||thisFrame).buffers]:thisFrame.buffers
     thisFrame.bind=device.createBindGroup({layout:layout.poses,entries:resources.map((b,k)=>binding(k,b))})
   }
   groupBuffers=thisFrame.buffers
   batch=thisFrame.bind
 }
 function upload(buffer,data,n){
   if(n<1)return
   device.queue.writeBuffer(buffer,0,data.buffer,0,n*4)
   book.uploadBytes+=n*4;book.writes++
 }
 function projection(frame){
   camera.copyWithin(108,80,84)
   camera.set(frame.vp.elements)
   camera.set((frame.prevVP||frame.vp).elements,16)
   for(let i=0;i<3;i++)camera.set((frame.cascades?.[i]||identity).elements,32+i*16)
   const e=frame.eye||stub
   const sun=frame.sun||day.sun
   light.set(sun.x??sun[0],sun.y??sun[1],sun.z??sun[2]).normalize()
   fill(camera,80,e,frame.time??0);fill(camera,84,light,+frame.night||0)
   fill(camera,88,frame.key||day.key,+frame.evening||0)
   fill(camera,92,frame.sky||day.sky,frame.width??1280)
   fill(camera,96,frame.bounce||day.bounce,frame.height??720)
   const map=frame.shadowMap||fallback,compare=frame.shadowSampler||defaultCompare
   camera[100]=frame.shadowMap&&frame.cascades?.length===3&&options.shadows!==false&&frame.settings?.shadows!==false?1:0
   camera[101]=1/(map.width||2048);camera[102]=1/(map.height||2048)
   camera[103]=options.shadowStrength??1;camera[104]=options.outlineScale??1
   const projection=frame.cascades?.[0]?.elements
   const depthUnits=projection?Math.hypot(projection[2],projection[6],projection[10]):.002
   camera[105]=options.shadowBias??(.006*depthUnits)
   camera[106]=options.gain??1
   // Config is updated after collection. Shader-side dims.w is authoritative.
   const field=frame.probe
   const useProbe=!!(field?.buffer&&field?.uniform&&frame.settings?.gi!==false&&options.probes!==false)
   const probeBuffer=useProbe?field.buffer:blankField,config=useProbe?field.uniform:blankConfig
   camera[107]=+useProbe;book.probeBound=useProbe
   const lights=frame.localLight?.lights??noLamps,grid=frame.localLight?.grid??emptyTile
   const bank=frame.solarSky
   if(bank!==oldSun||map!==oldDepth||compare!==oldFilter||oldConfig!==config||oldField!==probeBuffer||oldLights!==lights||oldGrid!==grid){
    oldLights=lights;oldGrid=grid;oldSun=bank
    oldDepth=map;oldFilter=compare;oldConfig=config;oldField=probeBuffer
    cameraGroup=device.createBindGroup({label:'actor/irradiance',layout:layout.camera,entries:[binding(0,hdr),
      {binding:1,resource:map.createView({dimension:'2d-array',baseArrayLayer:0})},{binding:2,resource:compare},binding(3,config),binding(4,probeBuffer),{binding:5,resource:fibre.view},{binding:6,resource:fibreSampler},binding(7,lights),binding(8,grid),{binding:9,resource:fringeView},
      {binding:10,resource:bank?.sunView??fibre.view},binding(11,bank?.cloudMotion??blankConfig),
      ...library.views.map((resource,i)=>({binding:12+i,resource}))]})
   }
   if(!frameFringe(camera,frame,portraitSlot))portraitSlot=null
   upload(hdr,camera,FRAME)
 }
 function setupGeometry(mesh,kind,entry){
   const geometry=mesh.geometry
   let g=entry?.source
   if(!g||g.geometry!==geometry||g.retired)g=cache.get(geometry)
   if(!g){
    g=resident(device,geometry,kind,zero,book,motion,wardrobe)
    const release=()=>{
      if(cache.get(geometry)!==g)return
      geometry.removeEventListener('dispose',release);g.retired=true;g.dispose();cache.delete(geometry)
      commandCache?.clear()
    }
    g.release=release;geometry.addEventListener('dispose',release);cache.set(geometry,g)
   }
   if(entry)entry.source=g
   if(g.frame!==book.frames)g.update(book.frames)
   return g
 }
 function meshBinding(g,texture){
   if(!texture&&fast&&g.primaryBinding)return g.primaryBinding
   const plain=fast&&!texture&&g.shapes===zero
   if(plain){
     const shared=emptyShapes.get(g.presets)
     if(shared)return g.primaryBinding=shared
   }
   const resource=atlas.get(texture)
   let group=g.binding.get(resource)
   if(!group){
     group=device.createBindGroup({label:'actor/deformation + plate',layout:layout.shape,entries:[
      binding(0,g.presets),binding(1,g.shapes),{binding:2,resource:resource.view},{binding:3,resource:atlas.sample}]})
     g.binding.set(resource,group)
   }
   if(!texture&&fast)g.primaryBinding=group
   if(plain)emptyShapes.set(g.presets,group)
   return group
 }
 function maskFor(skeleton,frame,cast){
   const sets=frame.planes
   if(!sets?.length||options.cull===false)return cast?(frame.shadowCount===1?3:15):1
   let saved=visibility.get(skeleton)
   if(saved?.frame===book.frames)return saved.mask
   if(!saved){
     const hip=skeleton.bones.find(b=>b.name==='Hips'||b.name==='hip')||skeleton.bones[0]
     saved={hip,radius:hip.name==='hip'?1.33:1.69,mask:0,frame:-1};visibility.set(skeleton,saved)
   }
   const m=saved.hip.matrixWorld.elements,x=m[12],y=m[13],z=m[14]
   const scale=Math.sqrt(Math.max(m[0]**2+m[1]**2+m[2]**2,m[4]**2+m[5]**2+m[6]**2,m[8]**2+m[9]**2+m[10]**2))
   const radius=saved.radius*scale+.119
   let mask=0
   for(let i=0;i<(cast?1+(frame.shadowCount??3):1);i++){
     const planes=sets[i]
     let visible=true
     if(planes?.length===24)for(let p=0;p<24;p+=4){
       if(planes[p]*x+planes[p+1]*y+planes[p+2]*z+planes[p+3]<-radius){visible=false;break}
     }
     if(visible)mask|=1<<i
   }
   saved.mask=mask;saved.frame=book.frames
   return mask
 }
 function markRig(mesh){
   const skel=mesh.skeleton
   let slot=skeletons.get(skel)
   if(!slot){
     let h=headState.get(skel)
     if(!h){
       h={head:skel.bones.find(b=>b.name==='Head'),lead:skel.bones.some(b=>b.name==='HairMainG'),centre:new Vector3(),corrective:[0,0,0],offset:0,slot:0,blocks:false,swing:false}
       headState.set(skel,h)
     }
     h.offset=book.bones;h.slot=skeletons.size*RIG
     h.blocks=false;h.swing=false
     book.bones+=skel.bones.length;skeletons.set(skel,h);slot=h
   }
   return slot
 }
 function uploadSkeletons(eye,rangeSq){
   for(const [skel,s] of skeletons){
     if(rangeSq){
       const h=skel.bones[0].matrixWorld.elements
       s.close=(h[12]-eye.x)**2+(h[13]-eye.y)**2+(h[14]-eye.z)**2<=rangeSq
     }
     const pose=skel.bxPalettePose,street=skel.bxStreetPose
     s.local=street?.packable&&street.version&&street.sample===street.frame?street:null
     if(s.local){
        joints.set(street.writeLocal(),s.offset*16)
     }else{
        street?.complete()
        if(pose?.version&&pose.sample===pose.frame){
           if(skel.bxWritten!==pose.version){
              skel.bxWriteResident(skel.boneMatrices,0)
              skel.bxWritten=pose.version
           }
        }else skel.update()
        const count=skel.bones.length*16
        joints.set(skel.boneMatrices.length===count?skel.boneMatrices:skel.boneMatrices.subarray(0,count),s.offset*16)
     }
     if(s.head){
       s.centre.setFromMatrixPosition(s.head.matrixWorld)
       axis.copy(eye).sub(s.centre).transformDirection(inverse.copy(s.head.matrixWorld).invert())
       eyeCorrections(axis,s.corrective)
     }
   }
 }
 function fieldData(uniforms,slot){
   if(!uniforms)return
   const blocks=!slot.blocks&&uniforms.blocks?.value,swing=!slot.swing&&uniforms.swing?.value
   if(blocks&&!slot.blocks){
    slot.blocks=true
    for(let i=0,at=slot.slot;i<12;i++,at+=4){
      const v=blocks[i]
      if(v.isVector3){
        accessories[at]=v.x;accessories[at+1]=v.y;accessories[at+2]=v.z;accessories[at+3]=0
      }else fill(accessories,at,v)
    }
   }
   if(swing&&!slot.swing){
    slot.swing=true
    for(let i=0;i<24;i++)fill(accessories,slot.slot+48+i*4,swing[i],swing[i].w)
   }
 }

 // Three stores matrices in ordinary JS arrays. Convert to the float32
 // upload slab in place without three generic array copies per draw.
 function putMatrix(at,e){
    jobData[at]=e[0];jobData[at+1]=e[1];jobData[at+2]=e[2];jobData[at+3]=e[3]
    jobData[at+4]=e[4];jobData[at+5]=e[5];jobData[at+6]=e[6];jobData[at+7]=e[7]
    jobData[at+8]=e[8];jobData[at+9]=e[9];jobData[at+10]=e[10];jobData[at+11]=e[11]
    jobData[at+12]=e[12];jobData[at+13]=e[13];jobData[at+14]=e[14];jobData[at+15]=e[15]
 }
 let coveragePhase=0
 function writeJob(mesh,kind,slot,g,addr,visible,entry){
   const p=addr*JOB,mat=mesh.material,u=mat.uniforms
   if(!slot.local)xform.multiplyMatrices(mesh.matrixWorld,mesh.bindMatrixInverse)
   putMatrix(p,slot.local?slot.local.parent.elements:xform.elements);putMatrix(p+16,mesh.bindMatrix.elements)
   jobIDs[p+32]=slot.offset;jobIDs[p+33]=kind
   const segment=mesh.userData.bxActorMask
   jobIDs[p+34]=g.n;jobIDs[p+35]=segment?g.count|((segment|coveragePhase)<<8):g.count
   if(layout.skin21){
     // Bits 0..7 hold the morph count, 8..22 the dither segment/phase.
     // Check the two exact matrices on each draw. A previous motion slot
     // retains its own flags, even after a world or bind change.
     if(identity.equals(mesh.bindMatrix))jobIDs[p+35]|=0x40000000
     if(identity.equals(slot.local?slot.local.parent:xform))jobIDs[p+35]|=0x80000000
   }
   let mask=0
   const values=mesh.morphTargetInfluences
   for(let i=0;i<g.count;i++){
     const w=i>=3&&g.count===6&&slot.head?slot.corrective[i-3]:(values?.[i]??0)
     jobData[p+40+i]=w
     if(Math.abs(w)>.00001)mask|=1<<i
   }
   jobIDs[p+36]=mask;jobIDs[p+37]=g.normals?g.n*g.count:0
   jobIDs[p+38]=slot.slot/4;jobIDs[p+39]=0
   if(motion&&visible){
     let last=entry||priorDraw.get(mesh)
     if(last&&acceptHistory&&last.frame===book.frames-1&&last.geometry===g&&last.skeleton===mesh.skeleton&&last.material===mat){
       jobIDs[p+39]=last.addr+1;book.historyDraws++
     }
     if(!last){last={};priorDraw.set(mesh,last)}
     last.frame=book.frames;last.geometry=g;last.skeleton=mesh.skeleton;last.addr=addr;last.material=mat
   }
   fill(jobData,p+48,slot.centre,u?.size?.value??.72)
   jobData[p+52]=u?.fringeOpacity?.value??1;jobData[p+53]=u?.plane?.value??0
   const headWorld=slot.head?.matrixWorld?.elements
   jobData[p+54]=headWorld?.[8]??0;jobData[p+55]=headWorld?.[10]??1
   if(slot.local)jobData.set(identityF32,p+56)
   else putMatrix(p+56,mesh.bindMatrixInverse.elements)
   fieldData(u,slot)
 }
 // SceneStreams calls supports() immediately before prepare(). Resolve
 // classification once per collection. Direct studio batches can skip the
 // discovery step, and a changed material or mesh still reclassifies.
 function supports(mesh){
   let e=fast?priorDraw.get(mesh):null
   if(e&&mesh.afFixedLayout&&e.shape===mesh.geometry&&e.paint===mesh.material&&e.name===mesh.name&&
     e.transparent===mesh.material.transparent&&e.decal===mesh.material.uniforms?.decal&&mesh.skeleton&&mesh.isSkinnedMesh){
     e.stamp=book.frames+1
     return true
   }
   const kind=classify(mesh)
   if(kind<0)return false
   if(fast){
     if(!e){
        e={row:-1,stamp:0,type:kind,name:'',geometry:null,material:null,addr:0,frame:-1,skeleton:null,
           shape:null,paint:null,transparent:false,decal:null,source:null}
        priorDraw.set(mesh,e)
     }
     e.stamp=book.frames+1;e.type=kind;e.name=mesh.name;e.shape=mesh.geometry;e.paint=mesh.material
     e.transparent=mesh.material.transparent;e.decal=mesh.material.uniforms?.decal
   }
   return true
 }
 const opts=options
 function prepare(meshes,frame){
   if(disposed)throw Error('Character pass disposed')
   const t=clock()
   coveragePhase=(frame.jitter?.lengthSq?.()||0)>1e-7?(frame.frameIndex&7)<<12:0
   acceptHistory=motion&&frame.history!==false&&frame.history!==0&&!!frame.prevVP
   portraitSlot=null;book.fringeCalls=0;book.fringeTriangles=0
   book.historyDraws=0;book.probeBound=false;book.opaqueDraws=0
   nearest.length=0;book.nearDraws=book.nearTriangles=0
   book.bundleRecorded=book.bundleReused=book.bundleDraws=0
   reusable=!!commandCache&&frame.settings?.bundles!==false&&frame.settings?.actorBundles!==false
   if(!reusable)commandCache?.clear()
   book.frames++;book.bones=0;book.drawCalls=0;book.shadowCalls=0
   book.shadowTriangles=0;book.triangles=0;book.unknown=0;book.drawCpuMs=0;book.shadowCpuMs=0
   book.uploadBytes=0;book.writes=0;book.staticBytes=0
   skeletons.clear();draws.length=0;shadows.length=0
   for(const row of byMaterial)row.length=0
   book.sourceMeshes=meshes.length;book.culled=0;book.shadowOnly=0;book.shadowCulled=0;book.classReuse=0
   const cast=frame.settings?.shadows!==false&&options.shadows!==false
   for(let i=0;i<3;i++)lod[i]=(options.shadowLOD!==false&&cast&&i<(frame.shadowCount??3))?casterLevel(frame.cascades?.[i],frame.shadowMap?.width):0
   // Consecutive garments, ink and a fading tier share the same animated
   // skeleton. Resolve visibility and the upload slot once per such run.
   let lastRig=null,slot=null,mask=0,used=0
   for(const m of meshes){
     if(!m.visible||m.material?.visible===false)continue
     let entry=fast?priorDraw.get(m):null
     let kind
     if(fast&&m.afFixedLayout&&!entry){
       if(!supports(m)){book.unknown++;continue}
       entry=priorDraw.get(m)
       entry.stamp=book.frames
     }
     if(entry&&(entry.stamp===book.frames||m.afFixedLayout)&&entry.shape===m.geometry&&entry.paint===m.material&&entry.name===m.name&&
        entry.transparent===m.material.transparent&&entry.decal===m.material.uniforms?.decal&&m.skeleton&&m.isSkinnedMesh){
       kind=entry.type;book.classReuse++
     }else kind=classify(m)
     if(kind<0){book.unknown++;continue}
     if(lastRig!==m.skeleton){
       lastRig=m.skeleton;mask=maskFor(lastRig,frame,cast);slot=null
     }
     const edge=isInk(m)
     const caster=cast&&!m.userData.bxNoShadow&&!edge&&kind!==Kind.led&&kind!==Kind.gauze&&(m.castShadow||(kind===Kind.crowd&&opts.crowdShadows!==false))
     if(!(mask&1)){
       if(!(mask&14)||!caster){book.culled++;continue}
       book.shadowOnly++
     }
     slot??=markRig(m)
     const g=setupGeometry(m,kind,entry)
     const id=edge?OUTLINE:kind
     const first=m.geometry.drawRange.start||0
     const count=Math.min(m.geometry.drawRange.count,g.indices-first)
     if(count<=0)continue
     const uniforms=m.material.uniforms
     const texture=edge?null:kind===Kind.face?uniforms?.decal?.value:kind===Kind.festival?uniforms?.embroidery?.value:kind===Kind.echo?uniforms?.printPlate?.value:null
     let packet=packets[used++]
     if(!packet){
       packet={m,kind,slot,g,first,count,id,mask,state:null,group:null,addr:0,
         entry:null,drawIndex:null,drawCount:0}
       packets.push(packet)
     }else{
       packet.m=m;packet.kind=kind;packet.slot=slot;packet.g=g;packet.first=first
       packet.count=count;packet.id=id;packet.mask=mask
     }
     packet.entry=entry
     const opaque=layout.skin21&&(mask&1)&&canOwnPixels[id]&&!m.userData.bxActorMask
     packet.state=(mask&1)?layout.state(id,opaque):null
     if(opaque)book.opaqueDraws++
     packet.group=meshBinding(g,texture)
     if((mask&1)&&id===Kind.face&&m.userData.residentTier==null&&slot.head&&options.fringe===true&&cast)portraitSlot=slot
     byMaterial[id===Kind.gauze?12:id].push(packet)
     if(caster&&(mask&14)){
       shadows.push(packet)
       if(first===0&&count===g.indices)for(let i=0;i<3;i++){
         if((mask&(2<<i))&&lod[i]&&!g.shadows[lod[i]])g.caster(lod[i])
       }
     }
   }
   packets.length=used
   // A map, photo pane or transition can drop every actor in one frame.
   // No render() then follows to overwrite the scratch list or retire its
   // command pages. Release references to the old scene immediately.
   if(!used){
     commands.list.length=0;commands.camera=commands.batch=null;commandCache?.clear()
   }
   if(book.frames%90===0)for(const g of cache.values())if(!g.reserves&&book.frames-g.frame>(options.keepFrames??270))g.release()
   // Stable forward order, with the original unsorted shadow order.
   for(const row of byMaterial)for(let j=0;j<row.length;j++)draws.push(row[j])
   book.meshes=draws.length;book.geometries=cache.size;book.skeletons=skeletons.size
   if(draws.length){
    allocate(draws.length,book.bones,skeletons.size)
    // The extra draw only pays off at a large projected size. Resolution
    // and FOV change the break-even point, never the shading or topology.
    const rangeSq=layout.prepass?depthRangeSquared(frame,options.actorDepthPixels,options.actorHeight):0
    uploadSkeletons(frame.eye,rangeSq);projection(frame)
    // Opaque first for early depth, then expanded backfaces, transparent silk last.
    let addr=0
    if(keepAddresses)keepAddresses(draws)
    for(const packet of draws){
      if(!keepAddresses)packet.addr=addr++
      writeJob(packet.m,packet.kind,packet.slot,packet.g,packet.addr,packet.mask&1,packet.entry)
      if(rangeSq&&packet.slot.close&&(packet.mask&1)&&canOwnPixels[packet.id]&&!packet.m.userData.bxActorMask){
        nearest.push(packet);book.nearTriangles+=packet.count/3
      }
    }
    upload(groupBuffers[0],jobData,draws.length*JOB)
    upload(groupBuffers[1],joints,book.bones*16)
    upload(groupBuffers[2],accessories,skeletons.size*RIG)
   }
   const local=frame.localLight?.local
   localPackets.length=0;localLead.rig=null;localLead.triangles=0
   if(local?.attachCharacter){
     if(cast&&frame.settings.localShadows!==false&&frame.quality!=='low'){
       for(const p of shadows){
         if(!p.slot.lead||p.m.userData.residentTier!=null)continue
         const rig=p.m.skeleton
         if(localLead.rig&&localLead.rig!==rig)continue
         localLead.rig=rig
         localPackets.push(p)
         const proxy=p.first===0&&p.count===p.g.indices?p.g.shadows[2]:null
         localLead.triangles+=(proxy?.count??p.count)/3
       }
     }
     localLead.draws=localPackets.length
     local.attachCharacter(localLead.draws?localLead:null)
   }
   book.prepareMs=clock()-t
 }
 function issue(pass,commands,lo,hi){
    const {list,depth:shadow,near,index,camera,batch}=commands
    pass.setBindGroup(0,camera);pass.setBindGroup(1,batch)
    let state=null,geometry=null,group=null,currentIndex=null
    for(let i=lo;i<hi;i++){
      const p=list[i]
      const g=p.g,next=shadow?layout.cast:near?layout.prepass:p.state
      if(next!==state){state=next;pass.setPipeline(state)}
      if(group!==p.group){group=p.group;pass.setBindGroup(2,group)}
      if(g!==geometry){
        geometry=g
        pass.setVertexBuffer(0,g.pos)
        if(near||fast&&shadow)pass.setVertexBuffer(1,g.skin)
        else {
          pass.setVertexBuffer(1,g.norm);pass.setVertexBuffer(2,g.skin)
          if(motion){pass.setVertexBuffer(3,g.oldPos);pass.setVertexBuffer(4,g.oldNorm)}
        }
      }
      const ib=p.drawIndex,count=p.drawCount
      if(ib&&currentIndex!==ib){pass.setIndexBuffer(ib,g.indexType);currentIndex=ib}
      const first=(p.addr<<2)|index
      if(g.ib)pass.drawIndexed(count,1,p.first,0,first)
      else pass.draw(count,1,p.first,first)
    }
 }
 function render(pass,shadow,index,list=shadow?shadows:draws,projector=null){
    if(disposed||!list.length)return
    const t=clock(),maskBit=projector?14:shadow?2<<index:1
    let tri=0,calls=0
    const active=commands.list
    for(let i=0;i<list.length;i++){
      const p=list[i]
      if(!(p.mask&maskBit)){if(shadow)book.shadowCulled++;continue}
      const g=p.g,proxy=shadow&&p.first===0&&p.count===g.indices?g.shadows[projector?2:lod[index]]:null
      p.drawIndex=proxy?.ib||g.ib;p.drawCount=proxy?.count||p.count
      active[calls++]=p;tri+=p.drawCount/3
    }
    active.length=calls
    commands.camera=projector??(shadow?depthGroup:cameraGroup)
    commands.batch=batch;commands.depth=shadow;commands.index=index
    if(reusable&&!projector&&list===(shadow?shadows:draws))commandCache.submit(pass,commands,issue)
    else issue(pass,commands,0,calls)
    if(projector)return
    if(shadow){book.shadowCalls+=calls;book.shadowTriangles+=tri;book.shadowCpuMs+=clock()-t}
    else {book.drawCalls+=calls;book.triangles+=tri;book.drawCpuMs+=clock()-t}
 }
 function fringe(encoder){
    if(!portraitSlot||disposed)return
    const pass=encoder.beginRenderPass({label:'人物 · 屏幕空间投影',colorAttachments:[],
       depthStencilAttachment:{view:fringeView,depthLoadOp:'clear',depthClearValue:0,depthStoreOp:'store'}})
    pass.setPipeline(layout.fringe);pass.setBindGroup(0,depthGroup);pass.setBindGroup(1,batch)
    for(const p of draws){
      const g=p.g
      if(p.slot!==portraitSlot||p.id===OUTLINE||!g.fringe||!(p.mask&1))continue
      pass.setBindGroup(2,p.group)
      pass.setVertexBuffer(0,g.pos)
      if(fast)pass.setVertexBuffer(1,g.skin)
      else {
        pass.setVertexBuffer(1,g.norm);pass.setVertexBuffer(2,g.skin)
        if(motion){pass.setVertexBuffer(3,g.oldPos);pass.setVertexBuffer(4,g.oldNorm)}
      }
      pass.setIndexBuffer(g.fringe.ib,'uint32')
      pass.drawIndexed(g.fringe.count,1,0,0,p.addr<<2)
      book.fringeCalls++;book.fringeTriangles+=g.fringe.count/3
    }
    pass.end()
 }
 // Studio panels share one orthographic lens. Partition already uploaded
 // packets by skeleton so each pane owns its scissor and keeps the original
 // colour / ink / gauze order. City draws pay no per-mesh tile lookup.
 function panels(pass,cells){
    const byRig=new Map()
    for(const cell of cells){
       cell.packets=[]
       for(const rig of cell.rigs)byRig.set(rig,cell.packets)
    }
    for(const p of draws)byRig.get(p.m.skeleton)?.push(p)
    for(const cell of cells){
       if(!cell.packets.length)continue
       const {x,y,w,h}=cell
       pass.setViewport(x,y,w,h,0,1)
       pass.setScissorRect(x,y,w,h)
       render(pass,false,0,cell.packets)
    }
 }
 function draw(pass){
   if(nearest.length&&!disposed){
     // Draw the exact visible index ranges, never a cascade proxy. The
     // original forward draws keep their order and greater-equal depth test.
     const t=clock()
     prime.camera=depthGroup;prime.batch=batch
     for(const p of nearest){
       p.drawIndex=p.g.ib;p.drawCount=p.count
     }
     if(reusable)commandCache.submit(pass,prime,issue)
     else issue(pass,prime,0,nearest.length)
     book.nearDraws+=nearest.length;book.drawCpuMs+=clock()-t
   }
   render(pass,false,0)
 }
 const shadow=(pass,index)=>{if(index>=0&&index<=2)render(pass,true,index|0)}
 function dispose(){
   if(disposed)return
   nearest.length=0;prime.camera=prime.batch=null
   localPackets.length=0;localLead.rig=null;localGroup=localHeader=null
   commandCache?.clear();commands.list.length=0;commands.camera=commands.batch=null
   disposed=true;draws.length=0;shadows.length=0;packets.length=0;skeletons.clear()
   for(const row of byMaterial)row.length=0
   for(const g of cache.values())g.release()
   atlas.dispose()
   if(!options.library)library.dispose()
   for(const b of persistent)b.destroy()
   for(const slot of slots)if(slot)for(const buf of slot.buffers)buf.destroy()
   slots.fill(null)
   headDepth.destroy();fallback.destroy();book.memoryBytes=0;book.geometries=0
   cameraGroup=batch=oldSun=oldLights=oldGrid=oldDepth=oldFilter=oldConfig=oldField=jobData=jobIDs=joints=accessories=null
 }
 const stats=()=>({...book,motion,pipelines:layout.pipelines.filter(Boolean).length+2+(layout.prepass?1:0)})
 // Pin only the detached reserve. No live pose or temporal history
 // is produced until the first normal draw at the physical spawn point.
 function prepareCast(root){
    const reserve=new Set()
    root.traverse(m=>{
      if(!m.isSkinnedMesh||!m.geometry?.attributes?.position?.count)return
      const kind=classify(m)
      if(kind<0)return
      const g=setupGeometry(m,kind),edge=isInk(m),u=m.material?.uniforms
      layout.state(edge?OUTLINE:kind)
      if(layout.skin21&&!edge&&canOwnPixels[kind])layout.state(kind,true)
      meshBinding(g,edge?null:kind===Kind.face?u?.decal?.value:kind===Kind.festival?u?.embroidery?.value:kind===Kind.echo?u?.printPlate?.value:null)
      if(!reserve.has(g)){reserve.add(g);g.reserves=(g.reserves||0)+1}
      if(!edge&&kind!==Kind.led&&kind!==Kind.gauze&&(m.castShadow||kind===Kind.crowd)){
        for(const level of lod)if(level&&!g.shadows[level])g.caster(level)
      }
    })
    return ()=>{for(const g of reserve){g.reserves--}reserve.clear()}
 }
 return {supports,prepare,draw,panels,fringe,shadow,dispose,stats,library,deferCrowd:true,deferClassification:fast,prepareCast}
}
