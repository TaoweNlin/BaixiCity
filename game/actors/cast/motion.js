// The city owns paths and interactions. Retarget its metre-space solver to
// the drawing's real limb lengths, independent of mesh density and outfit.
import * as T from 'three'
import {residentProfile} from '../residents/profile.js'
import {residentSkeleton,ResidentDriver} from '../residents/rig.js'
import {joint} from '@arcforge2/animation'
import {bakeSupportHull} from '@arcforge2/animation/baked'
import {bindTravelFingers} from './kinematics/fingers.js'
import {bindSkinStream,bindSourceArms} from './kinematics/stream.js'
import {createKit,sides} from './core.js'
import {loadSole} from './sole-data.js'
export {loadSole}
import {finger} from './hands.js'
import {coatSamples,clearance} from './envelope.js'
import {jackets} from './jackets.js'
import {lower} from './lower.js'
const sampleCache=new WeakMap()
function samplesFor(p){
 if(!sampleCache.has(p)){
    const kit=createKit(p)
    for(const [section,build] of [['jackets',jackets],['lower',lower]]){
       const start=kit.parts.length
       build(kit)
       for(let i=start;i<kit.parts.length;i++)kit.parts[i].section=section
    }
    sampleCache.set(p,coatSamples(kit))
 }
 return sampleCache.get(p)
}

const V=(...v)=>new T.Vector3(...v),Q=()=>new T.Quaternion(),down=V(0,-1,0)
const rotation=new T.Euler()
const axis=(x,y,z,out=Q())=>out.setFromEuler(rotation.set(x,y,z,'YXZ'))
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v))
const baseFix=o=>Q().setFromUnitVectors(o.offset.clone().normalize(),down)
const along=(a,b,ray,spin=0)=>Q().setFromUnitVectors(down,b.clone().sub(a).normalize()).multiply(axis(0,spin,0)).multiply(ray)
const soleHulls=new WeakMap()
function support(p,sole){
 const {values,tip,top}=sole??loadSole(p)
 let hull=soleHulls.get(values)
 if(!hull||hull.tip!==tip||hull.top!==top){
    const order=bakeSupportHull(values),rows=new Float64Array(order.length*5)
    for(let n=0,k=0;n<order.length;n++){
       const {y,z,w}=values[order[n]]
       rows[k++]=y;rows[k++]=z;rows[k++]=w;rows[k++]=y-top;rows[k++]=z-tip
    }
    hull={rows,tip,top};soleHulls.set(values,hull)
 }
 const {rows}=hull
 let carry=0,bear=-1,on=false,priorZ=0
 let lastPitch=NaN,lastBend=NaN,lastLow=1
 const result=V(),loc=V()
 return (track,k,free)=>{
   const pitch=track.pitch,bend=track.toe||0
   const planted=track.contact&&track.lift<.012
   if(pitch!==lastPitch||bend!==lastBend){
      const c=Math.cos(pitch),s=Math.sin(pitch),cc=Math.cos(bend),ss=Math.sin(bend)
      let low=1,j=0,nextZ=0
      const shift=cc-1,last=on&&planted?bear:-1
      for(let i=0;i<rows.length;i+=5){
         const w=rows[i+2],u=rows[i+3],v=rows[i+4]
         const h=rows[i]+w*(u*shift+v*ss)
         const d=rows[i+1]+w*(v*shift-u*ss)
         const Y=h*c-d*s
         if(Y<low){low=Y;j=i;nextZ=h*s+d*c}
         if(i===last)carry+=priorZ-(h*s+d*c)
      }
      lastPitch=pitch;lastBend=bend;lastLow=low;bear=j;priorZ=nextZ
   }
   const low=lastLow
   const yaw=track.yaw,si=Math.sin(yaw),co=Math.cos(yaw)
   const anchor=track.floor
   const requested=((track.ankle.x-anchor.x)*si+(track.ankle.z-anchor.z)*co)*k
   if(!on||!planted)carry=requested
   on=planted
   const normal=result.set(k*anchor.x+si*carry,-low+k*track.lift+.00055,k*anchor.z+co*carry)
   if(free){
      loc.copy(free.pos).multiplyScalar(k)
      loc.y=Math.max(loc.y,-low)
      normal.lerp(loc,free.value)
   }
   return normal
 }
}

