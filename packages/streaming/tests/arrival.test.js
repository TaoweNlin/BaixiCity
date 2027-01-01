import test from 'node:test'
import assert from 'node:assert/strict'
import {planArrival,primeArrival,prefetchGeometry} from '../src/prefetch.js'

function cell(x,z=0,extras={}){
 const held={full:false}
 return {x,z,radius:2,reach:125,base:2,high:29,mid:78,versions:[null,null,held],
   active:held,level:2,make:k=>({level:k}),...extras}
}
test('a full yaw and any heading inside a travel disk retain every possible next tier',()=>{
 const cells=Array.from({length:371},(_,i)=>cell(-114+i*.63,(i*118%73)-37,{advance:i/371}))
 const trip=28,eye={x:4,z:-12}
 const plan=planArrival(cells,eye,{travel:trip,scale:1.22,lead:6})
 const by=new Map(cells.map(c=>[c,new Set()]))
 for(const q of plan)by.get(q.cell).add(q.level)
 for(let i=0;i<202;i++){
   const a=i*2.39996323,d=(i%11)/10*trip
   const x=eye.x+Math.sin(a)*d,z=eye.z+Math.cos(a)*d
   for(const c of cells){
     const edge=Math.hypot(c.x-x,c.z-z)-c.radius
     const l=6*c.advance
     const k=edge<1.22*c.high+Math.min(l,.27*c.high)?0:
        edge<1.22*c.mid+Math.min(1.799*l,.19*c.mid)?1:2
     if(k!==2&&edge<c.reach)assert.ok(by.get(c).has(k))
   }
 }
 assert.throws(()=>planArrival(cells,eye,{scale:-.1}),RangeError)
})
test('only detached complete variants can publish; no simulation, active selection or roster mutation',async()=>{
 const a=cell(-18),b=cell(40),c=cell(3,9,{run(){throw Error('cannot warm the simulation')}})
 const d=cell(1,-2,{versions:[{},null,{}]}),e=cell(12)
 const plan=planArrival([a,b,c,d,e],{x:0,z:0},{travel:5,accept:cell=>cell!==e})
 assert.deepEqual(plan.map(p=>[p.cell.x,p.level]),[[-18,0],[40,1]])
 let built=0
 const ctrl=new AbortController()
 const options={signal:ctrl.signal,clock:()=>++built,sliceMs:0,yieldMain:async()=>ctrl.abort()}
 const stats=await primeArrival(plan,options)
 assert.equal(stats.completed,1);assert.equal(stats.cancelled,true)
 assert.equal(a.level,2);assert.equal(a.active,a.versions[2])
 assert.deepEqual(a.versions[0],{level:0})
 assert.equal(b.versions[1],null)
 assert.equal((await primeArrival(plan)).completed,1)
 assert.equal((await primeArrival(plan)).completed,0)
 assert.equal(c.versions[0],null)
 const fail=cell(2,2,{make:()=>null})
 await assert.rejects(()=>primeArrival(planArrival([fail],{x:0,z:0})),TypeError)
 assert.equal(fail.versions[0],null)
})
test('preparing geometry uploads once, retains conservative bounds and never grants motion history',async()=>{
 const g={id:4,attributes:{position:{count:24}}}
 const body={id:12,isMesh:true,isInstancedMesh:true,count:2,geometry:g}
 const owners=[{traverseVisible(fn){fn(body);fn(body);fn({...body,id:50,isSkinnedMesh:true})}}]
 const s={geo:new Map(),cursor:0,entries:new Map(),geoBytes:0,serial:31,arena:{buffer:{size:1024}},
  resources(geo){this.geo.set(geo.id,geo);this.geoBytes+=768},
  register(obj,n,conservative){
   assert.ok(conservative)
   const entry={last:-10,n}
   this.entries.set(obj.id,entry)
   return entry
  }}
 const stats=await prefetchGeometry(s,owners,{maxBytes:2048})
 assert.equal(stats.instances,2);assert.equal(stats.geometries,1)
 assert.deepEqual(s.entries.get(12),{last:-10,n:2,prefetched:31})
 assert.equal((await prefetchGeometry(s,owners)).instances,0)
})
