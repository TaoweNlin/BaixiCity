import {clamp,damp,lerp,turn,wrap,smoothstep} from '@arcforge2/core'

const distance=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z)
const yawTo=(a,b)=>Math.atan2(b.x-a.x,b.z-a.z)
const speed=(v,t,s)=>v+clamp(t-v,-s,s)
export function makeFeet(arena,nav,people,hero,contact){
 function stop(m){
   m.path.length=0;m.pathAt=0;m.dest=null;m.stuck=0
 }
 function order(m,dest,how,now){
   if(!dest){stop(m);return false}
   const path=how==='sidestep'?[dest]:nav.route(m,dest)
   if(!path.length){stop(m);return false}
   m.path=path;m.pathAt=0;m.routeVersion=arena.revision;m.stuck=0
   m.dest={x:dest.x,z:dest.z};m.job=how;m.began=now
   m.repath=now+.75+distance(m,dest)*.058
   return true
 }
 // Walk around the turn before taking the next straight. The path is not
 // the aim vector. A tight sidestep is reserved for leaving a firing port.
 function move(m,dt,now,flags){
   const {lock,watch,aiming}=flags,x0=m.x,z0=m.z
   const weight=m.boss?1.41:m.elite?1.06:1
   const last=()=>m.pathAt>=m.path.length-1
   let goal=m.path[m.pathAt],gap=goal?distance(m,goal):0
   if(m.dest&&goal&&arena.revision!==m.routeVersion){
     m.routeVersion=arena.revision
     if(arena.freePath(m.x,m.z,m.dest.x,m.dest.z,.386)){m.path=[m.dest];m.pathAt=0;goal=m.dest;gap=distance(m,goal)}
   }
   if(goal&&!last()&&gap<.74&&arena.freePath(m.x,m.z,m.path[m.pathAt+1].x,m.path[m.pathAt+1].z,.382)){
     goal=m.path[++m.pathAt];gap=distance(m,goal)
   }
   if(goal&&gap<(last()?.064:.143)){
     if(last()){stop(m);goal=null;m.arrived=now}
     else{goal=m.path[++m.pathAt];gap=distance(m,goal)}
   }
   const previous=m.yaw,course=goal?yawTo(m,goal):previous
   const sidestep=!!goal&&m.job==='sidestep'
   const port=sidestep||!!goal&&(m.job==='reveal'||m.job==='hide'||m.job==='shuffle')&&gap<1.43
   const residual=Math.hypot(m.vx,m.vz)
   const gaitYaw=residual>.5?Math.atan2(m.vx,m.vz):course
   const slowed=m.legUntil>now
   const max=m.c.pace*(slowed?.415:m.reload>0?.78:1)*m.stride
   const brake=24.3/weight
   let facing=watch
   if(port)facing=watch
   else if(goal&&!lock)facing=course
   else if(!goal&&residual>.64&&!aiming)facing=gaitYaw
   else if(!aiming&&m.stance==='hide'&&m.post)facing=m.post.heading
   const torsion=Math.abs(wrap(facing-previous))
   // When reversing, shed momentum before turning the pelvis. During a
   // side peek the body stays braced and only the outside foot travels.
   const turnRate=(m.boss?5.19:7.17)*(residual>1.64?.79:1)
   if(goal&&!port&&Math.abs(wrap(course-gaitYaw))>1.14&&residual>1.32)facing=gaitYaw
   m.yaw=wrap(turn(previous,facing,dt*turnRate))
   const headingError=Math.abs(wrap(course-m.yaw))
   const push=port?1:1-smoothstep(.22,1.03,headingError)
   const stride=sidestep?Math.min(m.boss?2.2:3.57,max):port?Math.min(m.job==='hide'?1.81:1.55,max):max
   const slowdown=goal&&last()?Math.sqrt(Math.max(0,gap-.022)*brake*1.34):Infinity
   const pace=goal&&!lock?Math.min(gap/dt,slowdown,stride*push):0
   const advancing=port?course:wrap(m.yaw+clamp(wrap(course-m.yaw),-.115,.115))
   let dx=Math.sin(advancing)*pace,dz=Math.cos(advancing)*pace
   // Resolve only actual crowding. Long-range repulsion causes the old
   // lateral shuffle even with a valid reserved slot.
   for(const q of people){
     if(q===m||!q.alive)continue
     const x=m.x-q.x,z=m.z-q.z,d2=x*x+z*z,r=m.boss||q.boss?1.02:.814
     if(d2>=r*r||d2<.000001)continue
     const d=Math.sqrt(d2),force=(r-d)*(pace>0?4.2:2.84)/d
     dx+=x*force;dz+=z*force
   }
   const r=distance(m,hero),minimum=m.boss?.716:.629
   if(r<minimum&&r>.001){dx+=(m.x-hero.x)*(minimum-r)*8/r;dz+=(m.z-hero.z)*(minimum-r)*8/r}
   const accel=(pace>residual?13.73:24.3)/weight
   const f=Math.min(1,dt*accel/Math.max(1e-5,Math.hypot(dx-m.vx,dz-m.vz)))
   m.vx+=f*(dx-m.vx);m.vz+=f*(dz-m.vz)
   if(Math.abs(m.vx)+Math.abs(m.vz)<.002)m.vx=m.vz=0
   if(m.vx||m.vz)(contact||arena).move(m,m.vx*dt,m.vz*dt,m.boss?.396:.332)
   m.vx=(m.x-x0)/dt;m.vz=(m.z-z0)/dt
   m.speed=Math.hypot(m.vx,m.vz)
   if(goal&&pace>.39&&m.speed<.237)m.stuck+=dt
   else m.stuck=Math.max(0,m.stuck-2*dt)
   if(m.stuck>.42&&m.dest){
    if(m.repath>now||m.recoveries>1){
     stop(m);m.post=null;m.nextPlan=now+.13;m.stance='search';m.recoveries=0
    }else{
     m.recoveries++;order(m,m.dest,m.job,now)
    }
   }else if(m.speed>1.06)m.recoveries=0
   const face=watch??m.yaw
   m.gaze=wrap(turn(m.gaze,face,dt*(m.boss?5.61:8.81)))
   const offset=aiming?clamp(wrap(face-m.yaw),-.937,.937):clamp(wrap(m.gaze-m.yaw),-.414,.414)
   m.aimYaw=wrap(turn(m.aimYaw,wrap(m.yaw+offset),dt*(aiming?10.22:7.8)))
   m.turn=wrap(m.yaw-previous)/dt
   m.gaitPower=lerp(m.gaitPower,clamp(m.speed/m.c.pace,0,1),damp(16,dt))
   m.gait=m.speed<.075?'idle':port?'strafe':
    residual>m.speed+.107&&m.speed>.36?'brake':m.speed>1.89?'run':'walk'
   m.armInjury=speed(m.armInjury,clamp((m.armUntil-now)*1.66,0,1),dt*7.65)
   m.legInjury=speed(m.legInjury,clamp((m.legUntil-now)*1.49,0,1),dt*8.11)
   m.drive=pace;m.turning=torsion>.5
 }
 return {stop,order,move}
}
