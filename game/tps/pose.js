// The city animator owns the pelvis, active body, step matching and foot pins.
// This layer operates on its presentation copy after terrain/physics and before
// the existing sleeve, knuckle and two-arm solve. Axes are hero-local, +Z ahead.
import {Euler,Quaternion,Vector3} from 'three'
import {traversalBody} from '@arcforge2/animation'
import {gloveSupport} from '../raid/rig/pads.js'
import {foreEnd,contactFrames,fingerContact} from '../raid/rig/grips.js'
import {sleeveFrames} from '../raid/rig/arm.js'
import {createCarrySpace} from './handoff.js'
import {faceClearance,magazineClearance} from '../raid/rig/clearance.js'
import {stance,adjustBody} from '../raid/motion/stance.js'
import {adjustHold,clearHold,adjustPalms,measure,coveredDraw} from '../raid/motion/hold.js'

const V=(x=0,y=0,z=0)=>new Vector3(x,y,z)
const rot=(yaw=0,pitch=0,bank=0)=>new Quaternion().setFromEuler(new Euler(pitch,yaw,bank,'YXZ'))
const euler=q=>new Euler().setFromQuaternion(q,'YXZ')
const mix=(x,y,t)=>x+(y-x)*t
const clamp=(v,l=0,r=1)=>Math.min(r,Math.max(l,v))
const soft=t=>t*t*(3-2*t)
const ramp=(a,b,t)=>soft(clamp((t-a)/(b-a)))
const arc=(v,a,b,c,d)=>ramp(a,b,v)*(1-ramp(c,d,v))
const follow=(a,b,h,k)=>mix(a,b,1-Math.exp(-h*k))
const turn=v=>Math.atan2(Math.sin(v),Math.cos(v))
const PI=Math.PI
const at=(p,q,v)=>v.clone().applyQuaternion(q).add(p)

// Angles, mass response, arm bias and stance are art direction parameters.
// The actual prop size and all contacts come from the loaded model's sockets.
const profiles={
 '02':{lean:.36,cross:.84,down:.286,tilt:.10,kick:.024,handle:.40,depth:.205,fore:.92},
 '08':{lean:.405,cross:.91,down:.322,tilt:.13,kick:.023,handle:.285,depth:.207,fore:.93},
 '09':{lean:.39,cross:.867,down:.351,tilt:.125,kick:.032,handle:.26,depth:.211,fore:.95},
 '36':{lean:.43,cross:1.035,down:.346,tilt:.064,kick:.041,handle:.26,depth:.229,fore:.86,heavy:true},
 '41':{lean:.126,cross:.415,down:.48,tilt:.166,kick:.039,handle:.21,depth:.275,fore:.82,short:true}
}

function setTarget(t,w,goal,axis,pole,squeeze){
 if(w<=.00001)return
 t.point.lerp(goal,w)
 t.pole.lerp(pole,w)
 t.axis.lerp(axis,w)
 if(t.axis.lengthSq()<.00001)t.axis.copy(axis)
 t.axis.normalize()
 t.close=mix(t.close,squeeze,w)
 t.away=(t.away??1)*(1-w)
}

