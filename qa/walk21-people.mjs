// Compare the complete logical population every tick. Provide a preserved
// source tree with --against=... or an isolated module with --module=....
import {Group} from 'three'
import {pathToFileURL} from 'node:url'
import {resolve} from 'node:path'
import {strict as assert} from 'node:assert'
globalThis.location={hash:'',href:'file:///walk21.html',search:''}
const arg=name=>process.argv.find(x=>x.startsWith('--'+name+'='))?.slice(name.length+3)
const frames=+(arg('frames')??1250)
const vary=process.argv.includes('--vary')
const dense=process.argv.includes('--dense')
const ref=arg('module'),here=pathToFileURL(resolve('.')+'/')
async function setup(root,snapshot){
 const [{crowd},{Ground},{box}]=await Promise.all([
  import(snapshot?pathToFileURL(resolve(snapshot)):new URL('game/client/people.js',root)),
  import(new URL('game/client/ground.js',root)),import('@arcforge2/physics')])
 const obstacles=[]
 const center={x:445,z:-43}
 for(let i=0;i<(dense?850:89);i++){
   const a=i*.871
   obstacles.push({x:center.x+Math.cos(a)*(i%19)*3.17,y:i%11?0:4,z:center.z+Math.sin(a)*(i%23)*2.71,
     yaw:.7*a,w:.415+i%3*.23,d:.316+i%5*.15,h:2,id:i%7?'post':'door-lane'})
 }
 const world=new Ground(obstacles)
 const city={mart:{anchors:{clerk:{x:0,z:0,yaw:0}}},noReflection:[],climate:{rain:0,sheet:{shelter:(x,y,z)=>Math.abs(x-445)<1&&z<-35}}}
 const people=crowd(new Group(),city,world)
 const blockers=['traffic','scooter','traffic','coupe','traffic','traffic','traffic','traffic','traffic','door-custom']
 for(let i=0;i<156;i++){
   const a=.646*i
   world.dynamic.push(box({x:center.x+30*Math.cos(a),y:0,z:center.z+30*Math.sin(a),w:.97,d:2.01,h:1.27,
       yaw:a,id:blockers[i%blockers.length],mask:i%7?1:2}))
 }
 const player={...center,y:0}
 let clock=0
 const timings=[],peaks=[],sleep=[],rain=[]
 function run(i){
   const a=i*.037
   player.x=center.x+8*Math.cos(a)
   player.z=center.z+15*Math.sin(a)
   player.vx=3.3*Math.sin(a);player.vz=-2*Math.cos(a)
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
   const dt=vary&&i%51===31?1/37:1/60
   const start=performance.now()
   people.step(dt,clock+=dt,player)
   const ms=performance.now()-start
   if(i>=240){timings.push(ms);(i%8===7?peaks:sleep).push(ms);if(city.climate.rain)rain.push(ms)}
 }
 const report=()=>{
   const describe=times=>{
     times.sort((a,b)=>a-b)
     const q=x=>+times[Math.floor(times.length*x)].toFixed(5)
     return {p50:q(.5),p95:q(.95),p99:q(.99)}
   }
   return {total:describe(timings),commit:describe(peaks),sleep:describe(sleep),rain:describe(rain)}
 }
 return {people,run,report}
}
const old=await setup(ref?here:pathToFileURL(resolve(arg('against')||'../19.5')+'/'),ref)
const current=await setup(here)
let compared=0
const fields=['x','z','y','yaw','speed','vx','vz','phase','turn','corner','mode','wave','umbrella','tuck','rest','debt','distance','seconds','avx','avz','shift','side','lock','seed']
for(let i=0;i<frames+240;i++){
 for(const p of i%2?[current,old]:[old,current])p.run(i)
 const a=old.people,b=current.people
 assert.equal(a.all.length,b.all.length);assert.equal(a.nearby.length,b.nearby.length)
 for(let k=0;k<a.nearby.length;k++)assert.equal(a.nearby[k].seed,b.nearby[k].seed)
 for(let k=0;k<a.all.length;k++){
   const x=a.all[k],y=b.all[k]
   const same=Object.is(x.x,y.x)&&Object.is(x.z,y.z)&&Object.is(x.y,y.y)&&Object.is(x.yaw,y.yaw)&&Object.is(x.speed,y.speed)&&
    Object.is(x.vx,y.vx)&&Object.is(x.vz,y.vz)&&Object.is(x.phase,y.phase)&&Object.is(x.turn,y.turn)&&x.corner===y.corner&&
    x.mode===y.mode&&x.wave===y.wave&&x.umbrella===y.umbrella&&x.tuck===y.tuck&&x.rest===y.rest&&x.debt===y.debt&&
    x.distance===y.distance&&x.seconds===y.seconds&&Object.is(x.avx,y.avx)&&Object.is(x.avz,y.avz)&&x.shift===y.shift&&
    x.side===y.side&&x.lock===y.lock&&x.seed===y.seed&&x.neighbour?.seed===y.neighbour?.seed
   if(!same){
      for(const f of fields)assert.equal(x[f],y[f],'tick '+i+', agent '+k+', '+f)
      assert.equal(x.neighbour?.seed,y.neighbour?.seed)
   }
   compared++
 }
}
console.log(JSON.stringify({frames,vary,dense,compared,walkers:current.people.all.length,near:current.people.nearby.length,before:old.report(),after:current.report()}))
