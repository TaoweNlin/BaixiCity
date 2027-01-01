import {V,Q,Y,sat,smooth,tau} from './forms.js'

const wrap=r=>Math.atan2(Math.sin(r),Math.cos(r))
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x))
const mix=(a,b,k)=>a+(b-a)*k
const response=(x,y,k,t)=>mix(x,y,-Math.expm1(-k*t))
const turnToward=(r,goal,k,rate,t)=>wrap(r+clamp(wrap(goal-r)*-Math.expm1(-k*t),-rate*t,rate*t))
const position=V(),from=V(),twist=Q()

// The production SoleTrack owns stance, stop, pivot and flight. Calibrate
// its rest pockets on the actual fitted leg length before the first tick.
// A stance is fixed while both feet bear weight, including raising the gun.
export function beginTravel(rig,a){
 const boss=rig.rank==='boss',heavy=rig.rank==='elite'
 const {driver}=rig.citizen
 const feet=driver.feet
 const scale=rig.citizen.profile.scale
 const width=(boss?.177:heavy?.146:.128)*rig.spec.wide**.63
 const stagger=(boss?.108:heavy?.092:.084)*scale
 driver.baseCadence*=boss?.991:heavy?1.026:1.047
 for(const f of feet){
   f.base.position.set(f.s*width/scale,0,f.s*stagger/scale)
   f.base.yaw=f.s*(f.s<0?.186:.111)
   f.floor.copy(f.base.position);f.target.copy(f.floor)
   f.yaw=f.base.yaw;f.fresh=true
 }
 const yaw=a.yaw||0
 const station=()=>({planted:false,p:V(),world:V(),adjust:V(),joint:0,yaw:0,twist:0})
 return {root:yaw,previous:0,angular:0,support:0,brake:0,drive:0,
    shift:0,strafe:0,back:0,jog:0,shot:0,leg:0,arm:0,injured:-1,gaze:0,line:0,
    step:feet.map(station),power:0,ready:false}
}

export function steer(rig,h,a,dt){
 const f=h.travel??=beginTravel(rig,a)
 const boss=rig.rank==='boss',load=boss?.692:rig.rank==='elite'?.885:1
 const intended=a.yaw||0
 // A teleport is a fresh bind, a reversal is a short series of steps. Keep
 // the movement measured in the physical root's frame throughout the turn.
 if(f.ready&&Math.hypot(a.x-rig.group.position.x,a.z-rig.group.position.z)>.71){
    f.ready=false;rig.citizen.driver.start=false
    for(const foot of f.step){
       foot.planted=false;foot.adjust.setScalar(0);foot.twist=0
    }
 }
 const drive=wrap(intended-f.root)
 const limit=(boss?5.78:7.31)*dt
 const delta=dt&&f.ready?clamp(drive,-limit,limit):0
 f.root=!f.ready?intended:wrap(f.root+delta)
 const yaw=f.root,rate=dt>0?delta/dt:0
 const vx=a.vx||0,vz=a.vz||0,cos=Math.cos(yaw),sin=Math.sin(yaw)
 const speed=Math.min(9,Math.max(a.speed||0,Math.hypot(vx,vz)))
 const side=vx*cos-vz*sin,forward=vx||vz?vx*sin+vz*cos:speed
 const kind=a.gait||(speed<.02?'idle':Math.abs(side)>.76*speed?'strafe':speed>2.08?'run':'walk')
 const power=sat(a.gaitPower??speed/(boss?2.3:3))
 const leg=sat(a.legInjury||0),arm=sat(a.armInjury||0)
 if(leg>.001&&(a.legSide||a.injurySide))f.injured=Math.sign(a.legSide||a.injurySide)
 const acceleration=f.ready&&dt>0?clamp((speed-f.previous)/dt,-17,17):0
 f.previous=speed
 f.angular=response(f.angular,rate,15,dt)
 f.drive=response(f.drive,sat(acceleration*.128),acceleration>0?16:7.8,dt)
 const brake=Math.max(sat(-acceleration*.092),kind==='brake'?.5:0)
 f.brake=response(f.brake,brake,brake>f.brake?21:7.9,dt)
 f.shift=response(f.shift,clamp(side/2.27,-1,1),13,dt)
 f.strafe=response(f.strafe,kind==='strafe'?1:smooth((Math.abs(side)-.54*speed)*1.32),16,dt)
 f.back=response(f.back,smooth((-forward-.08)/.81),13,dt)
 f.power=response(f.power,power,12,dt)
 f.jog=response(f.jog,kind==='run'?smooth((speed-.84)/1.51):0,10,dt)
 f.leg=response(f.leg,leg,leg>f.leg?23:9,dt)
 f.arm=response(f.arm,arm,arm>f.arm?20:8,dt)
 f.shot=response(f.shot,a.firing||a.fire>.81?1:0,a.firing?65:11,dt)
 h.turn=response(h.turn,clamp(rate*.147,-1,1),13,dt)
 h.side=response(h.side,side,18,dt);h.forward=response(h.forward,forward,18,dt)
 h.speed=response(h.speed,speed,21,dt)
 // Align gaze first, then the shoulder pocket. The rifle can track an
 // off-axis target independently of a retreating or freshly planted shoe.
 const toFace=wrap((a.gaze??a.aimYaw??intended)-yaw)
 const toAim=wrap((a.aimYaw??intended)-yaw)
 const face=clamp(toFace+.028*f.angular*(1-h.aim),-1.296,1.296)
 const line=clamp(toAim,-1.178,1.178)
 if(!f.ready){f.gaze=face;f.line=line}
 // Carry the previous *world* directions through root rotation. A fast
 // target reversal must not add a second 180-degree turn at the neck.
 f.gaze=turnToward(wrap(f.gaze-delta),face,23*load,12.88*load,dt)
 f.line=turnToward(wrap(f.line-delta),line,21*load,11.64*load,dt)
 const lock=smooth((h.aim-.4)/.48)
 const close=(error,range=.131)=>1-smooth((Math.abs(error)-.023)/range)
 const bearing=wrap(line-f.line)
 const settled=a.firing&&Math.abs(bearing)<.21?1:close(bearing)
 const aimLocal=mix(f.line*(.302+.698*lock),line,lock*settled)
 const gazeLocal=mix(f.gaze,face,lock*.52*close(wrap(face-f.gaze),.174))
 f.ready=true
 return {yaw,speed,side,forward,rate,kind,aimLocal,gazeLocal,load}
}

