// Static CPU tests. No document, graphics adapter or render backend.
import test from 'node:test'
import assert from 'node:assert/strict'
import {Matrix4,Vector3,Vector4,Ray} from 'three'
import {maxLights,staticWorld,lighting as generic} from '@arcforge2/lighting'
import {ResourceTracker} from '@arcforge2/gpu'
import {createVehicle} from '../assets/fleet/index.js'
import {buildRig} from '../game/actors/cast/rig.js'
import {catalogue} from '../game/actors/cast/core.js'
import {layout} from '../game/actors/qinglan/data/azure.skin.js'
import {createCharacterPass} from '../game/actors/research/index.js'
import {createPerson} from '../game/actors/index.js'
import {DirectLight,lighting} from '../game/renderer/native/lighting.js'
import {LocalShadowAtlas,localCasterWGSL} from '../game/renderer/native/local-shadow.js'
import {capsuleShape} from '../game/renderer/native/local-shadow-casters.js'

const noop=()=>{}
function fixture(quality='high'){
 const tracker=new ResourceTracker(),draws=[],passes=[]
 const resource=opts=>({...opts,getMappedRange:()=>new ArrayBuffer(opts.size),unmap:noop,createView:()=>({}),destroy:noop})
 const device={
   createBuffer:resource,createTexture:resource,createShaderModule:v=>v,
   createBindGroup:v=>v,createRenderPipeline:()=>({getBindGroupLayout:noop}),
   createPipelineLayout:noop,createBindGroupLayout:noop,createSampler:()=>({}),
   createCommandEncoder:()=>({beginRenderPass:()=>({setPipeline:noop,setBindGroup:noop,draw:noop,end:noop}),finish:noop}),
   queue:{submit:noop,writeTexture:noop,copyExternalImageToTexture:noop,writeBuffer(b,offset,data,at=0,n=data.length){
     if(data instanceof ArrayBuffer){assert.ok(offset+n<=b.size);return}
     assert.equal(n*data.BYTES_PER_ELEMENT%4,0)
     assert.ok(offset+n*data.BYTES_PER_ELEMENT<=b.size)
     b.contents=data.slice(at,at+n)
     if(b.label==='actor/local silhouette frame'){
       assert.equal(offset,128)
       device.projections=b.contents
     }
   }}
 }
 const encoder={beginRenderPass(desc){
   passes.push(desc)
   return {setPipeline:noop,setBindGroup:noop,setVertexBuffer:noop,setIndexBuffer:noop,end:noop,
     setViewport(x,y,w,h){assert.ok(x>=0&&y>=0&&x+w<=local.grid*local.size&&y+h<=local.grid*local.size)},
     setScissorRect:noop,drawIndexed(...args){draws.push(args)}}
 }}
 const local=new LocalShadowAtlas(device,quality,tracker)
 const data=new Float32Array(4+16*maxLights)
 const direct={d:device,local,data,n:new Uint32Array(data.buffer,0,4),lights:{size:data.byteLength}}
 const frame={settings:{shadows:true},night:true,eye:new Vector3(450,2,-41),axis:new Vector3(0,0,-1),
   history:false,frustum:{intersectsSphere:()=>true},dt:1/60}
 function update(anchors,living=[],pairs=[]){
   draws.length=passes.length=0
   DirectLight.prototype.update.call(direct,frame,{anchors},pairs,living)
   local.encode(encoder)
   const s=direct.summary.localShadows
   assert.equal(draws.length,s.draws)
   assert.equal(s.triangles,draws.reduce((sum,[n,k])=>sum+n*k/3,0))
   assert.equal(passes.length,+!!s.maps)
   if(s.maps){
     assert.equal(passes[0].depthStencilAttachment.depthClearValue,1)
     if(local.rowCount)assert.ok(local.instances.contents.every(Number.isFinite))
     assert.ok(local.views.contents.every(Number.isFinite))
   }
   return s
 }
 function close(){
   local.dispose()
   assert.equal(tracker.countScope(),0)
 }
 return {local,direct,frame,tracker,update,close,device,draws}
}
const ceiling={name:'light',x:448.69,y:3.177,z:-45.62,fixture:'canopy',power:23.81,reach:8.29,color:0xffe5bf,width:2.01}
function resident(x=449.68,y=.037,z=-45.62){
 const rig=buildRig(catalogue[0]),s=rig.skeleton
 s.bxStreetPose={parent:new Matrix4().makeTranslation(x,y,z),pending:true,data:rig.list}
 return {skeleton:s}
}

