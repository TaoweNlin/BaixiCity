// End-to-end host cost, including calling Wasm, copying public output,
// history/fade/touch handling and a CPU mirror of the directory upload.
import assert from 'node:assert/strict'
import {setPriority,constants} from 'node:os'
import {pathToFileURL} from 'node:url'
import {resolve} from 'node:path'
import {ResidentDraws} from '../packages/streaming/src/resident.js'
try{setPriority(0,constants.priority.PRIORITY_BELOW_NORMAL)}catch{}
const option=(key,def)=>process.argv.find(s=>s.startsWith('--'+key+'='))?.slice(key.length+3)??def
const against=option('against','')
const JS=against?(await import(pathToFileURL(resolve(against)))).ResidentDraws:ResidentDraws
const count=+option('count',674),frames=+option('frames',2400),spread=+option('spread',12)
const ringSize=+option('ring',6740),filter=!process.argv.includes('--unfiltered')
const matrix=new Float32Array(17)
matrix[0]=matrix[5]=matrix[10]=matrix[15]=matrix[16]=1
function volume(angle,r,d){
 const c=Math.cos(angle),s=Math.sin(angle)
 return new Float32Array([c,0,s,r-d,-c,0,-s,r+d,0,1,0,r,0,-1,0,r,s,0,-c,r-d,-s,0,c,r+d])
}
const framesIn=Array.from({length:64},(_,i)=>({
 history:i%31!==0,planes:[volume(i/23,180,48),volume(1,95,22),volume(2,180,14),volume(3,370,21)],
 tide:{enabled:i%3>0,planes:volume(i/23,120,47)}
}))
function scenario(C,enabled){
 const destination=new Uint32Array(4*count)
 const storage={buffer:{size:1<<26},write(){},dispose(){}}
 const staging={write(a,n){destination.set(a.subarray(0,n))},dispose(){}}
 const pages=new C(storage,staging,512,false,120,enabled)
 if(enabled)assert.ok(pages.usePacketKernel)
 let touches=0
 const assets={focus:{placed(e,b,r,w,n){touches+=n+r+w}},touch(){touches++},needCandidates:false}
 const s={serial:0,ring:{length:ringSize},assets,filterPackets:filter,modelData:new Float32Array(20*(2*count+8))}
 let pairs=0
 const list=Array.from({length:count},(_,i)=>{
   const x=(i*371)%960-408,z=(i*113)%760-387,h=i%7*4
   const fade=i%43===0,n=Math.max(1,spread+i%9-4)
   const p={first:i*59,jobs:n+i%3,bounds:i%83?[x,h,z,x+11,h+22,z+9]:null,
    owner:{userData:{afTransit:{cap:i%2?.741:1,weight:.23}}},last:0,fade,slot:0,
    band:i%3?{word:(0x80003671+i)>>>0}:null,additions:new Uint32Array(2*n),touch:[]}
   for(let j=0;j<n;j++){
     p.additions[2*j]=2*((31*i+539*j)%ringSize)
     p.additions[2*j+1]=(j*137+i)%354+1
   }
   pairs+=n
   if(i%4===0)p.touch.push({geo:{entry:{state:i%3}},bound:i%5?{}:null,maxScale:1.34,n:6,radius:1,o:{}})
   p.packet=pages.kernel?.register(p)??0
   return p
 })
 const timings=[]
 function run(i){
   s.serial=i+401
   pages.active=list;pages.directory.clearFrame()
   const frame=framesIn[(i+400)%64]
   const start=performance.now()
   const rows=pages.emit(s,i%2?524288:0,i*i,4,matrix,frame)
   const t=performance.now()-start
   if(i>=0)timings.push(t)
   return rows
 }
 function measure(){
   timings.sort((a,b)=>a-b)
   const q=t=>+timings[Math.floor(t*timings.length)].toFixed(6)
   return {median:q(.5),p95:q(.95),p99:q(.99),touches,pairs}
 }
 return {run,s,pages,destination,measure}
}
const ref=scenario(JS,false),next=scenario(ResidentDraws,true)
for(let i=-400;i<frames;i++){
 const first=(i&1)?next:ref,second=first===ref?next:ref
 assert.equal(first.run(i),second.run(i))
 if(i<95||i%107===3){
   assert.deepEqual(ref.pages.sums,next.pages.sums)
   assert.deepEqual(ref.destination,next.destination)
   assert.deepEqual(ref.s.modelData,next.s.modelData)
   assert.equal(ref.pages.directory.count,next.pages.directory.count)
 }
}
const js=ref.measure(),wasm=next.measure()
assert.equal(js.touches,wasm.touches)
console.log(JSON.stringify({count,frames,filter,js,wasm,ratio:wasm.median/js.median,stats:next.pages.kernel.stats}))
ref.pages.dispose();next.pages.dispose()