// Keep angular contrast between the hips and shoulders bounded when the player
// circles a target. Rebuild the chain from its measured offsets. Leg anchors
// and the animation controller's history are untouched.
function composeChest(p,f,m,h){
 const {pitch,yaw,lift,focus,side,turning,sway,bob,breath,kick,speed,load,reach,land,wall}=m
 if(lift<=.00001)return
 const old=p.bodyQ,body=euler(old),hips=euler(p.hipsQ),gaze=euler(p.headQ)
 const run=m.run*(1-.84*wall)
 const raise=m.raise*(1-wall)
 const snap=raise*(1-load)
 const bias=-f.lean*(.71+.29*raise)*(1-.13*run)
 const shoulderYaw=yaw*(.53+.39*snap)+bias+.15*load-.15*reach
   +sway*.058*(1-.78*snap)+.07*side-.018*turning
 const targetYaw=clamp(shoulderYaw,-.73,.68)
 const hipsYaw=mix(hips.y,clamp(targetYaw*.395,-.265,.245),.58+.15*focus)
 const targetPitch=.071+.081*raise+.036*focus-.26*pitch*snap+.22*run
    +.041*speed-.09*wall-.07*load+.033*reach+.035*land+.016*breath-.032*kick
 const targetRoll=.026+.068*focus-.048*side+.033*sway*(1-.8*snap)
    -.061*load+.066*reach-.019*turning
 const turnChest=clamp(targetYaw,hipsYaw-.47,hipsYaw+.47)
 const ax=mix(body.x,clamp(targetPitch,-.205,.51),.82+.15*snap)
 const az=mix(body.z,targetRoll,.74+.18*snap)
 h.bodyX=follow(h.bodyX??body.x,ax,m.dt,21)
 h.bodyY=follow(h.bodyY??body.y,turnChest,m.dt,20)
 h.bodyZ=follow(h.bodyZ??body.z,az,m.dt,20)
 const bodyQ=old.clone().slerp(rot(h.bodyY,h.bodyX,h.bodyZ),lift)
 const hipsQ=p.hipsQ.clone().slerp(rot(hipsYaw,mix(hips.x,.31*h.bodyX,.48),hips.z*.63),lift)
 const spineQ=p.spineQ.clone().slerp(hipsQ.clone().slerp(bodyQ,.485),lift)
 const diff=bodyQ.clone().multiply(old.clone().invert())
 const seg=(a,b,q,t)=>b.clone().sub(a).applyQuaternion(q.clone().slerp(diff,t))
 const hipDelta=hipsQ.clone().multiply(p.hipsQ.clone().invert())
 const spineDelta=spineQ.clone().multiply(p.spineQ.clone().invert())
 const waist=seg(p.base,p.waist,hipDelta,.19).add(p.base)
 const chest=seg(p.waist,p.chest,spineDelta,.56).add(waist)
 const neck=p.neck.clone().sub(p.chest).applyQuaternion(diff).add(chest)
 const sightLine=lift*focus*(f.short?.4:1)*(1-.36*Math.abs(pitch))
 neck.y-=.002*sightLine
 const facing=rot(yaw)
 const forward=V(0,0,1).applyQuaternion(facing)
 for(const [i,arm] of [p.a,p.o].entries()){
   const advance=f.short?.035:i?.053+.043*ramp(.21,.68,-yaw)*(1-.66*ramp(.76,1.14,pitch)):-.008
   const shoulder=arm.sh.clone().sub(p.chest).applyQuaternion(diff).add(chest)
   // Protract the support shoulder before a long grip runs out of reach.
   // The firing shoulder recedes as the torso leans into its stride.
   const carry=f.short?0:(1-(m.guard?.w||0))*(.91*advance*(1-raise)+(i?.032+.018*run:-.036*run))
   shoulder.addScaledVector(forward,lift*(advance*raise+carry+(i?.002:-.013)*kick))
   shoulder.y+=(i?.005:.012)*sightLine+lift*((i?.002:.012)*raise+(i?0:.019*reach)+.003*bob)
   const delta=shoulder.clone().sub(arm.sh)
   arm.sh=shoulder
   arm.elbow=arm.elbow.clone().add(delta)
   arm.hand=arm.hand.clone().add(delta)
 }
 const look=clamp(yaw,-.93,.93)
 const down=clamp(-pitch*(.47+.35*snap)+.071+.047*sightLine+.077*load+.024*kick+.054*reach,-.72,.82)
 const bank=.014+.089*focus*(f.short?.25:1)-.034*side+.012*sway
 h.look=follow(h.look??gaze.y,look,m.dt,28)
 h.nod=follow(h.nod??gaze.x,down,m.dt,28)
 const headQ=p.headQ.clone().slerp(rot(h.look,h.nod,bank),lift*.96)
 const neckQ=(p.neckQ??p.headQ).clone().slerp(bodyQ.clone().slerp(headQ,.58),lift)
 const head=p.head.clone().sub(p.neck).applyQuaternion(headQ.clone().multiply(p.headQ.clone().invert())).add(neck)
 Object.assign(p,{waist,chest,neck,head,hipsQ,bodyQ,spineQ,headQ,neckQ})
}