// Cast rays against the actual tapered triangle strips sent to the depth
// atlas. Verify two receiver orientations, then move the pending palette
// while leaving bone.matrixWorld untouched. No camera-space depth is used.
const mesh=capsuleShape()
function hits(input,source,receiver){
 const ray=new Ray(source,receiver.clone().sub(source).normalize())
 const target=new Vector3()
 for(let i=0;i<input.length;i+=16){
   const a=new Vector3().fromArray(input,i),b=new Vector3().fromArray(input,i+4)
   const axis=b.clone().sub(a).normalize()
   const x=axis.clone().cross(Math.abs(axis.y)>.81?new Vector3(1,0,0):new Vector3(0,1,0)).normalize()
   const y=axis.clone().cross(x),vertices=[]
   for(let k=0;k<mesh.vertices.length;k+=3){
     const z=mesh.vertices[k+2],end=z>0?b:a,r=input[i+(z>0?7:3)]
     vertices.push(end.clone().addScaledVector(x,mesh.vertices[k]*r).addScaledVector(y,mesh.vertices[k+1]*r)
       .addScaledVector(axis,(z-.5*Math.sign(z))*r))
   }
   const t=mesh.indices
   for(let j=0;j<t.length;j+=3){
     const hit=ray.intersectTriangle(vertices[t[j]],vertices[t[j+1]],vertices[t[j+2]],false,target)
     if(hit&&source.distanceToSquared(hit)<source.distanceToSquared(receiver))return true
   }
 }
 return false
}

test('Bookshop lamp projects a moving 67-joint resident across floor and wall without screen depth',()=>{
 const {update,local,close}=fixture(),m=resident()
 const src=new Vector3(ceiling.x,ceiling.y,ceiling.z)
 const floor=new Vector3(450.15,.037,-45.6),wall=new Vector3(449.91,.59,-45.6)
 try{
   const s=update([ceiling],[m,m])
   assert.equal(s.area,1);assert.equal(s.people,1);assert.equal(s.limbs,17)
   const shape=local.instances.contents
   assert.ok(hits(shape,src,floor));assert.ok(hits(shape,src,wall))
   assert.ok(!hits(shape,src,new Vector3(447,.037,-45.6)))
   const u=local.views.contents.subarray(maxLights)
   assert.equal(u.length,20)
   assert.ok(u[11]>u[15]&&u[15]>0,'rectangular penumbra')
   const rel=floor.clone().sub(src),z=rel.dot(new Vector3().fromArray(u,4))
   const uv=[u[16]+u[18]*rel.dot(new Vector3().fromArray(u,8))/z,u[17]-u[18]*rel.dot(new Vector3().fromArray(u,12))/z]
   assert.ok(uv.every(c=>c>0&&c<.25))
   m.skeleton.bxStreetPose.parent.elements[14]+=1.5
   update([ceiling],[m])
   assert.ok(!hits(local.instances.contents,src,floor))
   assert.ok(!hits(local.instances.contents,src,wall))
   assert.deepEqual(local.views.contents.subarray(maxLights),u)
 }finally{close();m.skeleton.dispose()}
})

