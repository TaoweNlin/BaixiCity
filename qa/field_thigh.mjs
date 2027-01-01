// Signed silhouette and volume QA in the anatomical thigh frame.
// Use the actual equipped skinned meshes (including all corrective keys).
// No images, fitted body capsules or projected control points are used.
import assert from 'node:assert/strict'
import {mkdirSync,writeFileSync} from 'node:fs'
import {Vector3} from 'three'
import {makeWalk,replay,plain} from './field_harness.mjs'
const live=makeWalk(),actor=live.hero,sk=actor.rig.skeleton
const base=process.argv.includes('--control')
const name=process.argv[2]||'thigh',meshes=[]
actor.root.traverseVisible(m=>{
 if(m.isSkinnedMesh&&m.name==='relay.Q07.paint'&&m.geometry.morphAttributes.position?.some(c=>c.name.includes('_Knee_')))meshes.push(m)
})
assert.equal(meshes.length,2)
const rows=40,points=Array.from({length:meshes[0].geometry.attributes.position.count},()=>new Vector3())
const section=Array.from({length:rows},()=>new Vector3())
const data=[],neutral={},summary={samples:0,minArea:10,maxArea:0,minVolume:10,maxVolume:0,sag:0,bentSag:0,step:0,notch:0}
for(let t=0;t<12;t++)live.step({})
function ring(depth){
 let area=0
 for(let a=0;a<rows;a++){
    let j=a
    while(j+rows<points.length&&points[j+rows].y>depth)j+=rows
    if(j+rows>=points.length)throw Error('Missing cross-section '+depth)
    const u=points[j],v=points[j+rows],s=(u.y-depth)/(u.y-v.y)
    section[a].copy(u).lerp(v,s)
 }
 for(let a=0;a<rows;a++){
    const u=section[a],v=section[(a+1)%rows]
    area+=u.x*v.z-u.z*v.x
 }
 return Math.abs(area*.5)
}
function front(y){
 for(let a=20;a+rows<points.length;a+=rows){
    const u=points[a],v=points[a+rows]
    if(u.y>=y&&v.y<=y)return u.z+(v.z-u.z)*(u.y-y)/(u.y-v.y)
 }
 throw Error('Missing anterior skin at '+y)
}
const fixed=x=>+x.toFixed(4),previous={}
replay(live,60,plain,(mode,i,total,p)=>{
 if(i%3&&i!==total-1)return
 sk.update()
 const toLocal=actor.root.matrixWorld.clone().invert()
 for(const m of meshes){
   const side=m.geometry.morphAttributes.position[0].name[0]
   const limb=side==='R'?p.right:p.left
   const degrees=+(limb.hip.clone().sub(limb.knee).angleTo(limb.knee.clone().sub(limb.ankle))*180/Math.PI).toFixed(3)
   const inv=p.frames['thigh'+side].clone().invert()
   for(let j=0;j<points.length;j++){
      m.getVertexPosition(j,points[j]).applyMatrix4(m.matrixWorld).applyMatrix4(toLocal).sub(limb.knee).applyQuaternion(inv).multiplyScalar(1000)
   }
   const profile=Array.from({length:73},(_,i)=>front(i*4))
   const area=Array.from({length:19},(_,i)=>ring(132+i*10))
   const volume=area.reduce((a,b)=>a+b)
   neutral[side]??={area,volume}
   const ratio=area.map((v,i)=>v/neutral[side].area[i])
   const rel=volume/neutral[side].volume
   const sag=Math.max(...profile.map((v,i)=>profile[0]+(profile.at(-1)-profile[0])*i/72-v))
   let notch=0
   for(let i=5;i<=56;i++)for(let j=i+1;j<=70;j++)notch=Math.max(notch,profile[i]-profile[j])
   const step=previous[side]?Math.max(...profile.map((v,i)=>Math.abs(v-previous[side][i]))):0
   previous[side]=profile
   const report={mode,i,side,degrees,sag:fixed(sag),notch:fixed(notch),step:fixed(step),minArea:fixed(Math.min(...ratio)),maxArea:fixed(Math.max(...ratio)),volume:fixed(rel)}
   const sum=summary
   sum.samples++
   sum.minVolume=Math.min(sum.minVolume,rel);sum.maxVolume=Math.max(sum.maxVolume,rel)
   sum.minArea=Math.min(sum.minArea,...ratio);sum.maxArea=Math.max(sum.maxArea,...ratio)
   if(degrees>=72)sum.bentSag=Math.max(sum.bentSag,sag)
   for(const key of ['sag','notch','step'])if(report[key]>sum[key]){sum[key]=report[key];sum[key+'At']=degrees}
   if(!Number.isFinite(sag+notch+rel))throw Error('Missing skinned vertices')
   data.push({...report,profile:profile.map(fixed),sections:area.map(fixed)})
 }
})
live.dispose()
mkdirSync('output/raid10',{recursive:true})
writeFileSync('output/raid10/'+name+'.json',JSON.stringify({summary,data}))
console.log(JSON.stringify(summary))
assert.ok(summary.samples>800)
if(base)process.exit(0)
assert.ok(summary.bentSag<1)
assert.ok(summary.notch<1.26)

assert.ok(summary.sag<3.3,'An inward thigh step is visible at '+summary.sagAt)
assert.ok(summary.minArea>.90&&summary.maxArea<1.115,'Excess sectional compression or swelling')
assert.ok(summary.minVolume>.939&&summary.maxVolume<1.04,'Excess volume change')