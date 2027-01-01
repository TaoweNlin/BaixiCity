// Replays the 4,944 registered cell footprints, actor path and draw policies.
// The factories are lightweight stand-ins. Step deadlines use deterministic
// clock samples, CPU measurements use an independent host clock.
import {readFileSync,existsSync} from 'node:fs'
import {resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
import {setPriority,constants} from 'node:os'
import assert from 'node:assert/strict'
import {Scene,Group,PerspectiveCamera} from 'three'
import {createWasmRuntime,createStreamKernelAdapter} from '@arcforge2/wasm'
import {CellSet} from '../game/pipeline/sectors.js'
try{setPriority(0,constants.priority.PRIORITY_BELOW_NORMAL)}catch{}
const option=(key,def)=>process.argv.find(s=>s.startsWith('--'+key+'='))?.slice(key.length+3)??def
const ref=option('before','../19.5/game/pipeline/sectors.js')
const {CellSet:Original}=await import(pathToFileURL(resolve(ref)))
const perf=process.argv.includes('--bench')
const count=+option('frames',perf?1650:760)
const map=option('map','output/live21/reserve1.map.json')
const trace=option('trace',map.replace('.map.json','.json'))
const cards=existsSync(map)?JSON.parse(readFileSync(map,'utf8').replaceAll(':Infinity',':1e999')):
  Array.from({length:4944},(_,i)=>({id:'sector/'+i,x:445+((i*577)%4200-2120)*.45,y:i%5,z:-43+((i*89)%2274-1135),
    radius:4+i%27,reach:i%31?128+i%565:Infinity,high:25+i%72,mid:87+i%99,base:i%11?2:0,skyline:i%9===0,run:i%183===0,step:i%159===0,held:[]}))
const steps=existsSync(trace)?JSON.parse(readFileSync(trace)).segments.flatMap(s=>s.observed?.stages||[]):[]
const wasm=createStreamKernelAdapter(await createWasmRuntime().load({id:'stream',bytes:readFileSync('packages/wasm/kernels/stream.wasm')}))
let deadline=0
const real=performance.now.bind(performance)
Object.defineProperty(performance,'now',{value:()=>{deadline+=.23;return deadline}})
function scenario(Type){
 const scene=new Scene(),set=new Type(scene),events=[]
 for(let i=0;i<cards.length;i++){
   const c=cards[i]
   function make(level){
     const root=new Group()
     root.name=i+'.'+level
     events.push('make/'+root.name)
     return {root,dispose(){events.push('dispose/'+root.name)}}
   }
   if(c.step)make.steps=function*(level){for(let j=0;j<4;j++)yield j;return make(level)}
   set.add({...c,make,run:c.run?(v,dt,clock,p,night,d)=>events.push('run/'+v.root.name+'/'+d):null})
   const cell=set.cells[i]
   for(let j=0;j<c.base;j++)if(c.held[j])cell.versions[j]=make(j)
 }
 const time=[],cam=new PerspectiveCamera(67,16/9,.1,13980)
 let totals=0
 function tick(i,x,z,y,angle,quality,fov,lite,scope,flight,horizon,dt,pack){
   cam.position.set(x+Math.sin(angle)*4.31,y+1.55,z+Math.cos(angle)*4.31)
   cam.lookAt(x,y+.73,z)
   cam.fov=fov;cam.updateProjectionMatrix()
   Object.assign(cam.userData,{updateStep:dt,reach:horizon,bxLite:lite,scope,flying:flight})
   const player={x,z}
   events.length=0
   deadline=0
   const t=real()
   set.prepare(cam,player,pack,quality)
   const elapsed=real()-t
   if(i>=150)time.push(elapsed)
   totals+=set.stats.active
   if(!perf)set.update(dt,i/60,player,i%7===0)
 }
 return {set,scene,time,events,tick,get totals(){return totals}}
}
const old=scenario(Original),next=scenario(CellSet)
const describe=(q)=>{
  const values=q.time.sort((a,b)=>a-b)
  return [.5,.95,.99].map(k=>+values[Math.floor(k*values.length)].toFixed(5))
}
let checked=0
function verify(i){
 const a=old.set,b=next.set
 assert.deepEqual(old.events,next.events,'event order at '+i)
 assert.deepEqual(old.scene.children.map(v=>v.name),next.scene.children.map(v=>v.name),'display order '+i)
 assert.deepEqual(a.queue.map(q=>q.id),b.queue.map(q=>q.id),'queue order '+i)
 assert.deepEqual(a.stats.levels,b.stats.levels)
 for(const k of ['visible','active','queued','built','fades'])assert.equal(a.stats[k],b.stats[k],k+' '+i)
 assert.equal(a.approach.best?.id,b.approach.best?.id)
 for(let k=0;k<a.cells.length;k++){
    const x=a.cells[k],y=b.cells[k]
    if(x.level!==y.level||x.target!==y.target||x.distance!==y.distance||x.inView!==y.inView||x.used!==y.used||
        x.fade!==y.fade||x.reversed!==y.reversed||x.score!==y.score||x.active?.root.name!==y.active?.root.name||
        x.previous?.root.name!==y.previous?.root.name||x.outer?.word!==y.outer?.word||
        !!x.versions[0]!==!!y.versions[0]||!!x.versions[1]!==!!y.versions[1])throw Error('frame '+i+' cell '+k+' '+x.id+' changed')
    checked++
 }
}
for(let i=0;i<count;i++){
 const step=steps[i%steps.length]
 let x=step?.x??445+33*Math.sin(i/124),z=step?.z??-43+17*Math.cos(i/217),y=0,angle=step?.yaw??i*.017
 let fov=66,quality='high',lite=false,flight=false,scope=false,horizon=13980,dt=1/60,pack=wasm
 if(!perf){
   angle=i*.053
   if(i>=191&&i<267){x=2204+Math.sin(i*.01)*200;z=-899;y=93+53*Math.sin(i*.02);flight=true}
   if(i>=432&&i<492){x=-894;z=-640;y=17;flight=true}
   if(i%149===0)dt=0
   if(i%233<42){quality='low';horizon=2350}
   if(i%131<22)quality='medium'
   if(i%189<52){scope=true;fov=31}
   if(i%113<18)lite=true
   if(i%173<3)pack=null
 }
 const first=i&1?old:next,second=first===next?old:next
 first.tick(i,x,z,y,angle,quality,fov,lite,scope,flight,horizon,dt,pack)
 second.tick(i,x,z,y,angle,quality,fov,lite,scope,flight,horizon,dt,pack)
 if(!perf||i%180===101)verify(i)
}
assert.equal(old.totals,next.totals)
console.log(JSON.stringify({map:existsSync(map),count,cells:cards.length,checked,average:Math.round(old.totals/count),
  cpuMs:{baseline:describe(old),current:describe(next)}}))
