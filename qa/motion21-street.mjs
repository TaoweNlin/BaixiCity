// Controlled CPU-only traffic regression. Real street routing and facade
// templates, extra blockers and moving obstacles. This is not a GPU test.
import {Group} from 'three'
import {pathToFileURL} from 'node:url'
import {resolve} from 'node:path'
import {strict as assert} from 'node:assert'
import {Session} from 'node:inspector/promises'
globalThis.location={hash:'',href:'file:///crowd.html',search:''}
const arg=name=>process.argv.find(x=>x.startsWith('--'+name+'='))?.slice(name.length+3)
const release=arg('against')
const rounds=+(arg('frames')??240)
const vary=process.argv.includes('--vary')
const center={x:445,z:-43}
async function setup(url){
 const module=name=>import(new URL('game/'+name+'.js',url))
 const [{crowd},{Ground},{avenues},{facadeVisibility},{box}]=await Promise.all([
   module('client/people'),module('client/ground'),module('estuary/avenues'),module('shops/avenue/sight'),import('@arcforge2/physics')])
 const obstacles=[]
 for(let i=0;i<89;i++){
   const a=i*.871
   obstacles.push({x:center.x+Math.cos(a)*(i%19)*3.17,y:i%11?0:4,z:center.z+Math.sin(a)*(i%23)*2.71,
     yaw:.7*a,w:.415+i%3*.23,d:.316+i%5*.15,h:2,id:i%7?'post':'door-lane'})
 }
 const world=new Ground(obstacles)
 const city={mart:{anchors:{clerk:{x:0,z:0,yaw:0}}},noReflection:[],climate:{rain:0,sheet:{shelter:()=>false}}}
 const people=crowd(new Group(),city,world)
 const blockers=['traffic','scooter','traffic','coupe','traffic','traffic','traffic','traffic','traffic','door-custom']
 for(let i=0;i<156;i++){
    const a=.646*i
    world.dynamic.push(box({x:center.x+30*Math.cos(a),y:0,z:center.z+30*Math.sin(a),w:.97,d:2.01,h:1.27,
       yaw:a,id:blockers[i%blockers.length],mask:i%7?1:2}))
 }
 const sight=facadeVisibility(avenues)
 let clock=0,probes=0,blocked=0
 const eye={x:0,y:1.68,z:0},player={...center,y:0}
 const hits=[]
 function run(i){
   const a=i*.037
   player.x=center.x+8*Math.cos(a)
   player.z=center.z+15*Math.sin(a)
   if(vary){
     if(i%103>85){player.x=-458;player.z=70}
     if(i%71===0)people.setDensity([2,0,1,2][Math.floor(i/71)%4],player,clock)
     if(i%47===0){
       const p=people.all[(13*i+7)%people.all.length]
       p.wave=.45;p.speed*=.74
     }
   }
   player.umbrella=i%79>31?.734:0
   city.climate.rain=i%113<49?.6:0
   for(let k=0;k<world.dynamic.length;k+=7)world.dynamic[k].x+=.196*Math.cos(a*.37+k)
   const t=performance.now()
   const dt=vary&&i%51===31?1/37:1/60
   people.step(dt,clock+=dt,player)
   const step=performance.now()-t
   eye.x=player.x+2*Math.sin(a*4)
   eye.z=player.z+2*Math.cos(a*4)
   eye.y=1.68+1.3*Math.sin(a*.5)
   hits.length=0
   const begin=performance.now()
   if(sight.prepare(eye))for(const n of people.nearby){
     n.screenRange=n.distance
     const value=sight.obscured(n)
     hits.push(value);blocked+=+value;probes++
   }
   return [step,performance.now()-begin]
 }
 return {run,hits,people,stats:()=>({probes,blocked,registered:people.all.length,near:people.nearby.length})}
}
const current=await setup(new URL('../',import.meta.url))
const baseline=release?await setup(pathToFileURL(resolve(release)+'/')):null
const timing=[[],[]]
let compared=0
const profile=process.argv.includes('--profile')?new Session():null
if(profile){
 profile.connect()
 await profile.post('Profiler.enable')
 await profile.post('Profiler.setSamplingInterval',{interval:100})
 await profile.post('Profiler.start')
}
for(let i=0;i<rounds+40;i++){
 const order=i%2?[baseline,current]:[current,baseline]
 for(const run of order)if(run){
   const t=run.run(i)
   if(i>=40)timing[+(run===current)].push(t)
 }
 if(baseline){
   assert.deepEqual(current.hits,baseline.hits,'Facade visibility at tick '+i)
   assert.equal(current.people.all.length,baseline.people.all.length)
   for(let k=0;k<current.people.all.length;k++){
     const a=current.people.all[k],b=baseline.people.all[k]
     if(a.x!==b.x||a.z!==b.z||a.y!==b.y||a.speed!==b.speed||a.yaw!==b.yaw||a.mode!==b.mode||a.umbrella!==b.umbrella||
       a.turn!==b.turn||a.vx!==b.vx||a.vz!==b.vz||a.phase!==b.phase||a.corner!==b.corner||a.debt!==b.debt||a.tuck!==b.tuck||a.rest!==b.rest)
        throw Error('Walker '+k+' diverged on tick '+i)
     compared++
   }
 }
}
if(profile){
 const {profile:{nodes,samples}}=await profile.post('Profiler.stop')
 profile.disconnect()
 const map=new Map()
 for(const node of nodes){
   const f=node.callFrame
   const key=(f.functionName||'~')+' '+f.url.split('/').slice(-2).join('/')+':'+(f.lineNumber+1)
   map.set(key,(map.get(key)||0)+node.hitCount)
 }
 console.log(Object.fromEntries([...map].sort((a,b)=>b[1]-a[1]).slice(0,22).map(([k,v])=>[k,+(v/samples.length*100).toFixed(2)])))
}
console.log({compared,...current.stats()})
for(const [index,rows] of timing.entries())if(rows.length){
 const stats=column=>{
   const values=rows.map(v=>v[column]).sort((a,b)=>a-b)
   return {mean:values.reduce((s,v)=>s+v,0)/values.length,p50:values[Math.floor(.5*values.length)],p95:values[Math.floor(.95*values.length)]}
 }
 console.log(JSON.stringify({version:index?'current':'baseline',step:stats(0),sight:stats(1)}))
}