export function receiveStep(citizen,h,state,dt){
 const {speed,side,forward,rate,kind}=state
 const f=h.travel
 const mode=kind==='run'&&forward>.46*speed?'jog':kind==='idle'?'idle':'walk'
 citizen.update(dt,{drawn:true,lod:0,speed,side,forward,turn:rate,mode,precise:true})
 const [r,l]=citizen.driver.feet
 const weight=(+l.contact)-(+r.contact)
 const driven=Math.max(citizen.driver.amount,sat(Math.abs(f.angular)*.236))
 f.support=response(f.support,weight*driven,16,dt)
 return {stance:f.support,angle:citizen.driver.gait*tau,support:weight}
}

// Carry the previous load-bearing vertex as the toe rolls. Its successor
// becomes the contact after compensation, so a heel-to-ball handoff does
// not change the travelled distance or pull an already planted foot.
export function plant(agent,s,point,foot,toe,contact,dt){
 const {rig,h}=agent,{group,body}=rig
 const state=h.travel.step[s<0?0:1],guide=rig.soles[s]
 const current=guide.mark
 const floor=body.map['toe'+s].offset
 function rotate(v,id){
    position.copy(v).applyQuaternion(id?toe:foot)
    if(id)position.add(from.copy(floor).applyQuaternion(foot))
    return position
 }
 const travel=rig.citizen.driver.travel
 if(!travel.measured||!dt||!current){
    state.planted=false;state.adjust.setScalar(0);state.twist=0
    return
 }
 // Keep the whole sole, not just the pressure point, still as weight
 // settles. A swinging ankle is then free to yaw toward its next target.
 const heading=h.travel.root+Math.atan2(2*(foot.w*foot.y+foot.x*foot.z),1-2*(foot.x*foot.x+foot.y*foot.y))
 if(contact&&state.planted)state.twist=clamp(wrap(state.yaw-heading),-.51,.51)
 else if(contact)state.twist=0
 else state.twist*=Math.exp(-22*dt)
 state.yaw=wrap(heading+state.twist)
 if(Math.abs(state.twist)>1e-6){
   twist.setFromAxisAngle(Y,state.twist)
   foot.premultiply(twist);toe.premultiply(twist)
 }
 if(contact&&state.planted){
   const local=rotate(state.p,state.joint)
   const prev=from.copy(state.world).sub(group.position).applyAxisAngle(Y,-h.travel.root)
   const dx=prev.x-local.x-point.x,dz=prev.z-local.z-point.z
   if(dx*dx+dz*dz<.0416){
      state.adjust.set(dx,0,dz)
      point.x+=dx;point.z+=dz
   }else state.adjust.setScalar(0)
 }else if(!contact){
    state.adjust.multiplyScalar(Math.exp(-22*dt))
    if(state.adjust.lengthSq()>1e-9)point.add(state.adjust)
 }else state.adjust.setScalar(0)
 state.planted=contact
 if(contact){
   state.p.copy(current);state.joint=guide.joint
   state.world.copy(rotate(state.p,state.joint)).add(point).applyAxisAngle(Y,h.travel.root).add(group.position)
 }
}
