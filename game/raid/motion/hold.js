import {clamp,lerp as mix,smoothstep as ease} from '@arcforge2/core'
import {Quaternion} from 'three'
import {shoulderPath} from '../rig/holster.js'
import {sweep} from '../rig/sweep.js'
import {fitCarry,fitCarryElbows} from '../rig/carry.js'
import {wallContact} from '../../tps/clearance.js'
import {V,turn,sat} from './stance.js'

function tucked(p,m,c){
 const {f,load}=m
 const {side,lower}=c
 const crossed=1-side*side
 const facing=turn(c.bearing.body)
 if(lower){
   // Close carry stays on the open side of the post. The toe step lowers
   // the muzzle; the following plant picks the fore-end back up.
   const a=c.bearing.sling
   const reach=f.short?.329:.268
   const mobile=c.bearing.moving
   const place=p.chest.clone().add(V(-.136,-.106-.006*load-.016*c.walk,reach).applyQuaternion(facing))
   m.handShift=.161+.074*crossed
   m.insideHand=(.681+.156*crossed)*(1-c.out)*c.w
   const pitch=mix(-.236,.242,mobile)+.018*m.breath
   const q=turn(a-.102,mix(pitch,-.873,crossed),.058-.069*side)
   return {place,q}
 }
 const place=p.chest.clone()
 place.add(V(-.108,-.144+.032*load-.011*m.bob,f.short?.343:.329).applyQuaternion(facing))
 // Relax the elbow under the receiver while the weapon is vertical.
 // As the sights level, slide the support glove back out to the fore-end.
 m.insideHand=f.short?0:(.401+.112*crossed)*c.w*(1-ease(.018,.809,c.out))*(1-load)
 m.handShift=.118+.048*crossed
 const tilt=f.short?-.744:-1.238
 // Turn about the same pole as the concealed torso. Interpolating
 // signed endpoint yaw through zero spins the receiver through both
 // forearms when the bore is nearly vertical halfway through a turn.
 const azimuth=Math.PI+side*(Math.PI-1.529)
 const q=turn(azimuth,mix(tilt,-1.395,crossed)+.161*load+.072*c.walk+.016*m.breath,
    -.097*side+.184*load)
 return {place,q}
}

// Run once the second hand has shortened its reach. Correcting the
// unconstrained pose would let that last arm adjustment pull it back in.
export function clearHold(m,s,{cursor,q},assist){
 const c=m.guard
 if(!c)return
 const lower=!c.lateral,out=sat(c.out)*(1-m.load)
 if(c.w>.97&&out>.37&&!c.fall&&s.prop.shell){
   // A small correction can be made with the wrists while keeping the
   // original sight axis. A request deeper into the wall must lower the
   // firing gate and rotate around the grip to the nearest safe direction.
   const margin=.012*ease(.37,.69,out)
   const room=wallContact(s.prop.shell,cursor,q,c,margin)
   const axis=lower?V(0,1,0):V(-c.direction,0,0)
   if(room>.0001){
     const socket=assist.clone().sub(cursor).applyQuaternion(q.clone().invert())
     const amount=Math.min(room,c.blocked?.003:.041)
     cursor.addScaledVector(axis,amount)
     if(room>amount+.0001){
       c.blocked=true
       const push=Math.min(.34,(room-amount+.014)/Math.max(.135,c.lever))
       q.premultiply(lower?turn(0,-push):turn(-c.direction*push))
       const residual=wallContact(s.prop.shell,cursor,q,c,margin)
       if(residual>0)cursor.addScaledVector(axis,Math.min(residual,.034))
     }
     assist.copy(socket).applyQuaternion(q).add(cursor)
   }
 }
}

