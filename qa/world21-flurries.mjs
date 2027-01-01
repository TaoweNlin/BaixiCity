// node --no-maglev qa/world21-flurries.mjs --baseline=../19.5
// Synthetic trees at the bookshop and a deliberately overfull grove; the
// drift, roadside search, kick simulation and instancing are the game code.
import {strict as assert} from 'node:assert'
import {resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
import {Scene,Vector3} from 'three'
globalThis.location=new URL('./local.html',import.meta.url)
const arg=(name,defaultValue)=>process.argv.find(v=>v.startsWith('--'+name+'='))?.slice(name.length+3)??defaultValue
const base=await import(pathToFileURL(resolve(arg('baseline','../19.5'),'game/world/flurries.js')))
const next=await import('../game/world/flurries.js')
const trees=[],extra=[]
for(let i=0;i<15;i++){
 if(i===9||i===12)continue
 const x=445+((i%5)-2)*9.2,z=-48+(Math.floor(i/5)-1)*13.3
 if(i%3===0)extra.push({x,y:.03,z,kind:i===0?'golden':'cherry',size:1.05})
 else trees.push({id:'tree',x,y:.03,z,species:i%4===0?'golden':i%2===0?'weeping':'cherry',h:3.26})
}
for(let i=0;i<40;i++)trees.push({id:'tree',x:551+(i%8)*2.6,y:.071,z:-53+Math.floor(i/8)*2.87,species:'cherry',h:3.97})
const a={x:445,y:.04,z:-48,yaw:1.3,speed:2.1,status:'free'}
const climate={rain:0,wet:0},eye=new Vector3()
const views=[base,next].map(mod=>{
 const scene=new Scene(),calls=[]
 function floor(x,z,y){calls.push(x,z,y);return .09*Math.sin(x*.8)+y+z*.002}
 const petals=mod.createFlurries(scene,trees,floor,extra)
 const mesh=scene.children[0]
 return {petals,mesh,calls,cost:[]}
})
const [old,now]=views
const asBytes=(attr,n)=>Buffer.from(attr.array.buffer,attr.array.byteOffset,n*attr.itemSize*attr.array.BYTES_PER_ELEMENT)
let tested=0,kicked=0,full=0,empty=0,samples=0
function check(clock,quality,camera){
 for(const {petals,calls} of views){
   calls.length=0;petals.draw(clock,a,climate,quality,camera)
 }
 assert.deepEqual(now.calls,old.calls,'floor sample order and subpixel position')
 assert.deepEqual(now.petals.stats(),old.petals.stats())
 const n=old.mesh.count
 assert.equal(now.mesh.count,n)
 assert.equal(now.mesh.visible,old.mesh.visible)
 for(const field of ['instanceMatrix','instanceColor']){
   const expected=old.mesh[field],actual=now.mesh[field]
   assert.equal(expected.version,actual.version)
   if(!asBytes(expected,n).equals(asBytes(actual,n))){
     const i=expected.array.findIndex((x,i)=>!Object.is(x,actual.array[i]))
     throw Error(field+' frame='+tested+', tick='+clock+', i='+i+', '+expected.array[i]+' vs '+actual.array[i])
   }
 }
 tested++;kicked+=old.petals.stats().lofted;full+=n===1192;empty+=n===0;samples+=n
}
let clock=0
for(let i=0;i<1300;i++){
 clock+=i%79===0?.167:i%11===0?1/120:1/60
 a.x=(i>=720&&i<825?561:i>=1010&&i<1030?-1468:445)+Math.sin(i*.037)*11
 a.z=-48+Math.cos(i*.061)*3.9
 a.yaw=i*.017;a.y=i%433>413?5.1:.04
 a.speed=i<30?0:i%160<80?4:17.7
 a.status=i%164<100?'free':i%164<130?'ride':'drive'
 climate.wet=i%305<110?0:i%305<180?.891:.501
 climate.rain=i%155<63?1:Math.abs(Math.sin(i*.011))
 eye.set(a.x+.2,a.y+(i%31<8?.01:1.52),a.z-.17)
 const quality=i<325||i>=655?'high':i<450?'low':'medium'
 check(clock,quality,i%57<8?null:eye)
 if(i%107===0)check(clock,quality,eye)
 if(i%151===0)check(clock,quality==='low'?'medium':'low',eye)
}
for(const t of [-1.1,0,2.31,1e5,1e6+1/60,132.457])check(t,'high',eye)
assert.ok(kicked>0&&full>0&&empty>0)
let particles=0
const frames=+arg('frames',3600),travel=process.argv.includes('--travel')
for(let j=-700;j<frames;j++){
 clock+=1/60
 a.x=travel?501-59*Math.cos(j/114):445+Math.sin(j/78)*4
 a.z=-48+Math.cos(j/71)*4
 a.yaw=j*.037;a.speed=4.11;a.status='free';a.y=.042
 climate.wet=j%870<500?.078:.95;climate.rain=j%870<500?0:.84
 eye.set(a.x+.7,a.y+1.52,a.z-.62)
 for(let k=0;k<2;k++){
   const v=views[(j+k)&1]
   v.calls.length=0
   const t=performance.now()
   v.petals.draw(clock,a,climate,'high',eye)
   const elapsed=performance.now()-t
   if(j>=0)v.cost.push(elapsed)
 }
 if(j>=0)particles+=now.mesh.count
}
function measure(v){
 const times=v.cost.sort((a,b)=>a-b),q=k=>+times[Math.floor(times.length*k)].toFixed(5)
 return {p50:q(.5),p95:q(.95),p99:q(.99)}
}
console.log(JSON.stringify({tested,instances:samples,kicked,full,empty,frames,travel,perDraw:Math.round(particles/frames),cpuMs:{before:measure(old),after:measure(now)}}))
for(const v of views)v.petals.dispose()
