import {computeVisualDiff} from '@arcforge2/sdk-qa'
import {readFileSync,writeFileSync} from 'node:fs'
import {resolve} from 'node:path'
import {fileURLToPath} from 'node:url'
import {strict as assert} from 'node:assert'

const home=fileURLToPath(new URL('../check/',import.meta.url))
const [a='base-turn',b='v6']=process.argv.slice(2)
const read=n=>JSON.parse(readFileSync(resolve(home,n,'turns.json'),'utf8'))
const base=read(a),next=read(b)
const fmt=r=>({
   frames:r.steps,averageFPS:+(1000*r.steps/r.ms).toFixed(2),p95ms:r.summary.interval[2],
   longestMs:r.summary.interval[3],over50ms:r.over50,meanCpuMs:r.summary.cpu[0],
   meanGpuMs:r.summary.gpu?.[0]??null,reRecordedPerFrame:r.summary.bundles[0],
   geometryMiB:+r.geo.verticesMiB.toFixed(2)
})
const output={reference:a,current:b,source:'#audit with DOM HUD, real requestAnimationFrame callbacks @ high, no forced per-frame GPU sync',
 semantics:'Fixed 1/30 input for idle, orbit, strafe and flick. Live uses RAF dt, so its final positions may differ.',
 warm:next.idle?.trafficWarm,runs:{}}
for(const k of Object.keys(base)){
 const v=base[k],w=next[k]
 assert.equal(v.grade,'high');assert.equal(w.grade,v.grade)
 assert.deepEqual(v.resolution,w.resolution);assert.equal(w.steps,v.steps)
 assert.deepEqual(w.errors,[]);if(w.fitting)assert.equal(w.fitting.errors,0)
 const r=output.runs[k]={size:w.resolution,before:fmt(v),after:fmt(w)}
 if(k==='orbit'||k==='strafe'){
   const f='held-'+k+'.png'
   const diff=computeVisualDiff(resolve(home,a,f),resolve(home,b,f))
   r.view=diff.metrics
   r.parity={}
   for(const field of ['x','z','cx','cz','yaw','pitch','tick','characters','visible']){
     const delta=Math.max(...w.rows.map((row,i)=>Math.abs(row[field]-v.rows[i][field])))
     r.parity[field]=delta
     assert.equal(delta,0,k+' changed '+field)
   }
   assert(diff.ok,k+' visual comparison failed')
 }
 console.log(k,r.before.averageFPS,'->',r.after.averageFPS,'p95',r.before.p95ms,'->',r.after.p95ms,'>50',v.over50,'->',w.over50)
}
writeFileSync(resolve(home,'turns-comparison.json'),JSON.stringify(output,null,2)+'\n')