export function adjustHold(p,m,s,weapon){
 const c=m.guard
 if(!c)return
 const {f,load,kick}=m
 const {w,aim,blind,fall,side,dist,height}=c
 const lower=!c.lateral
 const {cursor,q}=weapon
 const wait=tucked(p,m,c)
 const guard=wait.place,tangent=wait.q
 fitCarry(m,c,guard,tangent)
 const stock0=guard.clone().add(s.prop.stock.clone().applyQuaternion(tangent))
 const restQ=tangent.clone()
 const view=turn(m.yaw,-m.pitch,-.023+.023*m.kick)
 const out=sat(c.out)*(1-load)
 const up=ease(.00,lower?.784:.636,out)
 const align=ease(lower?.222:.13,.952,out)
 // The cheek reaches the pad before the sight swings into line. The outside
 // beam pivots in a plane clear of the lip. Keep pitch under player control.
 const sight=cursor.clone()
 const brace=blind>.001
 const free=brace?blind/(blind+aim||1):0
 if(lower){
   const over=f.short?V(-.236-.053*m.yaw,height+.065,.336+.009*m.breath):
     V(-.157-.145*Math.sin(m.yaw),height+.046+.158*Math.max(0,m.pitch),.159+.032*Math.abs(m.yaw)+.008*m.breath)
   sight.add(V(-.015,0,.029+.024*Math.abs(m.yaw)).applyQuaternion(view))
   m.handShift=mix(m.handShift||0,.034+.029*Math.abs(m.yaw),out)
   const swap=ease(-.7,.73,-side)
   if(swap>.001){
     const seat=f.short?0:ease(.473,.94,out)
     const pad=V(.087-.016*seat,f.short?.073:.153-.026*seat,.026+.078*seat).applyQuaternion(turn(m.yaw)).add(p.o.sh)
     if(f.short)pad.add(V(.034,.038,.284).applyQuaternion(view))
     else pad.sub(s.prop.stock.clone().applyQuaternion(view))
     sight.lerp(pad,swap)
     const across=Math.sin(Math.PI*swap)
     sight.z+=.129*across;sight.y-=.063*across
     m.handShift+=.067*across
     m.crossShoulder=swap*w*c.tall*(1-free)
   }
   if(!f.short){
     over.x+=.081*swap-.036
     over.y+=.051
     over.z-=.023-.018*swap
   }
   sight.lerp(over,free)
   const top=height+(f.short?.074:.112-.066*free)
   sight.y=Math.max(sight.y,top+Math.max(0,-m.pitch)*.22)
   // Carry the grip in the rotating chest plane until the cheek weld.
   // The forward excursion lets the butt pass below the loading shoulder.
   const guide=turn(c.bearing.body)
   const capture=ease(.14,.923,out)
   const cross=V(mix(mix(-.205,.138,swap),-.215,free),mix(-.017,.193,free),.326)
   cross.applyQuaternion(guide).add(p.chest)
   guard.lerp(cross,ease(.002,.575,out)).lerp(sight,capture)
   const arc=Math.sin(Math.PI*ease(0,.884,out))
   const exchange=4*aim*blind
   guard.add(V(mix(-.068,.057,swap)*(1-.4*free),-.029,.059).applyQuaternion(guide).multiplyScalar(arc))
   guard.x+=mix(-.121,.115,swap)*exchange
   guard.y+=.087*exchange
   guard.z+=.067*exchange
   tangent.slerp(turn(c.bearing.body,-.628,.028),ease(0,.594,out))
   tangent.slerp(view,capture)
   m.insideHand=Math.max(m.insideHand||0,.896*arc*w,.76*free*ease(.103,.751,out)*w)
 }else{
   const outsideTime=ease(.0,.633,out)
   const goal=sight.clone()
   if(side<0){
     // Briefly seat the stock on the outside shoulder. The trigger stays
     // under the same index finger as the fore-end slides back toward the
     // support palm. This keeps both wrists separate through a corner swap.
     const aimYaw=turn(m.yaw)
     if(f.short){
       goal.copy(p.chest).add(V(.147,.087,.027).applyQuaternion(aimYaw))
       goal.add(V(0,0,.365).applyQuaternion(view))
     }else{
       const pad=V(f.heavy?.068:.058,.159+.051*Math.max(0,m.pitch),.009+.016*Math.abs(m.pitch))
       goal.copy(p.o.sh).add(pad.applyQuaternion(aimYaw))
       goal.sub(s.prop.stock.clone().applyQuaternion(view))
     }
   }
   // Rolling the ribs into a low corner also brings the cheek over
   // the comb. Bias the butt towards the outer pocket of the shoulder
   // without rotating the barrel away from the requested sight line.
   if(c.lower&&!f.short)goal.add(V(side>0?-.072:.031,.002,.021).applyQuaternion(turn(m.yaw)))
   if(side>0&&f.short)goal.add(V(-.067,-.024,-.046).applyQuaternion(view))
   const outwards=Math.max(0,-m.yaw*side)
   const over=V(-side*((side>0?.355:.277)+(side>0?.139:.202)*Math.sin(outwards)),
     p.a.sh.y+(side>0?.109:.07)+.165*Math.sin(m.pitch),side>0?.28:.303)
   goal.lerp(over,free)
   const exposed=goal.clone()
   exposed.x-=side>0?.071*side:.014*side
   exposed.z+=.029
   guard.lerp(exposed,outsideTime).lerp(goal,align)
   tangent.slerp(view,align)
   const pass=Math.sin(Math.PI*align)
   guard.x-=pass*side*(side>0?.117-.07*free:.113+.003*free)
   guard.z+=.092*Math.sin(Math.PI*free)
   guard.z+=(side>0?.025:.08)*pass
   guard.y-=(c.lower&&side<0?.133:.066)*pass
   m.handShift=(.123*pass+(side<0?.038:0)+(m.handShift||0)*(1-out))*w
   m.crossShoulder=ease(0,.66,-side)*w*c.wide*(1-free)
   if(!f.short&&out>.0001){
     const t=ease(.023,.941,out),arc=Math.sin(t*Math.PI)
     const pad=stock0.clone().lerp(s.prop.stock.clone().applyQuaternion(view).add(goal),t)
     pad.x-=side*arc*(c.lower?.157:.183)
     pad.y-=arc*(c.lower?.049:.024)
     pad.z+=arc*(c.lower?.021:.125)
     tangent.copy(restQ).slerp(view,t)
     const next=pad.sub(s.prop.stock.clone().applyQuaternion(tangent))
     guard.lerp(next,c.lower?1:.854)
   }
 }
 sweep(m,c,guard,tangent,free,out)
 if(out>.05){
  const falloff=align*(1-align)
  guard.y+=.053*falloff
  guard.add(V(.004*blind*kick,(.008+.019*blind)*kick,-f.kick*kick*(1+.32*blind)).applyQuaternion(view).multiplyScalar(align))
 }
 if(c.track){
   const around=c.track.orbit(cursor,guard,p.chest)
   cursor.lerp(guard,w).lerp(around,(1-out)*(1-fall))
 }else cursor.lerp(guard,w)
 const arc=w>0&&w<1&&out<.941&&fall<.08
 const entry=arc?V(0,0,1).applyQuaternion(q):null
 if(c.track&&out<.01)q.copy(c.track.blend(q,tangent))
 else q.slerp(tangent,w)
 if(w>0&&out<.941){
   const shaft=V(0,0,1).applyQuaternion(q)
   if(entry){
     // A release at the apex may sweep directly through the wall normal.
     // Raise the barrel before reaching the pole rather than normalising
     // an almost-zero lateral vector at the instant it changes sign.
     const lift=Math.sin(w*Math.PI)*(.876-.368*w)*ease(.613,1.759,Math.abs(c.track.delta))*(1-ease(.643,1.125,dist))
     if(lift>.0001){
       const vertical=V(0,1,0)
       const arc=new Quaternion().setFromUnitVectors(shaft,vertical)
       const elevate=new Quaternion().slerp(arc,lift)
       q.premultiply(elevate);shaft.applyQuaternion(elevate)
     }
   }
   const reach=clamp((dist-cursor.z-(f.short?.045:.068))/s.prop.muzzle.z,.012,1)
   const hold=1-ease(.116,.615,out)
   if(entry){
     // A low release already uses the shared turn frame. Clip depth
     // only if needed; otherwise preserve the transported bore and roll.
     if(shaft.z>reach){
        const plane=V(shaft.x,shaft.y,0)
        if(plane.lengthSq()<1e-6)plane.set(0,1,0)
        plane.setLength(Math.sqrt(1-reach*reach));plane.z=reach
        // Distribute the extra rotation over the last third of the
        // hand-off. A direction blend accelerates through the antipode.
        // Fractional rotation consumes the same angle in either direction.
        const wallWeight=hold*ease(.005,.411,w)
        const steer=new Quaternion().slerp(new Quaternion().setFromUnitVectors(shaft,plane),wallWeight)
        q.premultiply(steer)
     }
   }else if(shaft.z>reach&&hold>0){
     const delta=V(shaft.x,Math.sqrt(Math.max(0,1-shaft.x*shaft.x-reach*reach)),reach)
     delta.lerp(shaft,1-hold).normalize()
     q.premultiply(new Quaternion().setFromUnitVectors(shaft,delta))
   }
 }
 if(fall>0){
   const release=ease(.131,.622,fall),arc=Math.sin(Math.PI*release)
   const left=c.toss>0
   const ground=f.heavy?.044:f.short?.026:.036
   const rebound=.068*Math.sin(Math.PI*ease(.621,.81,fall))
   const yaw=left?1.486:-1.762
   cursor.lerp(V(left?-.865:-.631,ground+rebound,left?(w?.374:.419):-.182),release)
   cursor.y+=.078*arc
   cursor.x-=(left?.201:.156)*arc
   cursor.z+=(left?.054:.218)*arc+.093*Math.sin(Math.PI*ease(.065,.384,fall))
   const roll=left?-1.56:1.56
   q.slerp(turn(yaw,-.094,roll),ease(.096,.436,fall))
   q.slerp(turn(yaw,-.007,roll),ease(.405,.646,fall))
 }
 m.free=lower&&!f.short?0:w*ease(.018,lower?.558:.877,blind)
 // Only the approach and exit need a full release. The shoulder
 // exchange stays supported at the fore-end and magazine.
 m.regrip=.838*Math.sin(Math.PI*w)*(1-fall)*(1-load)
 m.shed=ease(.165,.398,fall)
}

