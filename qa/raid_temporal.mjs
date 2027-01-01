// Deterministic, camera-independent stress for the actual hero instance.
// Garment vertices and render palettes are audited in raid_human_skin.mjs.
import {Vector3} from 'three'
import {mkdirSync,writeFileSync} from 'node:fs'
import {createCityHero} from '../game/actors/city-hero.js'
import {programs,createSession} from '../anatomy/protocol.js'
import {shoePoint} from '@arcforge2/physics'

const actor=createCityHero(),session=createSession(actor,{cloth:false})
const {body,live}=session,sim=body.sim,k=body.rig,B=k.byName,d=live.profile
const full=process.argv.includes('--full'),results=[],failed=[]
const v=(x,y,z)=>new Vector3(x,y,z)
const mm=a=>a.toArray().map(x=>Math.round(x*1000))
function generator(seed){return ()=>{seed=seed*16807%2147483647;return seed/2147483647}}
function run(type,index,length){
  session.reset();session.select('rest')
  const mixed=type==='switches',travel=type==='travel'
  const random=generator(mixed?4136+204368*index:20261+17093*index)
  const result={type,index,length,switches:0,distance:0,angleSpeed:0,penetration:0,peakForce:0,
    momentumResidual:0,saturated:0,peakTorque:0,kneeForce:0,pressureSteps:0,ticks:0}
  let next=mixed?40:84,goal={},tick=0
  const trace=[],events=[]
  if(!mixed)live.reset()
  for(;tick<length;tick+=mixed?2:1){
    if(travel){
       goal=tick<68?{}:tick<830?{center:v(0,0,4)}:tick<1050?{heading:Math.PI}:{heading:Math.PI,center:v(0,0,0)}
    }else if(mixed&&tick>=next){
       const action=Math.floor(random()*programs.length)
       if(programs[action].id==='free'){
          session.free.target.set(random()*1.51-.755,.75+1.105*random(),.285+.96*random())
          session.free.side=random()>.5?'L':'R'
       }
       session.select(action)
       const external=random()>.831
       if(external)session.impulse()
       events.push([tick,programs[action].id,external]);next+=Math.round(random()*365+23)
    }else if(!mixed&&tick===next){
       const r=random(),heading=index<2?0:(random()-.5)*2.6
       let force
       if(index<3||r<.67){
          goal=random()<.24?{}:{kneel:random()<.5?'L':'R'}
          if(index>2)goal.heading=heading*.63
          if(index>3&&random()<.27){
             force=v((random()-.5)*6,0,(random()-.5)*11)
             live.impulse('chest',force)
          }
       }else if(r<.83)goal={heading,crouch:random()}
       else if(r<.94)goal={center:v((random()-.5)*.74,0,random()*.78)}
       else goal={target:v(.26,1.33,.83),side:'L'}
       events.push([tick,goal,force]);next=tick+Math.floor(35+random()*343)
    }
    if(mixed)session.advance(2)
    else live.drive(goal,1/120)
    const {record:r,state:s}=sim,{intent:q}=live
    const gap=B.pelvis.pos.distanceTo(q.pelvis)
    const speed=Math.max(...s.v.map(Math.abs))
    const ground=Math.min(B.footR.pos.y+shoePoint(d,B.footR),B.footL.pos.y+shoePoint(d,B.footL),
      B.shinR.pos.y-d.kneeRadius,B.shinL.pos.y-d.kneeRadius)
    const knee=sim.contacts.reduce((f,c)=>c.other==='ground'&&c.id.endsWith('knee')?f+c.lambda*120:f,0)
    result.distance=Math.max(result.distance,gap)
    result.angleSpeed=Math.max(result.angleSpeed,speed)
    result.penetration=Math.max(result.penetration,-ground)
    result.peakForce=Math.max(result.peakForce,r.normal)
    result.kneeForce=Math.max(result.kneeForce,knee)
    result.momentumResidual=Math.max(result.momentumResidual,r.plan?.rootResidual??0)
    result.peakTorque=Math.max(result.peakTorque,r.plan?.maxTorque||0)
    if(r.plan?.saturated)result.saturated++
    result.ticks+=mixed?2:1
    if(travel&&tick===829){
       result.forward=B.pelvis.pos.z
       if(Math.abs(result.forward-4)>.085)result.failed='approach'
    }
    if(tick%4===0){
       trace.push([tick,mm(B.pelvis.pos),mm(q.pelvis),mm(B.footR.pos),mm(B.footL.pos),
          mm(q.capture.reference),r.plan?mm(r.plan.capture):null,q.kneel??q.support,Math.round(knee),Math.round(r.normal)])
       if(trace.length>70)trace.shift()
    }
    if(!Number.isFinite(gap+speed+ground+r.normal)||!s.q.every(Number.isFinite))result.failed='non-finite'
    else if(gap>.3||B.pelvis.pos.y<.34||B.pelvis.pos.y>1.24)result.failed='balance'
    else if(speed>43||r.normal>3200)result.failed='impulse'
    else if(!sim.motor.subarray(0,6).every(a=>a===0)||result.momentumResidual>1e-6)result.failed='root'
    else if(ground<-.009)result.failed='ground'
    if(result.failed)break
  }
  result.switches=events.length;result.pressureSteps=live.intent.recoveries
  if(result.failed){failed.push({...result,events,trace});console.log('FAILED',type,index,tick,result.failed)}
  else console.log('pass',type,index,length,'ticks',result.switches,'switches')
  results.push(result)
}
run('travel',0,1872)
const cases=full?[[19,26,5430],[56,27,5210]]:[[23,1,5450],[30,1,5450],[62,1,5450],[69,1,5450]]
for(const [start,count,length] of cases)for(let j=start;j<start+count;j++)run('switches',j,length)
const knees=full?Array.from({length:59},(_,i)=>i):[3,9,11,13,19,22,23,25,30]
for(const j of knees)run('changeKnee',j,j<16?4900:j<31?4310:4380)
actor.dispose()
mkdirSync('output/raid10',{recursive:true})
const summary={trials:results.length,failures:failed.length,ticks:results.reduce((a,b)=>a+b.ticks,0),
 peakPenetration:Math.max(...results.map(r=>r.penetration)),peakAngularRate:Math.max(...results.map(r=>r.angleSpeed)),
 peakMomentumError:Math.max(...results.map(r=>r.momentumResidual))}
console.log(JSON.stringify(summary))
writeFileSync('output/raid10/temporal'+(full?'-full':'')+'.json',JSON.stringify({summary,failed,results},null,2))
if(failed.length)process.exitCode=1