test('Real 123-joint lead uses current bones and tracks an independently moving arm',()=>{
 const {update,local,close}=fixture()
 const parent=new Matrix4().makeTranslation(449.7,0,-45.6)
 const bones=layout.joints.map(([name,_,m])=>({name,matrixWorld:new Matrix4().fromArray(m).invert().premultiply(parent)}))
 const m={skeleton:{bones}}
 try{
   assert.equal(bones.length,123)
   const s=update([ceiling],[m])
   assert.equal(s.limbs,33)
   const initial=local.instances.contents
   bones.find(o=>o.name==='LeftHand').matrixWorld.elements[13]+=.24
   update([ceiling],[m])
   const differences=initial.map((n,i)=>Math.abs(n-local.instances.contents[i])>.23?1:0)
   assert.equal(differences.reduce((a,b)=>a+b),3)
   const wave=local.instances.contents
   bones.find(o=>o.name==='HairMainG').matrixWorld.elements[12]+=.19
   update([ceiling],[m])
   assert.ok(wave.some((n,i)=>Math.abs(n-local.instances.contents[i])>.185))
 }finally{close()}
})

test('Borrow the current hero draw packets for at most two lamps and preserve CSM through outfit changes',()=>{
 const {local,frame,device,draws,update,close}=fixture()
 const values={GPUShaderStage:{VERTEX:1,FRAGMENT:2},GPUTextureUsage:{TEXTURE_BINDING:4,COPY_DST:2,RENDER_ATTACHMENT:16},
   GPUBufferUsage:{STORAGE:128,INDEX:16,VERTEX:32,UNIFORM:64,COPY_DST:8}}
 const prior=Object.fromEntries(Object.keys(values).map(k=>[k,globalThis[k]]))
 Object.assign(globalThis,values)
 let hero,character
 try{
   hero=createPerson()
   character=createCharacterPass(device,{motion:true,fringe:true,library:{views:[{},{}]}})
   hero.root.position.set(449.68,.037,-45.62)
   Object.assign(frame,{localLight:{local},vp:new Matrix4(),quality:'high',
     cascades:[24,84,292].map(w=>new Matrix4().makeScale(2/w,2/w,.002)),
     shadowMap:{width:2048,height:2048,createView:()=>({})}})
   const lamps=[ceiling,{...ceiling,x:451},{...ceiling,x:453}]
   const meshes=[]
   const probe=()=>{
     hero.update(1/60,{mode:'run',forward:4.15})
     hero.root.updateMatrixWorld(true)
     meshes.length=0
     hero.root.traverseVisible(m=>{if(character.supports(m))meshes.push(m)})
     character.prepare(meshes,frame)
     return update(lamps,meshes)
   }
   for(const id of ['relay','tide','lune','festival','echo','relay']){
     hero.setOutfit(id)
     const s=probe()
     assert.ok(s.leadLamps>0&&s.leadLamps<=2,id)
     assert.ok(s.leadTriangles<110001&&s.leadTriangles>10000,id)
     assert.equal(s.limbs,33*(s.maps-s.leadLamps))
     assert.equal(character.stats().shadowCalls,0)
     for(let i=0;i<s.leadLamps;i++){
       const m=new Matrix4().fromArray(device.projections,16*i)
       const at=maxLights+20*local.preciseSlots[i]
       const delta=hero.root.position.clone().sub(new Vector3().fromArray(local.data,at))
       const dot=k=>delta.dot(new Vector3().fromArray(local.data,at+k))
       const h=new Vector4(...hero.root.position.toArray(),1).applyMatrix4(m)
       const expected=[dot(8),dot(12),dot(4)-local.data[at+7],dot(4)]
       h.toArray().forEach((v,j)=>assert.ok(Math.abs(v-expected[j])<.00006))
     }
     assert.ok(draws.every(([,n])=>n>0))
     // Job addresses are only valid for the frame that published them.
     assert.equal(update(lamps,meshes).leadLamps,0)
   }
   frame.settings.localShadows=false
   assert.equal(probe().maps,0)
   frame.settings.localShadows=true
   assert.ok(probe().leadLamps>0)
   frame.settings.shadows=false
   assert.equal(probe().leadLamps,0)
 }finally{
   hero?.dispose();character?.dispose();close()
   for(const [k,v] of Object.entries(prior))if(v===undefined)delete globalThis[k];else globalThis[k]=v
 }
})

