// node --no-maglev qa/raid_bound_compare.mjs
// Use the real character and all five weapons. Compare the two constrained
// solvers with identical matrices, bounds and goals before installing a pose.
import {registerHooks} from 'node:module'
import assert from 'node:assert/strict'
import {writeFileSync,mkdirSync} from 'node:fs'
import {boxProjection as reference} from './raid_bound_reference.mjs'
let calls=0,components=0,elapsedOld=0,elapsedNew=0,checked=0
const old=new Map()
globalThis.checkActiveSet=(f,A,b,q,lo,hi,x)=>{
 const n=x.length
 if(!old.has(n))old.set(n,{solve:reference({dims:n,zeros:()=>new Float64Array(n)}),x:new Float64Array(n)})
 const entry=old.get(n)
 const start=performance.now()
 if(calls&1){
    f(A,b,q,lo,hi,x)
    const m=performance.now()
    entry.solve(A,b,q,lo,hi,entry.x)
    elapsedNew+=m-start;elapsedOld+=performance.now()-m
 }else{
    entry.solve(A,b,q,lo,hi,entry.x)
    const m=performance.now()
    f(A,b,q,lo,hi,x)
    elapsedOld+=m-start;elapsedNew+=performance.now()-m
 }
 calls++
 components+=n
 for(let i=0;i<n;i++){
    assert.ok(Number.isFinite(x[i]))
    if(!Object.is(entry.x[i],x[i]))throw new Error('Divergent projection at '+calls+' DOF '+i+' = '+x[i]+' expected '+entry.x[i])
 }
}
registerHooks({load(url,context,next){
 const response=next(url,context)
 if(!url.endsWith('/physics/src/human/tasks.js'))return response
 const source=String(response.source),key='reduced(A,rhs,q,lo,hi,step)'
 assert.ok(source.includes(key));checked++
 return {...response,source:source.replace(key,'globalThis.checkActiveSet(reduced,A,rhs,q,lo,hi,step)')}
}})
process.on('exit',()=>{
 const result={checked,calls,components,elapsedOld,elapsedNew,ratio:elapsedNew/elapsedOld}
 console.log('Bounded solve',JSON.stringify(result))
 if(!calls||!checked)process.exitCode=1
 else{
   mkdirSync('output/raid10/perf',{recursive:true})
   writeFileSync('output/raid10/perf/constraints.json',JSON.stringify(result,null,2))
 }
})
const {makeWalk,plain,replay}=await import('./field_harness.mjs')
const live=makeWalk()
replay(live,60,plain,()=>{})
live.dispose()
const {equip,step,dispose}=await import('../output/wallmotion/harness.mjs')
for(const id of ['02','08','09','36','41']){
   await equip(id)
   step({aim:0,fire:0,wallBlend:0},19)
   step({aim:1,fire:1},20)
   step({wallBlend:1,side:1.6,speed:1.6},13)
   step({wallBlend:0,side:0,speed:0},15)
   step({aim:0,fire:0},11)
}
dispose()
