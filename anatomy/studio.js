import {Matrix4,PerspectiveCamera,OrthographicCamera,Vector3,WebGPUCoordinateSystem} from 'three'
import {createCharacterPass} from '../game/actors/research/index.js'
import {room} from './room.js'
const V=(...a)=>new Vector3(...a)
export function createStudio(engine,canvas,hero){
 const {device:d,context,format}=engine
 const camera=new PerspectiveCamera(28,1,.024,60)
 const light=new OrthographicCamera(-1.785,1.785,1.785,-1.785,.1,14)
 light.coordinateSystem=camera.coordinateSystem=WebGPUCoordinateSystem
 const sun=V(-.723,1.31,.73).normalize()
 const size=1536
 const make=(format,w,h,l=1)=>d.createTexture({format,size:[w,h,l],usage:GPUTextureUsage.RENDER_ATTACHMENT|GPUTextureUsage.TEXTURE_BINDING})
 const sunMap=make('depth32float',size,size,3)
 const shade=sunMap.createView({dimension:'2d',baseArrayLayer:0,arrayLayerCount:1})
 const map=d.createSampler({compare:'less-equal',minFilter:'linear',magFilter:'linear'})
 const stack=createCharacterPass(d,{colorFormat:'rgba16float',shadows:true,shadowStrength:.72,cull:false,shadowLOD:false})
 const planes=[],parts=[]
 hero.root.traverseVisible(m=>{if(m.isSkinnedMesh){m.castShadow=true;parts.push(m)}})
 const m=d.createShaderModule({label:'白汐 · 动作室',code:room})
 const uniforms=d.createBuffer({size:256,usage:GPUBufferUsage.UNIFORM|GPUBufferUsage.COPY_DST})
 const layout=d.createBindGroupLayout({entries:[
  {binding:0,visibility:GPUShaderStage.FRAGMENT,buffer:{type:'uniform'}},
  {binding:1,visibility:GPUShaderStage.FRAGMENT,texture:{}},
  {binding:2,visibility:GPUShaderStage.FRAGMENT,texture:{sampleType:'depth'}},
  {binding:3,visibility:GPUShaderStage.FRAGMENT,texture:{sampleType:'depth'}},
  {binding:4,visibility:GPUShaderStage.FRAGMENT,sampler:{type:'comparison'}}
 ]})
 const pipeline=d.createRenderPipeline({label:'画面 · 影棚',layout:d.createPipelineLayout({bindGroupLayouts:[layout]}),
  vertex:{module:m,entryPoint:'screen'},fragment:{module:m,entryPoint:'colour',targets:[{format}]},primitive:{topology:'triangle-list'}})
 const vp=new Matrix4(),sunVP=new Matrix4(),cf=new Float32Array(64)
 let depth,color,batch,w=0,h=0,hasCamera=false
 function resize(){
   const width=canvas.clientWidth,height=canvas.clientHeight
   const ratio=Math.min(1.65,Math.max(1.13,window.devicePixelRatio||1),Math.sqrt(3080000/Math.max(1,width*height)))
   const a=Math.max(2,Math.round(width*ratio)),b=Math.max(2,Math.round(height*ratio))
   if(w===a&&h===b)return
   canvas.width=w=a;canvas.height=h=b
   depth?.destroy();color?.destroy()
   color=make('rgba16float',w,h);depth=make('depth32float',w,h)
   batch=d.createBindGroup({layout,entries:[
     {binding:0,resource:{buffer:uniforms}},{binding:1,resource:color.createView()},{binding:2,resource:depth.createView()},
     {binding:3,resource:shade},{binding:4,resource:map}]})
 }
 const depthInfo=(view,depthClearValue)=>({view,depthLoadOp:'clear',depthStoreOp:'store',depthClearValue})
 function project(position){
    const t=position.clone().applyMatrix4(vp)
    return [(1+t.x)*canvas.clientWidth*.5,(1-t.y)*canvas.clientHeight*.5,t.z]
 }
 function draw(scene,time,lens){
    resize()
    const {target,azimuth:a,tilt:t,radius:r}=lens
    camera.aspect=w/h
    camera.fov=lens.fov||28.5
    camera.position.copy(target).add(V(Math.sin(a)*Math.cos(t),Math.sin(t),Math.cos(a)*Math.cos(t)).multiplyScalar(r))
    camera.lookAt(target);camera.updateProjectionMatrix();camera.updateMatrixWorld()
    vp.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse)
    const e=vp.elements
    for(let j=2;j<16;j+=4)e[j]=e[j+1]-e[j]
    const b=scene.body.rig.byName
    const center=b.pelvis.pos.clone().setY(.928)
    light.position.copy(center).addScaledVector(sun,4)
    light.lookAt(center);light.updateProjectionMatrix();light.updateMatrixWorld()
    sunVP.multiplyMatrices(light.projectionMatrix,light.matrixWorldInverse)
    const frame={width:w,height:h,vp,eye:camera.position,time,sun,planes,shadowSampler:map,shadowMap:sunMap,
      key:[3.42,3.18,2.95],sky:[.643,.823,1.107],bounce:[.327,.294,.305],cascades:[sunVP,sunVP,sunVP]}
    if(!lens.hide)stack.prepare(parts,frame)
    cf.set(vp.clone().invert().elements);cf.set(sunVP.elements,16)
    camera.position.toArray(cf,32);cf[35]=time
    cf.set([w,h,0,lens.grid===false?0:1],36)
    for(const [i,o] of [b.footR,b.footL,b.shinR,b.shinL].entries())o.pos.toArray(cf,40+i*4)
    center.toArray(cf,56)
    cf[59]=lens.hide?0:1
    d.queue.writeBuffer(uniforms,0,cf)
    const cmd=d.createCommandEncoder({label:'动作室 · 实时骨骼'})
    const sunPass=cmd.beginRenderPass({colorAttachments:[],depthStencilAttachment:depthInfo(shade,1)})
    if(!lens.hide)stack.shadow(sunPass,0)
    sunPass.end()
    if(!lens.hide)stack.fringe(cmd)
    const main=cmd.beginRenderPass({colorAttachments:[{view:color.createView(),loadOp:'clear',storeOp:'store',clearValue:[0,0,0,0]}],
       depthStencilAttachment:depthInfo(depth.createView(),0)})
    if(!lens.hide)stack.draw(main)
    main.end()
    const finish=cmd.beginRenderPass({colorAttachments:[{view:context.getCurrentTexture().createView(),loadOp:'clear',storeOp:'store',clearValue:[0,0,0,1]}]})
    finish.setPipeline(pipeline);finish.setBindGroup(0,batch);finish.draw(3);finish.end()
    d.queue.submit([cmd.finish()])
    hasCamera=true
 }
 function dispose(){stack.dispose();uniforms.destroy();depth?.destroy();color?.destroy();sunMap.destroy()}
 return {draw,project,camera,stats:stack.stats,dispose}
}