test('Moving coupe and door retain their production hulls. Headlamps exclude the source car',()=>{
 const {update,local,frame,close}=fixture(),car=createVehicle({kind:'coupe'})
 try{
   frame.eye.set(0,2.1,-2)
   car.update(1/60,{lights:true,door:.68});car.root.updateMatrixWorld(true)
   const pairs=[car.headlights]
   assert.equal(update([],[],pairs).maps,0)
   const lamp={...ceiling,x:2,y:5,z:0,fixture:'street',reach:10}
   const s=update([lamp],[],pairs)
   assert.equal(s.vehicleCasts,2);assert.equal(s.road,1)
   assert.equal(local.meshes.size,2)
   const shape=local.instances.contents
   car.root.position.x+=1
   car.update(1/60,{lights:true,door:0});car.root.updateMatrixWorld(true)
   assert.equal(update([lamp],[],pairs).vehicleCasts,1)
   assert.equal(local.instances.contents[3],shape[3]+1)
   const m=resident(1,0,5.5)
   assert.equal(update([],[m],pairs).headlamps,2)
   const before=local.views.contents[maxLights]
   car.root.position.x+=.375;car.root.updateMatrixWorld(true)
   assert.equal(update([],[m],pairs).headlamps,2)
   assert.ok(Math.abs(local.views.contents[maxLights]-before-.375)<1.e-5)
   frame.night=false
   assert.equal(update([lamp]).maps,0)
   frame.scene={children:[car.root]}
   const panel={...ceiling,x:1,z:0}
   assert.equal(update([panel]).vehicleCasts,1)
   m.skeleton.dispose()
 }finally{close();car.dispose()}
})

test('Offscreen obstacles use the GI survey and reject a fixture inside its own housing',()=>{
 const {update,direct,close}=fixture()
 try{
   direct.world=staticWorld([{x:ceiling.x,y:3,z:ceiling.z,w:.6,h:.5,d:.6},
     {x:449.87,y:0,z:-45.7,w:.25,h:2,d:.29,yaw:.7}])
   assert.equal(update([ceiling]).staticCasts,1)
   direct.world=staticWorld([])
   assert.equal(update([ceiling]).maps,0)
 }finally{close()}
})

test('Map budgets, light sorting, global and feature switches, reset and reallocation',()=>{
 const {update,local,direct,frame,close,tracker}=fixture(),m=resident()
 const list=Array.from({length:28},(_,i)=>({...ceiling,x:448+i*.16}))
 try{
   for(const [mode,count,side] of [['high',16,512],['medium',9,384],['low',4,256],['high',16,512]]){
     local.resize(mode)
     const s=update(list,[m])
     assert.equal(s.maps,count);assert.equal(s.resolution,side)
     assert.equal(s.atlasBytes,count*side*side*4)
     assert.equal(tracker.countScope('local-shadow'),7)
     const slots=new Set()
     for(let j=0;j<list.length;j++){
       const k=local.remap[j]-1
       if(k<0)continue
       slots.add(k)
       assert.equal(local.data[maxLights+k*20],direct.data[4+16*j])
     }
     assert.equal(slots.size,count)
   }
   frame.settings.localShadows=false
   assert.equal(update(list,[m]).maps,0)
   assert.ok(local.views.contents.every(n=>n===0))
   frame.settings.localShadows=true;frame.settings.shadows=false
   assert.equal(update(list,[m]).maps,0)
   frame.settings.shadows=true
   assert.equal(update(list,[m]).maps,16)
   frame.eye.y=96
   direct.world={local:()=>assert.fail('no survey query above local light volumes')}
   assert.equal(update(list,[m]).maps,0)
 }finally{close();m.skeleton.dispose()}
})

