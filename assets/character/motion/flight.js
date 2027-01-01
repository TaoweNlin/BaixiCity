import {Vector3,Euler} from 'three'
import {lerp,clamp,smoothstep as ramp} from '@arcforge2/core'
import {soleFloor} from '@arcforge2/animation'
import {restFeet} from '../transition.js'
const D=Math.PI/180
const V=(...a)=>new Vector3(...a)
const euler=q=>new Euler().setFromQuaternion(q,'YXZ').toArray().slice(0,3).map(x=>x/D)
const mix=(a,b,c,t,u)=>lerp(lerp(a,b,t),c,u)

function depart(a,p,animator){
 const feet=[p.right,p.left]
 const score=([i,l])=>{
   const arm=i?p.o:p.a
   return .45*l.knee.z+.28*l.ankle.z-.78*(arm.hand.z-arm.sh.z)+.018*(animator.plan.pose?.feet[i].local.z??0)
 }
 const lead=Number(score([1,feet[1]])>score([0,feet[0]]))
 const raw=animator.pose
 const [pitch,yaw,roll]=euler(raw.bodyQ),[,hy,bank]=euler(raw.hipsQ)
 const [tilt,look]=euler(raw.bodyQ.clone().invert().multiply(raw.headQ))
 const arms=[p.a,p.o].map((arm,i)=>{
    const old=(i?a.freeL:a.freeR)||arm
    const upper=arm.elbow.clone().sub(arm.sh),fore=arm.hand.clone().sub(arm.elbow)
    const oldUpper=old.elbow.clone().sub(old.sh),oldFore=old.hand.clone().sub(old.elbow)
    return {upper,fore,axis:p.contacts[i].axis.clone(),close:p.contacts[i].close,
      u0:upper.clone().sub(oldUpper),f0:fore.clone().sub(oldFore)}
 })
 const velocity=animator.plan.pose?.feet.map(f=>f.local) || [V(),V()]
 return {lead,feet,velocity,arms,cycle:a.runningCycle??0,from:[p.base.y*100,hy,yaw,pitch,roll,look,tilt+pitch*.58],
   base:p.base.clone(),bank,run:a.runMix||0,age:0,landing:null}
}

// The actor's vertical motion is simulated by the city. Estimate time to
// contact from that trajectory, keeping the existing leading foot rather
// than switching to the same scripted side in the middle of every jump.
export function prepareFlight(a,state,dt,p,root,animator){
 if(!a.precision||state.transfer||!p||!animator.pose||!['idle','walk','run','sprint','jump'].includes(state.mode||'idle')){
   a.flight=null;return
 }
 if(a.grounded&&!a.flight){a.freeR=p.a;a.freeL=p.o;a.freeDt=dt;return}
 if(!a.grounded&&(!a.flight||a.flight.landing!==null)){
   if(a.vy<0){a.flight=null;return}
   a.flight=depart(a,p,animator)
 }
 const q=a.flight,v=a.moveSpeed
 q.drive=ramp(.18,1.6,v)
 q.pace=ramp(1.95,3.94,v)
 q.sprint=ramp(4.22,6.43,v)
 if(!a.grounded){
   q.age+=dt
   // In the air, facing changes faster than the horizontal velocity.
   // Shorten the recovery arc progressively as travel becomes lateral.
   const forward=ramp(.16,.96,Math.cos(a.footIntent.heading-a.yaw))
   q.alignment=lerp(q.alignment??1,forward,1-Math.exp(-13*dt))
   q.carry=q.age*Math.pow(clamp(1-q.age/.109,0,1),2)
   const ground=state.floorAt?.(root.position.x,root.position.z)
   const above=root.position.y-ground
   const remaining=a.vy<0&&Number.isFinite(above)&&above>.002?
     (a.vy+Math.sqrt(a.vy*a.vy+35.4*above))/17.7:(5.57+a.vy)/17.7
   q.lift=ramp(0,.237,q.age)
   q.drop=ramp(.268,.012,remaining)*ramp(.12,.3,q.age)
   q.arc=ramp(4.74,-4.47,a.vy)
   q.release=1
   return
 }
 if(q.landing===null){
   q.landing=0;q.drop=1;q.carry=0;q.stationary=!a.footIntent.moving
   if(q.stationary)a.travel=a.lastTravel=null
   // A turned landing may meet a sidestep with a much lower free heel.
   // Capture the last solved ankle, including the thickness of the sole.
   const steer=Math.max(1-q.alignment,1-Math.cos(a.footIntent.heading-a.yaw),.1*Math.abs(a.turnRate))
   if(!q.stationary&&steer>.002){
     const rear=q.lead?p.right:p.left
     const gap=Math.max(0,rear.ankle.y-soleFloor(a.airSole,rear.pitch))
     q.arrive={dt,land:a.land,steer:ramp(.002,.082,steer),x:100*rear.ankle.x,z:100*rear.ankle.z,
       h:100*gap,pitch:rear.pitch,yaw:rear.yaw}
   }
   const match=a.stance.match
   const m=q.pace
   if(match){
     // Meet the same leg's first frame of support at touchdown. Restore
     // the travelling cadence immediately so a sprint never starts again
     // in a walk with the other foot still up.
     const cycle=Math.floor(match.phase)+.5*q.lead
     match.phase=a.stance.phase=cycle
     match.offset=0
     if(m>.01&&a.fast){
       const s=a.strideProfile
       const cadence=lerp(s.normal/s.jogStep,s.fast/s.runStep,q.sprint)
       match.period=a.stance.period=lerp(match.period,2/cadence,m)
       match.run=m;match.forward=m;match.power=q.sprint
       match.spanRun=200*v/cadence
     }
     a.runningCycle=cycle
   }
   a.runMix=m
   a.city.jump=0
   a.quiet=0
   // The airborne arc has already supplied its exit tangents. Do not
   // replay the generic jump transition on top of the landing pose.
   animator.channels=null;animator.air=0
   animator.inertia.last=null;animator.inertia.transition=null
   animator.contacts.pins.fill(null);animator.contacts.release.fill(null)
   animator.plan.track=null
 }else q.landing+=dt
 q.release=1-ramp(0,.161-.098*q.pace,q.landing)
 if(q.landing>.338)a.flight=null
}

