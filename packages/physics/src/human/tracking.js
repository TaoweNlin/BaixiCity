import {massSystem} from './inertia.js'
import {factor,solve} from './algebra.js'
import {vec,quat,clamp,wrap} from './skeleton.js'
import {admissible} from './limits.js'
import {createTaskSolver} from './tasks.js'
import {createJointSystem} from './joint-system.js'

// A driven character has a prescribed path, including its airborne root.
// Integrate dynamics in the moving frame, not an independent falling body.
// Residual acceleration is carried through the entire articulated inertia
// matrix. The motor supplies feed-forward on the intentional stride. The
// rest (including a start, impact or turn) loads damped joint springs.
// Foot and collision constraints are applied in the same coordinates.
export function createStrideMotor(rig,{compiled=true}={}){
 const {dims:n,dofs,zeros}=rig
 const system=compiled?createJointSystem(n):null
 const mass=massSystem(rig),ik=createTaskSolver(rig,system),g=vec()
 const q=zeros(),goal=zeros(),old=zeros(),delta=zeros(),speed=zeros(),rhs=system?.rhs??zeros(),vel=zeros()
 const moving=zeros(),base=zeros(),rate=zeros(),stiff=zeros(),extent=zeros(),gain=zeros()
 const lo=zeros(),hi=zeros(),corr=zeros(),next=zeros(),M=system?.matrix??new Float64Array(n*n)
 const interval={min:zeros(),max:zeros()},diag=ik.weights.slice()
 const reserve={min:zeros(),max:zeros()}
 const stopSpeed=Float64Array.from(dofs,(d,i)=>i<3?(i===1?4.81:2.75):i===3?16.9:i<6?8.7:i<18?8.25:
    /^(thigh|shin|foot)/.test(d.body.id)?28.3:0)
 // A global pose can move an extremity much faster than any one of its
 // links. Bound that compound motion in the same solve as the contacts.
 const motion=[],angularMotion=[]
 for(const side of ['L','R']){
    const from=rig.byName['thigh'+side].first
    motion.push({body:rig.byName['shin'+side],from,v:7.81,w:1320,p:vec()})
    for(const [bone,omega,orient] of [['thigh',27,95],['foot',31,42]]){
       const body=bone+side
       angularMotion.push({link:rig.byName[body],last:quat(),omega,
          target:{body,from,rotation:quat(),orient}})
    }
 }
 const contactPoint=vec(),down=vec(),safeSite=vec(),inverse=quat()
 const patches=[]
 // Compare the loaded material point and the support plane separately:
 // heel roll changes the lowest tread vertex even with zero slip.
 function offSupport(t){
    const b=rig.byName[t.body],plane=t.plane,axis=plane.normal
    down.copy(axis).applyQuaternion(inverse.copy(b.q).invert())
    let depth=Infinity
    for(const v of plane.cloud)depth=Math.min(depth,v.dot(down))
    depth+=b.pos.dot(axis)-Math.abs(down.x)*(plane.width||0)-plane.height
    if(!t.weight)return depth<-.00024
    if(Math.abs(depth)>.00017)return true
    rig.point(b,t.local,contactPoint)
    safeSite.subVectors(t.position,contactPoint)
    return safeSite.lengthSq()-Math.pow(safeSite.dot(axis),2)>1.44e-8
 }
 function closeSupports(tasks){
    patches.length=0
    for(const t of tasks){
       if(!t.plane?.strength||!t.contact)continue
       const {contact,plane}=t
       const patch=contact.closure??={body:t.body,from:rig.byName[t.body].parent.parent.first,
          local:contact.local,position:contact.position,scale:contact.scale,plane}
       patch.weight=contact.weight
       patches.push(patch)
    }
    if(patches.some(offSupport))ik.fit(q,q,patches,{prior:diag,passes:5,damping:.0006,inertia:0,self:false,bounded:true,amount:.995})
 }
 // Recheck after the leg speed projection. When a knee and ankle are
 // both at their stops the planted shoe can be unreachable even with
 // a legal leg pose. Let the pelvis yield vertically by at most 4 mm.
 // Keep its horizontal position and orientation locked, and solve both
 // soles at once so one cannot repair its contact at the other's cost.
 const supportRange={min:zeros(),max:zeros()}
 supportRange.min.fill(-Infinity);supportRange.max.fill(Infinity)
 const closureMotion=angularMotion.map(t=>({
    body:t.link,rotation:t.last,from:t.target.from,omega:t.omega,w:t.target.orient
 }))
 const finishRules={motion:closureMotion,prior:diag,interval:supportRange,passes:8,damping:.0006,inertia:0,self:false,bounded:true,amount:.87}
 // Velocity limiting can push a skidding shoe through the deck. Keep
 // its normal reaction even when there is zero tangential pin weight.
 const missedPlant=p=>(p.weight>0||p.plane.sliding)&&offSupport(p)
 function finishSupports(h){
    if(!patches.some(missedPlant))return
    for(const t of closureMotion){t.limit=h*t.omega;t.dot=Math.cos(.5*t.limit)}
    for(let j=0;j<6;j++)supportRange.min[j]=supportRange.max[j]=q[j]
    supportRange.min[1]=q[1]-.004
    supportRange.max[1]=q[1]+.004
    for(const p of patches)p.from=1
    ik.fit(q,q,patches,finishRules)
    for(const p of patches)p.from=rig.byName[p.body].parent.parent.first
 }
 // The neck is two serial joints. Stay inside a comfortable *combined*
 // cone even if the distributed tracking residuals point the same way.
 const gaze=quat()
 const neck=rig.byName.neck.first,skull=rig.byName.head.first
 function distributeGaze(){
    gaze.copy(rig.byName.chest.q).invert().multiply(rig.byName.head.q)
    const angle=2*Math.acos(Math.min(1,Math.abs(gaze.w)))
    const soft=.804,margin=.067
    if(angle<=soft)return
    const amount=(soft+margin*Math.tanh((angle-soft)/margin))/angle
    for(let j=0;j<3;j++){
       q[neck+j]*=amount;q[skull+j]*=amount
    }
    rig.fk(q)
 }
 // A velocity penalty in one linearisation cannot guarantee the speed
 // of a folded knee at the bottom of a fast descent. Intersect the
 // previous knee's reach ball with the current femur sphere. Feed its
 // nearest point back through IK together with the same tread contacts.
 const axial=vec(),radial=vec()
 const swept=[]
 const caps=motion.map(m=>({body:m.body.id,from:m.from,position:vec(),weight:9500}))
 function speedEnvelope(h){
    swept.length=0
    for(let i=0;i<motion.length;i++){
       const {p,body}=motion[i],origin=body.parent.pos
       const radius=9.08*h
       if(body.pos.distanceToSquared(p)<radius*radius)continue
       axial.subVectors(p,origin)
       const L=body.offset.length(),d=axial.length()
       if(d<1e-6)continue
       axial.multiplyScalar(1/d)
       const an=clamp((L*L+d*d-radius*radius)/(2*d),-L,L)
       radial.subVectors(body.pos,origin)
       radial.addScaledVector(axial,-radial.dot(axial))
       const goal=caps[i]
       goal.position.copy(origin).addScaledVector(axial,an).addScaledVector(radial.normalize(),Math.sqrt(Math.max(0,L*L-an*an)))
       swept.push(goal)
    }
    // A knee can stay inside its travel sphere while the femur twists
    // around its long axis or the shoe rolls too quickly. Constrain the
    // whole link rotation in the same solve, with the original tread
    // patches. Preserve both the loaded contact and the free shoe plane.
    for(let i=0;i<angularMotion.length;i+=2){
       const thigh=angularMotion[i],foot=angularMotion[i+1]
       const a=thigh.last.angleTo(thigh.link.q),b=foot.last.angleTo(foot.link.q)
       if(a<=thigh.omega*h&&b<=foot.omega*h)continue
       thigh.target.rotation.slerpQuaternions(thigh.last,thigh.link.q,Math.min(1,thigh.omega*h/Math.max(a,1e-8)))
       foot.target.rotation.slerpQuaternions(foot.last,foot.link.q,Math.min(1,foot.omega*h/Math.max(b,1e-8)))
       swept.push(thigh.target,foot.target)
    }
    if(!swept.length)return finishSupports(h)
    for(const c of patches)swept.push(c)
    ik.fit(q,q,swept,{prior:diag,damping:.00052,inertia:0,self:false,bounded:true,passes:6,amount:.978})
    finishSupports(h)
 }
 // The local angular limits do not account for a moving clavicle
 // and torso. Measure their combined turn before solving the remaining
 // reach, in the same normal equations as the hand sockets.
 const arms=[]
 for(const side of ['R','L']){
    const from=rig.byName['clavicle'+side].first
    for(const [name,omega] of [['arm',32],['fore',34]])
       arms.push({body:rig.byName[name+side],from,rotation:quat(),omega,w:182})
 }
 // Lumbar, thoracic and root velocities can each be admissible while
 // summing to a sharp reversal of the whole rib cage under a hand load.
 // Keep this angular task in the free body solve. Palm-only closure
 // cannot spend the trunk's angular budget after the feet are seated.
 const coupled=arms.concat({body:rig.byName.chest,from:3,rotation:quat(),omega:18.5,w:185})
 const rates=motion.concat(coupled)
 // A material point on an unloaded extremity may move past the
 // plane during the final velocity projection. Close the contact in
 // the reach chain alone, preserving the trunk and both supports.
 const handLimits={motion:arms,prior:diag,passes:10,damping:.0009,inertia:0,self:false,bounded:true,amount:.756}
 const palms=[]
 function closePalms(tasks){
    palms.length=0
    for(const t of tasks){
       if(!t.plane?.bounds||!t.plane.strength)continue
       const b=rig.byName[t.body],{normal,cloud,height,bounds}=t.plane
       for(const v of cloud){
          rig.point(b,v,contactPoint)
          const {x,y,z}=contactPoint
          if(x<bounds.min.x||x>bounds.max.x||y<bounds.min.y||y>bounds.max.y||z<bounds.min.z||z>bounds.max.z)continue
          if(normal.dot(contactPoint)<height-.0002){
             const closure=t.surface??={body:t.body,from:t.from}
             closure.plane=t.plane;palms.push(closure)
             break
          }
       }
    }
    if(palms.length)ik.fit(q,q,palms,handLimits)
 }
 const continuousRules={prior:diag,interval,motion:rates,inertia:0,damping:.0021,bounded:true,passes:6,amount:.945}
 const contactRules={prior:diag,interval:reserve,motion:rates,inertia:0,damping:.001,bounded:true,passes:5,amount:.968}
 const travel=Float64Array.from(dofs,d=>{
    const name=d.body.id
    if(d.i<3)return d.i===1?2.94:1.61
    if(d.i<6)return 7.7
    if(d.i<18)return 6.35
    if(name.startsWith('thigh'))return d===d.body.axes[0]?17.4:11
    if(name.startsWith('shin'))return 23.5
    if(name.startsWith('foot'))return d===d.body.axes[1]?21:15
    if(name.startsWith('arm'))return 13.4
    if(name.startsWith('fore'))return 16.7
    if(name.startsWith('clavicle'))return 5.9
    return 9.5
 })
 // A free object supported in one hand can use the normal reach
 // speed of that arm, even if the locomotor is at rest.
 const gripChain=Int8Array.from(dofs,d=>/^(arm|clavicle|hand|fore)/.test(d.body.id)?Number(d.body.id.endsWith('L')):-1)
 // Wrist position alone cannot distinguish a natural reach from the
 // reflected solution. Admissible swing and twist angles give us a
 // continuous branch even near full extension. As the chain diverges,
 // reserve part of the next step for recovery, without crossing a speed
 // or anatomical bound. The rest stays available to contacts.
 const steering=dofs.filter(d=>d.body.id.startsWith('arm')||d.body.id.startsWith('fore'))
 function steerArms(){
    for(const joint of steering){
       const i=joint.i,x=q[i],error=goal[i]-x
       const w=clamp((Math.abs(error)-.772)/.465,0,1)
       if(!w)continue
       const width=.5*(interval.max[i]-interval.min[i])
       const back=width*(1-1.569*w*w*(3-2*w))
       if(error>0)interval.min[i]=reserve.min[i]=x-back
       else interval.max[i]=reserve.max[i]=x+back
    }
 }
 const tune=(d,w,t,limit,tracking,weight)=>{
    const i=d.i
    rate[i]=w;stiff[i]=t;extent[i]=limit;gain[i]=tracking;diag[i]=weight
 }
 for(const d of dofs){
    const key=d.body.id
    if(d.i<3)tune(d,43,1,.023,.16,19)
    else if(d.i<6)tune(d,38,1,.085,.22,1.68)
    else if(d.i<12)tune(d,33,1,.052,.29,.73)
    else if(d.i<18)tune(d,32,.94,.055,.32,.39)
    else if(key.startsWith('arm'))tune(d,37,.89,.158,.64,.19)
    else if(key.startsWith('clavicle'))tune(d,32,.98,.068,.5,.23)
    else if(/^(fore|hand)/.test(key))tune(d,32,.89,.142,.56,.092)
    else if(key.startsWith('foot'))tune(d,53,.98,.092,.36,.056)
    else tune(d,52,.97,.095,.29,key.startsWith('thigh')?.185:.1)
 }
 let ready=false
 function reset(){
    ready=false;delta.fill(0);vel.fill(0);speed.fill(0)
 }
 function follow(ref,h,drive){
    if(!ready){
       old.set(ref);ready=true;goal.set(ref)
       return
    }
    for(let i=0;i<n;i++){
       const change=i===3?wrap(ref[i]-old[i]):ref[i]-old[i]-(i===1?(drive.level||0):0)
       moving[i]=clamp(change/h,i<3?-3:-22,i<3?3:22)
       const limit=i<3?38:319
       base[i]=clamp((moving[i]-speed[i])/h,-limit,limit)*gain[i]
       speed[i]=moving[i]
    }
    // Corrections live in an accelerating root frame. Rotation of the
    // player's capsule and the in-place belt rotation are independent.
    base[0]+=drive.side
    base[1]+=drive.up
    base[2]+=drive.forward
    base[3]+=drive.turn
    const {A,Q}=mass.calc(ref,moving,g)
    for(let i=0;i<n;i++){
       const row=n*i
       let load=.075*Q[i]
       for(let j=0;j<=i;j++){
          const mij=A[row+j]
          load-=mij*base[j]
          M[row+j]=mij
       }
       for(let j=i+1;j<n;j++)load-=A[j*n+i]*base[j]
       // Backward Euler for the elastic and viscous terms. Positive
       // diagonal regularisation also covers a nearly straight hinge.
       const inertia=Math.max(.0002,A[row+i]),k=inertia*rate[i]*rate[i],c=2*stiff[i]*rate[i]*inertia
       const b=c+h*k
       rhs[i]=h*(load-k*delta[i]-b*vel[i])
       M[row+i]+=h*b
    }
    if(system)system.solve(corr)
    else{factor(M,n);solve(M,rhs,corr)}
    for(let i=0;i<n;i++){
       const carry=vel[i]+corr[i]
       next[i]=clamp(delta[i]+h*carry,-extent[i],extent[i])
       vel[i]=(next[i]-delta[i])/h
       goal[i]=ref[i]+next[i]
    }
    delta.set(next);old.set(ref)
 }
 function solvePose(ref,tasks,h,drive){
    const continuous=ready
    if(continuous){
       for(let i=0;i<n;i++){
          // Intentional root displacement is not an impulse. Reserve enough
          // motion for it before allocating the dynamic residual. Both
          // velocities remain finite across a change of reference frame.
          const prescribed=i===3?Math.min(16.8*h,Math.abs(wrap(ref[i]-q[i]))+.68*h):
             i===1?Math.min(4.58*h,Math.abs(ref[i]-q[i])+.35*h):0
          // A hand can be moving quickly while both feet are still. Derive
          // its travel budget from the commanded limb speed, not an
          // unrelated emergency in a supporting foot.
          const hand=gripChain[i]
          const reach=clamp(drive.attachment?.[hand]||0,0,1)
          const intent=hand<0?0:Math.max(reach,Math.min(.56,Math.abs(ref[i]-old[i])/(h*travel[i])))
          const width=Math.max(prescribed,travel[i]*h*(i<3?1:.66+.34*Math.max(intent,drive.pace)))
          const center=q[i]+(i===1?(drive.level||0):0)
          interval.min[i]=center-width;interval.max[i]=center+width
          // Contact may exceed the soft gait speed, but must never
          // unlock the spine, shoulder or other unrelated joints.
          const emergency=Math.max(width,h*stopSpeed[i])
          reserve.min[i]=center-emergency;reserve.max[i]=center+emergency
       }
    }
    admissible(rig,ref,lo,hi)
    follow(ref,h,drive)
    admissible(rig,goal,lo,hi)
    if(continuous){
       steerArms()
       for(let i=0;i<n;i++)q[i]=clamp(goal[i],interval.min[i],interval.max[i])
    }else q.set(goal)
    for(const t of motion)t.limit=t.v*h
    for(const t of coupled){
       t.limit=t.omega*h
       t.dot=Math.cos(.5*t.limit)
    }
    continuousRules.load=contactRules.load=drive.load
    ik.fit(q,goal,tasks,continuous?continuousRules:{prior:diag,load:drive.load,inertia:0,damping:.0021,bounded:true,passes:6,amount:.945})
    // A supporting sole has priority over a soft cadence bound. Solve
    // the residual from the pose we just found, preserving its momentum
    // prior and every hard anatomical limit. Free hands stay unpinned.
    if(continuous){
       for(const t of tasks){
          if(!t.support)continue
          const b=rig.byName[t.body]
          if(b.pos.distanceToSquared(t.position)<.00000036&&Math.abs(b.q.dot(t.rotation))>.9999992)continue
          ik.fit(q,goal,tasks,contactRules)
          break
       }
    }
    closeSupports(tasks)
    if(continuous){
       speedEnvelope(h)
       closePalms(tasks)
    }
    distributeGaze()
    for(const t of coupled)t.rotation.copy(t.body.q)
    for(const m of motion)m.p.copy(m.body.pos)
    for(const t of angularMotion)t.last.copy(t.link.q)
    return q
 }
 return {rig,q,goal,mass,reset,solve:solvePose}
}