// Crouching changes the clearance of a long barrel by almost a metre. Carry
// it around the outside of the sleeve before returning to the front guard.
export function coveredDraw(p,m,weapon,held,prop,targets){
 const {w,lower}=m.guard
 const t=m.draw
 const align=turn(m.guard.bearing.body)
 for(let i=0;i<2;i++){
   const a=targets[i],shoulder=i?p.o.sh:p.a.sh
   const rest=(i?V(.058,lower?-.116:-.144,.183):V(-.109,-.216,-.084)).applyQuaternion(align).add(shoulder)
   a.point.lerp(rest,w)
   a.pole.lerp(V(i?.65:-.71,-.845,-.312).applyQuaternion(align),w)
   a.axis.lerp(V(i?-.395:.077,1,i?.295:.203).applyQuaternion(align),w).normalize()
   a.close=mix(a.close,i?.571:.663,w)
 }
 // Use the receiving shoulder's frame. A fixed point in wall space
 // lies on the wrong side of the body after a crouching reversal.
 const parked=V(-.268,-.143,-.198).applyQuaternion(align).add(p.chest)
 const outer=V(-.251,-.104,-.069).applyQuaternion(align).add(p.a.sh)
 const collect=V(-.168,-.112,.188).applyQuaternion(align).add(p.a.sh)
 const reach=ease(.094,.486,t),arc=ease(.272,.704,t),seat=ease(.503,.986,t)
 const q=turn(Math.PI-(lower?1.423:1.291)*m.guard.side,lower?-.698:1.394,.062)
 const qOuter=turn(Math.PI+.319*m.guard.side,lower?-1.226:.726,.118)
 const qForward=align.clone().multiply(turn(-.114,-.61,.096))
 shoulderPath(m.guard,align,parked,outer,collect,q,qOuter,qForward)
 const centre=parked.lerp(outer,reach).lerp(collect,arc).lerp(held.cursor,seat)
 q.slerp(qOuter,reach).slerp(qForward,arc).slerp(held.q,seat)
 const {dist}=m.guard
 const a=prop.muzzle.clone().applyQuaternion(q)
 const b=prop.stock.clone().applyQuaternion(q)
 const wall=Math.max(.085,a.z+.065,b.z+.049)
 centre.z=Math.min(centre.z,dist-wall)
 centre.y=Math.max(centre.y,.065-Math.min(a.y,b.y))
 weapon.cursor.lerp(centre,w)
 weapon.q.slerp(q,w)
}

