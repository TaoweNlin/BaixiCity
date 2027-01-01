// CPU-only fixed-step test. node --no-maglev qa/traffic21-wasm.mjs 410 650
import assert from 'node:assert/strict'
globalThis.location=new URL('./local.html',import.meta.url)
const W=new URL('../game/',import.meta.url)
const load=path=>import(new URL(path,W))
const {survey}=await load('metro/survey.js')
const {regionalLines}=await load('metro/transit.js')
const {districtLines}=await load('estuary/east/mobility.js')
const {makeMotion}=await load('pipeline/mobility.js')
const plans=[...districtLines(),...regionalLines(survey(),{connectors:true})].map(p=>({...p,count:Math.max(p.count,Math.min(Math.floor(p.path.length/22),Math.ceil(p.count*(p.path.regional?1.72:1.51))))}))
globalThis.location.search='?traffic21=0'
const ref=makeMotion(plans)
assert.equal(ref.solver.kind,'js')
globalThis.location.search=''
const fast=makeMotion(plans)
assert.equal(fast.solver.kind,'wasm-f64')
const player={x:445,z:-42,y:0,status:'free'}
const objects=[{x:442,z:-46,y:0,radius:.75,halfLength:1.7},{x:440,z:-47,y:.2}]
const external=Array.from({length:15},(_,i)=>({x:405+(i*25)%80,z:-70+3*i,y:0,radius:1.22,halfLength:3.1}))
const people=Array.from({length:1060},(_,i)=>({x:-710+(i*73)%1800,z:-913+(i*13)%1100,y:0,radius:.33}))
const fields=['id','x','y','z','s','dist','speed','yaw','pitch','roll','safe','stop','forced','priority','brake','stopped','accel','state','gate','signal','hash','updateAt','node','k','cap']
let checks=0,queueChecks=0,clock=8.47
const states=new Set()
function validate(step){
  assert.equal(fast.tick,ref.tick)
  assert.equal(fast.cars.length,ref.cars.length)
  for(let j=0;j<ref.cars.length;j++){
    const a=ref.cars[j],b=fast.cars[j]
    for(const f of fields){
      if(!Object.is(a[f],b[f])){
        console.error({step,j,id:a.id,field:f,original:a[f]?.s??a[f],value:b[f]?.s??b[f],line:a.plan,s:a.s,ds:a.speed,dist:a.dist})
        throw Error('State mismatch')
      }
    }
    if(a.root.visible!==b.root.visible)throw Error('Visibility mismatch')
    checks+=fields.length+1
    states.add(a.state)
  }
  assert.equal(ref.local.length,fast.local.length)
  for(let k=0;k<ref.local.length;k++)assert.equal(ref.local[k].id,fast.local[k].id)
  for(const [key,g] of ref.groups){
    const h=fast.groups.get(key)
    if(g.chosen?.id!==h.chosen?.id||!Object.is(g.score,h.score)||g.waiter?.id!==h.waiter?.id||g.next?.id!==h.next?.id||
       g.owners.length!==h.owners.length||g.owners.some((v,k)=>v.id!==h.owners[k].id)){
      console.error({step,key})
      throw Error('Gate mismatch')
    }
    queueChecks++
  }
}
function inputs(i,verify){
   const dt=verify?(i%107===5?1/30:i%31===3?1/90:1/60):1/60
   clock+=dt
   player.x=445+33*Math.sin(i/80);player.z=-43+17*Math.cos(i/67);player.status='free';player.y=0
   if(verify){
     const c=ref.cars[Math.floor(i/47)%ref.cars.length]
     player.x=c.x+c.tx*(i%4?4:15);player.z=c.z+c.tz*5;player.y=c.y
     player.status=['free','ride','bus','air','free','drive','tram','ferry','seaRide'][Math.floor(i/61)%9]
     for(let j=0;j<external.length;j++){const b=external[j];b.x=player.x+j*3.45-13;b.z=player.z+Math.sin(i*.069)*7;b.y=player.y}
     objects[0].x=player.x-3;objects[0].z=player.z+6;objects[0].y=player.y
     objects[1].x=player.x+.2;objects[1].z=player.z+1.046;objects[1].y=player.y
     const density=i%457===96?0:i%457===162?1:i%457===221?2:undefined
     if(density!==undefined)for(const m of [ref,fast])m.setDensity(density,player)
   }
   for(let j=0;j<68;j++){const p=people[j];p.x=player.x-87+j*2.4;p.z=player.z+Math.sin(j+i*.02)*23;p.y=player.y}
   return dt
}
const timings=[[],[]],models=[ref,fast]
function run(i,dt,record){
   for(let j=0;j<2;j++){
     const k=(i+j)&1,m=models[k],before=performance.now()
     m.step(dt,clock,player,people,objects,external)
     const elapsed=performance.now()-before
     if(record)timings[k].push(elapsed)
   }
}
const verify=+(process.argv[2]||380),count=+(process.argv[3]||750),warm=240
for(let i=0;i<verify;i++){run(i,inputs(i,true),false);validate(i)}
for(const m of [ref,fast])m.setDensity(2,player)
for(let i=0;i<warm;i++)run(i,inputs(i,false),false)
validate(verify+warm)
for(let i=0;i<count;i++)run(i,inputs(i+warm,false),true)
validate(verify+warm+count)
function stats(a){
 const sorted=a.slice().sort((a,b)=>a-b),q=f=>+sorted[Math.floor(a.length*f)].toFixed(5)
 return {p50:q(.5),p95:q(.95),p99:q(.99),mean:+(a.reduce((x,y)=>x+y)/a.length).toFixed(5)}
}
const {steps,arenaBytes,sharedBytes}=fast.solver.stats
assert.equal(steps,verify+count+warm)
assert.ok(sharedBytes>0&&arenaBytes>sharedBytes)
const report={arenaBytes,sharedBytes,extraBytes:arenaBytes-sharedBytes,cars:fast.cars.length,queues:fast.groups.size,states:[...states],verify,checks,queueChecks,
  count,js:stats(timings[0]),wasm:stats(timings[1])}
// Exceed the observation table once, then keep running on the original JS
// solver at the same simulation tick, including any outstanding reservations.
const extra=Array(4097).fill({x:1e4,z:1e4})
for(const m of models)m.step(1/60,clock,player,extra,objects,external)
assert.equal(fast.solver.kind,'js')
validate(-1)
for(let i=0;i<60;i++){
  run(i,inputs(i,false),false)
  validate(-i-2)
}
console.log(JSON.stringify({...report,fallbackSteps:61}))