test('Fading outgoing budget slots hold their lamp until the incoming lamp can ramp up',()=>{
 const {update,frame,local,close}=fixture('low'),m=resident()
 const lights=[100,80,50,9,8].map(power=>({...ceiling,power}))
 try{
   update(lights,[m]);frame.history=true
   const outgoing=lights[3],incoming=lights[4]
   let previous=local.history.get(outgoing).opacity,last=0
   assert.ok(previous>0&&previous<1)
   incoming.power=30
   for(let i=0;i<24;i++){
     update(lights,[m])
     const a=local.history.get(outgoing)?.opacity??0
     const b=local.history.get(incoming)?.opacity??0
     assert.ok(a<=previous&&b>=last)
     assert.ok(previous-a<=.128&&b-last<=.128)
     for(const l of lights.slice(0,3))assert.equal(local.history.get(l).opacity,1)
     previous=a;last=b
   }
   assert.equal(previous,0);assert.equal(last,1)
   assert.match(lighting,/let adaptation=skyBand\*sat\(dot\(lit/)
 }finally{close();m.skeleton.dispose()}
})

test('Subtexel sweep over a blocker edge has a continuous penumbra on a flat receiver',()=>{
 // Sample a straight foreground edge on a constant-depth floor. Use the
 // generated shader's actual offsets, with a blocker deep enough to fill
 // the widest aperture. This catches both point-sampled blocker moments
 // and truncating the blocker search before the filter support.
 const coordinates=name=>{
   const code=lighting.split('const '+name+'=')[1].split(';')[0]
   return Array.from(code.matchAll(/vec2f\(([-.\d]+)(?:,([-.\d]+))?\)/g),m=>[+m[1],+(m[2]??m[1])])
 }
 const blockers=coordinates('blockerDisk'),base=coordinates('vogel')
 const points=base.concat([-1,1].flatMap(s=>base.map(([x,y])=>[-.5*x-s*.8660254*y,-.5*y+s*.8660254*x])))
 const halfPlane=x=>Math.min(1,Math.max(0,.5-x))
 assert.equal(blockers.length,9);assert.equal(points.length,18)
 let last=1
 for(let i=-5500;i<=5500;i++){
   const x=i/500
   const amount=blockers.reduce((a,[u])=>a+halfPlane(x+u*10.95),0)
   const spread=.72+(9.5-.72)*amount/Math.max(1.65,amount)
   const ratio=points.reduce((a,[u])=>a+halfPlane(x+u*spread),0)/points.length
   assert.ok(Math.abs(last-ratio)<.003,'no sudden drop at the last shadow texel')
   assert.ok(ratio<=last+1e-5)
   last=ratio
 }
 assert.equal(last,0)
})

test('Optional lighting injection stays inside WebGPU binding limits and preserves screen contact',()=>{
 assert.doesNotMatch(generic,/localViews|districtCoverage/)
 assert.equal(lighting.match(/var \w+:texture_(?!storage)/g).length,16)
 const bindings=Array.from(lighting.matchAll(/@binding\((\d+)\)/g),m=>+m[1]).sort((a,b)=>a-b)
 assert.deepEqual(bindings,Array.from({length:28},(_,i)=>i))
 assert.match(lighting,/textureGather\(localDepth,localPoint,uv\)/)
 assert.match(localCasterWGSL,/z-lens\.forward\.w,z/)
 assert.match(lighting,/textureSampleCompareLevel\(localDepth,cmp/)
 assert.match(lighting,/let open=localVisibility\(/)
 assert.match(lighting,/transmittance=min\(transmittance/)
 assert.match(lighting,/frame\.surfaceFX\.z/)
 assert.match(lighting,/lit\+=energy\*region\.local/)
})
