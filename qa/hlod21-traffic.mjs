// node --no-maglev qa/hlod21-traffic.mjs [--baseline=../19.5]
// Full-size deterministic CPU replay. This measures simulation and matrix
// submission preparation only. It is neither a renderer nor a browser FPS test.
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {resolve} from 'node:path'
import {pathToFileURL, fileURLToPath} from 'node:url'
import * as T from 'three'

const root=fileURLToPath(new URL('../',import.meta.url))
globalThis.location=new URL('./local.html',import.meta.url)
const baseline=process.argv.find(s=>s.startsWith('--baseline='))?.slice(11)
const frames=960
function measure(values){
 const s=values.slice().sort((a,b)=>a-b)
 return {p50:+s[s.length>>1].toFixed(4),p95:+s[Math.floor(s.length*.95)].toFixed(4)}
}
const states=['free','waiting','yield','parked','pedestrian','bus','leader']
const signal=[null,'left','right','both']
function captureCars(flow,bus,storage,hash){
 let i=0
 for(const c of flow.cars){
   storage[i++]=c.id
   storage[i++]=c.x;storage[i++]=c.y;storage[i++]=c.z
   storage[i++]=c.yaw;storage[i++]=c.pitch;storage[i++]=c.roll
   storage[i++]=c.tx;storage[i++]=c.tz;storage[i++]=c.steer
   storage[i++]=c.s;storage[i++]=c.speed;storage[i++]=c.accel
   storage[i++]=c.k;storage[i++]=c.cap;storage[i++]=c.safe
   storage[i++]=c.stop;storage[i++]=c.stopped;storage[i++]=c.forced
   storage[i++]=c.dist;storage[i++]=c.brake;storage[i++]=c.updateAt
   storage[i++]=c.gate?.s;storage[i++]=c.priority?.s;storage[i++]=c.hash
   storage[i++]=states.indexOf(c.state);storage[i++]=signal.indexOf(c.signal)
   storage[i++]=c.root.visible;storage[i++]=!!c.visual
 }
 for(const g of flow.groups.values()){
   storage[i++]=g.chosen?.id;storage[i++]=g.score;storage[i++]=g.waiter?.id;storage[i++]=g.next?.id
   storage[i++]=g.owners.length
   for(const owner of g.owners)storage[i++]=owner.id
 }
 for(const c of bus.cars){
   storage[i++]=c.s;storage[i++]=c.x;storage[i++]=c.y;storage[i++]=c.z
   storage[i++]=c.yaw;storage[i++]=c.steer;storage[i++]=c.speed;storage[i++]=c.accel
   storage[i++]=c.next;storage[i++]=c.brake;storage[i++]=c.doors;storage[i++]=c.hold
   storage[i++]=c.station?.s;storage[i++]=c.delay;storage[i++]=c.root.visible
 }
 assert.ok(i<=storage.length)
 hash.update(storage.subarray(0,i))
}
function captureMatrices(scene,hash){
 scene.updateMatrixWorld(true)
 scene.traverseVisible(o=>{
   if(o.isInstancedMesh){
     hash.update(o.name+' '+o.count)
     hash.update(o.instanceMatrix.array.subarray(0,o.count*16))
     if(o.instanceColor)hash.update(o.instanceColor.array.subarray(0,o.count*3))
     if(o.userData.afWeights)hash.update(o.userData.afWeights.subarray(0,o.count))
   }else if(o.isMesh){
     hash.update(o.name)
     hash.update(Float64Array.from(o.matrixWorld.elements))
   }
 })
}
async function replay(folder){
 const load=name=>import(pathToFileURL(resolve(folder,'game',name+'.js')).href)
 const {survey}=await load('metro/survey'),{streetFlow}=await load('world/flow')
 const {createShuttle}=await load('world/line17'),{skyway}=await load('metro/viaduct')
 const plan=survey(),scene=new T.Scene(),bus=createShuttle(scene,[]),road=skyway({contacts:[],cells:{scene}})
 const parked=Array.from({length:20},(_,i)=>({
   x:435+i*5,z:-45,y:0,id:'park'+i,seed:3*i,kind:i%3?'sedan':'van',parked:true
 }))
 const flow=streetFlow(scene,bus,parked,plan)
 const hash=createHash('sha256'),matrices=createHash('sha256')
 const peak=flow.cars.length,storage=new Float64Array(peak*32+flow.groups.size*5+bus.cars.length*15)
 const camera=new T.PerspectiveCamera(59,16/9,.1,12900)
 const people=Array.from({length:1064},(_,i)=>({
    x:-710+(i*73)%1800,z:-913+(i*13)%1100,y:0,radius:.33
 }))
 const viewer={x:445,y:0,z:-48,status:'free'}
 const blockers=[{x:434,y:.1,z:-41,radius:2.33},{x:445,y:.1,z:-48,radius:.4}]
 let clock=9.4,near=0,gestures=0,updates=0
 const timings={logic:[],draw:[],bus:[],express:[]}
 for(let i=0;i<frames;i++){
   const dt=i%80===0?1/30:i%9===0?1/80:1/60
   clock+=dt
   const night=i>=420
   const x=i>=615&&i<740?1620:445,z=i>=615&&i<740?-865:-48
   viewer.x=x+Math.sin(i/80)*33
   viewer.z=z+Math.cos(i/67)*17
   viewer.y=i>648&&i<690?244:0
   viewer.status=viewer.y>0?'air':i>=311&&i<451?'ride':'free'
   camera.position.set(viewer.x+Math.sin(i*.031)*4,viewer.y+3,viewer.z+5)
   if(i===504||i===610){camera.fov=i===504?38:59;camera.updateProjectionMatrix()}
   if(i===352||i===477||i===600||i===763)flow.setDensity(i===352?1:i===477?0:2,viewer)
   for(let j=0;j<20;j++){
     people[j].x=x-25+j*2.4
     people[j].z=z+Math.sin(j+i*.02)*23
   }
   const t=performance.now()
   bus.step(dt,clock,viewer,night,people,blockers)
   const b=performance.now()
   flow.update(dt,clock,viewer,night,people,blockers)
   const c=performance.now()
   flow.draw(viewer,camera)
   const d=performance.now()
   road.cars.update(clock)
   const e=performance.now()
   if(i>=180&&flow.cars.length===peak){
     timings.bus.push(b-t);timings.logic.push(c-b);timings.draw.push(d-c);timings.express.push(e-d)
   }
   updates+=flow.cars.length
   near=Math.max(near,flow.stats().near)
   gestures+=flow.cars.some(c=>c.brake&&c.signal)?1:0
   captureCars(flow,bus,storage,hash)
   hash.update(JSON.stringify(flow.stats()))
   if(i%13===0||i>605&&i<622)captureMatrices(scene,matrices)
 }
 const report={frames,updates,peak,junctions:flow.groups.size,lines:flow.plans.length,
   express:road.cars.count,service:bus.cars.length,near,gestures,
   trajectory:hash.digest('hex'),matrices:matrices.digest('hex')}
 const cpuOnly=Object.fromEntries(Object.entries(timings).map(([key,values])=>[key,measure(values)]))
 flow.dispose();bus.dispose()
 return {report,cpuOnly}
}
const before=baseline?await replay(resolve(baseline)):null
const after=await replay(root)
if(before)assert.deepEqual(after.report,before.report)
assert.ok(after.report.peak>1000&&after.report.near>1&&after.report.gestures>0)
console.log(JSON.stringify({
 checked:before?'per-tick trajectory, occupancy and visual transforms':'self-check',
 ...after.report,before:before?.cpuOnly,after:after.cpuOnly
},null,2))