// All modes are authored around a single grip. Shoulder aim is a separate
// rigid transform pivoted at the shoulder pad, not the hero centre or camera.
// The muzzle follows the same orientation as the camera ray at full lift.
function ready(p,f,m,prop){
 const {sway,bob,breath,speed,run,focus,raise,pitch,yaw,side,land,kick,turning,air,load,loadPhase}=m
 const dir=rot(yaw)
 // A stocked weapon lowers in the plane of the shoulder pocket. Crossing
 // the forearm with the butt traps the wrist inside a thumbhole stock.
 // A compact grip remains free to rotate across the body during a stride.
 const restYaw=f.short?f.cross+.21*run+.082*sway+.035*side-.031*turning+.5*yaw:
   .81*yaw+(.104+.002*run)*f.cross+.042*sway+.032*side-.021*turning
 const restPitch=f.short?f.down+.285*run+.045*bob+.022*breath+.091*land+.08*air-.21*pitch:
   clamp(.71+.48*f.down-.46*pitch+.036*bob+.018*breath+.07*land+.067*air-.467*run,.38,1.17)
 const q=rot(restYaw,restPitch,-f.tilt+(f.short?.053*sway-.087*run:.04*sway))
 const relaxed=V((f.short?-.068:-.121)-.041*run+.011*sway+.016*side,
   (f.short?-.199+.022*run:-.302+.026*run)+.009*breath+.013*bob-.015*land-.013*air,
   f.depth+.012*speed+(f.short?.022*run:.052+.065*run)+.009*sway+.015*air)
 const cursor=at(p.chest,rot(.5*yaw),relaxed)
 const sightQ=rot(yaw,-pitch,-.022*(1-focus)+.01*side+.013*kick)
 let sight
 if(f.short){
   // Keep both elbows soft. Hands and shoulders move as a matched pair.
   const pivot=at(p.chest,dir,V(-.071-.02*focus,.057+.071*focus,.049))
   sight=pivot.add(V(0,0,.402+.031*focus).applyQuaternion(sightQ))
 }else{
   const turnR=ramp(.21,.67,-yaw),lower=turnR*ramp(.2,.81,-pitch)
   const pad=V(-.02-.016*focus-.014*Math.abs(pitch)-(f.heavy?.04:.021)*lower,
     .027+.029*focus-.044*Math.max(0,pitch)+.013*Math.min(pitch,0)-(f.heavy?.048:.024)*lower,.106+.026*Math.abs(pitch)+.036*turnR+.048*ramp(.49,1.04,pitch)+.004*breath)
   sight=at(p.a.sh,dir,pad).sub(prop.stock.clone().applyQuaternion(sightQ))
 }
 // Bring the pad to the shoulder along its own path. Interpolating only
 // the rear hand drives the butt in a circle through the jacket. Both palms
 // inherit the same rigid motion; the pistol has no shoulder contact.
 if(!f.short){
   cursor.add(prop.stock.clone().applyQuaternion(q))
   sight.add(prop.stock.clone().applyQuaternion(sightQ))
 }
 q.slerp(sightQ,raise)
 cursor.lerp(sight,raise)
 if(!f.short)cursor.sub(prop.stock.clone().applyQuaternion(q))
 // Translate the whole assembly with the returning shoulder. The brief roll
 // reads on the side profile but does not steer the centre line off the shot.
 cursor.add(V(.002*kick,.004*kick,-f.kick*kick).applyQuaternion(sightQ))
 if(load>0){
   const r=loadPhase
   const high=arc(r,.04,.27,.72,.92)
   const index=arc(r,.45,.59,.7,.88)
   const inspect=V(f.short?-.082:-.138,(f.short?-.086:-.095)+.053*high+.012*index,
       (f.short?.287:.269)+.021*high)
   cursor.lerp(at(p.chest,rot(.32*yaw),inspect),load)
   q.slerp(rot((f.short?.41:.61)+.24*yaw-.128*high,-.10-.21*high+.082*index,
       .26+.36*high-.19*index),load)
 }
 if(m.wall>0){
   // Compress across her jacket, with the tip turned along the wall. Retain
   // the same rigid frame for both palms, the magazine and the visible prop.
   const tuck=V(f.short?-.078:-.135,-.135+.071*load+.006*bob,f.short?.208:.223)
   const close=at(p.chest,dir,tuck)
   const normal=V(0,0,1).applyQuaternion(dir)
   close.addScaledVector(normal,-Math.max(0,close.dot(normal)-(f.short?.228:.251)))
   const angle=f.short?1.162:1.555
   const tangent=rot(yaw+angle,(f.short?.553:.84)-(f.short?.51:.76)*load+.032*breath,-.08+.29*load)
   cursor.lerp(close,m.wall)
   q.slerp(tangent,m.wall)
 }
 return {cursor,q}
}

// The folded pose follows the upper back. Start with both hands free, reach
// outside the right sleeve, carry the stock past the hip, and receive it from
// below with the other palm. Traversing the same arc backwards stows it.
function aroundShoulder(p,f,m,weapon){
 if(m.draw>=1)return
 const t=m.draw
 const x=f.short?-.104:(f.heavy?-.184:-.137)
 const y=f.short?-.175:(f.heavy?-.145:-.199)
 const z=f.short?-.135:-.176
 const parked=at(p.chest,p.bodyQ,V(x,y,z))
 const parkedQ=p.bodyQ.clone().multiply(rot(PI/2,f.short?.45:f.heavy?.96:.81,.015))
 const outside=at(p.chest,p.bodyQ,V(f.short?-.25:-.3841,-.36,-.16))
 const vertical=at(p.chest,p.bodyQ,V(f.short?-.26:-.2884,-.2987,.1525))
 // Keep the tip behind the hip until the butt has cleared the
 // elbow. The second turn takes place below the forearm.
 const arcQ=p.bodyQ.clone().multiply(rot(1.5765,2,.003))
 const liftQ=p.bodyQ.clone().multiply(rot(.283,1.65,.391))
 const leave=ramp(.188,.5012,t),clear=ramp(.3389,.6921,t),take=ramp(.5616,.978,t)
 parked.lerp(outside,leave).lerp(vertical,clear)
 parkedQ.slerp(arcQ,leave).slerp(liftQ,ramp(.3384,.93,t))
 weapon.cursor.lerp(parked,1-take)
 weapon.q.slerp(parkedQ,1-take)
}

