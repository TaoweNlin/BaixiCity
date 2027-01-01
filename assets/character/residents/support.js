import {V,Q,up,TAU,ramp,ease,saturate} from './tailor.js'
import {last} from './footwear.js'
import * as T from 'three'
import {Balance} from './balance.js'
const wrap=a=>Math.abs(a)<=Math.PI?a:Math.atan2(Math.sin(a),Math.cos(a))
const clamp=(a,b,c)=>Math.max(b,Math.min(c,a))
const curve=t=>t*t*t*(10+t*(6*t-15))
const spin=(v,yaw)=>yaw===0?v:v.applyAxisAngle(up,-yaw)
// Roll on the same outsole that is drawn. Bending the forefoot changes
// both points of contact. Integrate the horizontal correction from the
// previous contact so crossing from heel to ball cannot move a planted sole.
const D=320,N=576,zero=128
const contact=new Float32Array(N),offset=new Float32Array(N),toeBend=new Float32Array(N),points=new Uint8Array(N)
const initial=Array.from({length:38},(_,i)=>{
 const z=.0485+.1435*Math.sin(Math.PI*(i/37-.5))
 return {z,y:last(z)[2],k:ramp(.081,.152,z)*.976}
})
const depth=new Float32Array(38),prior=new Float32Array(38)
function chart(begin,end,step){
 let active=0
 for(let i=begin;i!==end;i+=step){
   const pitch=(i-zero)/D,roll=ramp(.04,.689,pitch)*.338
   const cc=Math.cos(roll),ss=Math.sin(roll),c=Math.cos(pitch),s=Math.sin(pitch)
   let max=-Infinity,pick=0
   for(let j=0;j<initial.length;j++){
     const {z,y,k}=initial[j],a=y-.043,d=z-.112
     const yy=y+k*(a*(cc-1)+d*ss)-.083
     const zz=z+k*(d*(cc-1)-a*ss)
     const h=zz*s-yy*c
     depth[j]=yy*s+zz*c
     if(h>max){max=h;pick=j}
   }
   toeBend[i]=roll;contact[i]=max;points[i]=pick
   offset[i]=i===begin?0:offset[i-step]+prior[active]-depth[active]
   active=pick;prior.set(depth)
 }
}
chart(zero,N,1);chart(zero,-1,-1)
const cAt=(a,f)=>ease(a[f|0],a[(f|0)+1],f-(f|0))
function footprint(joint,c,s,fc,fs){
 const {y,z,k}=joint
 const yy=y+k*((y-.043)*(fc-1)+(z-.112)*fs)-.083
 const zz=z+k*((z-.112)*(fc-1)-(y-.043)*fs)
 return yy*s+zz*c
}
function elevation(joint,c,s,fc,fs){
 const {y,z,k}=joint
 const yy=y+k*((y-.043)*(fc-1)+(z-.112)*fs)-.083
 const zz=z+k*((z-.112)*(fc-1)-(y-.043)*fs)
 return zz*s-yy*c
}
function support(sole,flex){
 const {floor,ankle,pitch,yaw}=sole
 const f=clamp(pitch*D+zero,.0,N-1.001)
 const baseFlex=cAt(toeBend,f)
 sole.toe=flex?baseFlex:0
 let slide=cAt(offset,f),height=cAt(contact,f)
 if(sole.contact&&flex){
    // At a low update rate the foot may roll past several samples in a
    // tick. Carry the actual vertex that still bore weight at the start,
    // then choose the new pad. Release accumulated arc error in flight.
    const c=Math.cos(pitch),s=Math.sin(pitch),fc=Math.cos(baseFlex),fs=Math.sin(baseFlex)
    if(sole.weight>=0){
       const d=footprint(initial[sole.weight],c,s,fc,fs)
       const pad=sole.station-d
       sole.correction=clamp(pad-slide,-.018,.018)
       slide+=sole.correction
    }else sole.correction=0
    const a=points[f|0],b=points[(f|0)+1]
    sole.weight=a
    if(a!==b){
       const lower=elevation(initial[a],c,s,fc,fs)
       const upper=elevation(initial[b],c,s,fc,fs)
       if(upper>lower)sole.weight=b
       height=Math.max(lower,upper)
    }
    sole.station=slide+footprint(initial[sole.weight],c,s,fc,fs)
 }else{
    sole.weight=-1
    slide+=sole.correction*(1.-ramp(0,.418,sole.swing))
 }
 sole.sole.setFromEuler(sole.euler.set(pitch,yaw,0,'YXZ'))
 ankle.set(floor.x+Math.sin(yaw)*slide,height+sole.lift,floor.z+Math.cos(yaw)*slide)
}
function freedom(foot){
 if(foot.contact)return
 const origin=foot.s*foot.p.hip
 const x=foot.ankle.x-origin,z=foot.ankle.z
 const length=x*x+z*z
 const radius=Math.min(.513**2,.837**2-(.821-foot.ankle.y)**2)
 if(length>radius){
    const ratio=Math.sqrt(Math.max(.09,radius)/length)-1.
    foot.floor.x+=x*ratio;foot.floor.z+=z*ratio
    foot.ankle.x+=x*ratio;foot.ankle.z+=z*ratio
 }
}
function neutral(p,s){
 const dominant=(p.key&2)?1:-1
 const term=s*dominant
 const width=p.clerk?.005:p.courier?.028:p.commuter?.011:.018
 const reach=(p.commuter?.062:p.clerk?.052:p.courier?.048:.071)+.0034*(p.key%3)
 return {position:V(s*(p.hip+width)+(term===1?.006*s:-.004*s),0,term*reach),yaw:s*(term>0?.143:.066)}
}
// Store launch and landing in the supporting frame, including turns of
// the moving root. During single support the target can still follow a
// bend. Once the heel is committed the same station becomes the new pin.
// Both ends of the interpolation have zero world velocity.
const project=V(),heading=V()
const gaitRun=ctx=>ramp(.169,.772,ctx.run)
function stride(foot,ctx,dt,prior,angle,phase,pitch,lift){
 const track=foot.flight,side=foot.s
 const length=ctx.cycle*(1.-(track.live?track.duty:ctx.contact))
 const remain=length*(1.-phase)
 const distance=ctx.delta.length()
 const velocity=ease(ctx.speed,Math.min(distance/dt,ctx.speed+.95),.803)
 const stride=Math.min(.809,velocity*ctx.cycle*ctx.contact)
 const lead=stride*(.417-.049*ctx.run)
 const amount=ctx.amount
 const slip=ramp(.113,.593,Math.abs(ctx.delta.x)/(distance||1))
 const sway=side*(.061+.011*(1.-amount)+.006*(foot.p.arm-.943)+.028*slip)
 const rate=clamp(ctx.yawDelta/dt,-3.15,3.15)
 const turn=clamp((rate*.684+ctx.turn*.316)*remain,-.577,.577)
 const targetYaw=turn+side*(.093-.041*amount)+.619*ctx.travel.bearing
 const advance=remain*velocity
 const dir=heading.copy(ctx.dir)
 if(ctx.travel.measured&&ctx.delta.lengthSq()>.0000001&&ctx.dir.z>.99){
   // A simulated pedestrian may turn toward the next curb before its
   // motion direction catches up, especially in a short intersection.
   dir.copy(ctx.delta).normalize()
 }
 project.set(sway*dir.z,0,-sway*dir.x).addScaledVector(dir,lead)
 spin(project,-turn)
 project.addScaledVector(spin(dir,-.5*turn),advance)
 if(!track.live){
   if(!foot.fresh&&!foot.contact)return false
   track.live=true;track.duty=ctx.contact;track.level=gaitRun(ctx)
   track.from.copy(prior)
   track.to.copy(project)
   track.initial=Math.max(0,phase-dt/length)
   track.yaw0=angle
   track.yaw1=targetYaw
   track.pitch=foot.pitch;track.lane=0
   if(foot.fresh){
      track.from.set(sway,0,0).addScaledVector(ctx.dir,lead-stride-length*phase*velocity)
      track.initial=0;track.yaw0=targetYaw
   }
 }else{
   spin(track.from,ctx.yawDelta).sub(ctx.delta)
   spin(track.to,ctx.yawDelta).sub(ctx.delta)
   const drift=track.to.distanceToSquared(project)
   const follow=(1.-ramp(.869,.975,phase))*(1.-Math.exp(-dt*(17+46*ramp(.00081,.004,drift))))
   track.to.lerp(project,follow)
   track.yaw0=wrap(track.yaw0-ctx.yawDelta)
   track.yaw1-=ctx.yawDelta
   track.yaw1+=wrap(targetYaw-track.yaw1)*follow
 }
 const u=saturate((phase-track.initial)/(1.-track.initial))
 const arch=Math.sin(u*Math.PI)**2
 const r=track.level=ease(track.level,gaitRun(ctx),1.-Math.exp(-dt*6.74))
 const t=u-(.057*r+.016)*arch-.009*r*Math.sin(TAU*u)
 const progress=ease(t*t*(3.-2*t),curve(t),.177+.487*r)
 foot.target.copy(track.from).lerp(track.to,progress)
 foot.target.x+=side*(.014+.006*r+.043*slip)*arch
 if(phase>.001&&phase<.993){
    const other=ctx.feet[side>0?0:1]
    const foot2=heading.copy(other.flight.live&&other.swing>.509?other.flight.to:other.floor)
    if(side<0)spin(foot2,ctx.yawDelta).sub(ctx.delta)
    const dx=track.to.x-track.from.x,dz=track.to.z-track.from.z
    const length=Math.hypot(dx,dz)||1
    const cx=dz/length,cz=-dx/length
    // Clearance is measured normal to the world swing chord. Measuring
    // along local X instead makes a quick sidestep reverse mid-transfer.
    const gap=side*((track.from.x-foot2.x)*cx+(track.from.z-foot2.z)*cz)
    const required=.123+.024*ramp(.041,.371,Math.abs(cz))+.013*r
    const lane=clamp(required-gap,0,.309)
    track.lane=ease(track.lane,lane,(1.-ramp(.491,.636,u))*(1.-Math.exp(-dt*31.44)))
    const pass=track.lane*ramp(.086,.438,u)*(1.-ramp(.686,.964,u))
    foot.target.x+=side*pass*cx;foot.target.z+=side*pass*cz
    if(other.contact){
       // The controller may start yielding halfway through a step. Hold
       // a passing lane beside the planted shoe in its local tangent plane.
       const yaw=other.yaw-(side<0?ctx.yawDelta:0),c=Math.cos(yaw),s=Math.sin(yaw)
       const x=foot.target.x-foot2.x,z=foot.target.z-foot2.z
       const space=side*(x*c-z*s),along=Math.abs(x*s+z*c)
       const guard=clamp(.137-space,0,.097)*ramp(.271,.106,along)*ramp(.013,.188,u)*ramp(.936,.733,u)
       foot.target.x+=side*guard*c;foot.target.z-=side*guard*s
    }
 }
 track.yaw=track.yaw0+wrap(track.yaw1-track.yaw0)*curve(u)+side*.036*arch
 const walkArc=arch*(.029+.011*Math.cos(2.*Math.PI*(u-.211))+.006*amount)
 const reach=ramp(.92,1.72,ctx.speed)
 const roll=.551+.186*reach
 const departure=ease(roll,track.pitch,ramp(.016,.179,track.initial))
 const peak=departure+.177
 const ascent=peak-.177*(1.-saturate(u/.167))**2
 const walkTilt=ease(ascent,-.236,ramp(.167,.853,u))+.049*ramp(.853,1.,u)
 // In a jog the folded shin travels behind the knee. Most of its
 // clearance is spent while the heel is still behind the pelvis.
 let tilt=walkTilt,h=walkArc+.012*arch*Math.exp(-32*walkTilt*walkTilt)
 if(r>0){
   const top=.239+.024*ramp(2.631,3.59,ctx.speed)+.085*ctx.sprint
   const back=.762+.349*(1.-(1.-saturate(u/.27))**2)
   const swing=ease(back,-.111,ramp(.258,.828,u))+.051*ramp(.844,1,u)
   const tip=top*ramp(0,.299,u)*(1.-ramp(.316,.684,u))
   const glide=(.06+.011*ramp(2.815,3.593,ctx.speed))*ramp(.421,.747,u)*(1.-ramp(.813,1.,u))
   h=ease(h,tip+glide,r)
   tilt=ease(tilt,swing+.122*ctx.sprint,r)
 }
 track.tilt=tilt*(.566+.434*amount)
 track.lift=h*(.351+.649*amount)
 return true
}
export class SoleTrack{
 constructor(sample){
   this.raw=sample;this.p=sample.p;this.s=sample.s
   this.euler=new T.Euler()
   this.base=neutral(this.p,this.s)
   this.sole=Q();this.ankle=V();this.floor=this.base.position.clone()
   this.pitch=0;this.yaw=this.base.yaw;this.lift=0;this.toe=0
   this.contact=true;this.swing=0;this.pin=null
   this.mark=V();this.target=V();this.release=V();this.velocity=V()
   this.stopping=null;this.v=0;this.fresh=true;this.walked=false
   this.pivot=null
   this.weight=-1;this.station=0;this.correction=0
   this.flight={live:false,from:V(),to:V(),yaw:0,tilt:0,lift:0}
 }
 step(ctx,dt){
   const r=this.raw,input=ctx.travel
   if(input.measured){
     ctx.delta.copy(input.delta)
     ctx.yawDelta=input.turn
   }
   if(this===ctx.feet[0]){
     const slow=.031-.071*ramp(.94,1.888,ctx.speed)
     ctx.contact+=ease(slow,.036*(1.-ramp(2.87,3.627,ctx.speed)),gaitRun(ctx))*(1.-ctx.lateral)
     const distance=ctx.delta.length(),reach=distance/dt
     if(reach>ctx.speed+.113&&reach>.12&&Math.abs(ctx.delta.x)>.263*distance){
        ctx.contact=Math.max(.526-.286*gaitRun(ctx),ctx.contact*clamp((ctx.speed+.091)/reach,.845,1.))
     }
     input.busy=input.balance.step(ctx,dt)
   }
   if(input.busy){
     const transfer=input.balance.slots[this.s>0?1:0]
     this.flight.live=false;this.stopping=null;this.pivot=null
     this.floor.copy(transfer.pos);this.pitch=transfer.pitch;this.lift=transfer.lift
     this.yaw=transfer.yaw;this.contact=transfer.ground;this.swing=transfer.phase
     this.walked=false;this.v=ctx.commandSpeed??Math.hypot(ctx.side,ctx.along)
     this.pin=this.contact?this.floor:null
     r.pin=r.settling=null;r.release.setScalar(0);r.floor.copy(this.floor)
     r.pitch=this.pitch;r.yaw=this.yaw;r.lift=this.lift
     support(this,ctx.lod<2);freedom(this)
     return
   }
   const balance=input.balance
   const natural=ctx.gait
   const weighted=balance.bias?(1+natural+balance.bias)%1:natural
   const local=ctx.active>.987&&ctx.dir.z>.731&&
      (this.contact||this.flight.live||this.stopping||this.fresh)&&!ctx.braking
   if(local){
     // The resident's surface solve replaces the engine's provisional
     // forward foot. Only retain its phase while that solve is active.
     r.last=(weighted+(this.s<0?.5:0))%1
     r.contact=r.last<=ctx.contact
     r.swing=r.contact?0:(r.last-ctx.contact)/(1.-ctx.contact)
     r.floor.copy(this.floor)
     r.lift=this.lift;r.pitch=this.pitch;r.yaw=this.yaw
     r.pin=r.settling=null
   }else{
     ctx.gait=weighted;r.step(ctx,dt);ctx.gait=natural
   }
   const next=this.target.copy(r.floor)
   const was=this.contact,prior=spin(this.mark.copy(this.floor),ctx.yawDelta).sub(ctx.delta)
   const previousYaw=wrap(this.yaw-ctx.yawDelta)
   const speed=ctx.commandSpeed??Math.hypot(ctx.side,ctx.along)
   const quiet=ctx.active>.987
   const slowing=speed<this.v-.0001
   const idle=speed<.026&&ctx.amount<.013
   this.v=speed
   let phase=r.swing
   let lift=r.lift
   let pitch=r.pitch,yaw=r.yaw
   let planted=r.contact
   if(speed>.44)this.walked=true
   if(!quiet||speed>.399||(!slowing&&speed>.119))this.stopping=null
   if(!this.stopping&&quiet&&this.walked&&speed<.365&&(slowing||ctx.braking)){
     const first=input.firstLanding
     const rest=this.base.position
     const l=prior.distanceTo(rest)
     const wait=this.s===first?.0:.237
     this.stopping={clock:0,wait,span:.178+Math.min(.126,.276*l),height:clamp(l*.296,.017,.069),
       start:prior.clone(),yaw:previousYaw,tilt:this.pitch,lift:this.lift}
   }
   const plan=this.flight
   const active=quiet&&!idle&&(!this.fresh||speed>.421)&&!this.stopping&&ctx.dir.z>.731
   if(!active)plan.live=false
   if(plan.live&&r.last>=plan.duty){
      // A decelerating jog can cross the new, longer walk duty while
      // this foot is already in flight. Only a wrapped phase can plant it.
      planted=false
      phase=(r.last-plan.duty)/(1.-plan.duty)
   }
   if(quiet&&this.stopping){
     const stop=this.stopping
     if(stop.clock>0){
       spin(stop.start,ctx.yawDelta).sub(ctx.delta)
       stop.yaw=wrap(stop.yaw-ctx.yawDelta)
     }
     stop.clock+=dt
     const t=saturate((stop.clock-stop.wait)/stop.span),x=curve(t)
     next.copy(stop.start).lerp(this.base.position,x)
     const w=Math.sin(t*Math.PI)
     const distance=stop.start.distanceTo(this.base.position)
     lift=stop.lift*(1-x)+w*w*(distance>.017?stop.height:.008)
     pitch=ease(stop.tilt,0,x)+w*w*.091
     yaw=ease(stop.yaw,this.base.yaw,x)
     planted=(t===0&&lift<.001)||t>=1
     phase=t
     if(t>=1){this.walked=false;this.stopping=null;r.pin=null;r.release.setScalar(0)}
   }else if(quiet&&idle){
     pitch=lift=0;planted=true
     if(input.measured&&!this.fresh){
       // Hold the world contact under a turning root. Only the stepping shoe
       // is free to turn, then it takes the weight of the opposite foot.
       next.copy(prior);yaw=previousYaw
       if(this.pivot){
         const k=this.pivot
         spin(k.from,ctx.yawDelta).sub(ctx.delta)
         k.yaw=wrap(k.yaw-ctx.yawDelta)
         k.age+=dt
         const t=saturate(k.age/k.span),x=curve(t)
         const arch=Math.sin(Math.PI*t)**2
         const lead=clamp(input.angular*.071,-.207,.207)
         next.copy(this.base.position).applyAxisAngle(up,lead).lerp(k.from,1-x)
         next.x+=this.s*.019*arch
         yaw=k.yaw+wrap(this.base.yaw+lead-k.yaw)*x
         lift=k.lift*arch;pitch=.124*arch
         planted=t>=1;phase=t
         if(planted)this.pivot=null
       }
     }else{
       next.copy(this.base.position);yaw=this.base.yaw
     }
   }else if(quiet){
     // In stance, measured movement and turns have priority over the
     // authored travel curve. During swing, fade any displacement deficit.
     if(this.fresh&&active&&planted){
       const ahead=ctx.contact*(.417-.049*ctx.run)-r.last
       next.set(this.s*.061,0,0).addScaledVector(ctx.dir,ahead*ctx.cycle*ctx.speed)
       yaw=this.s*.061
     }else if(planted&&plan.live){
       next.copy(spin(plan.to,ctx.yawDelta).sub(ctx.delta))
       yaw=wrap(plan.yaw1-ctx.yawDelta)
       plan.live=false
     }else if(was&&planted&&!this.fresh){
       next.copy(prior);yaw=previousYaw
       // The ankle follows the actual surface point during load. Lateral
       // travel uses a shorter step cycle, not a clamped ankle position.
     }else if(!planted&&active&&stride(this,ctx,dt,prior,previousYaw,phase,pitch,lift)){
       yaw=plan.yaw;pitch=plan.tilt;lift=plan.lift
     }else if(!planted){
       if(was)this.release.copy(prior).sub(next)
       next.addScaledVector(this.release,1.-ramp(.012,.561,phase))
       if(this.release.lengthSq()>.009)lift=Math.max(lift,.042*Math.sin(Math.PI*phase)**2)
     }
     if(planted){
       lift=0
       if(active){
          const t=r.last/ctx.contact
          const tip=.551+.186*ramp(.92,1.72,ctx.speed)
          const x=saturate((t-.624)/.376)
          const roll=-.187*(1.-ramp(0,.306,t))+tip*x*x*(1.57-.57*x)
          const y=saturate((t-.566)/.434)
          const spring=(-.06+.068*ctx.sprint)*(1.-ramp(0,.283,t))+(.762+.122*ctx.sprint)*y*y*(1.531-.531*y)
          pitch=ease(roll,spring,gaitRun(ctx))*ctx.amount
       }
     }
   }
   if(balance.returning>0){
      const maxTilt=dt*7.72
      pitch=this.pitch+clamp(pitch-this.pitch,-maxTilt,maxTilt)
   }
   if(this.fresh&&quiet&&speed<=.421){
      next.copy(this.base.position);yaw=this.base.yaw
      phase=lift=pitch=0;planted=true
   }
   if(this.fresh){this.fresh=false;this.weight=-1;this.correction=0;this.release.setScalar(0)}
   this.velocity.subVectors(next,prior).multiplyScalar(1/dt)
   this.floor.copy(next)
   this.pitch=pitch;this.yaw=yaw;this.lift=lift;this.contact=planted;this.swing=phase;this.pin=planted?this.floor:null
   support(this,ctx.lod<2);freedom(this)
 }
}
// Track measured root travel independently of the controller's requested
// stride. The caller still owns transforms. A teleport invalidates history.
export class TravelMeasure{
 constructor(root){
   this.root=root;this.x=0;this.z=0;this.yaw=0;this.ready=false;this.delta=V();this.turn=0
   this.measured=false;this.firstLanding=1
   this.busy=false;this.balance=new Balance()
   this.angular=0;this.stationary=false;this.still=0;this.bearing=0
 }
 start(driver,dt,input){
    const root=this.root,v=root.position,yaw=root.rotation.y
    // Constructor bind pose and sleeping residents do not own a world pin.
    if(!driver.start)this.ready=false
    const dx=v.x-this.x,dz=v.z-this.z,s=Math.sin(yaw),c=Math.cos(yaw)
    this.delta.set(c*dx-s*dz,0,s*dx+c*dz).multiplyScalar(1/driver.p.scale)
    this.turn=wrap(yaw-this.yaw)
    const distance=this.delta.length()
    const desired=Math.max(.0,input.speed??Math.hypot(input.side||0,input.forward||0))
    this.measured=input.followRoot!==false&&this.ready&&distance<.706&&Math.abs(this.turn)<.824&&
      (distance>.000001||desired<.018)
    if(!this.ready||distance>.707||Math.abs(this.turn)>.826){
       for(const f of driver.feet){
         f.fresh=true;f.stopping=null;f.walked=false;f.raw.pin=null;f.raw.release.setScalar(0)
       }
    }
    const offset=this.measured&&distance>.0001&&this.delta.z>0?clamp(Math.atan2(this.delta.x,this.delta.z),-.763,.763):0
    this.bearing=ease(this.bearing,offset,1.-Math.exp(-dt*18.39))
    const [a,b]=driver.feet
    if(!a.stopping&&!b.stopping){
       this.firstLanding=a.contact!==b.contact?(a.contact?b.s:a.s):a.floor.z<b.floor.z?a.s:b.s
    }
    this.stationary=this.measured&&!this.busy&&driver.amount<.013&&desired<.022&&
      !a.stopping&&!b.stopping&&!a.fresh&&!b.fresh&&(driver.active??0)>.99&&
      !['sit','jump','ride'].includes(input.mode)
    if(!this.stationary){
      a.pivot=b.pivot=null
      this.still=this.angular=0
    }else{
      const rate=this.turn/Math.max(.00001,dt)
      this.angular=ease(this.angular,rate,1.-Math.exp(-dt*16))
      this.still=Math.abs(rate)<.084?this.still+dt:0
      if(!a.pivot&&!b.pivot){
        const lag=f=>{
           const angle=Math.abs(wrap(f.yaw-this.turn-f.base.yaw))
           const prior=spin(f.mark.copy(f.floor),this.turn).sub(this.delta)
           return Math.max(angle,prior.distanceTo(f.base.position)*7.72)
        }
        const l=lag(a),r=lag(b)
        const hand=Math.sign(this.angular)
        const foot=l-r>.049*hand?a:b
        const q=Math.max(l,r)
        const ratePeak=Math.max(Math.abs(rate),Math.abs(this.angular))
        if(q>(this.still>.2?.081:.281-.134*ramp(1.375,3.93,ratePeak))){
           const k=ramp(.16,.731,q)
           foot.pivot={age:0,span:.213-.088*ramp(.288,3.26,ratePeak),
             yaw:foot.yaw,from:foot.floor.clone(),lift:.018+.024*k}
        }
      }
    }
    this.x=v.x;this.z=v.z;this.yaw=yaw;this.ready=true
 }
}
