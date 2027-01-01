import test from 'node:test'
import assert from 'node:assert/strict'
import {createOpaqueDepth, coverageDepthWGSL} from '../src/opaque-depth.js'
import {worldWGSL, detailedWorld} from '../src/mesh-wgsl.js'

test('shared rigid depth uses original coverage, current transforms and a biased reverse Z tie',()=>{
  const plans=[]
  const select=createOpaqueDepth({createRenderPipeline:x=>(plans.push(x),x)}, {}, {}, [])
  for(const mask of [0,2,4,8,16]) assert.ok(select({masks:mask},{opacity:1},'back'))
  assert.equal(plans.length,1)
  assert.equal(plans[0].depthStencil.depthBias,-1)
  assert.equal(plans[0].depthStencil.depthCompare,'greater')
  assert.equal(plans[0].fragment.entryPoint,'maskedDepth')
  assert.equal(select({}, {}, 'none').primitive.cullMode,'none')
  assert.equal(select({}, {}, 'front').primitive.cullMode,'front')
  assert.ok(coverageDepthWGSL.includes('outOfLOD(i.clip.xy,i.coverage)'))
  assert.ok(coverageDepthWGSL.includes('frame.posts[0]'))
  assert.ok(coverageDepthWGSL.includes('slot.parent>>20u'))
  for(const variant of [worldWGSL,detailedWorld])for(const channels of [0,1,4])
    assert.ok(variant[channels].includes(coverageDepthWGSL))
})

test('never classifies deforming, dynamic or unverified cutout material as closed',()=>{
 const select=createOpaqueDepth({createRenderPipeline:x=>x},{},{},[])
 for(const bad of [{mode:1},{mode:8},{dynamic(){}},{transparent:true},{customVertex:'f'},{masks:39}])
    assert.equal(select(bad,{},'back'),null)
 for(const m of [{opacity:.9999},{alphaTest:.1},{transparent:true},{userData:{dynamicColor:true}}])
   assert.equal(select({},m,'back',true),null)
 assert.equal(select({}, {}, 'invalid'),null)
 assert.ok(select({masks:39},{opacity:1},'back',true))
})
