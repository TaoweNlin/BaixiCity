import {SkyPose} from './aerial.js'
import {ActivePilot} from '@arcforge2/physics'
import {rollDistance,soleFloor,distributeLoad,planSupportWidth} from '@arcforge2/animation'
import {prepareFlight,flightChannels,flightArm} from './motion/flight.js'
import {travelClearance,kneeRoom} from './relay/crossing.js'
import {clearance} from './relay/reach.js'
import {soleTravel} from './relay/roll.js'
import {restThumb} from './relay/gloves.js'
import {skinLines} from './relay/palette.js'
import {summerProportions} from './relay/proportions.js'
import {alignTorso,placeNeck} from './relay/posture.js'
import {relay03} from './relay/cut.js'
import {fitSole} from './relay/shoes.js'
import {sheetPose} from './relay/stance.js'
import {movement,armArc,relaxHands} from './motion/movement.js'
import * as T from 'three'
import {Wardrobe,uniforms,suitId} from './wardrobe/wardrobe.js'
import {FootPlan} from '@arcforge2/animation'
import {HumanoidAnimator} from '@arcforge2/animation'
import {stepStance,precisionStride,plantTurn} from '@arcforge2/animation'
import {travelStep} from '@arcforge2/animation'
import {createHandRig} from '@arcforge2/animation'
import {seatCloth} from './seat-cloth.js'
import {RoadContact,translatePose} from './road-contact.js'
import {drivePose,cabinHand} from './cabin.js'
import {restFeet} from './transition.js'
import {createSoda} from './drink.js'
import {TwoHandSolver} from '@arcforge2/animation'
import {traversalBody,traversalHands,traversalGlove} from '@arcforge2/animation'
import {clamp,lerp,damp,smoothstep,TAU} from '@arcforge2/core'

const V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z)
const up=V(0,1,0)
const sample=(pair,i)=>pair?.[i?'left':'right']
const vec=(v,fallback)=>v?.isVector3?v.clone():Array.isArray(v)?V(...v):V(...fallback)
const stance=[98.6,-2,2,1,-1.5,-2,0,...restFeet.flatMap(([x,y,z,...v])=>[x*100,z*100,y*100,...v]),-32.3,-45.2,3,0,0,-1,33.2,-44.9,4,1]
const anchors={
 pelvis:[0,.857,-.135],
 grips:{left:[.329,1.047,.421],right:[-.329,1.047,.421]},
 feet:{left:[.164,.224,.111],right:[-.164,.224,.111]}
}
// The precision matcher already owns the first two support contacts. The
// generic launch planner predicts its landing from the *first* accelerated
// velocity sample, which can put that goal behind the moving capsule.
class CityFootPlan extends FootPlan{
 start(a,intent){
   if(a.grounded&&a.stance?.match){this.track=null;this.hold=0;return}
   super.start(a,intent)
 }
 apply(p,a,dt,x,z){
   const last=this.track
   if(last&&!last.start&&last.age<last.end&&last.age+dt>=last.end){
     // Start the return arc from the solved toe-off, including heel roll.
     const path=last.paths[1-last.lead]
     path.catchPoint.copy(this.pose.feet[path.j].point).setY(.083)
     path.follow=path.goal.distanceTo(path.catchPoint)
   }
   super.apply(p,a,dt,x,z)
   const tr=this.track
   if(tr&&!tr.start){
     const k=tr.lead?7:13
     // Keep sufficient leg length until the trailing heel leaves the road.
     const returnArc=clamp((tr.age-tr.end)/.18,0,1)
     if(returnArc>0&&returnArc<1&&tr.paths[1-tr.lead].follow>.012){
       p[k+2]+=Math.sin(returnArc*Math.PI)*smoothstep(19,35,Math.abs(p[k+1]))*2.8
     }
     const trailing=Math.abs(p[k+1])
     const reach=8.9+Math.sqrt(Math.max(4900,89.9**2-trailing**2))
     const returnToStand=a.precision?smoothstep(tr.end+.025,tr.end+.177,tr.age):0
     p[0]=Math.min(p[0],lerp(101,reach,(1-returnToStand)*(1-smoothstep(.05,3.4,p[k+2]))))
   }
   if(this.moving||!a.grounded)a.closeStep=null
   else if(!a.closeStep&&tr&&!tr.start&&tr.age>tr.end+.18){
     // A narrow running plant can force the other shoe wide for clearance.
     // Take a short third step instead of sliding that shoe to neutral.
     const j=tr.lead,foot=this.pose.feet[j],rest=restFeet[j]
     const dx=foot.ankle.x-rest[0],dz=foot.ankle.z-rest[2]
     if(Math.hypot(dx,dz)>.003)a.closeStep={j,dx,dz,age:0}
   }
   if(a.closeStep){
     const {j,dx,dz}=a.closeStep,u=Math.min(1,(a.closeStep.age+=dt)/.16),v=1-smoothstep(0,1,u)
     const k=j?13:7
     p[k]=100*(restFeet[j][0]+dx*v)-x;p[k+1]=100*(restFeet[j][2]+dz*v)-z
     p[k+2]=1.91*Math.sin(u*Math.PI)**2
     if(u>=1)a.closeStep=null
   }
 }
 stop(a,intent){
   super.stop(a,intent)
   const tr=this.track,{paths,final}=tr
   for(const path of paths){
     const [x,,z]=restFeet[path.j],c=Math.cos(final.yaw),s=Math.sin(final.yaw)
     path.goal.x=final.x+c*x+s*z
     path.goal.z=final.z+c*z-s*x
     path.catchPoint.copy(path.goal)
     path.follow=0
   }
   // On release catch the body on the lower, slower shoe. Finish the free
   // step before lifting the support to gather. This also handles a stop
   // requested in flight with both ankles still descending.
   const cost=f=>f.gap+.019*Math.min(3,f.velocity.length())+.28*Math.max(0,Math.abs(f.ankle.z)-.28)
   const j=Number(cost(this.pose.feet[1])<cost(this.pose.feet[0]))
   const support=paths[j],swing=paths[1-j],landing=this.pose.feet[j]
   tr.aim=true;tr.lead=1-j
   support.catchPoint.copy(support.point).setY(.083)
   support.velocity.set(0,0,0)
   const air=clamp(landing.gap,0,.17)
   if(air>.004){
     const local=landing.ankle
     const reach=clamp(local.z,-.277,.289)-local.z
     support.catchPoint.x+=Math.sin(final.yaw)*reach
     support.catchPoint.z+=Math.cos(final.yaw)*reach
   }
   support.duration=.056+.32*air
   support.delay=0;support.planted=air<.003;support.lift=0;support.sweep=0
   support.follow=support.goal.distanceTo(support.catchPoint)
   const dist=swing.goal.distanceTo(swing.point)
   swing.delay=swing.planted&&air>.005?support.duration:0
   swing.duration=clamp(.136+.21*dist,.165,.303)
   swing.lift=clamp(.148*dist,.008,.056)*(1-smoothstep(.022,.14,this.pose.feet[1-j].gap))
   tr.end=swing.duration+swing.delay+.033
 }
}
const modes={wave:16,reach:15,sit:11,ride:15,drink:18}

