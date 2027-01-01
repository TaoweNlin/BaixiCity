// Validate specialized caster selection independently of a GPU. When a
// shadow21 replay JSON is supplied also require bit-exact depth on all views.
import {readFileSync} from 'node:fs'
import assert from 'node:assert/strict'
import {Materials} from '../game/renderer/native/surfaces.js'
import {worldWGSL} from '../game/renderer/native/mesh.wgsl.js'

const d={createShaderModule:module=>module,createRenderPipeline:descriptor=>descriptor}
const material={opacity:1,alphaTest:0,userData:{}}
const shader={code:worldWGSL[0]}
const bank=Object.assign(Object.create(Materials.prototype),{
  d,shadows:shader,shadowPolicy:7,programs:new Map(),layout:{opaqueLayout:{}}
})
const make=(mode,alphaTest=0,extra={})=>bank.make({mode,id:'mock',wgsl:'',...extra},
  {...material,alphaTest},'back',true,false,0)
const rigid=make(0),leaf=make(1,.5),branch=make(2),wave=make(3),grass=make(4)
for(const q of [wave,grass,branch,leaf,make(0,.5),make(0,0,{dynamic(){}}),make(0,0,{customVertex:'own'})]){
  assert(!(q.indexStages&2)&&!q.shadowLayers)
}
assert(rigid.indexStages&2)
for(const q of [rigid])for(let layer=0;layer<3;layer++){
  const alternate=q.shadowLayers[layer],original=q.shadow
  const v=alternate.vertex
  assert.equal(v.entryPoint,'rigidCaster')
  assert.equal(v.constants.sunLayer,layer)
  assert.equal(v.module,shader)
  assert(shader.code.includes('fn '+v.entryPoint+'('))
  assert.equal(v.buffers[0].arrayStride,32)
  assert.deepEqual(v.buffers[0].attributes.map(a=>a.shaderLocation),[0])
  assert.deepEqual(alternate.depthStencil,original.depthStencil)
  assert.deepEqual(alternate.primitive,original.primitive)
  assert.deepEqual(alternate.fragment,original.fragment)
  assert.equal(alternate.layout,original.layout)
}
if(process.argv[2]){
  const report=JSON.parse(readFileSync(process.argv[2],'utf8'))
  for(const [key,scene]of Object.entries(report)){
    assert.equal(scene.policy,7)
    assert.equal(scene.indexStats.extraBuffers,0)
    assert.equal(scene.shell.depthMismatches,0)
    assert(scene.shell.eligible>0)
    assert(scene.indexStats.built>0&&scene.indexStats.bytes<=8388608)
    assert.equal(scene.layers.length,3)
    for(const {depthMismatches:diff,layer} of scene.layers){
      for(const label of ['scene','baseline','index','rigid','combined']){
        assert.equal(diff[label],0,key+'/'+layer+'/'+label)
      }
    }
  }
}
console.log('Sun casters: bindings, positions, deformation, alpha and depth profiles verified'+(process.argv[2]?' with GPU depth readback.':' in generated descriptors.'))
