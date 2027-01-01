import {clamp,turn} from '@arcforge2/core'
import {wallPoint} from '@arcforge2/gameplay'
import {groundDistance as distance,moveToward,stanceProfile as P,stopSpeed} from './profile.js'

// Linear sections only. A corner is an arc sampled with rotating wall normals;
// a transfer follows navigation waypoints and accelerates on the straight.
// Every step is passed to the same collision solver used for ordinary travel.
export function createPath(kind,points,actor,goal,side,faceYaw){
 const path=[]
 let start=actor,length=0
 for(const point of points){
   const d=distance(start,point)
   if(d<.0001)continue
   length+=d
   path.push({...point,s:length})
   start=point
 }
 return {kind,path,goal,side,faceYaw,index:0,progress:0,length,speed:0,stall:0,
     elapsed:0,maxTime:1.65+length/(kind==='corner'?1.35:3.1),lastYaw:faceYaw}
}
export function approachPath(actor,q){
 const dest=wallPoint(q.face,q.along,q.radius)
 const control=createPath('attach',[dest],actor,q,q.side,q.yaw)
 const gap=distance(actor,dest)
 if(gap>.05)control.speed=clamp(((dest.x-actor.x)*(actor.vx||0)+(dest.z-actor.z)*(actor.vz||0))/gap,0,P.approach)
 return control
}
export function advancePath(path,a,arena,dt){
 path.elapsed+=dt
 const step=path.path[path.index]
 const finish=path.path.length===path.index
 if(finish)return 'done'
 const turnStep=path.kind==='corner',single=path.kind==='attach'
 const gap=distance(a,step),left=path.length-step.s+gap
 const max=turnStep?P.corner:single?P.approach:P.dash
 const decel=turnStep?17:29
 const accel=turnStep?16:single?26:21
 let cap=Math.min(max,stopSpeed(left,decel,dt))
 if(!turnStep&&path.path[path.index+1]&&gap<1.22){
   const next=path.path[path.index+1]
   const dot=((step.x-a.x)*(next.x-step.x)+(step.z-a.z)*(next.z-step.z))/Math.max(.0001,gap*distance(next,step))
   cap=Math.min(cap,Math.sqrt(2*decel*gap+1.6+12*clamp(dot,0,1)))
 }
 path.speed=moveToward(path.speed,Math.max(.23,cap),dt*(cap<path.speed?decel:accel))
 let budget=path.speed*dt,remaining=left
 const x0=a.x,z0=a.z
 while(budget>1e-6&&path.index<path.path.length){
   const p=path.path[path.index]
   const dx=p.x-a.x,dz=p.z-a.z,n=Math.hypot(dx,dz)
   if(n<=.002){path.index++;continue}
   const u=Math.min(budget,n)/n
   arena.move(a,dx*u,dz*u,P.body)
   budget-=u*n
   const after=distance(a,p)
   remaining=path.length-p.s+after
   if(turnStep)path.lastYaw=turn(path.lastYaw,p.yaw,dt*4.84)
   else if(n>.009)path.lastYaw=Math.atan2(dx,dz)
   if(after<.003)path.index++
   else break
 }
 path.progress=Math.max(0,path.length-remaining)
 const advanced=Math.hypot(a.x-x0,a.z-z0)
 path.stall=advanced<dt*path.speed*.24&&remaining>.01?path.stall+dt:0
 if(path.stall>.17||path.elapsed>path.maxTime)return 'blocked'
 return path.index>=path.path.length?'done':'moving'
}