export function adjustPalms(p,m,goals){
 const c=m.guard
 if(!c)return
 const {w,fall,blind,side,dist}=c
 const lower=!c.lateral
 const {rightGoal,rightAxis,rightPole,leftGoal,leftAxis,leftPole}=goals
 const tucked=w*(1-ease(.028,.94,c.aim))
 if(lower){
  const horizon=turn(c.bearing.body)
  leftPole.lerp(V(.63,-1.178,.281).applyQuaternion(horizon),tucked)
  rightPole.lerp(V(-1,-.608,-.307).applyQuaternion(horizon),tucked)
  if(m.crossShoulder>0)leftPole.lerp(V(.963,-.88,-.141).applyQuaternion(turn(m.yaw)),m.crossShoulder)
 }else{
  const horizon=turn(c.bearing.body)
  leftPole.lerp(V(.592,-1.127,.012).applyQuaternion(horizon),tucked)
  rightPole.lerp(V(-.592,-.933,-.139).applyQuaternion(horizon),tucked)
  if(side<0){
    const switched=w*c.wide
    leftPole.lerp(V(.98,-.723,-.136).applyQuaternion(turn(m.yaw)),switched)
    rightPole.lerp(V(-.61,-1,-.41).applyQuaternion(turn(m.yaw)),switched)
  }
 }
 if(lower&&!m.f.short){
   const high=w*ease(.05,.68,blind)
   rightPole.lerp(V(-1,-.109,-.291),high)
   leftPole.lerp(V(1,-.777,.174),high)
 }
 if(!m.f.short&&side<0&&c.aim>0){
   const roll=w*ease(.014,.311,c.aim)*(1-ease(.715,1,c.aim))
   const elbow=V(1.23,-.776,-.234).applyQuaternion(goals.weaponQ)
   leftPole.lerp(elbow,.922*roll)
 }
 if(!m.f.short&&c.tall>.01){
   const weld=w*ease(.447,.95,c.aim)
   // Keep the shooting elbow under the receiver. On the outside shoulder
   // the support forearm needs room in front of the opposite glove.
   const gun=goals.weaponQ
   rightPole.lerp(V(-.438,-1,-.192).applyQuaternion(gun),weld)
   leftPole.lerp(V(side<0?.546:.31,-1,-.179).applyQuaternion(gun),weld)
 }
 fitCarryElbows(m,leftPole,rightPole)
 const free=m.free
 if(free>0){
   // Brace the empty palm and send the primary hand over or around.
   const brace=V(lower?.182:side>0?.047:(c.lower?-.017:-.088),p.chest.y+(lower?.309:.126),Math.min(.425,dist-(lower?.108:.17)))
   if(lower){
     brace.z+=.016*ease(.673,.961,blind)-.009*c.hurt-.002*m.kick
     leftGoal.lerp(brace,free)
   }
   else{
     // Withdraw before crossing behind the edge. The lateral reach then
     // leads the support hand back around the corner on a change of aim.
     // The support palm leaves the fore-end early. Its route goes round
     // the outside of the elbow, then forward to the wall. Following the
     // moving muzzle halfway would sling it across the chest on return.
     const release=ease(.0,.516,blind)
     const arm=p.o.sh
     const sweep=ease(.083,.955,blind)
     const guide=V(arm.x-.246*side,arm.y-.283,Math.min(.216,dist-.195))
     guide.lerp(brace,sweep)
     guide.y-=.036*Math.sin(Math.PI*sweep)
     guide.z+=.051*Math.sin(Math.PI*sweep)
     leftGoal.lerp(guide,release)
     leftGoal.y-=.136*Math.sin(Math.PI*release)
     leftGoal.x-=.132*side*Math.sin(Math.PI*release)
     const across=ease(-.181,-.078,side*leftGoal.x+c.edge)
     leftGoal.z=Math.min(leftGoal.z,dist+.295-.42*across)
     // Rotate the palm flat before the last part of its approach.
     // The fingers get their own wall constraint after the release arc.
     m.plant=w*ease(.19,.778,blind)
     const plant=ease(.671,.988,blind)
     leftGoal.z=mix(leftGoal.z,dist-.018-.003*c.hurt,plant)
   }
   leftAxis.lerp(V(-.514,.64,.137),free).normalize()
   leftPole.lerp(V(.82,-.784,.073),free)
   rightPole.lerp(lower?V(-1,-.122,-.377):V(-.53,-1,-.17),free)
 }
 if(m.regrip>0){
   const t=m.regrip
   const guard=c.track&&c.lower?V(.129,-.091,.263).applyQuaternion(turn(c.track.yaw)).add(p.o.sh):
     V(.052,-.227,.237).applyQuaternion(c.track?p.bodyQ:turn(c.bearing.body)).add(p.o.sh)
   guard.z=Math.min(guard.z,dist-.123)
   leftGoal.lerp(guard,t)
   leftAxis.lerp(V(.79,.42,.183).applyQuaternion(p.bodyQ),t).normalize()
   leftPole.lerp(V(.64,-1,-.231).applyQuaternion(p.bodyQ),t)
   rightPole.lerp(V(-.659,-1,-.18).applyQuaternion(p.bodyQ),t)
   m.free=Math.max(m.free,t*.85)
 }
 if(fall>0){
   // The free hand opens first. Build shoulder-relative arcs for the two
   // arms so a fast drop cannot invert the elbow poles.
   for(let i=0;i<2;i++){
     const sign=i?1:-1
     const release=i?ease(.046,.37,fall):m.shed
     const settle=ease(.331,i?.716:.658,fall)
     const shoulder=i?p.o.sh:p.a.sh
     const upper=V(sign*(i?.51:.67),mix(-.832,-.226,settle),mix(.391,.744,settle)).normalize()
     const fore=V(sign*(i?.928:.813),mix(-.452,.018,settle),mix(.692,i?-.435:.45,settle)).normalize()
     const palm=shoulder.clone().addScaledVector(upper,.251).addScaledVector(fore,.301)
     const floor=i?.09:.076
     palm.y=Math.max(floor,palm.y)
     const axis=V(fore.z,.216*(1-settle),-fore.x).normalize()
     const target=i?leftGoal:rightGoal,rotation=i?leftAxis:rightAxis,pole=i?leftPole:rightPole
     target.lerp(palm,release)
     rotation.lerp(axis,release).normalize()
     pole.lerp(upper,release)
   }
 }
}

