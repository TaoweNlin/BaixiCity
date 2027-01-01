// Exercise the real worker task, transfers and the synchronous fallback on
// a single procedural wardrobe template. No browser, GPU or remote assets.
import {strict as assert} from 'node:assert'
import {identity} from '../game/actors/cast/variety/identity.js'
import {personalize} from '../game/actors/cast/variety/dye.js'
import {generate,prepare} from '../game/actors/cast/live/generate.js'
import {materialize,restoreTemplate,packTemplate} from '../game/actors/cast/live/page.js'
import {fitOrder} from '../game/actors/cast/live/fit.worker-task.js'
import {fitWith,orderFit,takeFit,startFittingFrame,finishFittingFrame,clearFitting} from '../game/actors/cast/live/fitting.js'
import {readTier,report,needsTemplate} from '../game/actors/cast/live/book.js'
await prepare
const page=generate('xiaotang/coats/1/1'),ref={page,slot:'coats'},wardrobe=[{tiers:[null,ref]}]
const person=identity(5,{coat:1}),raw=materialize(page,'coats')
const worker={
 postMessage(job){
   const send=globalThis.postMessage
   try{
     globalThis.postMessage=(data,transfer)=>this.onmessage({data:structuredClone(data,{transfer})})
     fitOrder(structuredClone(job))
   }finally{globalThis.postMessage=send}
 },
 terminate(){}
}
fitWith(worker)
function check(a,b){
 assert.deepEqual(a.bind.elements,b.bind.elements)
 assert.equal(a.type,b.type)
 assert.deepEqual(a.g.boundingSphere,b.g.boundingSphere)
 assert.deepEqual(a.g.index.array,b.g.index.array)
 for(const [k,v] of Object.entries(a.g.attributes)){
    assert.equal(v.itemSize,b.g.attributes[k].itemSize)
    assert.equal(v.normalized,b.g.attributes[k].normalized)
    assert.deepEqual(v.array,b.g.attributes[k].array)
 }
 const morphs=a.g.morphAttributes.position??[]
 for(const [j,m]of morphs.entries())assert.deepEqual(m.array,b.g.morphAttributes.position[j].array)
}
assert.ok(needsTemplate(ref))
startFittingFrame();orderFit('first',person,wardrobe,1,1);assert.ok(finishFittingFrame())
assert.ok(!needsTemplate(ref))
const batch=readTier(ref)
assert.equal(report().preparedReads,1)
const fit=takeFit('first',batch)
assert.equal(fit.length,batch.length)
for(let i=0;i<raw.length;i++){
 check(batch[i],raw[i])
 check(personalize(batch[i],person,fit[i]),personalize(raw[i],person))
}
startFittingFrame();orderFit('second',person,wardrobe,1,0);assert.ok(finishFittingFrame())
assert.ok(takeFit('second',batch))
const bad=packTemplate(raw)
bad[0].ix=new Uint8Array(1)
assert.equal(restoreTemplate(page,'coats',bad),null)
clearFitting()
const retry=readTier(ref)
for(let i=0;i<raw.length;i++)check(retry[i],raw[i])
console.log(JSON.stringify({prepared:report().preparedReads,reads:report().reads,parts:batch.length,vertices:batch.reduce((n,p)=>n+p.g.attributes.position.count,0)}))
