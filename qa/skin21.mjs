// Node-only regression for the post-skin depth and coverage passes.
// --live adds the five actual outfits. No sites, browser or GPU required.
import assert from 'node:assert/strict'
import {setPriority,constants} from 'node:os'
import {BufferGeometry,Float32BufferAttribute,Uint16BufferAttribute,Matrix4,Vector3,
  Bone,Skeleton,SkinnedMesh,MeshBasicMaterial} from 'three'
import {createCharacterPass} from '../game/actors/research/index.js'
import {skinMode,coveredSurfaces} from '../game/actors/research/coverage.js'
import {shaderCode} from '../game/actors/research/program.js'
setPriority(0,constants.priority.PRIORITY_BELOW_NORMAL)
const noop=()=>{}
Object.assign(globalThis,{
 GPUShaderStage:{VERTEX:1,FRAGMENT:2},
 GPUTextureUsage:{TEXTURE_BINDING:4,COPY_DST:2,RENDER_ATTACHMENT:16},
 GPUBufferUsage:{STORAGE:128,INDEX:16,VERTEX:32,UNIFORM:64,COPY_DST:8}
})
assert.equal(skinMode({},''),3)
assert.equal(skinMode({fastSubmit:false},''),2)
for(const mode of [0,2,3])assert.equal(skinMode({},'?skin21='+mode),mode)
function body(code,name){
 const i=code.indexOf('fn '+name+'(')
 assert(i>=0,name)
 const p=code.indexOf('{',i)
 let n=1,k=p+1
 while(n&&k<code.length){
   if(code[k]==='{')n++
   if(code[k]==='}')n--
   k++
 }
 assert.equal(n,0,name)
 return code.slice(p+1,k-1).replaceAll(/\s+/g,'')
}
for(const motion of [false,true]){
 const old=shaderCode(motion,0),tag=motion?'colour_':''
 for(const mode of [2,3]){
   const next=shaderCode(motion,mode)
   assert.equal(next.includes('opaqueDepth'),mode===3)
   if(mode===3){
     assert.equal(next.match(/@invariant/g)?.length,2)
     assert(body(next,'opaqueDepth').includes('f.vp*vec4f(pose.world,1.)'))
     assert(body(next,'forward').includes('f.vp*vec4f(o.world,1.)'))
   }
   for(const name of [...coveredSurfaces,'inkPixel','echoPixel','trimPixel','ledPixel','lunePixel','festivalPixel','tidePixel']){
     const key=tag+name
     if(!coveredSurfaces.includes(name)){assert.equal(body(old,key),body(next,key));continue}
     const surface=body(next,'surface_'+name),call='returnsurface_'+name+'(i);'
     assert(!surface.includes('discard'))
     assert.equal(body(next,tag+'opaque_'+name),call)
     assert.equal(body(next,key).replace(call,surface),body(old,key))
   }
 }
}

// Capture the actual commands, including immutable bundles recorded in a
// previous frame. Do not infer draw equivalence from triangle counts alone.
function capture(){
 let pipeline,shape,position,index
 const list=[]
 const draw=(...args)=>list.push({pipeline,shape,position,index,args:args.join('/')})
 return {list,setPipeline(p){pipeline=p},setBindGroup(n,g){if(n===2)shape=g},
  setVertexBuffer(n,v){if(n===0)position=v},setIndexBuffer(i){index=i},draw,drawIndexed:draw,
  finish(){return list.slice()},executeBundles(items){for(const b of items)list.push(...b)},end:noop}
}
const resource=desc=>({...desc,unmap:noop,createView:()=>({}),destroy:noop,getMappedRange:()=>new ArrayBuffer(desc.size)})
const device={
 createTexture:resource,createBuffer:resource,createBindGroup:x=>x,createBindGroupLayout:noop,
 createPipelineLayout:noop,createShaderModule:x=>x,createSampler:()=>({}),
 createRenderPipeline:desc=>({...desc,getBindGroupLayout:noop}),
 createCommandEncoder:()=>({beginRenderPass:capture,finish:noop}),
 createRenderBundleEncoder:capture,queue:{writeBuffer:noop,writeTexture:noop,copyExternalImageToTexture:noop,submit:noop}
}
const frame={vp:new Matrix4(),prevVP:new Matrix4(),history:true,quality:'high',
 proj:new Matrix4().makeScale(1,1.7,1),height:1440,width:2560,eye:new Vector3(0,1,-3),
 settings:{shadows:false}}
