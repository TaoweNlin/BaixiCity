// node --no-maglev qa/world21-shuttle.mjs --before=../19.5/game/world/line17.js
// Deliberately excludes renderer and full network cost. Includes an interrupted
// group of ticks, entry/exit from the visibility rectangle, and a boarding hold.
import {strict as assert} from 'node:assert'
import {createHash} from 'node:crypto'
import {resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
import {Scene} from 'three'
globalThis.location=new URL('./local.html',import.meta.url)
const before=process.argv.find(s=>s.startsWith('--before='))?.slice(9)||'../19.5/game/world/line17.js'
const initial=await import(pathToFileURL(resolve(before)))
const current=await import('../game/world/line17.js')
const cases=[initial,current].map(m=>{const scene=new Scene();return {scene,bus:m.createShuttle(scene,[]),cost:[],tick:[],draw:[],stats:{}}})
function state(target,tick,draw){
 const {scene,bus}=target
 const logical=target.logic,view=target.render
 const numbers=[]
 for(const car of bus.cars){
   const {vehicle:v}=car
   numbers.push(car.s,car.x,car.y,car.z,car.k,car.cap,car.yaw,car.steer,car.dx,car.speed,car.accel,car.next,
     car.brake,car.doors,car.hold,car.delay,car.routeDirection,car.station?.s,car.root.visible,car.clock,car.lights)
   for(const o of [car.root,v.frame,v.chassis,v.handle,v.driverDoor,v.steering]){
     if(o)numbers.push(...o.position.toArray(),...o.quaternion.toArray())
   }
   if(v.grips)numbers.push(...v.grips.left.toArray(),...v.grips.right.toArray())
   if(v.cockpit)numbers.push(v.cockpit.display.speed,v.cockpit.display.rpm)
   const lamps=v.headlights
   numbers.push(lamps.enabled,lamps.brake)
 }
 for(const b of bus.stops){
   const {bus:coach,open,eta}=bus.service(b.id)
   if(open)target.stats.open=(target.stats.open||0)+1
   numbers.push(coach.seed,open,eta)
 }
 logical.update(Float64Array.from(numbers))
 if(!draw)return
 scene.updateMatrixWorld(true)
 scene.traverse(o=>{
   if(!o.isMesh&&!o.name.startsWith('BX headlamp'))return
   view.update(Float64Array.from(o.matrixWorld.elements))
   if(o.isInstancedMesh)view.update(o.instanceMatrix.array)
 })
}
const people=Array.from({length:1064},(_,i)=>({x:-710+(i*73)%1800,z:-913+(i*13)%1100,y:0,radius:.33}))
const blockers=[{x:434,y:.1,z:-41,radius:2.33},{x:445,y:.1,z:-48,radius:.4}]
const player={x:445,y:0,z:-48,status:'free'}
let clock=0,interrupts=0
for(const target of cases){target.logic=createHash('sha256');target.render=createHash('sha256')}
const verify=1200
const total=verify+Math.max(1,Number(process.argv.find(s=>s.startsWith('--ticks='))?.slice(8)||3600))
for(let i=0;i<total;i++){
 const dt=i%147===0?1/33:1/60
 clock+=dt
 const phase=i%900,x=phase>=574&&phase<669?1630:445,z=phase>=574&&phase<669?-865:-48
 player.x=x+Math.sin(i/80)*33;player.z=z+Math.cos(i/67)*17
 player.status=phase>336&&phase<460?'bus':'free'
 player.busTransfer=phase>322&&phase<=336
 for(let j=0;j<32;j++){
   people[j].x=x-25+j*2.4
   people[j].z=z+Math.sin(j+i*.02)*23
 }
 const present=i%5===0||i%5===2||i%5===4
 const interrupt=!present&&(i%17===0||i+1===verify)
 if(interrupt)interrupts++
 const show=present||interrupt
 for(let index=0;index<2;index++){
   const target=cases[(index+i)%2]
   const {bus}=target
   if(i===438)bus.buses[0].hold=10.55
   const t=performance.now()
   bus.step(dt,clock,player,i%440>200,people,blockers,present)
   if(show)bus.flush?.()
   const took=performance.now()-t
   if(i<verify)state(target,i,show)
   else if(phase<574||phase>=669){
      target.cost.push(took);(show?target.draw:target.tick).push(took)
   }
 }
}
const report=cases.map(t=>({motion:t.logic.digest('hex'),render:t.render.digest('hex'),...t.stats}))
assert.deepEqual(report[1],report[0])
assert.ok(report[0].open>0)
const measure=values=>{
 const sorted=values.slice().sort((a,b)=>a-b),n=sorted.length
 const q=k=>+sorted[Math.floor(n*k)].toFixed(5)
 return {n,p50:q(.5),p95:q(.95),mean95:+(sorted.slice(0,Math.floor(.95*n)).reduce((s,v)=>s+v,0)/Math.floor(.95*n)).toFixed(5)}
}
const cpu=cases.map(t=>({all:measure(t.cost),substep:measure(t.tick),present:measure(t.draw)}))
console.log(JSON.stringify({before,verify,total,interrupts,...report[0],cpu},null,2))
for(const t of cases)t.bus.dispose()
