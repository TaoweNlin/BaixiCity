import {Vector3 as V} from 'three'
import {shoePoint} from '@arcforge2/physics'

// Only environment and task requests. No joint keys or baked poses.
const neutral={}
const h=(heading=0,crouch=0)=>({heading,crouch})
const reach=(side,x,y,z)=>({side,target:new V(x,y,z)})
const down=h(0,.956),left=h(1.414),right=h(-1.274),low=h(-1.327,.768)
const high=reach('R',-.193,1.815,.355),far=reach('R',-.217,1.287,1.051),near=reach('L',.403,.94,.61)
const walk=(x,z)=>({center:new V(x,0,z)})
const carry=(L,R,h=1.277)=>({
   hands:{L:{position:new V(.194,h,.481)},R:{position:new V(-.194,h,.481)}},
   loads:[L,R],advance:0
})
const hit=(x,z)=>({push:[x,0,z]})
const action=(id,name,cuts)=>{
 let duration=0
 const lanes=cuts.map(([title,t,goal])=>{const start=duration;duration+=2*Math.round(t*60);return {title,start,end:duration,goal}})
 return {id,name,duration,lanes}
}
export const programs=[
 action('flow','连贯演示',[
   ['站立承重',1.42,neutral],['屈髋下蹲',1.72,down],['蹬地起身',1.42,neutral],['左转换脚',2.31,left],
   ['转回正面',2.29,neutral],['抬臂触碰',1.78,high],['放下手臂',1.14,neutral],
   ['向前够取',3.23,far],['后撤归位',3.42,neutral],['受推恢复',2.11,hit(6.7,9.7)]]),
 action('rest','站立平衡',[['放松站立',4.42,neutral]]),
 action('squat','下蹲起身',[['双脚承重',.84,neutral],['屈髋下蹲',1.83,down],['恢复站立',1.97,neutral]]),
 action('turn','转身换脚',[['面向前方',.74,neutral],['先看向左侧',2.48,left],['转向另一侧',3.32,right],['转回正面',2.44,neutral]]),
 action('low','低姿转向',[['降低重心',1.73,down],['转身换步',2.83,low],['回到中线',2.68,down],['起身',1.85,neutral]]),
 action('stride','跨步收步',[['侧前方跨步',3.14,walk(.547,.23)],['交换支撑',4.1,walk(-.348,.138)],['后撤收步',2.82,neutral]]),
 action('hand','伸手够取',[['抬手',1.66,high],['收回',.96,neutral],['向远处够取',3.24,far],['松手后撤',3.41,neutral],['左手低位触碰',2.7,near],['起身归位',3.13,neutral]]),
 action('force','受力恢复',[['保持站姿',1.07,neutral],['胸前受力',2.6,hit(7,10)],['反向受力',2.54,hit(-6.4,-5)]]),
 action('free','自由目标',[['拖动橙色目标',0,neutral]]),
 action('walk','连续行走',[['向前走',4.78,walk(0,2.72)],['转身',3.43,{...walk(0,2.72),heading:Math.PI}],
   ['走回原处',4.73,{heading:Math.PI}],['停步转正',3.35,neutral]]),
 action('knee','单膝支撑',[['双脚站稳',.67,neutral],['右膝承重',3.31,{kneel:'R'}],['起身',2.83,neutral],
   ['左膝承重',3.27,{kneel:'L'}],['还原站姿',3.08,neutral]]),
 action('weight','双手负重',[['双手平举',1.54,carry(0,0)],['右手加重',2.38,carry(0,1)],['左手加重',2.62,carry(1,0)],
   ['双手承重',2.14,carry(1,1)],['上举',2.37,carry(1,1,1.545)],['卸下负重',1.41,carry(0,0)],['收手',1.56,neutral]])
]
export function createSession(actor,options={}){
 const live=actor.articulate(options),{body,profile,planner}=live
 const tuning={depth:.95,load:3.5}
 const weights=['L','R'].map(side=>({body:'hand'+side,mass:0,radius:.064,at:new V(0,-.069,.011)}))
 const free={side:'R',target:new V(-.273,1.331,.615),advance:.752}
 const freeState={floor:0,friction:.89,load:weights}
 let index=0,t=0,clock=0,last=null,intent=null,kick=null,pose,kneeLoad=0
 let filtered=[.5,.5],peaks=0
 const active=()=>programs[index]
 const now=()=>active().lanes.find(c=>!c.end||c.end>t)||active().lanes[0]
 function impulse(x=6.38,z=9.24){
    kick={x,z,when:clock}
    live.impulse('chest',new V(x,0,z))
 }
 function select(i){
    index=typeof i==='string'?programs.findIndex(c=>c.id===i):i
    if(!programs[index])throw Error('Unknown movement')
    t=0;last=null
 }
 function reset(){
   live.reset();last=kick=null
   weights.forEach(w=>w.mass=0);kneeLoad=0;filtered=[.5,.5]
   t=0;clock=0;peaks=0;actor.driver.clock=0
   for(let i=0;i<40;i++){
     live.drive(neutral,1/120,freeState)
     intent=live.intent
     if(i%2)pose=live.present(1/60)
   }
 }
 function tick(){
   const c=now(),request=active().id==='free'?free:c.goal
   if(c!==last&&request.push)impulse(request.push[0],request.push[2])
   last=c
   const dt=1/120
   for(let i=0;i<2;i++){
      const w=weights[i],next=(request.loads?.[i]||0)*tuning.load
      const delta=next-w.mass
      w.mass+=Math.max(-dt*8,Math.min(dt*8,delta))
   }
   live.drive(active().id==='squat'&&request===down?{crouch:tuning.depth}:request,dt,freeState)
   intent=live.intent
   const forces=[0,0]
   let kneecap=0
   for(const b of body.sim.contacts){
      if(b.other==='ground'&&b.id.endsWith(' knee'))kneecap+=b.lambda/dt
      if(b.other==='ground'&&(b.id.startsWith('L ')||b.id.startsWith('R ')))forces[b.id.startsWith('L ')?0:1]+=b.lambda/dt
   }
   kneeLoad+=(kneecap-kneeLoad)*(1-Math.exp(-dt*22))
   for(let i=0;i<2;i++)filtered[i]+=(forces[i]-filtered[i])*(1-Math.exp(-dt*23))
   peaks=Math.max(peaks,body.sim.record.plan?.rootResidual??0)
   clock+=dt;t++
   if(t>=active().duration)t=0
 }
 function advance(n=2){
   for(let k=0;k<n;k++){
      tick()
      if(k%2===1||k===n-1)pose=live.present((k%2+1)/120)
   }
   return pose
 }
 function state(){
   const {sim,rig:k}=body
   const B=k.byName,q=sim.state.q
   const r=sim.record,s=last||now()
   const goal=active().id==='free'?free:s.goal
   const target=goal?.target
   const feet=['L','R'].map(tag=>B['foot'+tag])
   const knee=['L','R'].map(tag=>q[B['shin'+tag].first]*180/Math.PI)
   const elbow=['L','R'].map(tag=>q[B['fore'+tag].first]*180/Math.PI)
   const hands=['L','R'].map(tag=>k.point(B['hand'+tag],new V(0,-.069,.011)))
   const gap=target?target.distanceTo(hands[goal.side==='L'?0:1]):null
   const total=filtered[0]+filtered[1]
   return {id:active().id,index,title:s.title,t,clock,cut:s,program:active(),intent,knee,elbow,gap,hands,kick,
     side:goal?.side,target,pressure:r.pressure,normal:r.normal,force:filtered.slice(),left:total?filtered[0]/total:.5,
     steps:planner.travel,com:r.com,peaks,kneeLoad,weights,air:feet.map(f=>f.pos.y+shoePoint(profile,f)),
     stable:Number.isFinite(q[1])&&q[1]>.34&&q[1]<1.25&&B.pelvis.pos.distanceTo(intent.pelvis)<.367}
 }
 reset()
 return {live,body,profile,actor,planner,select,impulse,reset,advance,state,free,tuning,get pose(){return pose}}
}
