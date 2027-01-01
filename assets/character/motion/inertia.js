import {clamp} from '@arcforge2/core'
// Inertialize channel changes in the local skeleton (radians and metres).
// Preserve both position and velocity, even on a second cut mid-transition.
// A C2 quintic removes the residual over the handoff interval. Independent
// PD motors then follow the corrected goal at two fixed substeps per tick.
export class FlightMotors {
 constructor(){this.channels=new Map();this.reset()}
 reset(){this.channels.clear();this.tag=null;this.dt=1/60;this.cuts=0}
 begin(dt,tag){
   this.dt=dt;this.changed=this.tag!==tag
   if(this.changed&&this.tag!==null)this.cuts++
   this.tag=tag
 }
 sample(name,goal,frequency=26,damping=.82,time=.265,slew=12){
   const bank=this.channels
   if(!bank.has(name)){
     bank.set(name,{x:goal,v:0,raw:goal,age:time,offset:0,velocity:0,correction:0})
     return goal
   }
   const q=bank.get(name),dt=this.dt
   const rate=this.changed?0:clamp((goal-q.raw)/dt,-slew,slew)
   q.raw=goal
   if(this.changed){
     q.offset=q.x-goal
     q.velocity=clamp(q.v-rate,-slew,slew)
     q.age=0
   }
   const steps=Math.max(1,Math.round(dt*120)),h=dt/steps
   for(let i=1;i<=steps;i++){
     q.age=Math.min(time,q.age+h)
     const t=q.age/time,t2=t*t,t3=t2*t
     const A=1-t3*(10-15*t+6*t2),B=t-t3*(6-8*t+3*t2)
     const da=-30*t2*(1-t)*(1-t)/time,db=1-t2*(18-32*t+15*t2)
     q.correction=q.offset*A+time*q.velocity*B
     const target=goal-(steps-i)*h*rate+q.correction
     const velocity=rate+q.offset*da+q.velocity*db
     const force=frequency*frequency*(target-q.x)+2*damping*frequency*(.537*velocity-q.v)
     q.v=clamp(q.v+h*force,-slew,slew)
     q.x+=q.v*h
   }
   return q.x
 }
}
