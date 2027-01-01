import {spawnSync} from 'node:child_process'
import assert from 'node:assert/strict'
import {mkdirSync,readFileSync,writeFileSync} from 'node:fs'
import path from 'node:path'
import {fileURLToPath} from 'node:url'
const cwd=fileURLToPath(new URL('../',import.meta.url))
const output=path.join(cwd,'output/raid10')
mkdirSync(output,{recursive:true})
const old=process.env.FIELD_BASE
function run(name,tag,args=[],control=false){
 const env={...process.env}
 if(!control)delete env.FIELD_BASE
 const cmd=['--no-maglev','qa/field_'+name+'.mjs',tag,...args.map(String)]
 const r=spawnSync(process.execPath,cmd,{cwd,env,windowsHide:true,encoding:'utf8'})
 writeFileSync(path.join(output,tag+'.log'),r.stdout+r.stderr)
 if(r.error||r.status!==0)throw Error(r.error?.message||r.stderr.slice(-1450)||'Failed '+tag)
 console.log('ok',name,tag,r.stdout.trim().split(/\r?\n/).at(-1))
 return JSON.parse(readFileSync(path.join(output,tag+'.json'),'utf8'))
}
const round=x=>Math.round(1000*x)/1000
const results={modes:{},rate:[],protocol:'Additional world movement tests. Times are simulation steps, not renderer frame rates.'}
if(old){
 const before=run('metrics','fieldBase60',[60,'relay'],true)
 const snap=before.samples.find(s=>s.action==='brake'&&s.v===0)
 results.original={jointExcessDeg:before.worst.joint.value,stopHoverMM:Math.min(...snap.feet.map(f=>f[0])),
    thigh:run('thigh','baseThigh',['--control'],true).summary}
}
for(const id of ['relay','tide','lune','festival','echo']){
 const {samples,measures,worst}=run('metrics','field-'+id,[60,id])
 assert.equal(samples.length,1232)
 assert(samples.every(s=>s.direct))
 assert(worst.joint.value<.1,'ROM '+id)
 assert(worst.bone.value<.005)
 assert(worst.offAxis.value<.05)
 assert(worst.chestOffset.value<.1)
 for(const action of ['wait','walk','run','sprint','brake','restart','jump','corner','reverse','finish','vertical','small','end']){
    const p=measures[action]
    assert.equal(p.violations,0)
    if(action==='run'||action==='sprint'){
       assert(p.steps[0]>1&&p.steps[1]>1)
       assert(p.s95<3.5)
    }
 }
 let landing=0,first=null,restGap=0
 for(const [i,s] of samples.entries()){
    if(i>0&&!samples[i-1].g&&s.g)landing=Math.max(landing,Math.min(...s.feet.map(f=>f[0])))
    if(s.g&&s.v===0){
       const gap=Math.min(...s.feet.map(f=>f[0]))
       if(s.action==='brake'&&first===null)first=gap
       restGap=Math.max(restGap,gap)
    }
 }
 assert(landing<5&&restGap<5,id+' landing '+landing+' stop '+restGap)
 results.modes[id]={samples:samples.length,actions:Object.keys(measures),firstStopHoverMM:first,stopMaxMM:restGap,landingMM:landing,
   jointExcessDeg:worst.joint.value,penetrationMM:worst.depth.value,
   jogPlantP95mm:measures.run.s95,dashPlantP95mm:measures.sprint.s95,maxSlidingEdgeMm:worst.slip.value}
}
for(const hz of [30,60,120]){
 const {stats,errors,trials}=run('sweep','field-stop-'+hz,[hz,10])
 assert.equal(errors,0)
 const lost=trials.filter(t=>t.violations>0).map(t=>t.key)
 assert.deepEqual(lost,[])
 assert(stats.stopped.value<3.85)
 results.rate.push({hz,trials:trials.length,unloadedAtRest:lost.length,maxGapAfterStopMM:stats.stopped.value,
   maxDepthMM:stats.depth.value,maxLongitudinalSlipMM:stats.slide.value})
}
results.terrain=run('ground','field-inclines')
for(const [key,row] of Object.entries(results.terrain)){
 assert(row.depth.value<2,'ground depth '+key)
 if(row.hover)assert(row.hover.value<2.5)
}
results.thigh=run('thigh','field-thigh').summary
console.log('Final',results.modes.relay,results.rate)
writeFileSync(path.join(output,'verified.json'),JSON.stringify(results,null,1)+'\n')
