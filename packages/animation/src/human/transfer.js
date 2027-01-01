import {Vector3,Quaternion} from 'three'
import {clamp,smoothstep as ramp} from '@arcforge2/core'

const up=new Vector3(0,1,0),V=()=>new Vector3()
const length=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z)

// World-space support transfer shared by locomotion and interactions.
// The sample contains ankle position, sole orientation and clearance.
// Preserve a material point while it carries weight. Once unweighted,
// relax the plant residual into a swing with finite speed and clearance.
export function createTransfer(){
 const wish=V(),bearing=V(),delta=V(),old=V(),step=V(),rel=V()
 const dest=new Quaternion()
 // Negotiate the next support BEFORE the two independent swings run.
 // During load transfer, the last foot remains planted until its partner
 // touches down. Gaits with a sustained flight phase keep that freedom.
 let bearingLeg=-1,age=0,oldYaw=0,oldHeight=0,oldPace=0,sinceRest=0
 const cost=[0,0],plant=[V(),V()],target=[V(),V()]
 let receiving=-1
 function width(dir,x,z){return x*Math.cos(dir)-z*Math.sin(dir)}
 function plan(feet,rig,root,frameYaw,pace,grounded,h){
    const hips=rig.byName.pelvis
    const normal=step.set(0,0,1).applyQuaternion(hips.q)
    const direction=frameYaw+Math.atan2(normal.x,normal.z)
    const turn=Math.atan2(Math.sin(direction-oldYaw),Math.cos(direction-oldYaw))/h
    const rise=(hips.pos.y-oldHeight)/h,acceleration=(pace-oldPace)/h
    const previous=oldYaw
    oldYaw=direction;oldPace=pace;oldHeight=hips.pos.y
    sinceRest=pace<.2?0:sinceRest+h
    const [r,l]=feet
    const landed=receiving;receiving=-1
    for(const f of feet){
       f.pressure=f.arriving=f.coasting=false
       f.touch=Infinity
       const shank=rig.byName[f.body].parent
       f.hip=shank.parent.pos
       f.lower=f.valid?clamp(rise*.035,-.086,0):0
       if(!f.foldSq){
          const {thigh,shin}=rig.profile
          f.foldSq=thigh*thigh+shin*shin+2*thigh*shin*Math.cos(shank.axes[0].hi)
       }
    }
    if(!grounded||!r.valid||!l.valid){
       bearingLeg=-1;age=0;sinceRest=pace<.2?0:1
       return
    }
    const walking=pace<1.8||Math.abs(turn)>1.95&&pace<2.86
    const was=bearingLeg
    const count=Number(r.held)+Number(l.held)
    const stride=acceleration>5&&pace<4.48&&sinceRest<.238
    const support=walking||stride&&count>0&&age<.149
    // Estimate how far each requested support can be carried by rolling
    // around its current patch. The smaller residual is the stance leg.
    for(const [j,f] of feet.entries()){
       f.yawQ.setFromAxisAngle(up,frameYaw)
       dest.copy(f.rotation).premultiply(f.yawQ)
       wish.copy(f.position).applyQuaternion(f.yawQ).add(root)
       delta.copy(f.pin).applyQuaternion(f.rot).sub(old.copy(f.pin).applyQuaternion(dest))
       bearing.copy(f.previous).add(delta)
       plant[j].copy(bearing);target[j].copy(wish)
       cost[j]=length(wish,bearing)+Math.max(0,f.gap-.003)*3
    }
    const mate=cost[0]<cost[1]?0:1
    if(!support||!count)bearingLeg=-1
    else if(count===1)bearingLeg=r.held?0:1
    else if(landed>=0)bearingLeg=landed
    else if(stride&&rise>.27&&Math.abs(r.angles.x-l.angles.x)>.511){
       // On acceleration the flexed trailing leg supplies the first
       // impulse and the free leg reaches the next footprint.
       bearingLeg=r.angles.x>l.angles.x?0:1
    }else bearingLeg=mate
    if(!count&&walking&&feet[mate].gap<.014)feet[mate].arriving=true
    age=was!==bearingLeg||count===2?0:age+h
    if(bearingLeg<0)return
    const base=feet[bearingLeg],other=feet[1-bearingLeg]
    const reserve=stride&&rise>.27?.419:stride?.243:.102
    const exhausted=cost[bearingLeg]>=reserve
    // During a stationary settle the sole under load can wait for the
    // descending shoe. Interleaving two independent return arcs would
    // otherwise open a short aerial interval after a full stop.
    const spin=pace<.34&&rise>.25&&Math.abs(turn)*rig.profile.hip>.4&&
       hips.pos.y>rig.profile.neutral-2*rig.profile.hip&&other.gap<rig.profile.kneeRadius
    const settling=count===1&&pace<.34&&(hips.pos.y>rig.profile.neutral-.144||spin)&&other.gap<.107
    const incoming=count===1&&pace<.34&&other.gap<.065&&rise>0&&
       other.gap>0&&other.gap<other.prevGap&&other.recovery.lengthSq()<.04*.04
    base.pressure=age<.185&&!exhausted||settling||incoming||landed===bearingLeg
    // At a pivot the old toe may be carried behind the opposite hip
    // before the free shoe reaches the ground. Predict support width in
    // the turning pelvis frame, then settle the free foot before that
    // footprint closes. Never move the contact that bears the weight.
    const pivotLaunch=count===1&&stride&&rise<=.27&&cost[bearingLeg]>.102&&other.gap<.045
    if((settling&&exhausted||pivotLaunch)&&other.recovery.lengthSq()<.075*.075){
       const free=1-bearingLeg,sign=bearingLeg===0?1:-1
       delta.subVectors(target[free],plant[bearingLeg]).multiplyScalar(sign)
       const lateral=width(direction,delta.x,delta.z)
       const projected=width(direction+clamp(turn*.059,-.64,.64),delta.x,delta.z)
       const prior=width(previous,l.previous.x-r.previous.x,l.previous.z-r.previous.z)
       const forecast=lateral+(lateral-prior)*(.059/h)
       const future=Math.min(forecast,projected)
       if(future<lateral&&future<rig.profile.soleWidth*2||spin&&other.gap<.076){
          other.touch=Math.max(0,Math.min(other.gap,other.airHeight)-h*1.38)
          if(other.touch<.006){
             other.arriving=true
             receiving=free
          }
       }
    }
    // Keep the returning footprint outside the supporting ankle while
    // the pelvis is still turning. Correct the requested landing, never
    // the fixed patch. The swing speed and recovery limits still apply.
    // A loaded toe can still become the inside toe during deceleration.
    // Anticipate the turn in single support, including the last moving
    // step. Use a shorter horizon while the free leg is already swinging.
    const pivoting=count===1&&other.gap>.0038&&Math.abs(turn)>.32
    if(settling&&exhausted||pivoting){
       const free=1-bearingLeg,sign=bearingLeg===0?1:-1
       const heading=direction+clamp(turn*(pivoting?.014:.024),-.31,.31)
       const nx=sign*Math.cos(heading),nz=-sign*Math.sin(heading)
       delta.subVectors(target[free],plant[bearingLeg])
       const pad=Math.max(rig.profile.soleWidth,rig.profile.kneeRadius||0)*2-delta.x*nx-delta.z*nz
       if(pad>0){
          delta.set(nx*pad,0,nz*pad)
          target[free].add(delta)
          delta.applyAxisAngle(up,-frameYaw)
          const n=other.normal
          delta.y=-(delta.x*n.x+delta.z*n.z)/Math.max(.1,n.y)
          other.position.add(delta)
          cost[free]=length(target[free],plant[free])+Math.max(0,other.gap-.003)*3
       }
    }
    // An unweighted foot passing near the ground is not necessarily
    // landing. Do not intercept its return just because the partner
    // has borne weight for a long time at rest.
    const exchange=exhausted||age>.046&&(cost[bearingLeg]>.061||base.gap>.012)
    const coast=settling&&other.sweep>0&&cost[1-bearingLeg]>reserve
    other.coasting=coast&&other.recovery.lengthSq()>.075*.075
    if(exchange&&!other.held&&!coast&&other.gap<.014)other.arriving=true
 }
 function anchor(f,root,yaw,loaded,h,grounded,catchLoad){
    const p=f.position
    f.previous??=V();f.planned??=V();f.prevRoot??=V()
    f.yawQ.setFromAxisAngle(up,yaw)
    dest.copy(f.rotation).premultiply(f.yawQ)
    wish.copy(p).applyQuaternion(f.yawQ).add(root)
    if(!f.valid){
       f.previous.copy(wish);f.planned.copy(wish);f.anchor.copy(wish)
       f.rot.copy(dest);f.prevRoot.copy(root);f.sweep=0
    }
    // Separate rolling round a heel or toe from actual sliding.
    delta.copy(f.pin).applyQuaternion(f.rot).sub(old.copy(f.pin).applyQuaternion(dest))
    bearing.copy(f.previous).add(delta)
    const separation=length(wish,bearing)
    const speed=length(root,f.prevRoot)/h
    const demand=length(wish,old.copy(f.planned).add(delta))/h
    f.planned.copy(wish)
    const reach=clamp(.047+.013*speed,.042,.114)
    const support=f.pressure&&f.gap<.112&&separation<.424
    const attached=grounded&&f.held&&(support||f.gap<.0075&&separation<reach)
    if(f.coasting)catchLoad=false
    if(f.arriving&&!f.held&&Math.min(f.gap,f.touch)<.014){
       catchLoad=loaded=true
    }
    if(attached){
       f.anchor.copy(bearing);f.tail=0;f.sweep=0;loaded=true
    }else{
       if(f.held){
          f.tail=1
          f.span=clamp(.016+.224*separation,.031,.091)
          f.saved.copy(bearing).sub(wish).setY(0)
       }
       if(f.tail>0){
          f.tail=Math.max(0,f.tail-h/f.span)
          f.recovery.copy(f.saved).multiplyScalar(ramp(0,1,f.tail))
       }else f.recovery.setScalar(0)
       f.anchor.copy(wish).add(f.recovery)
       // World speed alone is not sufficient: during an approach the
       // shoe moves with the root as well as relative to its own hip.
       const unweighted=ramp(.014,.071,f.gap)
       bearing.lerp(f.previous,unweighted)
       step.subVectors(f.anchor,bearing).setY(0)
       const limit=h*(5.92+1.21*speed)
       if(step.lengthSq()>limit*limit)step.setLength(limit)
       rel.subVectors(root,f.prevRoot)
       step.sub(rel)
       const local=h*Math.max(5.7,Math.min(7.7,5.4+.43*speed))
       if(step.lengthSq()>local*local)step.setLength(local)
       step.add(rel)
       f.anchor.copy(bearing).add(step)
       // A fast heel is not a support, even when the incoming reference
       // is only a few millimetres up. It must actually clear the floor.
       const rate=step.length()/h
       const unload=grounded&&!catchLoad&&(f.held||f.sweep>0||demand>.72)
       const kinetic=unload?ramp(.33,clamp(2.91+.85*speed,3.04,9.7),rate):0
       const margin=unload?Math.max(.041*Math.sqrt(kinetic),.016*ramp(.007,.043,length(wish,f.anchor))):0
       f.sweep=Math.max(margin,f.sweep-1.26*h,0)
       // A folded leg has a finite inner workspace. Lifting a returning
       // shoe beyond it would force a discontinuous knee or heel rotation.
       if(f.sweep>f.gap&&f.hip.y-p.y<.32){
          rel.subVectors(f.anchor,wish).applyAxisAngle(up,-yaw)
          const dx=f.hip.x-p.x-rel.x,dz=f.hip.z-p.z-rel.z
          const vertical=Math.sqrt(Math.max(0,f.foldSq-dx*dx-dz*dz))
          const headroom=Math.max(0,f.hip.y-p.y-vertical)
          f.sweep=Math.min(f.sweep,Math.max(.015,f.gap+headroom))
       }
       // Descending hips can close that inner radius during the next
       // weight exchange. Redirect only the unplanted foot, and only up
       // to the requested radius, with finite lateral recovery speed.
       if(f.hip.y-p.y<.32){
          const dy=f.hip.y+f.lower-p.y-Math.max(0,f.sweep-f.gap)
          if(dy*dy<f.foldSq){
             rel.subVectors(f.anchor,wish).applyAxisAngle(up,-yaw)
             const dx=p.x+rel.x-f.hip.x,dz=p.z+rel.z-f.hip.z
             const radius=Math.min(Math.hypot(p.x-f.hip.x,p.z-f.hip.z),Math.sqrt(f.foldSq-dy*dy)),norm=Math.hypot(dx,dz)
             if(norm<radius&&norm>.001){
                rel.set(dx,0,dz).multiplyScalar(Math.min(radius-norm,h*2.4)/norm).applyAxisAngle(up,yaw)
                f.anchor.add(rel)
             }
          }
       }
       if(catchLoad&&!f.held)f.sweep=0
       if(f.sweep>.0034||rate>.49&&unload){
          f.gap=Math.max(f.gap,f.sweep)
          loaded=false
       }
    }
    if(f.touch<Infinity){
       f.gap=Math.min(f.gap,f.touch)
       f.sweep=Math.min(f.sweep,f.touch)
    }
    f.airHeight=loaded?0:f.gap
    f.recovery.copy(f.anchor).sub(wish).setY(0)
    f.previous.copy(f.anchor);f.previous.y=wish.y;f.prevRoot.copy(root)
    p.add(rel.copy(f.recovery).applyAxisAngle(up,-yaw))
    f.held=loaded;f.rot.copy(dest)
    return loaded
 }
 // The contact patch can migrate from heel to ball. Carry the old world
 // point across this change with the realised bone orientation. A residual
 // from an ankle limit must not become drift on the next support point.
 function reconcile(f,link){
    if(!f.held)return
    const point=f.contact.local
    delta.copy(point).applyQuaternion(f.rot)
    f.rot.copy(link.q).premultiply(f.yawQ)
    delta.sub(old.copy(point).applyQuaternion(f.rot))
    f.previous.x+=delta.x;f.previous.z+=delta.z
 }
 return {plan,anchor,reconcile}
}