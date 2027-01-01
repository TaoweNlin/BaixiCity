// Local route streaming regression. Preserve assigned numbers, order and
// every generated start position as service blocks are added and removed.
import assert from 'node:assert/strict'
import {resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
globalThis.location={hash:'',href:'file:///walk21.html',search:''}
const source=process.argv.find(v=>v.startsWith('--before='))?.slice(9)||'../19.5/game/client/district-crowds.js'
const baseline=await import(pathToFileURL(resolve(source)))
const current=await import('../game/client/district-crowds.js')
const {survey}=await import('../game/metro/survey.js')
const {roadAt}=await import('../game/metro/curvature.js')
const {cornerLimits}=await import('../game/client/sidewalk.js')
const {Ground}=await import('../game/client/ground.js')
const plan=survey()
// survey() installs cuts in its own module graph. An independently loaded
// reference release must prepare that same terrain before sampling it.
if(source.replaceAll('\\','/').endsWith('client/district-crowds.js')){
 const old=await import(new URL('../metro/survey.js',pathToFileURL(resolve(source))))
 old.survey()
}
const stops=plan.roads.filter(r=>!r.link&&!r.pass&&r.length>75).map(r=>roadAt(r,r.length/2)).filter(p=>p.x>1200||p.x<-1050||p.z<-1300)
const make=(route,role,style,seed)=>{
 const cap=1.44*(.955+(seed%13)*.008)
 return {route,role,style,seed,cap,bends:cornerLimits(route,cap,seed)}
}
const totals=[baseline,current].map(module=>{
 const removed=[],actors=Array.from({length:1190},(_,i)=>({x:445+125*Math.sin(i),z:-44+85*Math.cos(i)}))
 const world=new Ground([])
 const jobs=module.footServices(plan,world,make,n=>removed.push(n.citizen))
 return {actors,jobs,removed,cost:[]}
})
let calls=0,compared=0
for(let i=0;i<120;i++){
 const p=stops[(Math.floor(i/4)*227+37)%stops.length]
 const player={x:p.x+(i%4)*19,z:p.z-(i%4)*11}
 const level=(i/12|0)%3
 for(let j=0;j<2;j++){
   const state=totals[(j+i)&1]
   state.removed.length=0
   const start=performance.now()
   state.jobs.update(player,i*1.79,level,state.actors)
   const ms=performance.now()-start
   if(i>=12)state.cost.push(ms)
 }
 const [a,b]=totals
 assert.deepEqual(a.removed,b.removed)
 assert.equal(a.actors.length,b.actors.length)
 assert.equal(a.jobs.active,b.jobs.active)
 for(let k=1190;k<a.actors.length;k++){
   const n=a.actors[k],m=b.actors[k]
   for(const key of ['seed','citizen','layer','role','style','x','y','z','yaw','phase','corner','cap'])assert.equal(n[key],m[key],'tick '+i+' walker '+k+' '+key)
   compared++
 }
 calls++
}
assert.ok(compared>200)
console.log({compared,calls,roadCount:stops.length,serviceMs:totals.map(({cost})=>{
 cost.sort((a,b)=>a-b)
 return {p50:cost[54],p95:cost[102],p99:cost[106]}
})})