// Bring the *whole* receiver through the action before computing either
// socket. The off hand leaves the rail to support the vault and reacquires
// it on descent. The firing hand remains on the measured trigger grip.
function travelHold(p,m,weapon){
 const shape=p.travelShape
 if(!shape)return
 const {cursor,q}=weapon,t=p.traversal
 const w=shape.w*ramp(.25,.91,m.draw)
 if(w<.001)return
 let position,rotation
 if(t.kind==='vault'){
    const reach=shape.reach*w
    m.free=Math.max(m.free||0,reach)
    const raised=shape.load+.7*shape.fly
    position=p.chest.clone().add(V(-.236-.079*reach,-.119-.043*shape.fly,.27-.063*reach))
    const over=ramp(-.74,.071,t.near)
    position.y+=over*Math.max(0,t.top+.161-position.y)
    rotation=rot(.223-.296*reach,-.188-.216*raised+.41*shape.catchStep,-.176-.207*reach)
 }else if(t.kind==='slide'){
    const side=t.side
    position=p.chest.clone().add(V(-.134,-.117,.261).applyQuaternion(rot(-.993*side)))
    rotation=rot(-(1.132+.384*shape.settle)*side,-.27-.173*shape.brake,-.129*side)
 }else{
    position=p.chest.clone().add(V(-.139-.043*t.localX*shape.strike,-.166,.253))
    rotation=rot(.392+.138*t.localX,.381+.183*shape.check,-.14-t.localX*.235*shape.strike)
    const e=p.travelEdge
    if(e){
       const yaw=Math.atan2(e.localX,e.localZ)
       const alongside=1-ramp(.691,1.09,e.near)
       const close=p.chest.clone().add(V(-.134,-.123,.193).applyQuaternion(rot(yaw)))
       position.lerp(close,alongside)
       rotation.slerp(rot(yaw+1.424,.51,-.11),alongside)
    }
 }
 cursor.lerp(position,w)
 q.slerp(rotation,w)
 if(t.kind==='vault'&&!t.fromPost&&!m.f.short&&t.prep<.946){
    const guard=arc(t.prep,.008,.381,.447,.946)
    const lift=ramp(.128,.704,t.prep)
    const room=rot(-.888,.741-1.05*lift,-.098)
    cursor.x-=.068*guard
    cursor.z-=.069*guard
    q.slerp(room,guard)
 }
}

// Rest the receiver closer to the jacket when the shoulder ray passes
// over a low rail. Leave the actual sight acquisition to the fire motor.
function approachEdge(p,m,weapon){
 const edge=p.travelEdge
 if(!edge||edge.top>1.26||m.guard?.w||m.draw<.79)return
 const w=(1-ramp(.429,m.f.heavy?1.325:1.104,edge.near))*(1-ramp(.107,.73,m.raise))*(1-m.load)*
   (1-(p.travelShape?.w||0))*ramp(.79,.988,m.draw)
 if(w<.001)return
 const yaw=Math.atan2(edge.localX,edge.localZ)
 const pose=at(p.chest,rot(yaw),V(-.154,-.162,.153))
 weapon.cursor.lerp(pose,w)
 weapon.q.slerp(rot(yaw+.384,m.f.short?.981:1.251,-.118),w)
}

// A low bumper is below the normal shoulder clearance ray. While raising
// the receiver, shorten the reach of both arms together until the actual
// shell clears its rim. Test the oriented cross sections of this weapon.
function clearRim(t,shell,cursor,q,assist){
 if(!shell||t.lost||t.near<.13)return
 const axis=V(t.localX,0,t.localZ),inverse=q.clone().invert()
 const along=axis.clone().applyQuaternion(inverse),up=V(0,1).applyQuaternion(inverse)
 const distance=t.near-cursor.dot(axis),height=t.top-cursor.y
 let draw=0
 for(let i=0;i<shell.length;i+=6){
    const x=shell[i],y=shell[i+1],z=shell[i+2],r=shell[i+3],h=shell[i+4],d=shell[i+5]
    const front=along.x*x+along.y*y+along.z*z+Math.abs(along.x)*r+Math.abs(along.y)*h+Math.abs(along.z)*d
    const low=x*up.x+y*up.y+z*up.z-Math.abs(up.x)*r-Math.abs(up.y)*h-Math.abs(up.z)*d
    draw=Math.max(draw,(front-distance+.022)*ramp(-.136,-.014,height-low))
 }
 if(draw>0){
    cursor.addScaledVector(axis,-draw)
    assist.addScaledVector(axis,-draw)
 }
}

