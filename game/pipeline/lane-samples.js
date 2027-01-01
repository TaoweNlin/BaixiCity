// A moving vehicle samples several times within the same survey interval.
// Retain endpoints and differences in double precision. Steering, speed,
// signal timing, slope and collisions are still evaluated every tick.
import {ServiceLoop,cycle} from '../world/east-lines.js'
const TAU=2*Math.PI
export function laneCursor(path){
 return path.at===ServiceLoop.prototype.at?{path,node:-1,data:new Float64Array(path.gradeSamples?16:10)}:null
}
export function lanePosition(q){
 const p=q.path,m=q.laneCursor
 if(!m||m.path!==p)return p.at(q.s,q)
 const step=cycle(q.s,p.length)/p.step
 const i=Math.min(p.size-1,Math.floor(step)),u=step-i
 const a=m.data
 if(i!==m.node){
   const j=i+1===p.size?0:i+1
   const {x,z,heading,curvature,safe,gradeSamples}=p
   a[0]=x[i];a[1]=x[j]-a[0]
   a[2]=z[i];a[3]=z[j]-a[2]
   a[4]=heading[i]
   const angle=heading[j]-a[4]
   a[5]=angle>Math.PI?angle-TAU:angle < -Math.PI?angle+TAU:angle
   a[6]=curvature[i];a[7]=curvature[j]-a[6]
   a[8]=safe[i];a[9]=safe[j]-a[8]
   if(gradeSamples){
      const {rise,pitch,roll}=gradeSamples
      a[10]=rise[i];a[11]=rise[j]-a[10]
      a[12]=pitch[i];a[13]=pitch[j]-a[12]
      a[14]=roll[i];a[15]=roll[j]-a[14]
   }
   m.node=i
 }
 q.x=a[0]+a[1]*u;q.z=a[2]+a[3]*u;q.yaw=a[4]+a[5]*u
 q.k=a[6]+a[7]*u;q.cap=a[8]+a[9]*u
 if(a.length>10){
    q.y=a[10]+a[11]*u
    q.pitch=a[12]+a[13]*u;q.roll=a[14]+a[15]*u
 }
 return q
}