export function measure(p,m,s,prop){
 const c=m.guard
 s.coverBreach=false
 if(!c?.w){s.coverLine=null;return}
 const pos=prop.root.position,q=prop.root.quaternion
 p.coverWeapon=prop.shell&&c.fall<.07?{pos,q,lower:c.lower,boxes:prop.shell,weight:c.w*ease(.49,.894,m.draw)}:null
 const tip=prop.muzzle.clone().applyQuaternion(q).add(pos)
 const shoulder=prop.stock.clone().applyQuaternion(q).add(pos)
 const shot=s.coverLine??(s.coverLine={muzzle:V(),stock:V(),head:V(),chest:V()})
 shot.muzzle.copy(tip);shot.stock.copy(shoulder);shot.head.copy(p.head);shot.chest.copy(p.chest)
 const outside=c.direction
 const k=sat((c.dist-pos.z)/(tip.z-pos.z||.0001))
 const plane=pos.clone().lerp(tip,k)
 if(!c.lateral)s.coverBreach=c.blocked||plane.y<c.height+.032
 else s.coverBreach=c.blocked||outside*plane.x>-(c.edge+.039)||outside*tip.x>-(c.edge+.025)
 if(!s.coverBreach&&c.out>.92&&wallContact(prop.shell,pos,q,c,.002)>.0001)s.coverBreach=true
}
