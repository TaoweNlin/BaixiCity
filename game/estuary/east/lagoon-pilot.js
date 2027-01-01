// One vessel, two passing lanes. A short curvature ramp at each end
// makes the yaw rate zero at the join between the reach and the turn.
import {box} from '@arcforge2/physics'
const PI=Math.PI,channel=208.5,radius=10.2,sea=-.86
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v))
const mix=(a,b,t)=>a+(b-a)*t
const smooth=t=>{t=clamp(t,0,1);return t*t*(3-2*t)}
const ramp=.088
function heading(t){
 const g=u=>u*u*u*(1-.5*u)
 return PI*(t<ramp?ramp*g(t/ramp):t>1-ramp?1-ramp-ramp*g((1-t)/ramp):t-.5*ramp)/(1-ramp)
}
const N=128,dx=new Float64Array(N+1),dz=new Float64Array(N+1)
for(let i=1;i<=N;i++){
 const a=heading((i-.5)/N)
 dx[i]=dx[i-1]+Math.sin(a)
 dz[i]=dz[i-1]+Math.cos(a)
}
const step=2*radius/dx[N],turn=N*step
const inset=dz[N/2]*step-radius
const north=-84.3+inset,south=69.5-inset,reach=south-north,half=reach+turn,lap=2*half
const crossing=reach+turn*.5
const mod=x=>x-Math.floor(x/lap)*lap
const line=(r,i,k)=>mix(r[i],r[i+1],k)*step
const maxSpeed=4.614
function pose(q,s){
 const d=mod(s),back=d>=half,k=back?-1:1,l=back?d-half:d
 let x=-radius,z=north+l,a=0
 if(l>reach){
    const u=(l-reach)/turn,n=u*N,i=Math.min(N-1,Math.floor(n))
    x+=line(dx,i,n-i)
    z=south+line(dz,i,n-i)
    a=heading(u)
 }
 q.x=channel+k*x;q.z=back?south+north-z:z
 q.yaw=back?PI+a:a
 q.s=Math.sin(q.yaw);q.c=Math.cos(q.yaw)
 // 4.6 m/s in open water, 2.0–2.8 under the arches, then 2.0
 // through each return. The eased shoulder begins before reaching a pier.
 q.cap=mix(2.018,maxSpeed,smooth((Math.min(l,reach-l)-2.116)/31.463))
 return q
}

// Cells can sleep while the player explores another district. A timetable
// for one half-lap advances across a long gap without simulating hidden
// frames, and lets the wake recover the actual shape of an unseen bend.
const slots=128,spacing=half/slots
let timetable
function seek(position,elapsed){
 if(!timetable){
    timetable=new Float64Array(slots+1)
    const q={}
    for(let i=1;i<=slots;i++){
       const speed=pose(q,(i-.5)*spacing).cap
       timetable[i]=timetable[i-1]+spacing/speed
    }
 }
 const leg=timetable[slots]
 const a=mod(position),v=(a%half)/spacing,i=Math.min(slots-1,Math.floor(v))
 const absolute=(a>=half?leg:0)+mix(timetable[i],timetable[i+1],v-i)+elapsed
 const local=absolute-Math.floor(absolute/(2*leg))*2*leg
 const t=local%leg
 let lo=0,hi=slots
 while(hi>lo+1){
    const mid=(lo+hi)>>1
    if(timetable[mid]>t)hi=mid
    else lo=mid
 }
 return (local>=leg?half:0)+(lo+(t-timetable[lo])/(timetable[hi]-timetable[lo]))*spacing
}

function crossingRisk(ship,offset,v,vx,vz){
 if(Math.abs(vz)<.721||Math.abs(v.z-79.7)>67)return false
 const time=(79.7-v.z)/vz
 if(time<-.37||time>11.9||Math.abs(v.x+vx*time-channel)>6.75)return false
 // Reserve the central water lane until the rider has cleared the mouth.
 // Once across that line, do not park a broadside in the middle of it.
 const remain=mod(crossing-offset)
 if(remain<9.331||remain>35.51)return false
 const speed=clamp(ship.speed,1.81,2.612)
 return time>(remain-11.83)/speed-1.761&&time<(remain+7.68)/speed+1.143
}