const fixture=mode=>createCharacterPass(device,{skin21:mode,motion:true,fringe:true,library:{views:[{},{}]}})
function check(pass,meshes,near,mask){
 frame.eye.z=near?-3:-30
 for(const m of meshes)m.userData.bxActorMask=mask
 pass.prepare(meshes,frame)
 const out=capture()
 pass.draw(out)
 const stats=pass.stats(),front=out.list.filter(c=>c.pipeline.vertex.entryPoint==='opaqueDepth')
 assert.equal(front.length,stats.nearDraws)
 assert.equal(front.length>0,near&&!mask&&stats.skinMode===3)
 assert.equal(out.list.length,stats.drawCalls+front.length)
 for(const c of front){
   assert(c.pipeline.fragment.targets.every(t=>t.writeMask===0))
   assert(out.list.some(a=>a.pipeline.fragment.entryPoint.startsWith('opaque_')&&a.index===c.index&&
     a.position===c.position&&a.shape===c.shape&&a.args===c.args))
 }
 assert.equal(stats.opaqueDraws>0,!mask&&stats.skinMode!==0)
 assert.equal(out.list.filter(a=>a.pipeline.fragment.entryPoint.startsWith('opaque_')).length,stats.opaqueDraws)
 return stats
}
function cached(){
 const g=new BufferGeometry(),bone=new Bone(),skel=new Skeleton([bone]),m=new MeshBasicMaterial()
 g.setIndex([0,1,2,1,2,0]);g.setDrawRange(3,3)
 g.setAttribute('position',new Float32BufferAttribute([0,1,0,-1,0,0,1,0,0],3))
 for(const [name,n] of [['normal',3],['color',3],['weave',4],['skinWeight',4]]){
   g.setAttribute(name,new Float32BufferAttribute(new Float32Array(3*n).fill(1),n))
 }
 g.setAttribute('skinIndex',new Uint16BufferAttribute(new Uint16Array(12),4))
 const meshes=Array.from({length:36},()=>{
   const o=new SkinnedMesh(g,m);o.bind(skel,new Matrix4());return o
 })
 for(const mode of [0,2,3]){
   const pass=fixture(mode)
   try{
     let stats
     for(let i=0;i<10;i++)stats=check(pass,meshes,true,0)
     assert(stats.pageReusedTotal>0)
     assert.equal(stats.nearReusedTotal>0,mode===3)
     assert.equal(stats.historyDraws,meshes.length)
     for(const mask of [0,37,0])for(const near of [false,true])check(pass,meshes,near,mask)
     console.log(JSON.stringify({mode,total:stats.pageDrawsTotal,reused:stats.pageReusedTotal,nearReused:stats.nearReusedTotal}))
   }finally{pass.dispose()}
 }
 g.dispose();m.dispose();skel.dispose()
}
cached()
if(process.argv.includes('--live')){
 const {createPerson}=await import('../game/actors/index.js')
 const hero=createPerson(),pass=fixture(3)
 try{
   for(const outfit of ['relay','tide','lune','festival','echo']){
     hero.setOutfit(outfit);hero.update(1/60,{mode:'run',forward:4.15});hero.root.updateMatrixWorld(true)
     const meshes=[]
     hero.root.traverseVisible(m=>{if(pass.supports(m))meshes.push(m)})
     for(const mask of [0,35])for(const near of [true,false]){
       const s=check(pass,meshes,near,mask)
       if(near&&!mask)console.log(JSON.stringify({outfit,near:s.nearDraws,prime:s.nearTriangles,colour:s.triangles}))
     }
   }
 }finally{pass.dispose();hero.dispose()}
}
console.log('Actor coverage, shading and draw contract OK')
