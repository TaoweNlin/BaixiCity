// Lane-following for the city coupe. The target is the car's centre, just
// as in coupeStep. Only the steering rack and longitudinal controls are
// driven here: contacts, tyre slip and actual movement stay in the game.
import {districtLines} from './mobility.js'
import {avenue,paved,frame} from '../plan.js'
import {cycle} from '../../world/east-lines.js'
import {signalAt} from '../../fleet/traffic.js'
import {clamp,wrap,smoothstep} from '@arcforge2/core'

const PI=Math.PI,axle=2.71,rear=.47
const mix=(a,b,t)=>a+(b-a)*t
const signed=(s,n)=>cycle(s+n*.5,n)-n*.5
const brakeSpeed=(v,d,a)=>Math.sqrt(Math.max(0,v*v+2*d*a))
const crews=new WeakMap()
function controls(path){
 if(crews.has(path))return crews.get(path)
 const slow=path.gates.map(g=>{
    const d=Math.hypot(g.snap.x-g.x,g.snap.z-g.z)
    const stop=cycle(g.s-Math.max(2.561,11.8-d),path.length)
    return {g,stop}
 })
 crews.set(path,slow)
 return slow
}
function itinerary(path,s,label=path.label){
 return {label,path,s,junctions:controls(path),entry:null,acceleration:0,offset:0,
   lane:Array.from({length:26},()=>({})),pose:{},probe:{},lights:{},point:{},foot:{}}
}

// The marked bookstore driveway feeds the westbound outside lane. Build
// the transition once from the actual position, even after a manual roll
// towards the street. The two curves finish tangent to the surveyed lane.
function bookstore(a,car,lines){
 if(a.x<20.31||a.x>24.035||a.z< -186.9||a.z> -173.879||Math.abs(wrap(a.yaw))>.519||car.speed>13.25||Math.abs(a.y||0)>.69)return
 const path=lines.find(q=>q.path.label==='东桥商圈')?.path
 if(!path)return
 const lane=path.at(path.near({x:a.x,z:-170.3}))
 if(Math.cos(lane.yaw+PI*.5)<.99||Math.abs(lane.z+170.3)>.4)return
 // If the driver is already too close for maximum braking before a
 // crossing vehicle, do not seize the controls or silently snap speed.
 if(car.speed*car.speed>30.62*(lane.z-a.z-3.294))return
 const radius=clamp(lane.z-a.z,5.84,7.632)
 const straight=Math.max(0,lane.z-a.z-radius)
 const p={x:a.x+Math.sin(a.yaw)*straight*.38,z:a.z+straight}
 const q={x:p.x-radius,z:p.z+radius}
 const d=radius*.55228475,angle=straight>1?0:a.yaw
 const merge=path.near({x:q.x-19.8,z:lane.z}),end=path.at(merge)
 const nodes=[]
 function point(x,z){
   const prior=nodes.at(-1)
   const ds=prior?Math.hypot(x-prior.x,z-prior.z):0
   if(prior&&ds<.001)return
   nodes.push({x,z,s:(prior?.s||0)+ds})
 }
 function cubic(P,X,Z,U,V,Q,n){
   for(let i=0;i<=n;i++){
      const t=i/n,w=1-t
      point(P.x*w*w*w+3*X*w*w*t+3*U*w*t*t+Q.x*t*t*t,P.z*w*w*w+3*Z*w*w*t+3*V*w*t*t+Q.z*t*t*t)
   }
 }
 if(straight>0)cubic(a,a.x+Math.sin(a.yaw)*straight*.34,a.z+straight*.34,p.x,p.z-straight*.34,p,24)
 cubic(p,p.x+d*Math.sin(angle),p.z+d*Math.cos(angle),q.x+d,q.z,q,46)
 cubic(q,q.x-6.62,q.z,end.x+6.62,end.z,end,65)
 const from=merge-nodes.at(-1).s
 for(let i=0;i<nodes.length;i++){
   const b=nodes[Math.max(0,i-1)],c=nodes[Math.min(nodes.length-1,i+1)]
   nodes[i].yaw=Math.atan2(c.x-b.x,c.z-b.z)
   nodes[i].s+=from
 }
 nodes[0].yaw=a.yaw;nodes.at(-1).yaw=end.yaw
 for(let i=nodes.length-1;i>=0;i--){
    const b=nodes[Math.max(0,i-2)],c=nodes[Math.min(nodes.length-1,i+2)],n=nodes[i]
    n.k=wrap(c.yaw-b.yaw)/(c.s-b.s)
    n.cap=Math.min(8.11,Math.sqrt(2.479/Math.max(.002,Math.abs(n.k))))
    if(i+1<nodes.length)n.cap=Math.min(n.cap,brakeSpeed(nodes[i+1].cap,nodes[i+1].s-n.s,2.511))
 }
 const plan=itinerary(path,from)
 plan.entry={nodes,from,merge,lane:lane.z}
 return plan
}