const ramp=(a,b,t)=>{const x=clamp((t-a)/(b-a),0,1);return x*x*(3-2*x)}
function seatArms(rig,s,ax,fore,hand,f,w){
 const {map:b,spec:p}=rig
 const base=b.chest.pos.clone().add(b['arm'+s].offset.clone().applyQuaternion(b.chest.q))
 const waist=b.hip.pos
 const wrist=waist.clone().add(V(s*(p.F?.162:.164),p.F?.189:.175,p.F?.216:.236))
 // The outside of a closing fist reaches further than relaxed fingertips.
 const arc=4*f.occupied*(1-f.occupied)
 wrist.y+=.074*arc+f.graspRise+.018*Math.sin(w*Math.PI)
 wrist.x+=s*(.022*arc+.018*Math.sin(w*Math.PI))
 const e=joint(base,wrist,V(s*(p.F?1.11:.74),p.F?-.71:-1,-.48),b['elbow'+s].offset.length(),b['hand'+s].offset.length())
 ax.slerp(along(base,e,f.arm,.022*s),w)
 fore.slerp(along(e,wrist,f.elbow,.083*s),w)
 const toward=V(-s*.276,p.F?-.235:-.062,.94).normalize()
 const x=V(.124,s,.024),y=toward.negate(),z=x.clone().cross(y).normalize()
 x.crossVectors(y,z).normalize()
 const q=Q().setFromRotationMatrix(new T.Matrix4().makeBasis(x,y,z)).multiply(f.elbow)
 hand.slerp(q,w)
}
// Transport the elbow frame along the arm. A down-to-up look rotation
// otherwise reverses near the zenith of a wave. The rib only follows
// flexion of the wrist, so it cannot collapse under palm pronation.
function wristBasis(f,s,upper,fore,hand){
 const {line,dst,pivot,carry,wristRelative:rel}=f
 dst.copy(line).applyQuaternion(fore)
 pivot.copy(line).applyQuaternion(upper)
 carry.setFromUnitVectors(pivot,dst).multiply(upper)
 rel.copy(carry).invert().multiply(hand)
 const axial=line.x*rel.x+line.y*rel.y+line.z*rel.z
 const twist=Math.atan2(axial,rel.w)*2
 let w=Math.atan2(Math.sin(twist),Math.cos(twist))
 const loop=2*Math.PI
 if(f.lastTwist!=null)w+=loop*Math.round((f.lastTwist-w)/loop)
 else if(w*s>2.7)w-=s*loop
 if(Math.abs(w)>4.45)w-=Math.sign(w)*loop
 f.lastTwist=w
 const travel=rel.setFromAxisAngle(line,.207*clamp(w,-3.47,3.47))
 fore.copy(carry).multiply(travel)
 const tilt=rel.setFromUnitVectors(dst,pivot.copy(line).applyQuaternion(hand))
 return tilt.multiply(fore)
}
export function createMotion(rig,root,{seed,style='day',role,samples,sole}={}){
 const {map:b,spec:p,linkJoint,setJoint}=rig
 const feet=sides.map(s=>({
    s,upper:b['knee'+s].offset.length(),lower:b['foot'+s].offset.length(),
    thigh:baseFix(b['knee'+s]),shin:baseFix(b['foot'+s]),
    spinThigh:axis(0,s*.033,0),spinShin:axis(0,s*.026,0),
    line:b['hand'+s].offset.clone().normalize(),dst:V(),pivot:V(),carry:Q(),rel:V(),
    wristRelative:Q(),graspRise:0,occupied:0,
    arm:baseFix(b['elbow'+s]),elbow:baseFix(b['hand'+s]),support:support(p,sole)
 }))
 const length=feet[0].upper+feet[0].lower,k=length/.857
 const legSq=(length-.00065)**2,footRise=.789*b.hip.rest.y
 const basis=residentProfile(role??p.role,seed??p.seed,style)
 const profile={...basis,feminine:p.F,scale:k,hip:p.hip[0]*p.unit/k,shoulder:p.arm[0]*p.unit/k,headScale:1,
    commuter:false,clerk:false,courier:false,tied:false,trench:false,glasses:false}
 const avoid=clearance(rig,samples??samplesFor(p))
 const source=residentSkeleton(profile,true),driver=new ResidentDriver(profile,source,root)
 const bones=source.bones
 // Per-finger hierarchy and axes do not depend on the current pose.
 // Cache them on this rig rather than rebuilding names and temporaries
 // 38 times per walker on every sample.
 for(const foot of feet){
   const side=foot.s,axis=V(.266,0,-side*.964).normalize()
   const joints=foot.joints={},src=foot.src={}
   for(const name of ['thigh','knee','patella','foot','toe','arm','elbow','joint','hand','cuff','sweep'])joints[name]=b[name+side]
   for(const name of ['upper','elbow','hand','foot'])src[name]=bones[name+side]
   foot.hand=[]
   for(let id=26;id<=44;id++){
      const key=finger(id,side),joint=(id-26)%4
      foot.hand.push({target:b[key],ref:bones[key],attached:rig.list[b[key].parent],weight:id>=42?.34:.66,
          channel:id<42&&joint?48+12*((id-26)>>2)+4*(joint-1):-1,
          curl:id>=42||!joint?0:(.86+.061*((id-26)>>2))*[0,.417,.556,.176][joint],axis})
   }
 }
 bindTravelFingers(source,feet,driver)
 const reaches=driver.compiledReach=bindSourceArms(driver,feet)
 const stream=bindSkinStream(rig,feet,avoid.solvers)
 const digit=Q(),twist=Q(),travel=Q()
 const scratch=Q(),extraQ=Q(),ax=Q(),fy=Q(),hand=Q(),thigh=Q(),shin=Q()
 const hip=V(),socket=V(),pole=V(),legDirection=V(),origin=V()
 const follow=(joint,x,y,z)=>linkJoint(joint,scratch.copy(b.head.q).multiply(axis(x,y,z,extraQ)))
 const faceDown=V(0,1,0)
 // A renderer can present only one of several simulation steps. When
 // travel is measured, integrate the skipped strides before solving the
 // end pose. Scale, contact coordinates and phase then stay in agreement.
 let priorSpeed=0,driven=false
 function advance(dt,state){
   const track=driver.travel,pos=root.position
   const moving=driver.start&&track.ready&&state.followRoot!==false
   const forward=(state.speed??Math.hypot(state.side||0,state.forward||0))
   const dx=pos.x-track.x,dz=pos.z-track.z
   const distance=Math.hypot(dx,dz),yaw=root.rotation.y
   const avg=.5*(priorSpeed+forward)
   priorSpeed=forward
   if(!moving)driven=false
   if(moving&&distance<.611&&avg>.02){
      if(distance<1e-7&&driven&&forward>.18&&Math.abs(yaw-track.yaw)<1e-7)return
      if(distance>1e-6)driven=true
      const skipped=distance>.013+1.58*dt*Math.max(forward,avg)
      const resample=state.precise&&dt>1/58&&distance>1e-7
      if(skipped||resample){
         // The clock supplied by the live city is the elapsed simulation
         // time. Integrate each grounded step, but skin the visible actor
         // just once. The distance estimate remains for unfixed previews.
         const seconds=resample?dt:Math.min(.20,distance/Math.max(.22,avg))
         const steps=Math.max(1,Math.ceil(seconds*60-.00001))
         const x=pos.x,z=pos.z,rot=Math.atan2(Math.sin(yaw-track.yaw),Math.cos(yaw-track.yaw))
         try{
            for(let i=1;i<=steps;i++){
               const a=(steps-i)/steps
               pos.x=x-dx*a;pos.z=z-dz*a;root.rotation.y=yaw-rot*a
               // Advance every contact, wrist limit, expression controller
               // and spring. Only the last substep writes a visible pose.
               driver.sampleLater=source.retarget&&i<steps&&!driver.life.rain&&!driver.life.bouquet
               driver.update(seconds/steps,state)
            }
         }finally{pos.x=x;pos.z=z;root.rotation.y=yaw;driver.sampleLater=false}
         return
      }
   }
   // Teleports while stationary, and gaps beyond twelve steps, invalidate
   // both pins. Do not drag an idle foot from a previous position.
   if(moving&&distance>.15&&distance>Math.max(avg,forward)*.212+.045)driver.start=false
   driver.update(dt,state)
 }
 function frame(dt,state={}){
   source.retarget=!!state.drawn
   driver.detail=true;driver.lod=0
   if(dt>0||!driver.start)advance(dt,state)
   const amount=driver.amount,t=driver.elapsed,run=driver.run,rest=driver.w
   const seated=Math.max(rest.sit,rest.jump,rest.ride)
   hip.copy(bones.hip.pos).multiplyScalar(k)
   const rise=b.hip.rest.y-.94*k
   hip.y+=rise*(1-seated)+.003*(1-amount)*(1-seated)
   hip.z+=p.hip[2]*p.unit*(1-seated)
   const rot=bones.hip.q
   for(let i=0;i<2;i++){
      const f=feet[i],s=f.s,tr=driver.feet[i],foot=f.src.foot
      const free=Math.max(rest.jump,rest.ride)
      const onSeat=rest.sit>.00001
      let tracking=tr
      f.sole=foot.q
      if(onSeat){
         const t=s>0?ramp(.086,.537,rest.sit):ramp(.287,.771,rest.sit)
         const rock=Math.sin(t*Math.PI)**2
         const blend=ramp(.00,.129,rest.sit)
         const pitch=tr.pitch*(1-blend)+.092*rock
         const yaw=tr.yaw+(.105*s-tr.yaw)*t
         tracking={pitch,yaw,ankle:tr.ankle,floor:tr.floor,lift:tr.lift*(1-blend)+.055*rock,contact:rock<.02,toe:0}
         f.sole=axis(pitch,yaw,0)
         f.plant=t
      }
      f.anchor=f.support(tracking,k,free>.00001?{pos:foot.pos,value:free}:null)
      if(onSeat){
         const t=f.plant
         f.anchor.x+=(s*.109*k-f.anchor.x)*t
         f.anchor.z+=((.398+.052*s+((state.seatDepth??.44)-.44)*.293)*k-f.anchor.z)*t
      }
      f.rel.copy(f.joints.thigh.offset).applyQuaternion(rot)
      let dx=f.anchor.x-hip.x-f.rel.x,dz=f.anchor.z-hip.z-f.rel.z
      // A world pin cannot ask a standing leg to stretch through its
      // support plane after an outside position correction. Move only a
      // physically unreachable pin inward. Normal stance remains untouched.
      if(seated<.00001){
         const rise=Math.max(0,footRise+f.rel.y-f.anchor.y)
         const maxSq=Math.max(.04,legSq-rise*rise)
         const distSq=dx*dx+dz*dz
         if(distSq>maxSq){
            const ratio=Math.sqrt(maxSq/distSq)
            const x=dx*(ratio-1),z=dz*(ratio-1)
            f.anchor.x+=x;f.anchor.z+=z;dx+=x;dz+=z
            tr.floor.x+=x/k;tr.floor.z+=z/k
            tr.flight.live=false
         }
      }
      const cap=f.anchor.y+Math.sqrt(Math.max(.084,legSq-dx*dx-dz*dz))-f.rel.y
      if(!seated||seated<.76)hip.y=Math.min(hip.y,cap)
   }
   if(state.poseLater)return 0
   stream.active=false
   const packed=rig.packing&&source.retarget
   rig.deferProbes=packed
   // Both travel and live interaction requests now carry the completed
   // controller targets. Keep the same constraints through every hand-off.
   const articulated=packed
   setJoint(b.hip,hip,rot)
   linkJoint(b.spine,bones.spine.q);linkJoint(b.chest,bones.chest.q)
   linkJoint(b.neck,scratch.copy(bones.chest.q).slerp(bones.head.q,.46))
   linkJoint(b.head,bones.head.q)
   const hair=driver.soft||0,flow=.016*Math.sin(t*2.5)+.014*amount*Math.sin(driver.gait*12.566)
   follow(b.nape,-.071*amount-.082*run-flow,driver.turn*.016,hair*.18)
   follow(b.fringe,flow*.45+.014*amount,-driver.turn*.009,flow*.42)
   for(let i=0;i<2;i++){
      const f=feet[i],s=f.s,tr=driver.feet[i],target=f.anchor
      const joints=f.joints
      socket.copy(f.rel).add(hip)
      pole.set(s*(.116+.048*amount+.54*driver.lateral),.01,1).applyAxisAngle(faceDown,tr.yaw*.73)
      if(articulated){
         const bend=-(tr.toe??0)*(1-seated)*.5
         const toe=scratch.copy(f.sole).multiply(extraQ.set(Math.sin(bend),0,0,Math.cos(bend)))
         stream.leg(i,socket,target,f.sole,toe,pole)
         continue
      }
      const knee=joint(socket,target,pole,f.upper,f.lower,1,null,dt,.061)
      thigh.setFromUnitVectors(down,legDirection.subVectors(knee,socket).normalize()).multiply(f.spinThigh).multiply(f.thigh)
      shin.setFromUnitVectors(down,legDirection.subVectors(target,knee).normalize()).multiply(f.spinShin).multiply(f.shin)
      setJoint(joints.thigh,socket,thigh);setJoint(joints.knee,knee,shin)
      setJoint(joints.patella,knee,scratch.copy(thigh).slerp(shin,.5))
      const sole=f.sole
      setJoint(joints.foot,target,sole)
      linkJoint(joints.toe,scratch.copy(sole).multiply(axis(-(tr.toe??0)*(1-seated),0,0,extraQ)))
   }
   const life=driver.life,settle=(1-Math.max(rest.wave,rest.reach,rest.phone,life.cup||0))*(1-.38*run)
   const response=1-Math.exp(-29*dt)
   for(let i=0;i<2;i++){
      const f=feet[i],s=f.s,joints=f.joints
      ax.copy(f.src.upper.q).multiply(f.arm)
      fy.copy(f.src.elbow.q).multiply(f.elbow)
      hand.copy(f.src.hand.q).multiply(f.elbow)
      hand.multiply(axis(.015,0,.135*s*settle,extraQ))
      // Release only the occupied wrist from the seated rest. A grip
      // changes the extent of the curled fingertips before the arm rises.
      const cup=(life.custom?.hands[i]?.prop==='cup'||life.hands[i]?.prop==='cup')
      f.graspRise+=((cup?.023:0)-f.graspRise)*response
      const lift=f.src.hand.pos.y*k-b.hip.pos.y
      // Pass through the shared palm arc once the forearm has clearance.
      f.occupied=(cup||(f.occupied>0&&lift>.16))?ramp(.16,.334,lift):0
      if(rest.sit>0)seatArms(rig,s,ax,fy,hand,f,ramp(.042,.76,rest.sit)*(1-f.occupied))
      origin.copy(joints.arm.offset).applyQuaternion(b.chest.q).add(b.chest.pos)
      if(articulated)stream.arm(i,origin,ax,fy,hand,rest.sit)
      else{
         avoid(i,ax,fy,hand,origin,driver)
         const bend=wristBasis(f,s,ax,fy,hand)
         setJoint(joints.arm,origin,ax)
         const elbow=linkJoint(joints.elbow,fy)
         setJoint(joints.joint,elbow.pos,scratch.copy(ax).slerp(fy,.5))
         linkJoint(joints.hand,hand)
         linkJoint(joints.cuff,bend)
      }
      follow(joints.sweep,.035*amount+.019*Math.sin(t*1.64+s),hair*.14,hair*.36+flow*.5)
      if(packed)continue
      for(let j=0;j<f.hand.length;j++){
         const {target,ref,attached,weight,curl,axis,channel}=f.hand[j]
         // Compose the complete local rotation before applying the parent,
         // just like palette() does for a packed stream.
         travel.identity()
         if(f.sampled&&channel>=0){
            const a=f.track
            travel.set(a[channel],s*a[channel+1],s*a[channel+2],a[channel+3])
         }else if(ref?.parent){
            const delta=ref.relative??twist.copy(ref.parent.q).invert().multiply(ref.q)
            travel.slerp(delta,weight)
         }
         if(curl&&run>.001){
            const angle=curl*run*(1-rest.wave)
            travel.multiply(twist.setFromAxisAngle(axis,angle))
         }
         linkJoint(target,ref?.parent?digit.multiplyQuaternions(attached.q,travel):attached.q)
      }
   }
   if(packed)stream.solve(run,rest.wave,articulated)
   const open=bones['eye1'].b.matrix.elements
   const closure=clamp(1-Math.hypot(open[4],open[5],open[6]),0,1)
   return closure
 }
 return {source,driver,profile,frame,dispose(){
   for(const reach of reaches)reach.dispose()
   stream.dispose();avoid.dispose();source.skeleton.dispose()
 }}
}
