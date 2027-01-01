// Replay continuous task requests. No render-bone overrides, time jumps,
// contact re-latching or resets are allowed between the samples of a run.
import assert from 'node:assert/strict'
import {mkdirSync,writeFileSync} from 'node:fs'
import {hero,s,equip,dispose,V} from '../output/wallmotion/harness.mjs'
import {trainingTool} from '../game/raid/motion/tool.js'
import {envelopes,shoePoint} from '@arcforge2/physics'
const live=hero.articulate({cloth:false}),{body:{rig:k,sim}}=live
const {byName:B}=k,{q,v}=sim.state,lo=k.zeros(),hi=k.zeros()
const ids=process.argv.slice(2),data=[]
const lineup=[
 ['idle',61,0],['ready',184,0],['up',173,1],['squat',224,1,{crouch:.911}],
 ['lower',124,0,{crouch:.911}],['stand',201,0],['right',384,1,{kneel:'R'}],
 ['recover',354,1],['left',393,1,{kneel:'L'}],['rise',365,0],['turn',392,1],
 ['push',328,0],['walk',502,1],['release',245,0]
]
const degrees=x=>x*180/Math.PI,mm=x=>x*1000
try{
 for(const id of ids.length?ids:['02','08','09','36']){
    await equip(id)
    const kit=trainingTool(s.prop),{tool}=kit
    live.reset()
    const row={id,frames:0,detach:0,latch:0,ground:0,stop:0,speed:0,wrist:0,force:0,gap:0,root:0,contact:[],poses:[]}
    let heading=0,center=V()
    for(const [action,n,raised,base] of lineup){
       kit.enabled=!['idle','release'].includes(action)
       let fingers=0,error=0
       for(let i=0;i<n;i++){
          if(action==='turn')heading=Math.min(1.56,i*1.52/120)
          if(action==='push'&&i===62)live.impulse('chest',V(17.9,0,-7.05))
          if(action==='walk'&&i<170)center.x=Math.min(1.04,i*.745/120)
          kit.step(live,{...base,heading,center},1/120,!!raised)
          const st=tool.status
          row.frames++
          if(q[1]<.331||!Number.isFinite(q[1])||B.pelvis.pos.distanceTo(live.intent.pelvis)>.397){
             throw Error('Unstable '+id+' '+action+' '+i)
          }
          row.root=Math.max(row.root,sim.record.plan?.rootResidual||0)
          for(const side of ['R','L']){
             const foot=B['foot'+side]
             row.ground=Math.min(row.ground,mm(foot.pos.y+shoePoint(live.profile,foot)))
          }
          envelopes(k,q,lo,hi)
          for(let j=6;j<q.length;j++){
             row.stop=Math.max(row.stop,q[j]-hi[j],lo[j]-q[j])
             if(Math.abs(v[j])>row.speed){
                row.speed=Math.abs(v[j])
                row.fast=[action,i,k.dofs[j].name, q[j],live.body.reference[j]]
             }
             if(Math.abs(v[j])>30)console.log('rate',action,i,k.dofs[j].name,v[j].toFixed(2),q[j].toFixed(2),
               live.body.reference[j].toFixed(2),sim.links[0]?.force.length().toFixed(1),tool.status.gap.toFixed(4))
          }
          if(!kit.enabled)continue
          if(st.attached&&!row.latch)row.latch=row.frames
          if(row.frames<181)continue
          if(!st.attached||st.overload)row.detach++
          row.gap=Math.max(row.gap,mm(st.gap))
          row.force=Math.max(row.force,st.force)
          const palm=tool.mount.rotation.clone().multiply(kit.mount.secondary.rotation)
          row.wrist=Math.max(row.wrist,degrees(palm.angleTo(B.handL.q)))
          fingers=Math.max(fingers,mm(st.gap))
          error=Math.max(error,degrees(tool.mount.rotation.angleTo(tool.desired.rotation)))
       }
       if(!kit.enabled)continue
       const eye=k.point(B.head,V(-.049,-.017,.098)).sub(tool.mount.position).applyQuaternion(tool.mount.rotation.clone().invert())
       const vision=raised?mm(Math.hypot(eye.x,eye.y-s.prop.range.max.y+.013)):null
       const pose={action,fingers,error,vision,angle:degrees(tool.mount.rotation.angleTo(tool.desired.rotation)),
         height:B.pelvis.pos.y,knee:live.intent.kneel??null,phase:live.intent.lowering??0}
       row.poses.push(pose)
       if(base?.kneel||pose.knee)row.contact.push([action,pose.knee,pose.phase])
    }
    row.removed=!tool.status.active&&sim.links.length===0&&Math.abs(sim.record.mass-live.profile.mass)<.001
    row.stepCount=live.planner.travel
    data.push(row)
    console.log(JSON.stringify({...row,poses:undefined}))
 }
}finally{dispose()}
mkdirSync('output/raid10',{recursive:true})
writeFileSync('output/raid10/loaded-motion.json',JSON.stringify(data,null,2))
for(const r of data){
   assert.ok(r.latch>0&&r.latch<=180&&r.detach===0&&r.removed,r.id+' latch')
   assert.ok(r.stepCount>=4&&r.ground> -7&&r.stop<.0001&&r.speed<24&&r.root<1e-6,r.id+' stability')
   assert.ok(r.gap<3&&r.wrist<67,r.id+' grasp')
   assert.deepEqual(r.contact,[['right','R',1],['left','L',1]])
   for(const p of r.poses){
      assert.ok(p.angle<12,r.id+' orientation '+p.action)
      if(p.vision!==null)assert.ok(p.vision<68,r.id+' sight '+p.action)
   }
}