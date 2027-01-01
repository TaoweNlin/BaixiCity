// Interleaved same-rig benchmark. Produce the capture with
// node --no-maglev qa/raid_cloth_verify.mjs [--short] before running.
import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import {fileURLToPath,pathToFileURL} from 'node:url'
import os from 'node:os'
import {Matrix4} from 'three'
import {createCityHero} from '../game/actors/city-hero.js'
os.setPriority(0,os.constants.priority.PRIORITY_BELOW_NORMAL)
const root=fileURLToPath(new URL('../',import.meta.url)),argv=process.argv.slice(2)
const get=(name,def)=>argv.find(k=>k.startsWith('--'+name+'='))?.slice(name.length+3)??def
const rounds=Number(get('rounds','2')),quick=argv.includes('--short')
const source=path.resolve(root,get('baseline','../19.5'),'assets/character/relay/elastic.js')
const trialDir=path.join(root,'work/world21-cloth')
const variants=get('compare','current').split(',')
for(const name of variants)assert.match(name,/^[A-Za-z0-9_-]+$/)
const modes=['baseline',...variants]
const hero=createCityHero()
let base
hero.root.traverseVisible(o=>{
 if(o.name==='relay.Q07.paint'&&o.isSkinnedMesh&&!o.geometry.morphAttributes.position)base=o.geometry
})
assert.ok(base)
const frameCount=hero.rig.world.length
const rig={skeleton:hero.rig.skeleton,world:Array.from({length:frameCount},()=>new Matrix4())}
const basePath=path.join(root,'work/cloth-inputs/poses'+(quick?'-short':''))
const rows=JSON.parse(fs.readFileSync(basePath+'.json'))
const bytes=fs.readFileSync(basePath+'.bin')
assert.equal(bytes.length,rows.length*frameCount*16*8)
const poses=new Float64Array(bytes.buffer,bytes.byteOffset,bytes.length/8)
const series=[]
for(const variant of modes){
   const file=variant==='baseline'?source:variant==='current'?path.join(root,'assets/character/relay/elastic.js'):path.join(trialDir,variant+'-run.mjs')
   const {liveGarment}=await import(pathToFileURL(file))
   const mesh={name:'relay.Q07.paint',isSkinnedMesh:true,geometry:base}
   const actor={root:{traverseVisible:f=>f(mesh),traverse:f=>f(mesh)},rig}
   const cloth=liveGarment(actor,{backend:'wasm'})
   assert.equal(cloth.backend,'wasm')
   const buffers=['position','normal'].map(key=>{
     const arr=mesh.geometry.attributes[key].array
     return Buffer.from(arr.buffer,arr.byteOffset,arr.byteLength)
   })
   series.push({variant,cloth,buffers,times:[],hidden:[]})
}
const N=series.length
let verified=0
function run(pass){
   for(const v of series)v.cloth.reset()
   for(let t=0;t<rows.length;t++){
      for(let j=0;j<frameCount;j++)rig.world[j].fromArray(poses,(t*frameCount+j)*16)
      const duration=pass<0?[1/60,1/120,1/30,1/60,1/144][t%5]:rows[t][1]
      const present=pass===-1||t%3===0||pass%2===0
      for(let i=0;i<N;i++){
         const v=series[(i+t+pass+2*N)%N]
         const before=performance.now()
         v.cloth.update(duration,present)
         const cost=performance.now()-before
         if(pass>=0)(present?v.times:v.hidden).push(cost)
      }
      if(pass<0||pass===0){
         verified++
         const refs=series[0].buffers
         for(let j=1;j<N;j++)for(let k=0;k<2;k++)
            assert.ok(series[j].buffers[k].equals(refs[k]),series[j].variant+' '+rows[t][0]+' '+t+' stream '+k)
      }
   }
}
run(-1)
for(let pass=0;pass<rounds;pass++)run(pass)
const pct=(arr,p)=>arr.length?+arr[Math.min(arr.length-1,Math.floor(arr.length*p))].toFixed(4):0
const median=arr=>pct(arr.toSorted((a,b)=>a-b),.5)
const summary={}
for(const v of series){
  const front=v.times.toSorted((a,b)=>a-b),rest=v.hidden.toSorted((a,b)=>a-b)
  const speed=v.times.map((q,i)=>q/series[0].times[i])
  const hidden=v.hidden.map((q,i)=>q/series[0].hidden[i])
  summary[v.variant]={p50:pct(front,.5),p95:pct(front,.95),substep:pct(rest,.5),ratio:median(speed),hidden:median(hidden),bytes:v.cloth.bytes}
  v.cloth.dispose()
}
hero.dispose()
console.log(JSON.stringify({frames:rows.length,rounds,verified,front:series[0].times.length,substeps:series[0].hidden.length,summary}))