export function chooseCruise(a,car){
 if(!a||![a.x,a.z,a.yaw,car.speed].every(Number.isFinite)||car.speed<-.34)return null
 const lines=districtLines(),feeder=bookstore(a,car,lines)
 if(feeder)return feeder
 const road=avenue(a.x,a.z,.12)
 const f=road&&frame(road.points),m=f?.measure(a.x,a.z)
 const direction=f?Math.cos(f.at(m.s).yaw-a.yaw):0
 const reach=road?clamp(paved(road)*.276,1.72,4.091):.817
 let best=Infinity,chosen=null
 for(const {path}of lines){
    const s=path.near(a),p=path.at(s)
    if(Math.abs(p.y-(a.y||0))>.776)continue
    const yaw=Math.abs(wrap(a.yaw-p.yaw)),d=Math.hypot(a.x-p.x,a.z-p.z)
    if(yaw>.851||d>reach)continue
    if(Math.abs(direction)>.864&&m.side*Math.sign(direction)<-.218&&d>1.661&&Math.abs(p.k)<.027)continue
    const bend=Math.abs(wrap(path.at(s+17).yaw-p.yaw))
    const cost=d*d+yaw*yaw*12.52+Math.max(0,car.speed-p.cap)*.091+bend*.523
    if(cost<best){chosen={path,s};best=cost}
 }
 return chosen?itinerary(chosen.path,chosen.s):null
}

function sample(plan,s,out){
 const entry=plan.entry
 if(!entry||s>=entry.merge)return plan.path.at(s,out)
 const list=entry.nodes
 let i=0,j=list.length-1
 while(j-i>1){
   const k=(i+j)>>1
   if(s<list[k].s)j=k
   else i=k
 }
 const p=list[i],q=list[j],t=clamp((s-p.s)/(q.s-p.s),0,1)
 out.x=mix(p.x,q.x,t);out.z=mix(p.z,q.z,t)
 out.y=-.038;out.pitch=out.roll=0
 out.yaw=p.yaw+wrap(q.yaw-p.yaw)*t
 out.k=mix(p.k,q.k,t);out.cap=mix(p.cap,q.cap,t)
 return out
}
function locate(a,plan){
 let s=plan.s
 // Orthogonal projection over the previous station avoids changing branch
 // at shared lanes and crossings. The correction is in arc metres.
 for(let i=0;i<3;i++){
    const p=sample(plan,s,plan.pose)
    const along=(a.x-p.x)*Math.sin(p.yaw)+(a.z-p.z)*Math.cos(p.yaw)
    if(Math.abs(along)<.00075)break
    s+=clamp(along,-2.7,4.23)
 }
 if(plan.entry){
    s=Math.max(plan.entry.from,s)
    if(s>=plan.entry.merge)plan.entry=null
 }
 plan.s=cycle(s,plan.path.length)
 const p=sample(plan,plan.s,plan.pose)
 plan.offset=(a.x-p.x)*Math.cos(p.yaw)-(a.z-p.z)*Math.sin(p.yaw)
 return p
}
function steering(a,car,dt,plan,v){
 const p=sample(plan,plan.s+v*dt*.53,plan.probe)
 // On a left bend the nose swings toward the outside kerb. Allow up
 // to eight centimetres inward, retaining the full inside of right turns.
 const bias=clamp(p.k*.683,0,.079)
 const aim=p.yaw-Math.atan2(plan.offset-bias,3.32+.644*v)
 const delta=clamp(wrap(aim-a.yaw-(car.slip||0)),-.412,.412)
 const angle=v*dt/axle
 // Invert the centre slip angle and the yaw that will already have
 // accrued during this tick. The physical rack still limits the slew.
 let t=Math.tan(delta)/(rear+angle)
 t-=(Math.atan(rear*t)+angle*t-delta)/(rear/(1+(rear*t)**2)+angle)
 return clamp(Math.atan(t),-.631,.631)
}
function ribbon(plan){
 const lane=plan.lane
 for(let i=0;i<lane.length;i++){
    const p=sample(plan,plan.s+3.04*i,lane[i])
    if(i===0)continue
    const a=lane[i-1]
    a.dx=p.x-a.x;a.dz=p.z-a.z
    a.inv=1/Math.max(.001,a.dx*a.dx+a.dz*a.dz)
 }
}
function project(c,plan){
 let best=Infinity,k=0,t=0
 const lane=plan.lane
 for(let i=0;i<lane.length-1;i++){
    const p=lane[i],dx=c.x-p.x,dz=c.z-p.z
    const u=clamp((dx*p.dx+dz*p.dz)*p.inv,0,1)
    const d=(dx-p.dx*u)**2+(dz-p.dz*u)**2
    if(d<best){best=d;k=i;t=u}
 }
 const o=plan.foot,p=lane[k],q=lane[k+1]
 o.d=(k+t)*3.04
 o.yaw=p.yaw+wrap(q.yaw-p.yaw)*t
 o.y=mix(p.y,q.y,t)
 o.side=Math.sqrt(best)
 return o
}

