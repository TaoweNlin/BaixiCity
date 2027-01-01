// Offline verification of recorded lighting audits. No device or game boot.
// node qa/sky21-light-check.mjs output/bench21/light7.json output/bench21/light72.json
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { basename } from 'node:path'
import { createHorizonShaders } from '../packages/post/src/horizon.wgsl.js'

const source=createHorizonShaders().combine
const kernel=source.slice(source.indexOf('fn work('))
const barrier=kernel.indexOf('workgroupBarrier();')
assert.ok(barrier>=0&&barrier<kernel.indexOf('return;'),'all lanes reach the barrier')
let checked=0
for(const [w,h] of [[1,1],[5,7],[6,9],[13,5],[19,11],[2559,1439],[2560,1440]]){
  const ax=Math.ceil(w/2),ay=Math.ceil(h/2)
  const clamp=(i,n)=>Math.max(0,Math.min(i,n-1))
  for(let y=0;y<h;y++){
    if(y>22&&y<h-13)continue
    for(let x=0;x<w;x++){
      if(x>22&&x<w-13)continue
      const baseX=(x>>3)*4-1,baseY=(y>>3)*4-1
      for(const remote of [false,true]){
        const ox=remote?(x-1)>>1:x>>1,oy=remote?(y-1)>>1:y>>1
        for(let j=remote?0:-1;j<=1;j++)for(let i=remote?0:-1;i<=1;i++){
          const slot=ox+i-baseX+(oy+j-baseY)*6
          assert.ok(slot>=0&&slot<36)
          assert.equal(clamp(baseX+slot%6,ax),clamp(ox+i,ax))
          assert.equal(clamp(baseY+Math.floor(slot/6),ay),clamp(oy+j,ay))
          checked++
        }
      }
    }
  }
}
console.log('Validated',checked,'half-resolution source coordinates')

for(const file of process.argv.slice(2)){
  const doc=JSON.parse(readFileSync(file,'utf8').replace(/^\ufeff/,''))
  for(const [name,pass] of Object.entries(doc.results?{single:doc}:doc)){
    if(!pass.results)continue
    const first=pass.results[0]
    assert.deepEqual(pass.errors,[])
    assert.deepEqual(Object.keys(first.pixels).sort(),['direct','gather','indirect','surface'])
    const rows=pass.results.map(({mode,kernels,total,pixels},id)=>{
      assert.deepEqual(pixels,first.pixels,file+' '+name+' '+JSON.stringify(mode))
      assert.equal(total.n,first.total.n)
      return {id,avg:total.avg,p95:total.p95,lighting:kernels.lighting.avg,horizon:kernels.horizon.avg,contact:kernels.contact.avg}
    })
    console.log(basename(file),name,pass.w+'x'+pass.h,first.total.n+' frames, 4 HDR outputs matched')
    console.table(rows)
  }
}