// A draw can start upright and finish on one knee. Carry the entire
// receiver above the ground before either hand is bound to its socket.
function drawClearance(shell,cursor,q,assist,draw){
 if(!shell)return
 const up=V(0,1).applyQuaternion(q.clone().invert())
 let bottom=Infinity,reach=0
 for(let i=0;i<shell.length;i+=6){
    const y=shell[i]*up.x+shell[i+1]*up.y+shell[i+2]*up.z
    const span=Math.abs(up.x)*shell[i+3]+Math.abs(up.y)*shell[i+4]+Math.abs(up.z)*shell[i+5]
    bottom=Math.min(bottom,cursor.y+y-span)
    reach=Math.max(reach,Math.hypot(Math.abs(shell[i])+shell[i+3],
       Math.abs(shell[i+1])+shell[i+4],Math.abs(shell[i+2])+shell[i+5]))
 }
 // While only the firing hand carries it the handoff solver can still
 // pivot the long muzzle. Reserve its full swept radius during that arc.
 const lift=Math.max(0,.088-bottom,(reach+.057-cursor.y)*arc(draw,.14,.356,.676,.873))
 cursor.y+=lift;assist.y+=lift
}

// A magazine centre in hero-local space. Empty fingers open just before the
// shell is received and relax after seating. The hand follows this same path.
function magazine(p,f,m,state,pos,q,clear){
 const r=m.loadPhase
 const base=state.prop.magazine
 if(r<0||r>1||!base)return null
 const off=arc(r,.20,.334,.666,.78)
 const lower=arc(r,.287,.462,.49,.661)
 const axis=rot(.14*off,-.36*lower,.18*lower)
 const mag=at(pos,q,base)
 const drop=f.short?.087:.108
 mag.add(V(.018*off,-drop*off,.008*off).applyQuaternion(q))
 const pouch=at(p.base,p.hipsQ,V(.177,.028,.128))
 if(m.guard?.w){
   // Reload on the free side of the raised thigh. Lift the magazine
   // over the knee, then travel outboard to the belt before reseating.
   const c=m.guard
   const frame=rot(c.bearing.body)
   const stop=c.lower?V(.284,.073,.066):V(.261,.081,.09)
   pouch.lerp(at(p.base,frame,stop),c.w)
   const highL=!c.lower&&c.side<0
   if(highL)mag.lerp(p.o.sh,.161*off*c.w)
   const transit=4*lower*(1-lower)*c.w
   // Keep the elbow open at the midpoint. Crossing close to the
   // shoulder reverses the bend plane even with a smooth hand curve.
   const arch=c.lower?V(.216,c.side>0?.087:.041,.063):V(.085,.056,.038)
   const bypass=arch.applyQuaternion(frame).multiplyScalar(transit)
   mag.add(bypass)
   pouch.add(bypass)
 }
 mag.lerp(pouch,lower)
 const mq=q.clone().multiply(axis)
 if(r>=.2&&r<=.78){
    clear(p,state.prop,mag,mq,off)
    m.detached=off
    state.magHand=mag
    state.magRotation=mq
 }
 return at(mag,mq,f.short?V(.019,-.017,-.002):V(.019,-.022,.001))
}

// One continuous travel coordinate drives the butt, shoulder girdle, palms
// and bore. Integrate its critically damped response at the simulation rate.
// Extra travel from a sprint or a low guard takes time; a settled sight does
// not pay a second timer just because the trigger was pressed.
function carry(state,h,dt,draw,wall,focus){
 const reserve=state.fireReserve==null?0:.32+.4*clamp(state.fireReserve)
 const pressed=state.fireIntent||state.sighted
 const drive=pressed?1:Math.max(focus,clamp((state.fire||0)/.905))
 const sprint=clamp(state.sprint||0)
 // The drive starts while braking. Travel and the sprint inhibit already
 // delay a shot; applying the entire braking envelope twice loses a tap.
 const free=ramp(.51,.957,draw)*(1-.91*wall)*(1-(pressed?0:sprint))
 const goal=Math.max(reserve,drive)*free
 const pos=h.travel??reserve*free
 const velocity=h.velocity??0
 const seconds=Math.max(.03,state.liftSeconds||.06)
 const pulling=drive>reserve&&goal>pos
 const rate=pulling?3.18/seconds*Math.min(1,.45/Math.max(.001,1-pos)):sprint>.05||wall>.05?23:14
 const t=(velocity+rate*(pos-goal))*dt,decay=Math.exp(-rate*dt)
 h.travel=clamp(goal+(pos-goal+t)*decay)
 h.velocity=h.travel>0&&h.travel<1?(velocity-rate*t)*decay:0
 return ramp(0,.97,h.travel)
}

