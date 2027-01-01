import assert from 'node:assert/strict'
import {FrameUniformWriter,viewHeader,frameFloats,VIEW_OFFSETS} from '@arcforge2/gpu'
import {buildCode,filterCode,surfaceWGSL,finishProfiles,recipes,recipeId} from '@arcforge2/materials'
import {surfaceRecipe,finishPath,finishCode} from '../game/renderer/native/detail-pass.js'
import {selectMineral} from '../game/renderer/native/pavement.js'
import {finishGBuffer} from '../game/renderer/native/mesh.wgsl.js'
import {preferences,profileKey} from '../game/client/preferences.js'
import {baseView,viewPreferences} from '../game/client/air-panel.js'
import {readTrims,editTrims,trims,districts} from '../game/pipeline/district-trims.js'
import {DistrictLight} from '../game/pipeline/district-light.js'
import {mappedFinish,mappedHelpers} from '../game/renderer/native/metric-finish.js'
import {intersectHeightWGSL} from '@arcforge2/materials'
import {lighting} from '../game/renderer/native/lighting.js'
import {SceneStreams} from '@arcforge2/streaming/geometry'

assert.match(lighting,/direct=shadeDirect.*reliefVisibility/)
assert.match(finishCode(3),/s.kind-=.375\*f.keyLoss/)
for(let i=0;i<128;i++){
 for(const frac of [-.375,-.143,.0,.073,.375]){
   // Model the binary16 fractional precision on Node 22 as well.
   const x=i+frac,step=2**Math.max(-24,Math.floor(Math.log2(Math.abs(x)))-10)
   const stored=globalThis.Float16Array?new Float16Array([x])[0]:Math.round(x/step)*step
   assert.equal(Math.round(stored)===i,true)
 }
}
assert.ok(mappedHelpers.includes(intersectHeightWGSL('bxMap')))
assert.deepEqual(mappedFinish({userData:{finish:'quay'},map:{},normalMap:{},roughnessMap:{}}),[.0053,1])
assert.equal(mappedFinish({userData:{finish:'quay'},map:{}}),null)
assert.equal(finishPath({id:'standard.ormh'},{}),1)
assert.equal(surfaceRecipe({id:'standard.ormh'},{}),0)
assert.equal(frameFloats*4,1024)
assert.equal(VIEW_OFFSETS.surfaceFX,252)
assert.match(viewHeader,/surfaceFX: vec4f/)
const u=new FrameUniformWriter().setOptics(false,true,false,true).setSurfaceFX(false,true,true)
assert.deepEqual([...u.data.slice(248)],[0,1,0,1,0,1,1,0])
assert.equal(finishProfiles.length,5)
for(const [i,r] of recipes.entries())assert.equal(recipeId(r.name),i+1)
assert.equal(recipeId('rubber'),10)
assert.equal(recipeId('inclusions'),11)
assert.equal(recipeId('patina'),12)
assert.match(buildCode,/case 10u:/)
assert.match(buildCode,/case 11u:/)
assert.match(filterCode,/variance/)
const shader=surfaceWGSL(2,5,'rep',true)
assert.ok(shader.includes('afRnm(')&&shader.includes('afPbrLayers(')&&shader.includes('afPbrTrace('))
assert.ok(!surfaceWGSL().includes('frame.'))
for(const i of [1,2,3])assert.ok(finishGBuffer[i].includes(finishCode(i)))
assert.ok(!finishGBuffer[1].includes('afPbrWorld(')&&!finishGBuffer[2].includes('afPbrWorld('))
assert.ok(finishGBuffer[2].includes('afPbrLayers('))
assert.ok(finishGBuffer[3].includes('afPbrWorld('))
for(const [id,path] of [['vehicle.finish',2],['leaves.bay.1',1],['arbor.sapwood',1],['architecture.stone',3],['baixi.metro',3]]){
 assert.equal(finishPath({id},{}),path)
 assert.equal(finishPath({id,transparent:true},{}),0)
}
for(const [name,id] of [['bricks',2],['granite',2],['concrete',3],['asphalt',1]]){
 const m={name,userData:{}},desc=selectMineral(m)
 assert.equal(surfaceRecipe(desc,m),id)
 assert.ok(desc.wgsl.includes('paverWall('))
}
const ref=readTrims({xinghua:{warmth:50,fill:-24,chroma:'oops'},inject:{warmth:1}})
assert.deepEqual(ref,{xinghua:{warmth:12,fill:-20}})
const extra=editTrims(ref,'bookshop','sun',9)
assert.deepEqual(ref,{xinghua:{warmth:12,fill:-20}})
const pref={...baseView,districtTrims:extra,regionLight:60,layers:false,regionGrade:135,localShadows:false,parallax:false}
const p=viewPreferences(preferences('baixi.city',{getItem(k){return k===profileKey('baixi.city')?JSON.stringify(pref):null}}))
assert.deepEqual(p,pref)
assert.deepEqual(viewPreferences({parallax:123,layers:null,regionLight:-2}),{...baseView})
assert.deepEqual(editTrims(extra,'bookshop','reset'),ref)
assert.deepEqual(Object.keys(trims).length,6)
const env=new DistrictLight({districtTrims:extra}),base=new DistrictLight()
assert.deepEqual(Object.keys(districts).sort(),[...env.status().ids].sort())
for(const phase of ['day','gold','night']){
 const shop=[452,1,-42,phase],lane=[441,1,-36,phase],remote=[407,1,-86,phase]
 assert.ok(env.sample(...lane).sky[0]<base.sample(...lane).sky[0])
 assert.ok(env.sample(...shop).direct>base.sample(...shop).direct)
 assert.deepEqual(env.sample(...remote),base.sample(...remote))
}
env.applyTrims({})
assert.deepEqual(env.sample(441,1,-36),base.sample(441,1,-36))

// No stale render bundle after inserting one item before a long run,
// evicting it, or replacing a page underneath a retained command.
let index=0
const group=()=>({index:++index,geo:{compiled:{id:index}}})
const cache={batched:true,useIndirect:true,bundles:new Map(),opaque:Array.from({length:294},group),bundleEpoch:0,
 d:{createRenderBundleEncoder(){return {finish(){return this.test}}}},
 record(enc,which,layer,list){enc.test=list.map(g=>[g.index,g.geo.compiled.id])},
 changedPackets:0,keptPackets:0,recorded:0,reused:0}
const run=()=>{
 const start=cache.changedPackets
 const pass={executeBundles(commands){
   assert.deepEqual(commands.flat(),cache.opaque.map(g=>[g.index,g.geo.compiled.id]))
 }}
 SceneStreams.prototype.draw.call(cache,pass,'opaque')
 return cache.changedPackets-start
}
assert.equal(run(),294)
assert.equal(run(),0)
cache.opaque=[group(),...cache.opaque]
assert.equal(run(),1)
cache.opaque=cache.opaque.slice(1)
assert.equal(run(),0)
cache.opaque[1].geo.compiled={id:777};cache.bundleEpoch++
assert.ok(run()>0)
for(let i=0;i<120;i++){
 const a=cache.opaque.slice()
 const k=i*167%a.length
 if(i%2===0)a.splice(k,0,group());else a.splice(k,1)
 if(i%5===0){a[k%a.length].geo.compiled={id:i*179};cache.bundleEpoch++}
 cache.opaque=a
 run()
}
console.log('Surface finish, independent controls, saved district trims and bundle reuse verified')