// During a tight change of direction, turn about the pressure centre
// on the measured trainer. A flat heel and a tipped toe have different
// pivots, although they share the same ankle joint.
function pivotShoes(p,a,dt,x,z){
 const prev=a.pivotBefore,step=p.stride
 const landing=a.flight?.arrive&&a.flight.landing<.25&&a.moveSpeed<2.05
 if(!prev||!step?.directed||step.brake||!a.grounded||a.flight&&!landing||Math.abs(a.turnRate)<.33)return
 const D=Math.PI/180,c=Math.cos(a.yaw),s=Math.sin(a.yaw)
 const wrap=v=>Math.atan2(Math.sin(v),Math.cos(v))
 const arc=deg=>rollDistance(deg)+a.rocker(deg)*.01
 const turningContact=landing&&a.flight.landing>0&&a.land!==a.flight.arrive.land&&Math.abs(a.turnRate)>6
 if(!landing||turningContact)for(let j=0;j<2;j++){
   const last=prev.feet[j],k=7+j*6
   if(landing&&j!==a.flight.lead)continue
   // After a curved push the heel can run out of reach behind the
   // pelvis. Carry the unloaded shoe over that limit through swing.
   if(!landing&&!step.feet[j].contact&&p[k+1]<-29&&p[k+4]>13){
     const peel=smoothstep(1.4,4.05,Math.abs(a.turnRate))*smoothstep(13,36,p[k+4])*smoothstep(29,46,-p[k+1])
     p[k+2]=Math.max(p[k+2],2.66*peel)
   }
   if(last.gap>.0026||p[k+2]>.44)continue
   const from=prev.yaw+last.yaw*D
   const desired=wrap(from-a.yaw)/D
   const yaw=clamp(clamp(desired,-49,49),last.yaw-432*dt,last.yaw+432*dt)
   const to=a.yaw+yaw*D
   const pivot=smoothstep(1.75,4.6,Math.abs(a.turnRate))*smoothstep(4,27,Math.abs(last.yaw))
   const pitch=Math.max(p[k+4],Math.min(7.2*pivot,last.pitch+dt*85))
   const avg=.5*(last.pitch+pitch)
   const reach=lerp(-.037,.145,smoothstep(-1.22,2.19,avg))-.0019*Math.max(0,avg-17)
   const travel=rollDistance(pitch)-.082*Math.sin(pitch*D)-.157*(1-Math.cos(pitch*D))
   const roll=arc(pitch)-arc(last.pitch)-travel
   const dx=last.point.x-a.x+reach*Math.sin(from)-(reach-roll)*Math.sin(to)
   const dz=last.point.z-a.z+reach*Math.cos(from)-(reach-roll)*Math.cos(to)
   const tx=100*(dx*c-dz*s)-x,tz=100*(dz*c+dx*s)-z
   const diff=Math.hypot(tx-p[k],tz-p[k+1])
   if(diff>8)continue
   const blend=1-smoothstep(3.8,8,diff)
   p[k]=lerp(p[k],tx,blend)
   p[k+1]=lerp(p[k+1],tz,blend)
   p[k+3]=lerp(p[k+3],yaw,blend)
   p[k+4]=lerp(p[k+4],pitch,blend)
 }
 // When the stance foot pivots inward, arc the free shoe around the
 // actual toe, not around the ankle. Never displace a loaded sole.
 const width=p[13]-p[7],depth=p[14]-p[8]
 if(width<=(landing?-19:.8)||width>32||Math.abs(depth)>38||Math.max(p[9],p[15])>18)return
 const free=[9,15].map((k,j)=>landing?smoothstep(.03,.32,Math.max(p[k],100*prev.feet[j].gap))**2:smoothstep(.19,.675,p[k])**2)
 const sum=free[0]+free[1]
 if(sum<.01)return
 const pads=[7,13].map((k,i)=>{
   const old=prev.feet[i],yaw=D*clamp(p[k+3],old.yaw-437*dt,old.yaw+437*dt)
   const pitch=D*clamp(p[k+4],old.pitch-952*dt,old.pitch+952*dt)
   const h=p[k+2]+100*soleFloor(a.airSole,pitch/D)
   const cs=Math.cos(pitch),sn=Math.sin(pitch)
   return [[-2.35,4.69],[3.05,5.1],[8.15,5.92],[12.67,6.1],[16.47,5.11]].map(([z,r])=>{
     const at=z*cs-4.3*sn
     return [p[k]+at*Math.sin(yaw),h-4.3*cs-z*sn,p[k+1]+at*Math.cos(yaw),r]
   })
 })
 if(landing){
   // Under a sharp turn the foot axes can cross before the ankles do.
   // Move the free sole along the separation normal, including fore/aft.
   let dx=0,dz=0
   for(let pass=0;pass<2;pass++){
     for(const [x1,y1,z1,r1] of pads[0])for(const [x2,y2,z2,r2] of pads[1]){
       const need=(r1+r2+1.1)**2-((y1-y2)*.69)**2
       const x=x2-x1+dx,z=z2-z1+dz,d=Math.hypot(x,z)
       if(need<=d*d||d<.01)continue
       const scale=Math.sqrt(need)/d-1
       dx+=x*scale;dz+=z*scale
     }
   }
   const scale=Math.min(1,5.2/Math.max(.01,Math.hypot(dx,dz)))
   for(let i=0;i<2;i++){
     const k=7+6*i,weight=(i?1:-1)*scale*free[i]/sum
     p[k]+=dx*weight;p[k+1]+=dz*weight
   }
   return
 }
 let offset=0
 for(const [x1,y1,z1,r1] of pads[0])for(const [x2,y2,z2,r2] of pads[1]){
    const need=(r1+r2+1.12)**2-((y1-y2)*.69)**2-(z1-z2)**2
    if(need>0)offset=Math.max(offset,Math.sqrt(need)-(x2-x1))
 }
 offset=Math.min(6.3,offset)*smoothstep(.002,.124,sum)
 p[7]-=offset*free[0]/sum
 p[13]+=offset*free[1]/sum
}