function movement(hero,state,h,dt){
 const driver=hero.driver
 const f=profiles[state.id]??profiles['02']
 const draw=clamp(state.draw??(state.stocked?0:1))
 const speed=clamp((state.speed||0)/4.4)
 const tr=clamp(state.turn||0,-5.3,5.3)
 const swing=(driver.stance?.phase??driver.runningCycle??0)*PI*2
 const clock=state.clock??driver.clock
 const grounded=state.grounded!==false
 const loadPhase=state.reload??-1
 const load=arc(loadPhase,.0,.165,.83,1)
 // Keep the centre line true while the shot gate is open. Move into
 // clearance faster than the remaining wall distance decays.
 const obstruction=clamp(((state.wallBlend||0)-.16)/.84)
 const wall=obstruction*(2-obstruction)
 const focus=clamp(state.aim??0)*(1-load)*(1-.82*wall)
 const raise=carry(state,h,dt,draw,wall,focus)*(1-load)
 // Free aim and cover use the same physical scale for a sudden view turn.
 // Bound only the body-space request; the player's lens remains immediate.
 let pitch=clamp(state.pitch||0,-1.22,1.22),yaw=clamp(turn(state.yaw||0),-1.25,1.25)
 if(!state.cover&&h.bearing){
   const dx=yaw-h.bearing.yaw,dy=pitch-h.bearing.pitch
   const arc=Math.hypot(dx,dy),step=dt*(f.short?14.5:f.heavy?9.45:11.7)
   if(arc>step){
     yaw=h.bearing.yaw+dx*step/arc
     pitch=h.bearing.pitch+dy*step/arc
   }
 }
 h.bearing={yaw,pitch}
 const lift=ramp(.03,.63,draw)
 h.walk=follow(h.walk??0,speed,dt,speed>(h.walk||0)?12:15)
 h.side=follow(h.side??0,clamp((state.side||0)/2,-1,1),dt,12)
 h.turning=follow(h.turning??0,tr,dt,11)
 h.run=follow(h.run??0,clamp(state.sprint||0)*(1-raise)*(1-load),dt,16)
 h.air=follow(h.air??0,grounded?0:1,dt,16)
 h.land=grounded&&!h.ground&&h.ground!=null?1:(h.land||0)*Math.exp(-14*dt)
 h.ground=grounded
 const kick=clamp(state.kick||0,0,2.6)
 const reach=arc(draw,.0,.25,.34,.65)
 return {f,dt,lift,draw,reach,focus,wall,raise,load,loadPhase,kick,side:h.side,speed:h.walk,
   pitch,yaw,
   turning:h.turning,run:h.run,air:h.air,land:h.land,
   sway:Math.sin(swing-.39)*h.walk,bob:Math.sin(swing*2+.78)*h.walk,breath:Math.sin(clock*2.37)}
}

function fingers(i,m){
 const right=i===0
 const reload=arc(m.loadPhase,.04,.2,.78,.91)
 const hold=right?ramp(.075,.40,m.draw):ramp(.45,.87,m.draw)
 const index=.35+.16*m.focus+.43*clamp(m.kick*2)+.185*m.wall
 const shape=right?[.96,index,.99,1.02,1]:[.94,.87+.14*reload,.94,.98,.99]
 const open=[.99,.44,.68,.92,1.05]
 const relax=Math.max(m.shed||0,!right?m.free||0:0)
 const loose=!right&&m.free>0?[.76,.463,.548,.679,.787]:[.72,.24,.35,.41,.49]
 return {curl:shape.map((t,j)=>mix(mix(open[j],t,hold),loose[j],relax)),spread:mix(mix(.032,right?.046:.016,hold),.057,relax),thumb:mix(mix(-.16,right?-.048:-.026,hold),-.21,relax)}
}