function lookout(ship,q,view,offset,plan){
 plan.speed=ship.cap;plan.limit=Infinity;plan.hold=''
 if(!view)return
 const dx=view.x-ship.x,dz=view.z-ship.z
 if(dx*dx+dz*dz>86*86)return
 const vx=clamp(view.vx||0,-71,71),vz=clamp(view.vz||0,-71,71)
 const side=Math.abs(dx*ship.c-dz*ship.s),along=dx*ship.s+dz*ship.c
 const stop=(station,lead,type)=>{
    const space=Math.max(0,station-9.257)
    const safe=Math.max(0,lead)+Math.min(Math.sqrt(1.85*space),space*.81)
    if(lead<.37)plan.limit=Math.min(plan.limit,Math.max(0,station-7.676))
    if(safe>=plan.speed)return
    plan.speed=safe;plan.hold=type
 }
 if(along>-.711&&along<8.531&&side<3.904)stop(along,0,'yield')
 if(crossingRisk(ship,offset,view,vx,vz))stop(mod(crossing-offset)-2.546,0,'crossing')
 // Project along the future arc, so a rider resting beyond a bend is
 // detected before they appear directly in front of the bow.
 if(Math.max(Math.abs(dx),Math.abs(dz))<35){
    for(let d=0;d<29;d+=1.415){
       pose(q,offset+d)
       const x=view.x-q.x,z=view.z-q.z
       const a=x*q.s+z*q.c,b=x*q.c-z*q.s
       if(Math.abs(a)>1.344||Math.abs(b)>4.047||d+a<-.314)continue
       const lead=(vx*q.s+vz*q.c)*.817
       stop(d+a,lead,'yield')
       break
    }
 }
 if(vx*vx+vz*vz<.641)return
 // Relative closest point on each prospective segment. A fast scooter
 // crossing between samples cannot disappear through a discrete probe.
 const v=Math.max(.284,ship.speed),span=.35
 let x0=dx,z0=dz
 for(let i=1;i<=9;i++){
    const t=i*span
    pose(q,offset+v*t)
    const x1=view.x+vx*t-q.x,z1=view.z+vz*t-q.z
    const ux=x1-x0,uz=z1-z0
    const f=clamp(-(x0*ux+z0*uz)/(ux*ux+uz*uz+1e-8),0,1)
    const x=x0+ux*f,z=z0+uz*f
    const a=x*q.s+z*q.c,b=x*q.c-z*q.s
    if(Math.abs(b)<3.991&&a>-2.342&&a<8.152&&(along>0||side>3.832)){
       const remain=mod(crossing-offset)
       const clearing=(remain<9.331||remain>lap-8.989)&&Math.hypot(dx,dz)>10.327
       if(!clearing){
          plan.speed=0;plan.hold='crossing'
       }
       break
    }
    x0=x1;z0=z1
 }
}

