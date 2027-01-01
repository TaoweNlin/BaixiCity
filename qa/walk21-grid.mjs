// Exact broad-phase verification at primary and secondary cell boundaries,
// changing doors, narrow alleys, overlapping floors and distant fallbacks.
import {strict as assert} from 'node:assert'
import {pathToFileURL} from 'node:url'
import {resolve} from 'node:path'
import {box} from '@arcforge2/physics'
globalThis.location={hash:'',href:'file:///walk21.html',search:''}
const file=process.argv.find(x=>x.startsWith('--before='))?.slice(9)
const baseline=await import(pathToFileURL(resolve(file||'../19.5/game/client/paths.js')))
const current=await import('../game/client/paths.js')
const {Ground}=await import('../game/client/ground.js')
const build=()=>{
 const solids=[]
 for(let i=0;i<3900;i++){
   const x=(i%73-36)*1.12,z=(Math.floor(i/73)-26)*1.26
   solids.push({x,z,w:.33+(i%7)*.101,d:.29+(i%13)*.222,y:i%4?.16:3.7,h:1.78,
     yaw:Math.PI*i*.417,id:i%27?'rail':'traffic',mask:i%19?7:2})
 }
 const ground=new Ground(solids)
 for(let i=0;i<90;i++)ground.dynamic.push(box({x:3.17*i,z:Math.sin(i*2)*4.57,w:.97,d:1.8+(i%11)*2,
   yaw:.67*i,h:1.7,id:i%4?'door'+i:'traffic',mask:i%9?1:2}))
 return ground
}
const ground=build(),next=current.walkField(ground)
const old=baseline.walkField?.(ground)
const eye={x:2,z:1}
const coords=new Float64Array(2460*4)
let checked=0,blocked=0
const costs=[[],[]]
for(let t=0;t<90;t++){
 for(let j=0;j<ground.dynamic.length;j+=2)ground.dynamic[j].z+=.23*Math.cos(t+j)
 for(let j=0;j<coords.length;j+=4){
   coords[j]=j<400?((j%88)-44)*.5+[0,.682,-.682,1e-9,-1e-9][(t+j)%5]:j%57===0?3.17*(t%80):26*Math.sin(j*.219+t*.4)
   coords[j+1]=j%3?0:4
   coords[j+2]=j<400?j%64-32+Math.sin(t)*.682:26*Math.cos(j*.31-t*.2)
   coords[j+3]=[.226,.249,.297,.5,.78][j/4%5]
 }
 const instances=[old?.reset(eye)??ground,next.reset(eye)],outputs=[new Uint8Array(coords.length/4),new Uint8Array(coords.length/4)]
 for(let k=0;k<2;k++){
   const id=(k+t)&1,obs=instances[id],out=outputs[id]
   const fn=id?current.walkClear:baseline.walkClear
   const start=performance.now()
   for(let j=0;j<coords.length;j+=4)out[j>>2]=fn(obs,coords[j],coords[j+1],coords[j+2],coords[j+3])
   if(t>=18)costs[id].push((performance.now()-start)/(coords.length/4)*1000)
 }
 assert.deepEqual(outputs[0],outputs[1])
 checked+=outputs[0].length;blocked+=outputs[0].length-outputs[0].reduce((n,v)=>n+v)
}
ground.combatSpace=Object.create(null)
assert.equal(next.reset(eye),ground)
console.log({checked,blocked,usPerCheck:costs.map(values=>values.sort((a,b)=>a-b)[values.length>>1])})