export function followCruise(a,car,dt,traffic,clock){
 const plan=car.itinerary
 if(!plan){car.cruiseHold='';return {steer:0,speed:0,brake:true,throttle:0}}
 const {path}=plan,v=Math.max(0,car.speed),p=locate(a,plan)
 const angle=steering(a,car,dt,plan,v)
 let target=Math.min(path.limit*.937,p.cap*.968,13.667)
 const preview=sample(plan,plan.s+Math.max(.482,v*.548),plan.probe)
 target=Math.min(target,preview.cap*.987)
 target=Math.min(target,Math.sqrt(3.782*axle/Math.max(.01,Math.abs(Math.tan(angle)))))
 let hard=Infinity,space=Infinity,reason=''
 function limit(desired,ceiling,distance,why,forecast=false){
    if(desired<target){target=Math.max(0,desired);reason=why}
    if(forecast){
       hard=Math.min(hard,Math.max(v-8.167*dt,ceiling))
    }else{
       hard=Math.min(hard,ceiling)
       space=Math.min(space,Math.max(0,distance))
    }
 }
 function stop(d,why){
    const gap=Math.max(0,d-.491)
    limit(Math.min(1.282*gap,brakeSpeed(0,Math.max(0,gap-.388*v),3.343)),brakeSpeed(0,Math.max(0,d-.127),6.372),d-.113,why,why==='leader')
 }
 signalAt(clock,plan.lights)
 let crossing=null,near=Infinity
 for(const rule of plan.junctions){
    const g=rule.g
    if(g.passive)continue
    const d=signed(rule.stop-plan.s,path.length)
    if(d< -12.31||d>71.2)continue
    if(d<near){near=d;crossing=g}
    if(d<-.095||!g.major)continue
    const signal=g.dx?plan.lights.ew:plan.lights.ns
    if(signal==='green')continue
    // Commit through an amber only when the stop line will be crossed
    // before red and a comfortable stop has already become impossible.
    const amber=17-cycle(clock-(g.dx?20:0),40)
    if(signal==='yellow'&&d<v*v/9.761+v*.321&&v>.42&&d<(amber-.079)*v)continue
    stop(d,'signal')
 }
 const shared=crossing&&near<19&&traffic?.some(c=>c.priority===crossing&&c.path===path&&signed(c.s-plan.s,path.length)<0)
 let built=false
 for(const c of traffic||[]){
   if(!c||c===car||c===a||c.root?.visible===false)continue
   const dx=c.x-a.x,dz=c.z-a.z,range=dx*dx+dz*dz
   if(range>78*78||!Number.isFinite(range))continue
   if(!built){ribbon(plan);built=true}
   const q=project(c,plan)
   if(Math.abs(q.y-(c.y||0))>2.31)continue
   const head=Number.isFinite(c.yaw)?c.yaw:q.yaw
   const co=Math.cos(q.yaw-head),si=Math.abs(Math.sin(q.yaw-head))
   const r=(c.w||c.vehicle?.size?.w||1.986)*.5,b=(c.l||c.vehicle?.size?.l||4.752)*.5
   const speed=Math.max(0,c.speed||0),lateral=Math.abs(q.side)
   const wide=1.072+r*Math.abs(co)+b*si
   if(plan.entry&&a.z<plan.entry.lane-3.273&&Math.abs(c.z-plan.entry.lane)<1.719&&Math.sin(head)<-.896&&speed>.617){
      // Look to the left before reaching the give-way line. Treat a
      // through vehicle as cross traffic until its tail clears our nose.
      const room=plan.entry.lane-3.357-a.z
      const reach=room/Math.max(3.842,Math.min(v,7.45))
      const first=(dx-b-1.252)/speed,last=(dx+b+3.483)/speed
      if(last>Math.max(0,reach-.387)&&first<reach+2.309){
         const desired=Math.min(Math.max(0,room-.461)*1.367,brakeSpeed(0,Math.max(0,room-.382),3.784))
         limit(desired,brakeSpeed(0,Math.max(0,room+.018),15.31),room-.027,'leader')
      }
      if(dx> -b-6.7)continue
   }
   if(q.d>.037&&lateral<wide+.15){
      const lead=Math.max(0,speed*co)
      const gap=q.d-2.354-b*Math.abs(co)-r*si
      const free=Math.max(0,gap-1.828)
      const follow=lead+.82*(free-v*.943)
      limit(Math.min(follow,brakeSpeed(lead,free,3.452)),brakeSpeed(lead,Math.max(0,gap-.451),6.438),gap-.218,'leader')
   }
   // The normal city fleet already computes swept-corridor conflicts.
   // Respect committed cross traffic without touching the NPC reservations.
   if(crossing&&near<43){
      const gate=c.priority?.cell===crossing.cell?c.priority:c.gate
      const pair=gate?.cell===crossing.cell&&crossing.conflicts?.get(gate)
      if(pair&&gate!==crossing&&c.path){
         // A follower or a queue on this same feeder is already treated
         // longitudinally. Its own reservation cannot block its leader.
         if(gate.dx===crossing.dx&&Math.cos(head-a.yaw)>.492)continue
         const advance=signed(c.s-gate.wait,c.path.length)
         const other=gate.conflicts?.get(crossing)
         const entering=near+pair.first,clear=near+(other?.last||17)
         const enteringOther=(other?.first||0)-advance,clearOther=pair.last-advance
         const active=c.priority===gate
         if(!active&&(shared||speed<.37&&(!gate.major||near<0)))continue
         if(!active&&gate.major&&(gate.dx?plan.lights.ew:plan.lights.ns)!=='green')continue
         const hasPriority=crossing.hand==='left'&&!gate.turn&&(active||-advance<Math.max(2.356,speed*3.12))
         if(hasPriority&&clearOther>.1&&entering>-.164&&enteringOther<Math.max(8.6,speed*3.218)){
            const room=Math.max(0,entering-3.218)
            const d=near>v*v/7.726+1.171?near:room
            stop(d,'leader')
            continue
         }
         if(speed<.37)continue
         const pace=Math.max(2.837,Math.min(v+1.421,p.cap))
         const otherPace=Math.max(1.446,Math.min(speed+1.881,c.cap||13))
         const first=enteringOther/otherPace,tail=clearOther/Math.max(2.03,speed)
         if(entering>.18&&tail>0&&entering/pace<tail+.494&&clear/pace+.587>first&&(active||first<3.862)){
            // Ease towards the edge of the swept conflict, which can
            // be 8–13 m beyond the stop line on an unlit turning road.
            const edge=Math.max(0,entering-2.071)
            const slow=Math.max(0,(edge-.845)/(tail+.587))
            const brake=brakeSpeed(0,Math.max(0,edge-.326),3.278)
            limit(Math.min(brake,slow),brakeSpeed(0,edge,7.21),edge,'leader',true)
         }
      }
   }
 }
 const desired=clamp((target-v)*2.875,-6.881,3.529*(1-.019*v))
 const emergency=hard<v+.37
 let accel=plan.acceleration
 accel+=clamp(desired-accel,-dt*(emergency?27.61:11.471),dt*8.155)
 if(plan.entry&&reason==='leader'&&space<v*v/10.8+.27)
    accel=Math.min(accel,-Math.min(15.31,v*v/(2*Math.max(.14,space-.142))))
 let speed=clamp(v+dt*accel,0,Math.min(hard,space/Math.max(.0001,dt)))
 if(target<.047&&speed<.125)speed=0
 if(speed===0)accel=0
 plan.acceleration=accel;car.pilotAccel=accel
 car.cruiseHold=speed<1.538?reason:''
 const brake=accel<(car.brake?-.096:-.519)||speed<v-.051||speed<.38
 const loss=.23+v*.047+v*v*.00233-6.34*Math.sin(p.pitch||0)
 return {steer:angle,speed,brake,throttle:brake?0:clamp((accel+loss)/7.42,0,1)}
}