export function makePose(hero){
 const sleeve=sleeveFrames(hero),touch=gloveSupport()
 const clearPart=magazineClearance(),face=faceClearance(),handoff=createCarrySpace()
 let h={},m=null,grasp=0
 const reset=()=>{h={};m=null;grasp=0;face.reset();handoff.reset()}
 function before(p,t,dt,state){
   state.magHand=state.magRotation=null
   state.weaponAligned=false
   const prop=state.prop
   if(!state.active||!prop?.root){reset();return}
   m=movement(hero,state,h,dt)
   const cover=stance(state,m,h)
   const {f,draw,loadPhase,reach,raise,focus}=m
   composeChest(p,f,m,h)
   if(cover)adjustBody(p,m,h,cover,hero.profile)
   if(p.traversal)traversalBody(p,p.traversal,hero.profile,dt)
   const weapon=ready(p,f,m,prop)
   adjustHold(p,m,state,weapon)
   if(p.travelEdge)approachEdge(p,m,weapon)
   if(p.traversal)travelHold(p,m,weapon)
   if(m.guard?.w&&draw<1){
     const held={cursor:weapon.cursor.clone(),q:weapon.q.clone()}
     aroundShoulder(p,f,m,weapon)
     coveredDraw(p,m,weapon,held,prop,t)
   }else aroundShoulder(p,f,m,weapon)
   const {cursor,q}=weapon
   // Crossing from a vertical carry to a low guard can sweep through a
   // quaternion pole. Bound the complete rigid assembly before computing
   // either hand, retaining the authored release and holster trajectories.
   // Final clearance may still divert it; the trigger verifies that result.
   const carried=Math.max(ramp(.72,.97,draw),p.traversal?ramp(.032,.151,draw):0)*(1-(m.shed||0))
   if(h.weapon===prop&&carried>0){
     const prior=prop.root.quaternion
     const receiving=p.traversal?mix(.56,1,ramp(.381,.696,draw)):1
     const change=q.angleTo(prior),limit=dt*(f.short?20.8:f.heavy?16.9:18)*receiving
     if(change>limit)q.slerp(prior,carried*(1-limit/change))
   }
   if(h.weapon!==prop)handoff.reset()
   h.weapon=prop
   const lockR=ramp(.0,.335,draw)
   const lockL=ramp(.31,.896,draw)
   const cradle=ramp(.62,.951,draw)
   const transfer=arc(loadPhase,.032,.189,.782,.953)
   const support=V()
   const guide=foreEnd(prop,m,support)
   const reachMax=hero.grip.upper+hero.grip.lower
   const assist=at(cursor,q,support)
   const delta=assist.clone().sub(p.o.sh)
   // When the arms approach full extension, first let the supporting hand
   // float a little on the forward surface, then take the remainder out
   // of the rear shoulder. No scale changes or per-link elongation.
   const margin=reachMax+(f.short?.009:.028-.044*(m.crossShoulder||0))
   if(!f.short&&delta.length()>margin){
     const tangent=V(0,0,1).applyQuaternion(q)
     const dot=delta.clone().normalize().dot(tangent)
     const travel=Math.max(0,support.z-.215+.038*ramp(.25,.73,-m.yaw)+(m.handShift||0))
     const slide=clamp((delta.length()-margin)/Math.max(.45,dot),0,travel)
     if(guide){
       guide.point(support,support.z-slide,m.brace)
       assist.copy(support).applyQuaternion(q).add(cursor)
     }else assist.addScaledVector(tangent,-slide)
     delta.subVectors(assist,p.o.sh)
   }
   const d=delta.length()
   if(d>margin){
     const fix=delta.multiplyScalar(-(d-margin)*cradle*(1-transfer)*(1-(m.free||0))*(1-(m.shed||0))*(1-(m.regrip||0))/d)
     cursor.add(fix);assist.add(fix)
   }
   if(p.traversal&&draw<.957)drawClearance(prop.shell,cursor,q,assist,draw)
   face.clear(p,prop,weapon,assist,ramp(.54,.944,draw)*(1-(m.shed||0)),dt)
   if(cover)clearHold(m,state,weapon,assist)
   if(p.traversal?.kind==='vault')clearRim(p.traversal,prop.shell,cursor,q,assist)
   else if(p.travelEdge&&draw>.89&&m.raise<.51&&!m.load&&
      (p.traversal?.kind==='evade'||!(cover?.w>.012))){
     clearRim(p.travelEdge,prop.shell,cursor,q,assist)
   }
   prop.root.position.copy(cursor)
   prop.root.quaternion.copy(q)
   const requested=V(0,0,1).applyQuaternion(rot(state.yaw||0,-(state.pitch||0)))
   const forward=V(0,0,1).applyQuaternion(q)
   state.weaponAligned=draw>.98&&(raise>.99||cover?.out>.95)&&
     forward.dot(requested)>=Math.cos((state.weaponTolerance??2.5)*PI/180)
   if(draw<.00001&&!cover?.w){grasp=0;return}
   const rightGoal=cursor.clone()
   const rightSweep=arc(draw,.012,.15,.17,.35)
   rightGoal.x-=.091*rightSweep
   rightGoal.y-=.032*rightSweep
   const palmL=at(p.chest,p.bodyQ,V(.197,-.204,.287))
   if(cover?.w&&draw<1){
     // The non-firing hand waits above the raised thigh. Project its
     // receiving pocket in yaw space; chest pitch would put it in the knee.
     const loose=V(.098,-.117,.206).applyQuaternion(rot(cover.bearing.body)).add(p.o.sh)
     palmL.lerp(loose,cover.w)
   }
   palmL.lerp(assist,cradle)
   const loose=arc(draw,.31,.55,.65,.91)
   palmL.y-=.057*loose
   const mag=magazine(p,f,m,state,cursor,q,clearPart)
   if(mag)palmL.lerp(mag,transfer)
   // The release arc starts after the magazine has seated. Keep the
   // contact independent of the frame at which the transfer ends.
   const pull=arc(loadPhase,.037,.105,.14,.199)+arc(loadPhase,.781,.842,.855,.953)
   palmL.x+=.041*pull
   palmL.y-=.061*pull
   const rightAxis=V(.035,1,f.handle).normalize().applyQuaternion(q)
   const leftAxis=(f.short?V(.11,1,.162):V(.185,.62,1)).normalize().applyQuaternion(q)
   if(transfer>0)leftAxis.lerp(V(.16,1,.105).normalize().applyQuaternion(state.magRotation||q),transfer).normalize()
   const spine=rot(m.yaw*.36)
   const rightPole=V(-.54-.41*reach-.164*focus,-1+.42*reach,-.64+.12*raise).applyQuaternion(spine)
   const cast=arc(draw,.006,.158,.53,.79)
   if(cast>0)rightPole.lerp(V(-1.9488,-.2475,-.29-2.4645*ramp(.4353,.7798,draw)),cast)
   const leftPole=V(.68+.1*m.speed-.2*raise,-1,-.4-.22*transfer).applyQuaternion(spine)
   adjustPalms(p,m,{rightGoal,rightAxis,rightPole,leftGoal:palmL,leftAxis,leftPole,weaponQ:q})
   const open=arc(loadPhase,.075,.149,.165,.223)+arc(loadPhase,.744,.826,.84,.963)
   const squeeze=(f.fore-.36*loose)*(1-.42*open)
   setTarget(t[0],lockR,rightGoal,rightAxis,rightPole,(.945-.31*rightSweep)*(1-(m.shed||0)))
   const supportGrip=mix(squeeze,.282-.174*(m.plant||0),m.free||0)*(1-(m.shed||0))
   setTarget(t[1],lockL,palmL,leftAxis,leftPole,supportGrip)
   contactFrames(t,m,prop,transfer)
   sleeve(t,cover,draw,prop,m.free||0)
   // Driving the arm and locking its palm to the prop are separate tasks.
   // On a wall transfer the free hand follows a bounded two-link arc; it
   // can still be returning after the authored release weight reaches zero.
   const held=1-(m.shed||0)
   const seated=cradle*(1-transfer)*(1-(m.free||0))*held
   const catching=!!t[1].releaseArc
   h.capture=catching?0:Math.min(1,(h.capture??1)+dt*16)
   // The support palm releases the weapon before accepting a separate
   // object. Its world-space grip stays loaded without coupling the wrists.
   const carriedPart=arc(loadPhase,.132,.196,.782,.856)*held*lockL
   p.humanTask={
     surfaces:touch(t[1],state.cover,cover,dt),
     load:handoff.collision(prop,draw,held),hands:[lockR,lockL],lock:[lockR*held*(1-rightSweep),seated*soft(h.capture)],
     attachment:[0,carriedPart],
     trunk:Math.max(lockR,cover?.w||0),brace:cover?.w||0
   }
   grasp=lockR
 }
 function after(p,dt,state){
   if(!m||!state.active||(!m.guard?.w&&grasp<=.0001)||!p.contacts)return
   face.commit(p)
   p.tpsHandLock=grasp
   const [right,left]=p.contacts
   right.fingerPose=fingers(0,m)
   if(m.draw>.31||m.guard?.w)left.fingerPose=fingers(1,m)
   // Never leave a grip behind during an abrupt direction change.
   const root=state.prop.root
   const tolerance=.000001
   if(m.draw>=.32&&right.gap>tolerance&&(m.shed||0)<1){
     const miss=right.centre.clone().sub(right.goal).multiplyScalar(grasp*(1-(m.shed||0)))
     root.position.add(miss)
     if(state.magHand)state.magHand.addScaledVector(miss,1-m.detached)
   }
   if(state.magHand&&m.detached>0)
     state.magHand.addScaledVector(left.centre.clone().sub(left.goal),m.detached)
   // The constrained socket and the actual elbow are now known. Route
   // only the remaining free axes before final glove and wall checks.
   handoff.project(p,state.prop,m.guard,m.draw,dt)
   fingerContact(p,m,state.prop)
   measure(p,m,state,state.prop)
 }
 return {before,after,reset}
}


