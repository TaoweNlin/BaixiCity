// Host-only replay at a scale comparable to the bookshop probe. No GPU
// work, driver encoding or WebGPU timings are represented by this result.
import assert from 'node:assert/strict'
import {MultiDraw} from '../packages/streaming/src/multi-draw.js'

const device={
 createBuffer:({size,usage})=>({size,usage,getMappedRange(){},unmap(){},destroy(){}}),
 createShaderModule:()=>({}),
 createComputePipeline:()=>({getBindGroupLayout:()=>({})}),
 createBindGroup:d=>d,
 queue:{writeBuffer(){}}
}
const stream={ring:[],opaque:[],commands:{buffer:{}},useIndirect:true,bundleEpoch:0,assets:{neutral:{}}}
const c=new MultiDraw(device)
const material=i=>({bind:{},multi(){return this.pipe},pipe:{},detailed:i%3>0,live:true})
const candidates=2028,total=3295
const mats=Array.from({length:73},(_,i)=>material(i))
for(let i=0;i<total;i++){
 const vertices=230+i%21,count=420+i%6*3
 const geo={vertices,count,channels:i<candidates?0:4,g:{}}
 if(i<candidates){
   const vb=new Uint8Array(vertices*32),ids=new Uint16Array(count)
   for(let j=0;j<count;j++)ids[j]=(j+1)%vertices
   c.capture(geo,vb,ids)
 }
 const b={key:'d'+i,index:i,n:i%23?1:0,start:0,length:count,geo,mat:mats[Math.floor(i/29)%73]}
 stream.ring.push(b);stream.opaque.push(b)
}
let staged=0
do{
 c.prepare(stream);staged++
}while(c.stats.waiting&&staged<66)
assert.ok(c.stats.saved>1850)
const measure=(change,n)=>{
 const times=[]
 for(let i=0;i<n+180;i++){
   change?.(i)
   const t=performance.now()
   c.prepare(stream)
   const elapsed=performance.now()-t
   if(i>=180)times.push(elapsed)
 }
 times.sort((a,b)=>a-b)
 return {medianMs:times[Math.floor(n*.5)],p95Ms:times[Math.floor(n*.95)]}
}
const stable=measure(null,2400)
const replacement=measure(()=>{stream.opaque=stream.opaque.slice()},1200)
let prior=2
const reshuffle=measure(i=>{
 stream.opaque[prior].n=1;prior=i%candidates;stream.opaque[prior].n=2
 stream.opaque=stream.opaque.slice()
},800)
console.log({staged,stable,replacement,reshuffle,summary:c.stats})
c.dispose()
