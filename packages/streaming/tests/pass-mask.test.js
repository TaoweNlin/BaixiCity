import test from 'node:test'
import assert from 'node:assert/strict'
import { cullBounds, pageBounds, safePlanes, packetMask, submitRuns } from '../src/pass-mask.js'

test('coarse views include every individual GPU sphere, including seams and distant placements',()=>{
 let seed=1
 const rnd=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296)
 let rejected=0
 for(let n=0;n<1000;n++){
  const members=[],spheres=[]
  const x=18000*rnd()-9000,y=rnd()*100,z=18000*rnd()-9000
  for(let j=0;j<4;j++){
    const a=new Float32Array(20*7)
    for(let h=0;h<7;h++){
      a.set([x+rnd()*28,y+rnd()*28,z+rnd()*28,rnd()*5],h*20+16)
      spheres.push(a.slice(h*20+16,h*20+20))
    }
    members.push({r:{drawBounds:cullBounds(a,7)}})
  }
  const bounds=pageBounds(members)
  const sets=Array.from({length:5},()=>{
    const p=new Float32Array(24)
    for(let i=0;i<24;i+=4){
       let a=rnd()-.5,b=rnd()-.5,c=rnd()-.5,k=Math.hypot(a,b,c)
       p.set([a/k,b/k,c/k,-(a*x+b*y+c*z)/k+(rnd()-.5)*180+65],i)
    }
    return p
  })
  const mask=packetMask(bounds,sets.map(safePlanes))
  for(let q=0;q<5;q++){
     if(mask&(1<<q))continue
     rejected++
     const v=sets[q],f=Math.fround
     for(const s of spheres){
       let draw=true
       for(let i=0;i<24;i+=4){
         const d=f(f(f(f(v[i]*s[0])+f(v[i+1]*s[1]))+f(v[i+2]*s[2]))+v[i+3])
         if(d < -Math.max(.0002,s[3])){draw=false;break}
       }
       assert.equal(draw,false)
     }
  }
 }
 assert.ok(rejected>150)
 assert.equal(safePlanes(new Float32Array(24)),null)
 assert.equal(packetMask(null,[]),31)
})
test('a mixed dynamic batch keeps the whole bundle in stable order',()=>{
 const entry=(id,n,fixedCount,mask)=>({bundle:id,groups:[{n,fixedCount,mask}]})
 const bank={used:[],runs:[entry(0,0,0,31),entry(1,1,1,2),entry(2,2,1,0),entry(3,1,1,1),entry(4,0,0,31)]}
 const stats={omittedDraws:0,omittedBundles:0}, a=[]
 const pass={executeBundles(v){a.push([...v])}}
 submitRuns(bank,pass,1,stats)
 submitRuns(bank,pass,2,stats)
 assert.deepEqual(a,[[2,3],[1,2]])
 assert.equal(stats.omittedDraws,6)
})