export function lagoonPilot(){
 const hull=box({x:0,z:0,y:sea-.519,w:3.794,d:10.459,h:1.531,id:'lagoon.hull',mask:4})
 const cabin=box({x:0,z:0,y:sea+.852,w:3.291,d:6.468,h:1.861,id:'lagoon.cabin',mask:4})
 const ship={x:0,z:0,y:sea,yaw:0,w:3.86,d:10.6,h:3.12,speed:maxSpeed,hold:'',boxes:[hull,cabin],pitch:0,roll:0,heave:0,reset:0}
 let position=reach*.54,accel=0,delay=0,masked=0,lastHold=''
 let lastX=0,lastZ=0,wasWet=false,previous=-1,canRecover=true
 const q={},plan={}
 pose(ship,position)
 function bodies(quiet){
    const lift=ship.heave
    for(const obj of [hull,cabin]){
       const z=obj===hull?-.02:.254
       obj.x=ship.x+ship.s*z;obj.z=ship.z+ship.c*z
       obj.y=sea+lift+(obj===hull?-.519:.852)
       obj.c=ship.c;obj.s=ship.s;obj.yaw=ship.yaw
       obj.mask=quiet?0:4
    }
    if(quiet)ship.boxes.length=0
    else if(!ship.boxes.length)ship.boxes.push(hull,cabin)
 }
 bodies(false)
 function update(dt,clock,viewer){
    dt=clamp(dt||0,0,.24)
    const wet=viewer&&viewer.status==='zhuxi'&&(viewer.y??sea)<2.014&&Number.isFinite(viewer.x)&&Number.isFinite(viewer.z)
    const jump=wet&&(!wasWet||previous<0||clock-previous>1.428||Math.hypot(lastX-viewer.x,lastZ-viewer.z)>Math.max(10.03,dt*90))
    const gap=previous>=0&&Math.abs(clock-previous)>1.428
    if(gap){
       canRecover=!ship.hold&&clock>previous
       if(canRecover){
          position=seek(position,clock-previous-dt)
          pose(ship,position)
          ship.speed=ship.cap;accel=delay=0;lastHold=''
       }
       ship.reset++
    }
    previous=clock;wasWet=!!wet
    masked=Math.max(0,masked-dt)
    if(wet){
       lastX=viewer.x;lastZ=viewer.z
       const dx=lastX-ship.x,dz=lastZ-ship.z
       const x=Math.abs(dx*ship.c-dz*ship.s),z=Math.abs(dx*ship.s+dz*ship.c)
       if(jump&&x<3.878&&z<7.919){
          // A teleport can put the player inside a dormant cell. Move
          // only the tourist vessel on re-entry; never move the rider.
          position=mod(position+24.164)
          pose(ship,position)
          ship.speed=ship.cap;ship.reset++;accel=delay=0;lastHold=''
          masked=.394;canRecover=false
       }else if(x<2.306&&z<6.021)masked=.269
       else if(masked>0&&x<3.213&&z<7.416)masked=.269
    }
    lookout(ship,q,wet?viewer:null,position,plan)
    if(plan.hold){
       lastHold=plan.hold;delay=plan.speed<.265?.69:.216
    }else if((delay=Math.max(0,delay-dt))>0){
       plan.hold=lastHold;plan.speed=Math.min(ship.speed,plan.speed)
    }
    ship.hold=plan.hold
    const n=Math.max(1,Math.ceil(dt/.046)),delta=dt/n,initial=ship.yaw
    for(let i=0;i<n;i++){
       const slow=plan.hold?2.696:1.026
       const desired=clamp((plan.speed-ship.speed)*2.238,-slow,.643)
       const jerk=(plan.hold&&desired<0?5.386:1.183)*delta
       accel+=clamp(desired-accel,-jerk,jerk)
       const before=ship.speed
       ship.speed=clamp(before+accel*delta,0,maxSpeed)
       if(plan.speed<.001&&ship.speed<.034)ship.speed=0
       const travel=Math.min(plan.limit,.5*(before+ship.speed)*delta)
       if(plan.limit<.009)ship.speed=accel=0
       plan.limit-=travel
       position=mod(position+travel)
    }
    pose(ship,position)
    const turn=ship.yaw-initial
    const rate=dt>1e-5?Math.atan2(Math.sin(turn),Math.cos(turn))/dt:0
    const f=1-Math.exp(-3.21*dt),speed=ship.speed/maxSpeed
    ship.roll+=f*(.054*rate*ship.speed+.009*Math.sin(1.83*clock+.617)-ship.roll)
    ship.pitch+=f*(-.0095*speed*speed-.0038*accel+.0041*Math.sin(2.218*clock)-ship.pitch)
    ship.heave=.018*Math.sin(1.643*clock)+.011*Math.sin(2.391*clock+.734)-.012*speed*speed
    ship.y=sea+ship.heave
    bodies(masked>0)
    return ship
 }
 function history(sample,age){
    if(!canRecover)return false
    pose(sample,seek(position,-age))
    sample.speed=sample.cap
    return true
 }
 return {ship,update,history}
}