export function flightChannels(p,a,x,z){
 const q=a.flight
 if(!q)return false
 const {lead,drive:d,pace:m,sprint:b,age,lift:t,arc:h,drop:u}=q
 if(q.landing!==null){
   const l=q.landing
   const compress=Math.sin(Math.PI*clamp((l+.007)/.193,0,1))**2
   const lower=ramp(-.012,.086,l)*(1-ramp(.087,.318,l))
   const low=lerp(p[0],95.25-6.3*lower,1-ramp(.081,.31,l))
   p[0]=lerp(low,p[0]-2.09*compress,m)
   const catchUp=1-ramp(0,.101-.068*m,l)
   if(catchUp>0&&q.end){
     for(let i=1;i<7;i++)p[i]=lerp(p[i],q.end[i],catchUp)
     p.balance={weight:catchUp,x:q.bx-x*.01,z:q.bz-z*.01,roll:q.roll}
   }
   if(q.arrive&&p.stride?.directed){
     const rear=q.arrive,j=lead?7:13,k=lead?13:7
     // A low-rate input frame may be split into several solver steps.
     // Keep its contact, then let the ordinary plant and release take over.
     if(l===0||l<.04&&a.land>0&&a.land===rear.land){
       const foot=p.stride.feet[lead]
       p[k+2]=0
       foot.soleGap=foot.sweepClearance=0
       foot.contact=true
     }
     // Match the saved heel to the new stride. Let the leg swing across
     // first, then release height and pitch together as the knee unfolds.
     rear.weight??=rear.steer*ramp(1.2,4.7,Math.hypot(.12*(p[j+4]-rear.pitch),p[j+2]-rear.h))
     const elapsed=l+rear.dt
     const roll=rear.weight*(1-ramp(0,.144,elapsed))
     if(roll>0){
       const swing=roll*(1-ramp(0,.048,elapsed))
       p[j]=lerp(p[j],rear.x-x,swing)
       p[j+1]=lerp(p[j+1],rear.z-z,swing)
       p[j+2]=lerp(p[j+2],rear.h,roll)
       p[j+3]=lerp(p[j+3],rear.yaw,roll)
       p[j+4]=lerp(p[j+4],rear.pitch,roll)
     }
   }
   if(a.footIntent.moving)q.stationary=false
   if(q.stationary&&!a.stance.match){
     for(let i=0;i<2;i++){
       const [xx,,zz,yaw,pitch,k]=restFeet[i],j=7+6*i
       p[j]=xx*100-x;p[j+1]=zz*100-z;p[j+2]=0
       p[j+3]=yaw;p[j+4]=pitch;p[j+5]=k
     }
   }
   return false
 }
 const side=lead?-1:1
 const bend=(1-h)*d
 // Pelvis height (cm), hip yaw, torso yaw / pitch / roll and gaze.
 const middle=[92.6+.6*b+1.26*h,side*(5.1+6.8*d+3.8*h-2.1*(m-b)),-side*(5.7+6.9*d+1.82*h),
   8.8+8.91*d+2.14*b-3.95*h,-side*(2.3+3.71*d),side*(6.46+6.21*d),.39-2.64*bend]
 const hit=[95.1-2.38*m,side*(5.6*d+7.7*m+2.7*b),-side*(5.58*d+6.21*m+2.69*b),8.5+3.6*d+11.64*m+17.9*b,
   -side*(1.6*d+7.19*m),side*(5.74*d+8.41*m),-1.9]
 for(let i=0;i<7;i++)p[i]=mix(q.from[i],middle[i],hit[i],t,u)
 for(let i=2;i<7;i++)a['body'+i]=p[i]
 a.runMix=mix(q.run,m*.24,m,t,u)
 a.runningCycle=lerp(q.cycle,lead*.5+Math.round(q.cycle-lead*.5),ramp(0,.368,age))
 const bx=mix(q.base.x,-side*(.005+.014*d),-side*.009*d,t,u)
 const bz=mix(q.base.z,-.019+.013*d,0,t,u)
 p.balance={weight:1,x:bx-x*.01,z:bz-z*.01,roll:mix(q.bank,-side*(3.24+1.88*d),-side*(1.9+3.5*m),t,u)}
 q.bx=bx;q.bz=bz;q.roll=p.balance.roll;q.end=p.slice(0,7)
 p.stride=null;p.turn=null
 for(let i=0;i<2;i++){
   const j=7+6*i,s=i?1:-1,isLead=i===lead
   const src=q.feet[i],foot=src.ankle
   const [restX,,restZ,restYaw]=restFeet[i]
   // Keep horizontal reach and toe clearance independent. The ankle
   // will be placed on the actual sole profile in the leg solve.
   const up=isLead?17.8+9.06*d+4.88*m:10.7+5.1*d+5.81*m
   const reach=isLead?.043+.203*d+.051*m-.067*h:-.23-.218*d-.059*m+.083*h
   const rise=up+(isLead?4.26:4.81)*Math.sin(Math.PI*h)+2.71*b
   const pitch=isLead?18.2+11.2*h+7.8*d:45.8+18.6*d+17.2*h
   const lane=s*(.088+.015*d+.008*Math.sin(Math.PI*h))
   const run=m*q.alignment,dash=b*q.alignment
   const endX=lerp(restX,s*lerp(.073,isLead?.0316:.064,m),d)
   const endZ=lerp(restZ,isLead?.253+.048*m+.008*b:-.309-.399*run+.053*dash,d)
   const endHeight=isLead?0:d*(1.64+26.97*run+12.95*dash)
   const endPitch=isLead?d*(-6.6+2.6*m):d*(16+64*run+7*dash)
   const gap=100*Math.max(0,foot.y-soleFloor(a.airSole,src.pitch))
   p[j]=100*(mix(foot.x,lane,endX,t,u)+q.velocity[i].x*q.carry)-x
   p[j+1]=100*(mix(foot.z,reach,endZ,t,u)+q.velocity[i].z*q.carry)-z
   p[j+2]=Math.max(0,mix(gap,rise,endHeight,t,u)+q.velocity[i].y*80*q.carry)
   p[j+3]=mix(src.yaw,s*(3.6+d),lerp(restYaw,s*2.42,d),t,u)
   p[j+4]=mix(src.pitch,pitch,endPitch,t,u)
   p[j+5]=mix(src.yaw,s*(5.2-2.3*d),s*(.48-4.28*m),t,u)
 }
 return true
}
function arc(s,source,x,a,len,t){
 const prev=Math.atan2(source.z,-source.y)/D
 a=lerp(prev,a,t)
 x=lerp(clamp(source.x*s/source.length(),-.91,.91),x,t)
 const v=Math.sqrt(1-x*x)
 return V(s*x,-Math.cos(a*D)*v,Math.sin(a*D)*v).multiplyScalar(len)
}
// Keep both hands on coordinated shoulder arcs over the entire leap.
export function flightArm(a,i,arm,point,axis,pole,close){
 const q=a.flight
 if(!q||q.release<=0)return close
 const src=q.arms[i],front=i!==q.lead,s=i?1:-1
 const {drive:d,pace:m,sprint:b,arc:h,drop:u,lift:t,release:w}=q
 const drive=front?18+24*d+4*m-9*h:-33-24*d-9*m+7*h
 const bend=front?75+41*d+12*m-6*h:-6-19*d-19*m+4*h
 const lift=front?10*d+10*m+4*b:-9-15*d-43*m-24*b
 const flex=front?22+14*d+83*m+6*b:10-11*d-22*m-40*b
 const upper=arc(s,src.upper,lerp(.486-.18*d,front?.27:.262,u),lerp(drive,lift,u),.251,t)
 const fore=arc(s,src.fore,lerp(.13-(front?.43:.01)*d,front?-.057-.388*m:.042+.15*m,u),lerp(bend,flex,u),.303,t)

 if(q.carry>0){
   const k=q.carry/(a.freeDt||1/60)
   upper.addScaledVector(src.u0,k).setLength(lerp(src.upper.length(),.251,t))
   fore.addScaledVector(src.f0,k).setLength(lerp(src.fore.length(),.303,t))
 }
 const dest=arm.sh.clone().add(upper).add(fore)
 // Open the arm before it passes the hip. A moving minimum applied at
 // the hip itself used to throw the glove sideways in a single frame.
 const guard=ramp(0,.083,q.age)*(1-ramp(.091,.445,Math.abs(dest.z)))*(1-ramp(1.075,1.282,dest.y))
 const space=.277+.022*m-s*dest.x
 const soft=.023
 if(space> -soft)dest.x+=s*guard*(space>=soft?space:(space+soft)**2/(4*soft))
 const normal=V(-s,-.14,.285-.105*d)
 const across=fore.clone().negate().cross(normal).normalize().multiplyScalar(s)
 across.lerp(src.axis,1-t).normalize()
 point.lerp(dest,w);pole.lerp(upper.normalize(),w);axis.lerp(across,w).normalize()
 return lerp(close,lerp(src.close,.16+.239*d+.122*m,t),w)
}