function controls(s,a,dt,ctx){
 const w=a.city,time=a.clock,breath=Math.sin(time*2.18)
 // The city uses the engine's directional TPS plant even with empty hands.
 // The default free-travel stride is a lower, combative sword stance.
 if(ctx.transfer){s.stride=null;s.turn=null}
 else if(a.grounded&&w.sit+w.ride<.08){
   if(!precisionStride(a,s))plantTurn(s,a,1-smoothstep(.035,.26,a.moveSpeed))
 }
 if(a.travel?.mode==='brake'&&!ctx.transfer&&a.grounded){
   const light=1-smoothstep(1.97,3.85,a.stopPace??0)
   const settle=clamp(a.travel.age/Math.max(1,a.travel.end),0,1)
   const weight=Math.sin(Math.PI*settle)**2
   s[0]=lerp(s[0],98.6-1.25*weight,light)
   s[3]=lerp(s[3],1+3.9*weight,light)
   if(s.stride?.brake&&s.stride.z)s.stride.z*=1-.61*light
 }
 const speed=smoothstep(.04,1.15,a.moveSpeed)
 const running=smoothstep(1.84,3.79,a.moveSpeed)
 const phase=((s.stride?.cycle??a.gait??0)%1)*TAU
 const walking=1.-running
 if(s.stride?.directed){
   // Let the loaded leg lengthen as the opposite foot passes.
   const charge=Math.sin(phase-.167)**2
   s[0]+=(.61+.61*charge)*walking*(1-(s.stride.cross||0))*speed
 }
 const free=1.-Math.max(w.sit,w.ride)
 const add=(i,v,k)=>s[i]=lerp(s[i],v,k)
 const idle=(1-speed)*(1-w.jump)*free
 // Move the pelvis over the right support foot. The planted ankles are
 // resolved last by the leg IK and the ground-contact solver. The load
 // settles slowly after a stop and releases quickly on the first stride.
 const settled=smoothstep(.09,.447,a.quiet)
 const relaxed=idle*settled*(1.-Math.max(w.drink,w.wave,w.reach))*
   (1.-smoothstep(.17,1.57,Math.abs(a.turnRate)))*(ctx.transfer?0:1)
 a.weightShift=lerp(a.weightShift??relaxed,relaxed,damp(relaxed>(a.weightShift??0)?6.741:lerp(13.7,24.64,running),dt))
 if(idle>.001){
   s[3]+=.65*breath*idle
   s[4]+=.39*Math.sin(time*1.24)*idle
   s[5]+=Math.sin(time*1.05)*2.65*idle
 }
 // The original distance-locked lower body stays intact. Only remove the
 // two-point weapon carry from the upper body for everyday city movement.
 const sway=clamp(a.turnRate,-4,4)
 add(5,clamp(-s[2]*.65+sway*3,-24,24),speed*.95)
 add(3,4.1+.46*Math.cos(phase*2+.45),walking*speed*.82)
 const span=a.style==='rush'?1.112:a.style==='stroll'?.804:1
 for(let i=0;i<2;i++){
  const id=i?25:19,j=i?28:24,sign=i?1:-1
  const reach=-Math.cos(phase+Math.PI*i+.28)
  const heft=a.style==='carry'&&!i?.52:1
  const front=reach*span*heft
  const y=-46.5+front*1.58+front*front*3.3
  const x=sign*(23.9-1.73*front+.53*breath)
  const z=1.44+14.75*front
  const b=1-w.jump
  const k=clamp(1-running+(1-speed),0,1)*b
  add(id,lerp(signedRest(i),x,speed),k)
  add(id+1,lerp(-46+.55*breath,y,speed),k)
  add(id+2,lerp(3+i,z,speed),k)
  add(j,lerp(-1,5,speed),k)
  add(id,sign*15,w.sit);add(id+1,-34,w.sit);add(id+2,28,w.sit)
  add(j,4,w.sit)
 }
 movement(s,a,dt,ctx)
 s[29]=0
 function signedRest(i){return i?24.6:-24.3}
 if(w.wave>.0005){
   add(19,-31.8+6.8*Math.sin(time*10.2),w.wave)
   add(20,20.2+1.86*Math.cos(time*10.2),w.wave)
   add(21,12.4,w.wave);add(24,35,w.wave)
   add(5,-7,w.wave);add(6,2,w.wave)
 }
 if(w.drink>.0005){
   const sip=a.soda
   add(3,5.1-4.2*sip.raise,w.drink)
   add(2,-8.4+5.8*sip.raise,w.drink)
   add(5,-5.4+1.7*sip.sip,w.drink)
   add(6,8.6-11.4*sip.raise-9.7*sip.sip,w.drink)
   add(19,-18.7,w.drink);add(20,-12.4+19*sip.raise,w.drink);add(21,41.2-25*sip.raise,w.drink)
   add(24,11,w.drink)
 }
 if(w.reach>.0005){
   add(19,-16.2,w.reach);add(20,-9,w.reach);add(21,46.3,w.reach);add(24,13,w.reach)
   add(3,8,w.reach);add(6,5,w.reach)
 }
}
controls.afterContacts=(p,a,dt,x,z,ctx)=>{
 const w=a.city,seat=w.sit,bike=w.ride
 const action=ctx.transfer
 if(action){
   // Represent stations in the seat or vehicle frame. The actor root and
   // the saddle offset move underneath a weighted foot, not the reverse.
   const {feet,offset=[0,0,0]}=action
   p[0]=100*action.pelvis;p[1]=action.twist;p[2]=action.body??(action.kind==='ride'?-action.side*8.61*Math.sin(action.t*Math.PI)**2:0)
   p[3]=action.lean;p[4]=action.bank;p[5]=action.look??0;p[6]=action.gaze
   const heading=action.yaw??0,sn=Math.sin(heading),cs=Math.cos(heading)
   for(let j=0;j<2;j++){
     const [fx,fy,fz,yaw,pitch,knee]=feet[j],k=j?13:7
     const dx=fx-action.x,dz=fz-action.z
     p[k]=100*(dx*cs-dz*sn-offset[0]);p[k+1]=100*(dz*cs+dx*sn-offset[2]);p[k+2]=100*fy
     p[k+3]=yaw-heading*180/Math.PI;p[k+4]=pitch;p[k+5]=knee-heading*180/Math.PI
   }
   return
 }
 if(flightChannels(p,a,x,z))return
 if(a.precision&&a.grounded&&a.rollIn<.092&&p.stride?.directed)p[0]+=1.8*(1-smoothstep(.005,.092,a.rollIn))
 // The live controller supplies both unarmed and occupied foot plans.
 // A standalone asset sampler without a world frame keeps its bind
 // animation, including the original cloth and terrain trajectories.
 if(a.precision&&a.grounded&&Math.max(seat,bike)<.0001){
   if(ctx.field?.active)planSupportWidth(p,a,dt)
   else travelClearance(p,a,dt)
 }
 else a.crossStep=0
 if(a.precision&&a.grounded&&p.stride?.directed&&!p.stride.brake){
   for(const k of [7,13]){
     const yaw=p[k+3]*Math.PI/180
     const i=k===7?0:1
     // The contact solver already brought the last visible patch forward.
     // Add only the change in rolling radius while the patch is planted.
     const now=a.rocker(p[k+4])*(1-smoothstep(.15,4.4,p[k+2]))*a.runMix
     const offset=now-a.rockCache[i]
     a.rockCache[i]=p[k+2]<.29?now:0
     p[k]+=offset*Math.sin(yaw)
     p[k+1]+=offset*Math.cos(yaw)
   }
   pivotShoes(p,a,dt,x,z)
 }else a.rockCache.fill(0)
 if(ctx.field?.active||a.stanceLoad)distributeLoad(p,a,dt,ctx.field?.active?ctx.field.load:0)
 if(Math.max(seat,bike)<.0001){
   // A trailing heel rolls towards the shin as the pelvis settles.
   // Reserve the extra toe depth until the shoe reaches its footprint.
   if(a.precision&&a.quiet>0&&a.quiet<.64&&a.stopPace>0){
     for(let j=0;j<2;j++){
       const k=7+j*6,leg=a.pivotBefore?.feet[j],gap=p[k+2]
       if(!leg||gap<.22||gap>5||leg.pitch<p[k+4]+.45)continue
       const v=Math.hypot(.01*(p[k]+x)-leg.ankle.x,.01*(p[k+1]+z)-leg.ankle.z)/dt
       const roll=soleFloor(a.airSole,Math.min(leg.pitch,15))-soleFloor(a.airSole,p[k+4])
       p[k+2]+=100*Math.max(0,roll)*smoothstep(.16,.76,v)*smoothstep(.15,.66,gap)*(1-smoothstep(2.37,5,gap))
     }
   }
   // The braking catch targets the ankle. Avoid rotating an already
   // loaded toe to the generic stop yaw during the same support.
   if(a.stopPace>0&&a.quiet>0&&a.quiet<.759&&a.grounded&&Math.abs(a.turnRate)<.04&&a.previousYaw){
     for(let i=0;i<2;i++){
       const k=i?13:7,last=a.previousYaw[i],to=restFeet[i][3]
       const max=dt*lerp(24,185,smoothstep(.21,2.3,p[k+2]))
       p[k+3]=last+clamp(to-last,-max,max)
       p[k+5]=lerp(p[k+5],restFeet[i][5],smoothstep(0,.231,a.quiet))
     }
   }
   return
 }
 const add=(i,v,k)=>p[i]=lerp(p[i],v,k)
 const steer=ctx.steer??0
 const seatY=(ctx.seatHeight??.46)+.096
 const mount=vec(ctx.anchors?.pelvis,anchors.pelvis)
 add(0,100*seatY,seat);add(1,0,seat);add(2,0,seat);add(3,7.2,seat);add(4,0,seat);add(5,0,seat)
 add(0,100*mount.y,bike);add(1,0,bike);add(2,steer*49,bike);add(3,24.2+16.8*Math.abs(steer),bike);add(4,steer*27,bike);add(5,-steer*9,bike)
 for(let i=0;i<2;i++){
  const id=i?13:7,sign=i?1:-1
  const [rx,ry,rz,...toe]=restFeet[i],sit=[rx*100,38.5+rz*100,ry*100,...toe]
  const foot=vec(sample(ctx.anchors?.feet,i),sample(anchors.feet,i))
  const rest=i?smoothstep(.074,1.19,Math.abs(ctx.speed??0)):1
  const ride=[lerp(.218,foot.x,rest)*100,(lerp(-.016,foot.z-.04,rest)-mount.z)*100,foot.y*rest,sign*5.2,1.1,sign*18.4]
  for(let j=0;j<6;j++){
    add(id+j,sit[j],seat)
    add(id+j,j===2?ride[j]*100:ride[j],bike)
  }
 }
}
function compose(a,state,dt,remaining){
 const v=a.city,skip=state.mode==='ride'||state.mode==='sit'||state.mode==='drive'
 const speed=skip?0:Math.max(0,state.speed??Math.hypot(state.side||0,state.forward||0))
 const prior={x:a.x,z:a.z,yaw:a.yaw,act:a.act,seq:a.seq}
 const lateral=skip?0:state.side||0,forward=skip?0:state.forward??speed
 const k=Math.hypot(lateral,forward)
 const ratio=k>.0001?speed/k:0
 const turning=clamp(state.turn||0,-12,12)
 a.turnRate=turning;a.yaw+=turning*dt
 // Controller velocity is resolved against the final facing for this
 // tick. Keep that vector fixed in world space as the facing substeps.
 const basis=a.precision&&!state.transfer?a.yaw+turning*remaining:a.yaw
 const sn=Math.sin(basis),cs=Math.cos(basis)
 a.vx=(lateral*cs+forward*sn)*ratio
 a.vz=(forward*cs-lateral*sn)*ratio
 a.x+=a.vx*dt;a.z+=a.vz*dt
 const moving=speed>.045
 if(!moving&&a.footIntent.moving)a.stopPace=a.peakPace??0
 a.quiet=moving?0:(a.quiet??0)+dt
 a.peakPace=moving?Math.max(speed,(a.peakPace??0)-dt*7.8):0
 a.moveSpeed=speed
 a.fast=(state.mode==='run'||state.mode==='sprint'||speed>2.48)&&forward>Math.abs(lateral)*.65
 a.sprinting=a.fast&&speed>4.57
 a.jogging=a.fast&&!a.sprinting
 a.aligned=moving&&!a.fast
 a.guided=false;a.low=false;a.motion={x:a.vx,z:a.vz}
 const norm=Math.max(.025,Math.hypot(a.vx,a.vz))
 a.motion.x/=norm;a.motion.z/=norm
 const start=a.precision&&a.grounded&&moving&&!a.footIntent.moving&&speed<.9&&forward>0&&Math.abs(lateral)<.58*forward&&a.weightShift>.087
 if(moving&&!a.footIntent.moving)a.support=start?0:Math.abs(lateral)>Math.abs(forward)?Number(lateral<0):Number(forward>0)
 a.footIntent={moving,heading:moving?Math.atan2(a.vx,a.vz):a.yaw,speed,support:a.support,side:moving?1:.45,stopX:a.x+a.vx*.045,stopZ:a.z+a.vz*.045}
 a.grounded=state.mode!=='jump'
 a.y=a.grounded?0:.02
 a.land=state.land??0
 a.vy=state.vy??(a.grounded?0:5.7-17*(state.phase||0))
 a.clock+=dt;a.t++
 a.handCurl=clamp(.115+.48*smoothstep(1.13,5.55,speed)-.11*v.wave+.29*v.reach,0,1)
 stepStance(a,dt)
 // The relaxed stance already has the right foot ahead of the left.
 // Start the walk partway through its load so the planted sole does
 // not have to peel early and catch a theoretical landing ahead of it.
 if(start&&a.stance.match){
   a.stance.match.phase+=.159
   a.stance.phase+=.159
   a.rollIn=0
 }else if(a.rollIn!==undefined){
   if(a.rollIn>=.092||!moving||!a.grounded)a.rollIn=undefined
   else a.rollIn+=dt
 }
 travelStep(a,a.motion,prior)
}
const costumes=Object.freeze(uniforms.map(v=>({id:v.id,name:v.name,colors:[...v.colors]})))
export {costumes}
// The character mesh, glove topology and measurements are supplied by the
// host. No portrait or third-party model is pulled into a project using this kit.
export function createPilot(template,{seed=1,style='day',outfit='relay',name='Pilot'}={}){
 const {Skin:CitySkin,body:AZURE,hand,sculptGloves}=template??{}
 if(typeof CitySkin!=='function'||!AZURE?.soleMM||!hand?.digits||typeof sculptGloves!=='function')
    throw new TypeError('Expected a compatible pilot Skin, body, hand and sculptGloves')
 const root=new T.Group(),rig=new CitySkin(),wardrobe=new Wardrobe(rig)
 const summerSole=fitSole(AZURE.soleMM)
 const profile={...AZURE},fit=summerProportions(rig,profile,AZURE)
 fit(true,summerSole)
 relay03(rig,sculptGloves)
 root.name=name;root.add(rig.root)
 const animator=new HumanoidAnimator({profile,idle:stance,layer:controls})
 animator.plan=new CityFootPlan()
 const grip=new TwoHandSolver(AZURE)
 const physical=new ActivePilot(profile),sky=new SkyPose(profile)
 const resetDynamics=()=>{stride?.reset();physical.reset();sky.reset();grip.reset();terrain.reset();a.flight=null;rig.hairRig.reset();wardrobe.pieces?.reset()}
 const soda=createSoda(root),terrain=new RoadContact(profile)
 // Keep the hand profile actor-local. Its contact radius follows the can
 // while other actors still solve against their own rest/handle radius.
 const fingers={...hand,forearm:AZURE.lower,digits:hand.digits.map((f,i)=>({...f,
   open:[[6,9,5],[8.8,15,9],[12,19,12],[16,23,14]][i],spread:f.spread*.51}))},Hands=createHandRig(fingers)
 rig.hands=new Hands()
 const a={x:0,y:0,z:0,yaw:0,vx:0,vy:0,vz:0,moveSpeed:0,turnRate:0,t:0,clock:0,grounded:true,act:'idle',size:1,freeHands:true,seq:0,style,low:false,aligned:false,
    travel:null,stance:null,support:1,footIntent:{moving:false},strideProfile:{normal:4.15,fast:6.56,jogStep:1.382,runStep:1.916},soda:soda.state,city:{sit:0,ride:0,wave:0,reach:0,jump:0,drink:0}}
 a.airSole=summerSole
 a.rocker=soleTravel(summerSole);a.rockCache=[0,0]
 rig.mats.edge.uniforms.size.value=.72
 const stride=template.fieldStride?.({root,rig,profile,wardrobe,terrain})
 let disposed=false,first=true,pose,brake=0,throttle=0,drape=null
 const setOutfit=id=>{
  if(disposed||!costumes.some(c=>c.id===id))return false
  if(id!==wardrobe.id)stride?.release()
  fit(id==='relay',summerSole)
  if(a.airSole!==profile.soleMM){
    a.airSole=profile.soleMM;a.rocker=soleTravel(a.airSole);a.rockCache.fill(0)
  }
  const changed=wardrobe.wear(id)
  if(id==='relay')skinLines(rig)
  if(changed){drape=seatCloth(wardrobe.pieces,id);wardrobe.pieces?.reset();rig.hairRig.reset();rig.hands.reset()}
  return changed
 }
 const update=(dt,state={})=>{
  if(disposed)return
  if(state.outfit&&state.outfit!==wardrobe.id)setOutfit(state.outfit)
  const elapsed=clamp(dt||1/60,.0005,.11),n=Math.max(1,Math.round(elapsed*60))
  dt=elapsed/n
  for(let step=0;step<n;step++){
    const mode=state.mode||'idle'
    const drive=mode==='drive'
    const slow=drive&&!state.transfer?clamp(+state.brake||0,0,1):0
    const gas=drive&&!state.transfer?clamp(+state.throttle||0,0,1):0
    brake+=clamp(slow-brake,-dt*4.91,dt*4.73)
    throttle=lerp(throttle,gas,damp(20,dt))
    const cabin=drive?(state.transfer??drivePose(state,brake,throttle)):null
    const context=cabin?{...state,transfer:cabin}:state
    if(state.style)a.style=state.style
    for(const key in a.city){
      const target=mode===key?1:0
      a.city[key]=first?target:lerp(a.city[key],target,damp(modes[key]??19,dt))
    }
    if(state.transfer){
      const w=state.transfer
      a.city.sit=w.kind==='sit'?w.weight:0
      a.city.ride=w.kind==='ride'?w.weight:0
    }
    soda.sample(dt,state)
    a.soda.weight=a.city.drink
    fingers.contactRadius=cabin?lerp(15.4,13.4,cabin.inside):lerp(hand.contactRadius,26.8,a.soda.show)
    grip.socket.z=lerp(.038,.047,a.soda.show)
    a.summer=wardrobe.id==='relay'
    a.precision=a.summer||!!state.field?.active
    a.legLength=profile.thigh+profile.shin
    compose(a,state,dt,(n-1-step)*dt)
    a.pivotBefore=animator.plan.pose
    if(state.air||state.field?.traversal)a.flight=null
    else prepareFlight(a,state,dt,pose,root,animator)
    const raw=animator.sample(a,dt,context)
    a.previousYaw=[raw.right.yaw??0,raw.left.yaw??0]
    // Keep the animator's contact history in the neutral body frame. The
    // scooter offset is a presentation correction and must never accumulate.
    pose={...raw,a:{...raw.a},o:{...raw.o},frames:{...raw.frames}}
    const {ride:bike,wave,reach,sit}=a.city
    if(a.runMix>.001&&!state.transfer){
      const fix=new T.Quaternion().setFromEuler(new T.Euler(
        .164+.029*a.relay.sprint-(a.summer?.078*(1-a.relay.sprint):0)-.024*Math.cos(4*Math.PI*a.runningCycle),
        .043*a.relay.curve,-.036*Math.cos(TAU*a.runningCycle)-.012*a.relay.curve,'YXZ'))
      pose.headQ=raw.headQ.clone().slerp(fix,a.runMix)
      pose.head=V(0,.155,.014).applyQuaternion(pose.headQ).add(pose.neck)
    }
    if(bike>.00001||cabin){
      const mount=vec(state.anchors?.pelvis,anchors.pelvis)
      const dx=cabin?V(...cabin.offset):V(mount.x,0,mount.z).multiplyScalar(bike)
      translatePose(pose,raw,dx)
    }
    if((bike<.00001&&!cabin)||state.transfer)terrain.apply(root,state,raw,pose,dt)
    else terrain.reset()
    if(cabin){
      for(const [i,k] of ['right','left'].entries()){
        const leg=pose[k],target=cabin.feet[i]
        const contact=i?smoothstep(.761,.869,cabin.t):smoothstep(.524,.633,cabin.t)
        const yaw=target[3]*Math.PI/180-cabin.yaw,pitch=target[4]*Math.PI/180
        // A pedal supports the shoe above street level. Remove the
        // locomotor's free-swing ankle follow as the forefoot bears weight.
        leg.q=leg.q.clone().slerp(new T.Quaternion().setFromEuler(new T.Euler(pitch,yaw,0,'YXZ')),contact)
        leg.pitch=lerp(leg.pitch,target[4],contact)
        leg.yaw=lerp(leg.yaw,yaw*180/Math.PI,contact)
      }
    }
    if(a.summer){
      if(!state.transfer&&!cabin)kneeRoom(pose,a)
      alignTorso(pose,a,state.transfer||cabin)
    }
    sky.sample(pose,state.air,dt,a.clock)
    a.flightWind=state.air?.wind||null
    const targets=[],theta=clamp(state.steer||0,-.67,.67)
    for(let i=0;i<2;i++){
      const sign=i?1:-1,arm=i?pose.o:pose.a
      const fore=arm.elbow.clone().sub(arm.hand).normalize()
      // A relaxed hand faces the thigh. The forearm's transported frame
      // fixes the bending axis even while the elbow swings past the body.
      const surface=V(-sign,-.27,.065).lerp(V(-sign*.34,-1,-.1),sit)
      const axis=fore.clone().cross(surface).normalize().multiplyScalar(sign)
      const point=arm.hand.clone().addScaledVector(fore,-.042+.037*sit)
      const pole=arm.elbow.clone().sub(arm.sh).normalize()
      let squeeze=lerp(.09,.63,smoothstep(1.82,6.03,a.moveSpeed))
      squeeze=armArc(a,i,arm,point,axis,pole,squeeze,pose.base)
      squeeze=flightArm(a,i,arm,point,axis,pole,squeeze)
      if(i===0&&wave+reach>.0001){
       const w=clamp(wave+reach,0,1),high=wave/(wave+reach)
       const phase=(state.phase??a.clock)*9.6,pulse=high*Math.sin(phase)
       const request=vec(state.reachTarget,[-.197,1.175,.449])
       point.lerp(request.lerp(V(-.288+.072*pulse,1.626+.019*Math.cos(phase*2),.213+.017*pulse),high),w)
       pole.lerp(V(-.83,-1.14,-.28).lerp(V(-.97,-1.17,.39),high),w)
       axis.lerp(V(.12,.98,.26).lerp(V(1,-.11,.027),high),w).normalize()
       squeeze=lerp(squeeze,.19*(1-high)+.052*high,w)
      }
      squeeze=clearance(pose,a,state.transfer,i,point,pole,axis,squeeze)
      const station=state.transfer?.hands?.[i]
      let lock=station?.contact??bike
      if(cabin){
       const contact=cabinHand(cabin,state,i,point,axis,pole,squeeze)
       lock=contact.lock;squeeze=contact.squeeze
      }else if(lock>0){
       const gripPoint=vec(sample(state.grips??state.anchors?.grips,i),sample(anchors.grips,i))
       if(station)gripPoint.sub(V(state.transfer.x,0,state.transfer.z))
       const pivot=V(0,.838,.461)
       if(!state.grips&&theta&&!state.anchors?.steered)gripPoint.sub(pivot).applyAxisAngle(up,theta).add(pivot)
       point.lerp(gripPoint,lock)
       axis.lerp(V(1,0,-sign*.154).normalize().applyAxisAngle(up,theta),lock).normalize()
       pole.lerp(V(sign*.53,-.99,-.59),lock)
       squeeze=lerp(squeeze,1,lock)
      }
      targets.push({point,axis,pole,close:squeeze,away:1-lock})
    }
    sky.hands(pose,targets)
    physical.solve(pose,targets,dt,state.physics)
    sky.constrain(pose,targets)
    if(a.city.drink>.00001)soda.aim(pose,targets[0])
    const transit=state.field?.traversal
    if(transit)pose.traversal=transit
    if(state.field?.edge)pose.travelEdge=state.field.edge
    state.beforeGrip?.(pose,targets,dt)
    if(transit){
       traversalBody(pose,transit,profile,dt)
       traversalHands(pose,transit,targets)
    }
    grip.solve(pose,targets,dt)
    stride?.solve(pose,a,state,dt,n-step)
    state.afterGrip?.(pose,dt)
    if(transit)traversalGlove(pose)
    soda.place(pose,rig)
    if(wave>.025||reach>.025)pose.contacts[0].fingerPose={curl:[.48,.42,.68,.78,.92],spread:.08*wave,thumb:-.13*wave}
    relaxHands(pose,a)
    rig.set(pose,true,a,a.clock,dt,false)
    placeNeck(rig,pose)
    pose.groundHair?.(rig,pose)
    if(pose.tpsBlink>0)rig.blink(Math.max(rig.closure,pose.tpsBlink))
    // An authored two-hand hold already owns thumb opposition. Do not let
    // the relaxed walking glove rotate a closed grip a second time.
    if(a.summer&&!pose.tpsHandLock)restThumb(rig,a)
    if(a.soda.sip>0)rig.blink(Math.max(rig.closure,.94*a.soda.sip))
    drape?.(pose,a.city,cabin)
    wardrobe.pieces?.update(pose,a,dt,a.clock)
    stride?.dress(dt,state.field?.present!==false)
    first=false
  }
 }
 const reference=()=>{
   stride?.release()
   rig.skeleton.pose();rig.drape(false);for(const b of rig.skeleton.bones)b.matrixWorldNeedsUpdate=true;rig.root.updateMatrixWorld(true)
   for(const f of rig.folds)f.weights.fill(0)
   rig.blink(0)
   if(wardrobe.id==='relay')sheetPose(rig)
 }
 const dispose=()=>{
   if(disposed)return
   disposed=true;stride?.release();root.removeFromParent();soda.dispose();physical.dispose();wardrobe.dispose();rig.dispose()
   for(const m of new Set(Object.values(rig.mats)))m.dispose?.()
 }
 setOutfit(suitId(outfit));update(1/60,{});first=true
 return {root,body:rig.root,mesh:rig.root.children.find(o=>o.isSkinnedMesh),profile,rig,wardrobe,animator,grip,soda,terrain,physical,sky,stride,resetDynamics,driver:a,eyes:1.603,height:1.78,update,reference,dispose,setOutfit,
   get pose(){return pose},get outfit(){return wardrobe.id}}
}
