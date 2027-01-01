// Run on JSON returned by qa/sky21.js. The first entry of each file is its
// baseline. The timing comparison applies only to the isolated sky passes.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { basename } from 'node:path';

const files=process.argv.slice(2);
if(!files.length)throw Error('Usage: node qa/sky21-check.mjs <capture.json> ...');
for(const name of files){
  const {results,errors}=JSON.parse(readFileSync(name,'utf8').replace(/^\ufeff/,''));
  const ref=results[0];
  assert.deepEqual(errors,[],name);
  assert.ok(ref.pixels?.mipsAndIrradiance?.length>1,name+' requires readback');
  assert.ok(ref.changes.cloudCycles>=1,name+' requires a full cloud cycle');
  const rows=results.map(r=>{
    const label=Object.keys(r.mode).filter(k=>r.mode[k]).join(' + ')||'baseline';
    assert.deepEqual(r.diagnostics.filter(m=>m.type==='error'),[],label);
    assert.deepEqual(r.changes,ref.changes,label+' changed the temporal schedule');
    assert.equal(r.total.n,ref.total.n,label+' timing count');
    assert.equal(r.pixels?.bytes,ref.pixels.bytes,label+' readback size');
    const levels=r.pixels.mipsAndIrradiance;
    assert.equal(levels.length,ref.pixels.mipsAndIrradiance.length,label+' level count');
    levels.forEach((hash,i)=>assert.equal(hash,ref.pixels.mipsAndIrradiance[i],label+' image '+i));
    return {mode:label,avg:r.total.avg,p50:r.total.p50,p95:r.total.p95,
      savedMs:+(ref.total.avg-r.total.avg).toFixed(5)};
  });
  console.log(basename(name),ref.total.n+' frames',ref.pixels.bytes+' bytes matched');
  console.table(rows);
}
