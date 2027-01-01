// Audit the actual campaign animator separately from the joint-range sweep.
import assert from 'node:assert/strict'
import {mkdirSync,writeFileSync} from 'node:fs'
import {Vector3} from 'three'
const V=()=>new Vector3()
export function coverContours(hero,label){
 // Compare the loaded front surface against its own knee-to-thigh chord.
 // Both distances and the reverse run are in millimetres. Track hinge
 // deviation separately from the surface test to isolate rig errors.
 const meshes={}
 hero.root.traverseVisible(m=>{
  const key=m.geometry?.morphAttributes?.position?.[0]?.name
  if(m.name==='relay.Q07.paint'&&key?.includes('Knee_'))meshes[key[0]]=m
 })
 const lanes=new Map()
 const a=V(),b=V()
 const positions=new Float64Array(73)
 const stats={samples:0,deep:0,peakDip:0,bentDip:0,backtrack:0,miss:0,offAxis:0}
 function scan(t,tag,pose){
  const mesh=meshes[tag],frame=pose.frames['thigh'+tag]
  const leg=tag==='R'?pose.right:pose.left,pivot=leg.knee
  const angle=frame.angleTo(pose.frames['shin'+tag])*180/Math.PI
  const inv=frame.clone().invert()
  const local=leg.ankle.clone().sub(leg.knee).applyQuaternion(inv)
  const deviation=Math.abs(Math.atan2(local.x,-local.z))*180/Math.PI
  stats.samples++
  t.maxAngle=Math.max(t.maxAngle,angle)
  if(angle>=72){
     stats.deep++;t.offAxis=Math.max(t.offAxis,deviation)
     if(deviation>stats.offAxis){stats.offAxis=deviation;stats.at=[t.id,t.low,t.side,t.action,t.tick,tag,angle]}
  }
  let i=20
  function point(n,at){return mesh.getVertexPosition(n,at).sub(pivot).applyQuaternion(inv).multiplyScalar(1000)}
  point(i,a)
  for(let j=72;j>=0;j--){
     const y=4*j
     for(;;){
        point(i+40,b)
        if(b.y<=y)break
        a.copy(b);i+=40
        if(i+40>=mesh.geometry.attributes.position.count){
           stats.miss++;t.miss++
           return
        }
     }
     positions[j]=a.z+(b.z-a.z)*(y-a.y)/(b.y-a.y)
  }
  let peak=0,dip=0,back=0
  for(let j=1;j<72;j++){
     dip=Math.max(dip,positions[0]+(positions[72]-positions[0])*j/72-positions[j])
     if(j<5)continue
     back=Math.max(back,peak-positions[j]);peak=Math.max(peak,positions[j])
  }
  assert.ok(Number.isFinite(angle+dip+back))
  t.peakDip=Math.max(t.peakDip,dip)
  t.backtrack=Math.max(t.backtrack,back)
  if(angle>=72)t.bentDip=Math.max(t.bentDip,dip)
 }

 function inspect(pose,id,low,side,action,tick){
  const key=[id,low,side,action].join('/')
  if(!lanes.has(key))lanes.set(key,{id,low,side,action,peakDip:0,bentDip:0,backtrack:0,maxAngle:0,offAxis:0,miss:0})
  const t=lanes.get(key);t.tick=tick
  hero.rig.skeleton.update()
  scan(t,'L',pose);scan(t,'R',pose)
  for(const field of ['peakDip','bentDip','backtrack'])stats[field]=Math.max(stats[field],t[field])
 }
 function finish(){
  mkdirSync('output/raid10',{recursive:true})
  writeFileSync('output/raid10/'+label+'.json',JSON.stringify({stats,lanes:[...lanes.values()]},null,2))
  console.log(JSON.stringify(stats))
  assert.ok(stats.deep>200&&stats.bentDip<1&&stats.backtrack<1.26&&stats.peakDip<3.3)
  assert.equal(stats.miss,0)
  assert.ok(stats.offAxis<.1,'Knee plane diverged at '+stats.at)
 }
 return {inspect,finish}
}
