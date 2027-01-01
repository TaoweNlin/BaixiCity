import {computeVisualDiff} from '@arcforge2/sdk-qa'
import {readFileSync,writeFileSync} from 'node:fs'
import {resolve} from 'node:path'
import {fileURLToPath} from 'node:url'
import {strict as assert} from 'node:assert'
const home=fileURLToPath(new URL('../check/',import.meta.url))
const [a='pair171',b='pair18']=process.argv.slice(2)
const read=n=>JSON.parse(readFileSync(resolve(home,n,'bench18.json'),'utf8'))
const base=read(a),next=read(b)
const record={reference:a,current:b,metricOrder:['median','mean','p95'],routes:[]}
for(const key of ['lane','sprint','summit']){
 const x=base[key],y=next[key],file='scene-'+key+'.png'
 const diff=computeVisualDiff(resolve(home,a,file),resolve(home,b,file))
 const route={key,place:y.pos.location,quality:y.quality,pixels:y.dimensions,people:y.people,cars:y.cars,bones:y.bones,drawCalls:y.draws,visibleTriangles:y.tris,eye:y.pos.eye,
   samples:x.cpu.length,reference:{cpuMS:x.cpuMS,gpuMS:x.gpuMS,elapsedPerFrame:x.elapsed},current:{cpuMS:y.cpuMS,gpuMS:y.gpuMS,elapsedPerFrame:y.elapsed},
   texturesMiB:y.memory[0],targetsMiB:y.memory[1],assetErrors:y.assets.errors,af2:y.custom?.stages,similarity:diff.metrics}
 assert.equal(y.backend,'WebGPU'); assert.equal(y.quality,'high')
 for(const p of ['dimensions','people','cars','bones','draws','tris','meters','models','view'])assert.deepEqual(x[p],y[p],key+' '+p)
 assert.deepEqual(y.pos.eye,x.pos.eye)
 assert.equal(y.custom.stages.length,19);assert.equal(y.custom.skipped.length,0)
 assert.equal(y.assets.errors,0);assert.equal(y.errors.length,0);assert.equal(y.assets.failed,0)
 assert(diff.ok,key+' image comparison: '+diff.ssim)
 assert.equal(x.cpu.length,y.cpu.length)
 console.log(key,route.visibleTriangles,'SSIM',diff.ssim,'CPU',x.cpuMS,y.cpuMS,'GPU',x.gpuMS,y.gpuMS,'wall',x.elapsed.toFixed(3),y.elapsed.toFixed(3))
 record.routes.push(route)
}
writeFileSync(resolve(home,'comparison.json'),JSON.stringify(record,null,2)+'\n')
