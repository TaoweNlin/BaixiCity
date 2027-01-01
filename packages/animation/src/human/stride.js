import {Vector3,Quaternion,Euler} from 'three'
import {clamp,lerp,smoothstep as ramp} from '@arcforge2/core'
import {createTransfer} from './transfer.js'
import {createOccupation} from './occupation.js'
import {createFootprint} from './surface.js'
import {readHuman,projectHuman} from './projection.js'

const D=Math.PI/180,twopi=2*Math.PI
const V=(x=0,y=0,z=0)=>new Vector3(x,y,z)
const sides=['R','L']
const up=V(0,1)
const fade=(value,to,h,k)=>lerp(value,to,-Math.expm1(-k*h))
const soleAxes=[1,.136,1]
const orientAxes=[1,.69,.88]

// Measure clearance along the local floor normal. A loaded heel, flat
// sole and raised heel have different support points on the same last.
function soleClearance(d,foot){
   const {normal,rotation,position}=foot
   const r=foot.down.copy(normal).applyQuaternion(foot.inv.copy(rotation).invert())
   let y=Infinity
   for(const v of d.sole)y=Math.min(y,r.y*v.y+r.z*v.z)
   return (normal.dot(position)-foot.surface+y-Math.abs(r.x)*d.soleWidth*.793)/normal.y
}
// Anticipate the actual top edge with the oriented shoe hull. A tucked
// leg can reach an ankle stop while its nominal target still clears.
// The same floor projection used for a planted sole resolves that error.
function transitSurface(d,f,t){
   if(t.kind!=='vault'||t.lost||t.cancel)return -t.lift
   let gap=Infinity
   for(const v of d.sole){
      const site=f.tmp2.copy(v).applyQuaternion(f.rotation).add(f.position)
      const station=site.x*t.localX+site.z*t.localZ
      gap=Math.min(gap,Math.max(t.near-station,station-t.near-t.depth))
   }
   const cover=1-ramp(.043,.211,gap)
   return lerp(-t.lift,t.top+.023,cover)
}
function guardToe(d,foot,edge){
   if(!edge||edge.near>.52||foot.position.y>edge.top+.1)return
   const {localX:x,localZ:z}=edge
   let toe=0
   for(const v of d.sole){
      const p=foot.tmp2.copy(v).applyQuaternion(foot.rotation)
      toe=Math.max(toe,p.x*x+p.z*z)
   }
   const over=foot.position.x*x+foot.position.z*z+toe+.017-edge.near
   if(over<=0)return
   foot.position.x-=x*over;foot.position.z-=z*over
}
function sensor(name){
 return {body:'foot'+name,position:V(),rotation:new Quaternion(),normal:V(),inv:new Quaternion(),down:V(),
    scale:soleAxes,angular:orientAxes,weight:0,orient:0,anchor:V(),travel:V(),held:false,valid:false,
    surface:0,gap:0,arc:0,angles:new Euler(0,0,0,'YXZ'),heel:0}
}
function assess(d,foot,leg,plane,enabled){
   foot.position.copy(leg.ankle)
   foot.rotation.copy(leg.q)
   foot.normal.copy(enabled?plane.normal:up)
   foot.surface=0
   if(enabled){
      // The terrain solver already sampled the footprint incl. curbs.
      // Reuse its support plane in local coordinates.
      foot.surface=(soleClearance(d,foot)-plane.clear)*foot.normal.y
   }
   foot.gap=soleClearance(d,foot)
}
// Solve the minimum heel roll on a long trailing plant. With the foot
// flat, an ankle stop can otherwise force a flexed knee suddenly straight.
// Estimate tibial inclination with the measured two-link lengths. As the
// heel rises the effective length changes, so re-evaluate the shoe profile.
function releaseHeel(f,rig,dt){
   const d=rig.profile,p=f.position,hip=rig.byName[f.body].parent.parent.pos
   const {thigh:a,shin:b}=d
   const angles=f.angles.setFromQuaternion(f.rotation,'YXZ')
   const source=angles.x,original=p.y,old=f.gap
   // Resolve reach in the longitudinal plane of this shoe. During a
   // sidestep or pivot it may be almost normal to the capsule heading.
   const s=Math.sin(angles.y),c=Math.cos(angles.y)
   const dx=hip.x-p.x,dz=hip.z-p.z,along=dx*s+dz*c
   const fold=ramp(.105,.346,d.neutral-hip.y)
   const w=(1-ramp(.028,.166,old))*ramp(.022-.238*fold,.146-.145*fold,along)
   let add=0
   if(w>.001&&source<1.33){
      for(let j=0;j<3;j++){
         const height=hip.y-p.y
         const length=clamp(Math.hypot(dx,height,dz),.24,a+b-.0001)
         const knee=Math.acos(clamp((length*length-a*a-b*b)/(2*a*b),-1,1))
         const joint=Math.acos(clamp((length*length+b*b-a*a)/(2*length*b),-1,1))
         const shaft=Math.atan2(along,height)+joint
         const reserve=D*(19.5+15.5*ramp(.16,1.24,knee))
         const need=shaft-reserve-source
         add=w*clamp(.5*(need+Math.hypot(need,.025)),0,.72)
         angles.x=source+add;f.rotation.setFromEuler(angles)
         p.y+=old-soleClearance(d,f)
      }
   }
   // Limit the absolute heel trajectory, not the correction. An authored
   // roll that catches up to a raised heel must consume the offset, or
   // the two rotations add up to an impossible toe stand.
   const prior=f.valid?f.heelPitch:source+add
   const extra=clamp(add,0,Math.max(0,1.318-source))
   const target=clamp(source+extra,prior-dt*11.2,prior+dt*11.8)
   f.heelPitch=source+clamp(target-source,0,extra)
   f.heel=f.heelPitch-source
   if(add||f.heel){
      angles.x=source+f.heel;f.rotation.setFromEuler(angles)
      p.y=original
      p.y+=old-soleClearance(d,f)
   }
}
function feetTargets(rig,feet,driver,context,terrain,root,yaw,dt,braking,transfer,catching){
 const d=rig.profile
 const v=driver.moveSpeed,air=!driver.grounded
 const sliding=context.travelShape?.skid>.095
 for(const [i,f] of feet.entries()){
    const leg=i?context.left:context.right
    assess(d,f,leg,terrain.feet[i],terrain.active&&!air)
    if(!air&&!context.coverFit&&context.travelEdge)guardToe(d,f,context.travelEdge)
 }
 const pivot=Math.abs(driver.turnRate)>1.8
 const time=braking?v/braking:v<.047?0:1
 const walking=v<=1.76&&(driver.peakPace||0)<2.13&&!driver.flight
 // Start retiming the downward half of the free leg *before* the old
 // toe lifts. Waiting until both feet are off the floor can leave only
 // one frame for a tenth of a metre of vertical travel.
 for(const [j,f] of feet.entries()){
    if(air||pivot||walking||time>.132||!braking&&v>.045||f.gap<.002||f.gap>f.arc+.006&&v<.01)f.incoming=false
    const other=feet[1-j]
    if(!air&&!pivot&&braking>=14&&time<=.131&&time>.036&&f.valid&&!f.held&&
       f.gap<Math.min(.321,.038+time*2.14)&&f.gap<f.arc-.17*dt&&f.position.z>-.32&&
       f.position.z>other.position.z-.072&&other.position.z<-.16)f.incoming=true
    if(f.incoming){
       const mix=1-ramp(.007,.126,time)
       const lower=Math.min(f.gap*mix,Math.max(0,f.gap-f.prevGap+dt*4.15))
       f.position.y-=lower
       f.lowered=f.gap
       f.gap=soleClearance(d,f)
    }else f.lowered=undefined
 }
 const nearest=Math.min(feet[0].gap,feet[1].gap)
 // Predict the support exchange from the measured deceleration. Select a
 // single incoming leg. The rising heel must not steal the plant halfway
 // through the catch. Keep the new anchor until load is transferred.
 let chosen=-1
 for(const [j,f] of feet.entries()){
    if(air||v>3.85||nearest<.0038||!braking&&v>.45)f.catching=false
    if(f.catching)chosen=j
 }
 if(chosen<0&&!air&&(time<.126||walking)&&nearest>=.0038){
    let best=Infinity
    for(const [j,f] of feet.entries()){
       const descend=f.valid?clamp((f.gap-f.arc)/dt,-2,2):0
       const score=f.gap+.028*descend+.42*Math.max(0,-f.position.z-.19)+.19*Math.max(0,f.position.z-.33)-(f.held&&f.position.z>-.34?.047:0)-(f.incoming?.087:0)
       if(pivot&&f.gap>.057||f.gap>.262)continue
       if(score<best){best=score;chosen=j}
    }
    if(chosen>=0)feet[chosen].catching=true
 }
 for(const [j,f] of feet.entries()){
    f.arc=f.lowered??f.gap
    if(f.catching){
       const pressure=f.held||walking?1:f.incoming?0:1-ramp(.008,.124,time)
       const z=f.position.z
       f.position.z=lerp(z,clamp(z,-.346,.288+v*Math.min(.126,time)*.5),pressure)
       f.position.y-=f.gap*pressure
       f.gap=soleClearance(d,f)
    }
    // Release a catch into the planned return arc with finite lift speed.
    if(!air&&f.valid&&f.prevCatch&&!f.catching&&!f.incoming&&f.gap>f.prevGap+dt*1.06){
       const gap=f.prevGap+dt*1.06
       f.position.y-=f.gap-gap;f.gap=gap
       f.prevCatch=true
    }else f.prevCatch=f.catching||f.incoming
    if(!air&&f.gap<.001){f.position.y-=f.gap;f.gap=0}
    if(!air)releaseHeel(f,rig,dt)
    else {f.heel=0;f.heelPitch=f.angles.setFromQuaternion(f.rotation,"YXZ").x}
 }
 // A sliding heel and folded rear toe still carry normal pressure. Only
 // tangential anchoring is released while they are moving under friction.
 const staticContact=!air&&!sliding
 transfer.plan(feet,rig,root,yaw,v,staticContact,dt)
 for(const f of feet){
    const gap=f.gap
    const planned=staticContact&&f.gap<.0038
    const catchLoad=planned&&!f.held&&catching&&time<.127
    const priorPin=f.contact.local.copy(f.pin)
    const loaded=transfer.anchor(f,root,yaw,planned,dt,staticContact,catchLoad)
    if(loaded)f.gap=0
    if(loaded||f.gap!==gap)f.position.y+=f.gap-soleClearance(d,f)
    const pressure=air?0:1-ramp(.002,.076,f.gap)
    f.support=loaded||pressure>.94
    const confidence=pressure*pressure
    f.weight=lerp(24,2740,confidence)
    f.orient=lerp(1.1,15.3,confidence)
    let low=Infinity
    for(const pad of d.sole){
       const height=f.down.y*pad.y+f.down.z*pad.z
       if(height<low){low=height;f.pin.copy(pad)}
    }
    f.pin.z=lerp(.044,f.pin.z,ramp(.001,.008,Math.abs(f.down.z)))
    f.pin.x= -clamp(f.down.x/.033,-1,1)*d.soleWidth*.793
    const patch=f.contact
    // Coordinate the ankle and the loaded material point. Horizontal
    // no-slip applies at the bottom of the shoe, not at the malleolus.
    if(!f.valid||!loaded)priorPin.copy(f.pin)
    patch.weight=loaded?14100:0
    if(loaded)f.weight=151
    f.prevGap=gap;f.valid=true
 }
}
function pump(k,q,side,phase,weight,sprint,curve){
 const sideSign=side==='R'?-1:1
 const u=k.byName['arm'+side].first,c=k.byName['clavicle'+side].first
 const e=k.byName['fore'+side].first,w=k.byName['hand'+side].first
 const wave=-Math.cos(twopi*(phase-.016))
 const pass=Math.sin(twopi*(phase-.016))
 const forward=Math.max(0,wave)
 const free=1-wave*wave
 const blend=(i,x,m=1)=>q[i]=lerp(q[i],D*x,weight*m)
 blend(c,2.4+4.2*wave+1.4*pass, .89)
 blend(c+1,.7+2.1*forward-1.3*pass,.78)
 blend(u,1.3+4.95*sprint+(36.5+10.3*sprint)*wave+1.4*pass)
 blend(u+1,17.7+3.15*sprint+5.2*free-3.1*wave+2.6*sideSign*curve)
 blend(u+2,-4.5-1.1*sprint+1.1*wave+2.7*pass)
 blend(e,78+5*sprint+(19+4*sprint)*wave-3.15*pass)
 blend(e+1,32.5-6.3*wave+4.7*pass,.77)
 blend(w,1.25-4.6*wave+.88*pass,.9)
 blend(w+1,2.7*wave-.7+2.3*pass,.9)
}
// The inverse of a nearly straight elbow has no unique bend plane.
// Transport that plane from the previous frame while letting the radius
// take up the remaining wrist motion. Do not swap elbow solutions.
function transport(k,q,previous,side,valid,h){
 const u=k.byName['arm'+side].first,e=k.byName['fore'+side].first
 const m=ramp(4*D,28*D,q[e])
 const spin=q[u+2]+q[e+1],before=valid?previous[u+2]:-18*D
 const ideal=lerp(-18*D,q[u+2],m)
 const next=before+clamp(ideal-before,-h*(3+6*m),h*(3+6*m))
 q[u+2]=next
 q[e+1]=valid?previous[e+1]+clamp(spin-next-previous[e+1],-h*9,h*9):spin-next
 q[e]=Math.hypot(q[e],(1-m)*7.8*D)
}
function adapt(k,q,a,balance){
 const {moveSpeed:v,grounded}=a
 const arrival=!grounded&&a.flight?a.flight.drop*a.flight.alignment:0
 const driven=grounded?(a.runMix||0):arrival*(a.flight?.pace||0)
 const sprint=ramp(4.12,6.45,v)
 const ground=grounded?1:0
 const cycle=arrival>0?.5*a.flight.lead:(a.runningCycle||0)
 const lead=balance.start,brake=balance.stop,steer=balance.steer
 const body=q[4]+q[7]+q[10]
 // Share changes in trunk pitch over the links. During the loading
 // half-cycle lean into acceleration. Settle back on the braking leg.
 const oldHead=body+q[13]+q[16]
 const lean=lerp(body,D*(12.4+12.2*sprint-1.48*Math.cos(2*twopi*(cycle+.057))),driven)
 const bend=lean+D*(6.3*lead-7.4*brake+balance.impact*3.8)
 const change=bend-body
 q[4]+=change*.55;q[7]+=change*.26;q[10]+=change*.19
 q[5]*=1-.24*driven
 q[3]*=1-.16*driven
 q[6]*=1-.24*driven;q[9]*=1-.24*driven
 q[8]+=D*(-steer*3.7-.16*q[5]);q[11]-=D*steer*2.85
 q[6]+=steer*D*3;q[9]+=steer*D*4.6
 q[12]+=steer*D*3.1
 const look=lerp(oldHead,D*(3+4*sprint),driven)
 const offset=look-bend
 q[13]=lerp(q[13],offset*.57,.82);q[16]=offset-q[13]
 q[2]+=.016*lead-.028*brake
 q[1]-=.027*brake+.011*lead+.018*balance.impact
 for(const [i,side] of sides.entries()){
    pump(k,q,side,cycle+i*.5,driven,sprint,steer)
    const u=k.byName['arm'+side].first,e=k.byName['fore'+side].first
    const walk=ground*(1-driven)*ramp(.2,1.52,v)*(1-ramp(2,3.55,v))
    q[u+1]=lerp(q[u+1],15*D,.33*walk)
    q[e]=lerp(q[e],22*D,.13*walk)
 }
 return driven
}
// Relaxed wrists pass outside the garment; the leading hand approaches
// its own clavicle. Lateral targets are palm tasks, never wrist offsets.
// Shoulder and arm share the small change in parallel with leg contacts.
function swingTasks(k,tasks,q,p,drive,a){
 k.fk(q)
 for(const [j,side] of sides.entries()){
    const goal=tasks[2+j],hand=k.byName[goal.body],sign=j?1:-1
    goal.local=p.contacts[j].socket
    k.point(hand,goal.local,goal.position)
    const center=goal.position
    const sweep=ramp(.164,.485,center.z)
    const atHip=(1-ramp(.106,.226,Math.abs(center.z)))*(1-ramp(1.069,1.22,center.y))
    const lane=.237+.022*atHip-.126*sweep
    const x=sign*center.x
    const clear=.229+.027*atHip-.127*sweep
    const rise=.5*(clear-x+Math.hypot(clear-x,.012))
    center.x=sign*lerp(x+rise,lane,.75*drive)
    goal.weight=lerp(13,109,Math.max(drive,atHip))
    goal.scale[1]=goal.scale[2]=0
    if(j){
       const touch=clamp((a.restWatch||0)+(a.restHip||0),0,1)
       if(touch>.0001){
          center.lerp(p.contacts[j].centre,touch)
          goal.weight=lerp(goal.weight,232,touch)
          goal.scale[1]=goal.scale[2]=touch
       }
    }
 }
}
export function createStrideMotion(motor){
 const {rig:k}=motor,{profile:d}=k
 const ref=k.zeros(),root=V(),transfer=createTransfer(),footprint=createFootprint(d)
 const feet=sides.map(name=>Object.assign(sensor(name),{rot:new Quaternion(),yawQ:new Quaternion(),tmp:V(),tmp2:V(),pin:V(),recovery:V(),saved:V(),tail:0}))
 const lastRef=k.zeros(),source=k.zeros(),occupation=createOccupation(k)
 const tasks=feet.concat(sides.map(side=>({body:'hand'+side,position:V(),weight:1,scale:[1,0,0],from:k.byName['clavicle'+side].first})))
 for(const f of feet){
    f.contact={body:f.body,local:V(),position:V(),weight:0,scale:[1,0,1]}
    tasks.push(f.contact)
 }
 const occupied=tasks.concat(occupation.contacts)
 const history={curl:[.12,.12],valid:false,grounded:true,braking:0,start:0,steer:0,stop:0,impact:0}
 const drive={side:0,up:0,turn:0,forward:0}
 const last={x:0,z:0,vy:0,av:0,v:0,road:0,carriage:0}
 function reset(){
    history.curl.fill(.12);history.valid=false;history.start=history.stop=history.steer=history.braking=history.impact=0
    for(const f of feet){f.prevCatch=f.incoming=f.catching=f.valid=f.held=false;f.recovery.setScalar(0);f.tail=0;f.probe=null}
    motor.reset()
 }
 function resolve(p,a,state,terrain,h,frame){
    const t=history,turn=a.turnRate
    const yaw=frame?.yaw??a.yaw,cs=Math.cos(yaw),sn=Math.sin(yaw)
    const ax=t.valid?(a.vx-last.x)/h:0,az=t.valid?(a.vz-last.z)/h:0
    const adv=ax*sn+az*cs,diff=t.valid?(a.moveSpeed-last.v)/h:0
    const landing=t.valid&&a.grounded&&!t.grounded
    const impact=landing?clamp(-last.vy/6,0,1.36):0
    const accelerating=a.grounded?clamp(adv/24,0,1):0
    const decelerating=a.grounded?clamp(-diff/28,0,1):0
    t.start=fade(t.start,accelerating,h,accelerating>t.start?15:10)
    t.stop=fade(t.stop,decelerating,h,decelerating>t.stop?18:11)
    t.steer=fade(t.steer,clamp(turn*.116,-1,1)*ramp(.25,3.65,a.moveSpeed),h,18)
    t.impact=impact||fade(t.impact,0,h,14)
    t.braking=diff< -5?Math.min(38,-diff):0
    drive.side=clamp(ax*cs-az*sn,-31,31)*.43
    drive.forward=clamp(adv,-34,26)*.47
    drive.turn=t.valid?clamp((turn-last.av)/h,-112,112)*.33:0
    drive.up=impact*43
    drive.pace=clamp(Math.max(a.grounded?ramp(.5,3.96,a.moveSpeed):1,t.stop,Math.abs(turn)*.097),0,1)
    root.set(frame?.x??a.x,0,frame?.z??a.z)
    readHuman(k,p,ref)
    // The collision capsule follows the discrete sidewalk immediately.
    // Track the average support height in world space while stepping over
    // it. A level surface and a continuous grade need no suspension.
    const road=state.physics?.y??0,dy=road-last.road
    const uninterrupted=t.valid&&t.grounded&&a.grounded&&Math.abs(dy)<.245
    const rise=clamp(terrain.riseAhead||0,-.062,.062)
    const crossing=uninterrupted&&(Math.abs(rise)>.005||Math.abs(dy)>.025||Math.abs(last.carriage-last.road)>.001)
    const expected=terrain.gx*(state.physics?.vx||0)+terrain.gz*(state.physics?.vz||0)
    drive.level=crossing&&Math.abs(dy)>.021?-dy:0
    const predicted=last.carriage+clamp(expected*h,-.024,.024)
    const level=crossing?fade(predicted,road+.63*rise,h,18):road
    ref[1]+=clamp(level-road,-.065,.063)
    last.road=road;last.carriage=level
    // The lower body, joint envelopes and temporal state remain live as
    // hands acquire or release a task. Only the unconstrained fraction
    // of each chain inherits the locomotor's counter-swing.
    const trunk=clamp(p.humanTask?.trunk??0,0,1)
    if(t.valid)ref[3]+=twopi*Math.round((lastRef[3]-ref[3])/twopi)
    if(trunk)source.set(ref)
    const mix=adapt(k,ref,a,t)*(1-trunk)
    for(const side of sides)transport(k,ref,lastRef,side,t.valid,h)
    if(trunk){
       for(let i=0;i<18;i++)ref[i]=lerp(ref[i],source[i],trunk)
       for(const [j,side] of sides.entries()){
          const w=Math.max(trunk,p.humanTask.hands[j])
          const start=k.byName['clavicle'+side].first,end=k.byName['hand'+side].first+2
          for(let i=start;i<end;i++)ref[i]=lerp(ref[i],source[i],w)
       }
    }
    lastRef.set(ref)
    if(trunk<1)swingTasks(k,tasks,ref,p,mix,a)
    else {
       // In a fully occupied stance the reference can face any direction
       // around the torso, including away from the steering capsule.
       k.fk(ref)
       tasks[2].weight=tasks[3].weight=0
    }
    if(trunk)occupation.fit(p,mix,tasks)
    feetTargets(k,feet,a,p,terrain,root,yaw,h,t.braking,transfer,landing||t.stop>.154||t.impact>.18)
    if(a.grounded){
       for(let i=0;i<2;i++)footprint.fit(feet[i],terrain.feet[i],state,h)
    }else for(const f of feet)f.probe=null
    for(const f of feet){
       const plane=f.plane??={normal:f.normal,cloud:d.sole,width:d.soleWidth*.793}
       plane.strength=a.grounded?46200:0
       plane.sliding=p.travelShape?.skid>.095
       const floor=soleClearance(d,f)-f.gap
       // An unloaded shoe tracks the swing as a soft goal. A straight
       // leg cannot instantly satisfy its full lift as a hard floor.
       // Keep clearance for a folded heel, and the full measured obstacle
       // clearance when negotiating a step or an incline.
       const clearance=terrain.active?.045:plane.width*ramp(.18,.32,d.neutral-f.hip.y)
       plane.height=f.surface+f.normal.y*(floor+clamp(f.gap,0,clearance))
       plane.unilateral=!f.held
       if(!a.grounded&&p.traversal){
          plane.height=transitSurface(d,f,p.traversal)
          plane.strength=46200
          f.weight=lerp(f.weight,149,p.travelShape.w)
       }
       if(f.held)f.contact.position.copy(f.contact.local).applyQuaternion(f.rotation).add(f.position)
    }
    drive.attachment=p.humanTask?.attachment||null
    drive.load=p.humanTask?.load||null
    if(drive.load?.guidance){
       const index=drive.load.body==='handR'?0:drive.load.body==='handL'?1:-1
       if(index>=0)drive.load.at=p.contacts[index].socket
    }
    const q=motor.solve(ref,trunk?occupied:tasks,h,drive)
    for(const f of feet)transfer.reconcile(f,k.byName[f.body])
    last.x=a.vx;last.z=a.vz;last.vy=a.vy;last.av=turn;last.v=a.moveSpeed
    t.grounded=a.grounded;t.valid=true
    const grips={}
    for(const [i,side] of sides.entries()){
       const hand=p.contacts[i]
       // Transport the authored grip axis with the projected palm. A
       // trailing hand relaxes a little, without straightening all four
       // fingers on the same tick when the steering mode changes.
       const axis=hand.axis.clone().applyQuaternion(hand.palm.clone().invert()).applyQuaternion(k.byName['hand'+side].q)
       const body=k.byName['hand'+side].pos,lead=ramp(.03,.42,body.z)
       const carry=clamp(Math.max(mix,t.stop*.72,t.start*.67),0,1)
       const goal=lerp(hand.close,.481+.115*lead+.064*ramp(3.9,6.45,a.moveSpeed),carry)
       const close=t.curl[i]=fade(t.curl[i],goal,h,24)
       const shape=hand.fingerPose||{curl:[.96,.54+.39*carry,.73+.29*carry,.94+.073*carry,1.052],
          spread:.037-.021*carry,thumb:-.153+.09*carry}
       const w=trunk?occupation.load[i]:0
       grips[side]={socket:hand.socket,close:lerp(close,hand.close,w),axis,fingerPose:shape,
          pad:hand.pad,goal:w>0?hand.goal:null}
    }
    projectHuman(k,q,p,grips)
    p.displace=p.base.clone();p.displace.y=0
    p.mount=p.base.clone();p.axisQ=p.hipsQ.clone()
    p.dir=V(0,0,1).applyQuaternion(p.bodyQ)
    p.grip=p.contacts[0].centre.clone()
    p.strideFit=1
    return p
 }
 return {resolve,reset,history,motor,feet}
}
