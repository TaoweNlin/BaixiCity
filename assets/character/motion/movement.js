import {settle,promenade} from './promenade.js'
import {runCycle,runningArm} from './run.js'
import {Vector3} from 'three'
import {clamp,lerp,damp,smoothstep as ramp,TAU} from '@arcforge2/core'
const D=Math.PI/180
const ease=(a,key,target,rate,dt)=>a[key]=lerp(a[key]??target,target,damp(rate,dt))

// The hip shift is independent of the root. Cancel the added displacement
// at both feet before the world-space contact solver captures either shoe.
export function movement(s,a,dt,ctx){
 const w=a.city,v=a.moveSpeed,t=a.clock
 const free=(ctx.transfer?0:1)*(1-Math.max(w.sit,w.ride,w.jump,w.drink,w.wave,w.reach))
 const stand=a.weightShift*free
 const drive=ramp(.06,1.24,v),jog=ramp(1.75,3.88,v),dash=ramp(4.34,6.49,v)
 const step=s.stride,phi=TAU*(step?.cycle??0)
 const curve=ease(a,'curve',clamp(a.turnRate,-5,5),11,dt)
 const bend=curve*(.64+.72*jog)*drive
 const breath=Math.sin(2.18*t)
 const loose=Math.sin(.834*t-.31)
 const relax=settle(s,a,dt,stand,phi,drive,free)
 if(free>.0001){
   if(step?.directed&&!step.brake){
     const straight=free*drive*(1-(step.cross||0))*(1-ramp(.23,.72,step.lateral||0))
     const support=-Math.sin(phi-.24)
     const shift=straight*(.92-.28*jog)*support
     step.x+=shift
     step.roll+=straight*(2.43-1.03*jog)*support
     for(let i=0;i<2;i++){
       const k=i?13:7,side=i?1:-1
       // Let the swinging shoe open slightly as it passes the other ankle.
       const width=(1.52+.63*jog)*(1-.95*dash)*(1-.54*ramp(2,9,s[k+2]))
       s[k]-=shift+side*width*straight
       s[k+5]=lerp(s[k+5],side*(.48+.87*dash),straight*.82)
     }
     s[1]+=straight*(2.52-.91*jog)*Math.cos(phi+.31)
     s[2]=lerp(s[2],-(3.69+7.21*jog+2.94*dash)*Math.cos(phi+.19-.41*jog),straight)
     s[4]=lerp(s[4],-(2.16-.8*jog)*support,straight*.76)
     s[3]=lerp(s[3],2.1+jog*12.7+dash*15.8-(.4+1.1*jog)*Math.cos(phi*2+.58),free*drive)
     s[5]=lerp(s[5],-s[2]*.84,free*drive)
     s[6]=lerp(s[6],-.245*s[3]+.47*Math.sin(2*phi),free*drive)
   }
   runCycle(s,a,dt,free)
   s[4]-=free*bend
   s[5]+=free*curve*(2.35+.61*jog)
 }
 if(!free)a.runMix=0
 // Let the shoulders and chin recover after the last acceleration,
 // with a bounded speed at the join between the stride and the catch.
 for(const i of [2,3,4,5,6]){
   const prev=a['body'+i]??s[i],goal=s[i]
   const speed=i===3?152:255
   const f=damp(i===3?31:57,dt)
   const next=prev+clamp((goal-prev)*f,-speed*dt,speed*dt)
   s[i]=a['body'+i]=lerp(goal,next,free)
 }
 const swing=step?.directed&&!step.brake?Math.cos(phi+.12+.132*jog):0
 const rate=drive>0?32:13
 const swingTrack=ease(a,'swingTrack',swing*drive,rate,dt)
 const walk=ease(a,'walkWeight',drive,19,dt)
 const run=ease(a,'runWeight',jog,17,dt)
 const sprint=ease(a,'sprintWeight',dash,19,dt)
 // Express the sweep as two arcs about the real shoulder and elbow.
 // The hand has a slower return after release, even on a one-tick stop.
 a.relay={relax,walk,run,sprint,swingTrack,stand,curve,breath,loose,
   free:ctx.transfer?0:1-Math.max(w.sit,w.ride,w.jump)}
}

export function armArc(a,i,arm,point,axis,pole,close,base){
 const {walk,run,sprint,swingTrack,stand,curve,breath,loose,free}=a.relay
 const amount=free*(1-(i?0:Math.max(a.city.wave,a.city.reach,a.city.drink)))
 if(amount<.001)return close
 if(amount>.99999&&a.relay.relax.hold>.99999)return promenade(a,i,arm,base,point,axis,pole,close)
 const side=i?1:-1
 const swing=side*swingTrack*(a.style==='stroll'?.84:1)
 const reach=swing*(19+29*run+14*sprint)
 const centre=3.7+7.4*run-6.3*sprint+reach+4.6*run*Math.max(0,swing)-stand*(3.07+.28*side)+breath*.64*(1-walk)
 const fold=16+7.6*walk+59*run+6*sprint+(.068*walk+.434*run)*reach+stand*(-10.57+.8*side)
 const [lift,bend,ex,hx,shape]=runningArm(a,i),m=a.runMix
 const upper=D*lerp(centre-fold*.5,lift,m),fore=D*lerp(centre+fold*.5,bend,m)
 const spread=.268+.034*walk+.052*run+stand*(.026+.003*side)-.054*swing+.006*curve*side
 const ux=lerp(spread/Math.hypot(spread,1),clamp((ex-side*arm.sh.x)/.251,-.48,.64),m)
 const u=new Vector3(side*ux,-Math.cos(upper)*Math.sqrt(1-ux*ux),Math.sin(upper)*Math.sqrt(1-ux*ux))
 const cross=.101+stand*(.295+.004*side+.009*loose)-.062*walk-.018*run-(.103+.248*run)*Math.max(0,swing)
 const fx=lerp(cross/Math.hypot(cross,1),clamp((hx-ex)/.303,-.63,.55),m)
 const f=new Vector3(side*fx,-Math.cos(fore)*Math.sqrt(1-fx*fx),Math.sin(fore)*Math.sqrt(1-fx*fx))
 const tip=arm.sh.clone().addScaledVector(u,.251).addScaledVector(f,.303)
 // The palm follows the outside line of the shorts through the backswing.
 const guard=1-ramp(.118,.258,Math.abs(tip.z))
 const room=.257+.016*ramp(.08,1.93,Math.abs(curve))+.021*run
 const gap=(room+.04*side*stand)*guard-side*tip.x
 const soft=.014
 tip.x+=side*(gap>soft?gap:gap< -soft?0:(gap+soft)**2/(4*soft))
 const normal=new Vector3(-side,-.14,.35-.16*run+.095*loose-.613*stand)
 const across=f.clone().negate().cross(normal).normalize().multiplyScalar(side)
 point.lerp(tip,amount)
 pole.lerp(u,amount)
 axis.lerp(across,amount).normalize()
 const grip=lerp(close,lerp(.055+.031*walk+.32*run+.106*sprint+.01*breath,shape,m),amount)
 return promenade(a,i,arm,base,point,axis,pole,grip)
}

export function relaxHands(p,a){
 const {free,run}=a.relay
 if(free<.97)return
 for(const [i,contact] of p.contacts.entries()){
   if(contact.fingerPose||!i&&Math.max(a.city.drink,a.city.reach,a.city.wave)>.015)continue
   if(contact.close>.55)continue
   contact.fingerPose={curl:[.99,.44+.31*run,.68+.21*run,.92,1.05],spread:.032,thumb:-.16}
 }
}
