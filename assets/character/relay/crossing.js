import {Quaternion,Vector3} from 'three'
import {clamp,lerp,damp,smoothstep as ramp} from '@arcforge2/core'

// When the travelling foot passes the support, use the available depth
// between the ankles. Open the knee plane before the thighs pass and
// carry a portion of the rotation at the pelvis. Neither sole is moved.
export function travelClearance(p,a,dt){
 const move=p.stride
 const dx=a.vx*Math.cos(a.yaw)-a.vz*Math.sin(a.yaw)
 const wanted=move?.directed&&!move.brake?ramp(2.63,4.13,Math.abs(dx))*ramp(.71,.96,move.cross||0)*(1-ramp(.51,5.61,Math.abs(a.turnRate))):0
 const amount=a.sideTravel=lerp(a.sideTravel||0,wanted,damp(wanted>.1?41:24,dt))
 const travel=a.sideGlide=lerp(a.sideGlide||0,dx,damp(24,dt))
 if(amount>.001&&move?.directed&&!move.brake){
   // For sustained high-speed lateral travel, cross on separate depth
   // lanes. Bound the contact length and match the lateral velocity at
   // both ends of the airborne arc instead of overextending at high Hz.
   const span=Math.max(1.1,Math.abs(travel)*(a.stance?.period||.494))
   const duty=clamp(.546/span,.158,.3)
   const phase=move.cycle
   const side=move.front||1
   const v=travel*(a.stance?.period||.494)
   const lift=.5-.5*Math.cos((phase-.5*duty)*Math.PI*4)
   p[0]=lerp(p[0],91.8+4.2*lift,amount)
   for(let i=0;i<2;i++){
     const sign=i?1:-1,j=7+6*i
     const t=phase+i*.5-Math.floor(phase+i*.5)
     const u=clamp((t-duty)/(1-duty),0,1)
     const x=v*(duty*.5-t+u*u*(3-2*u))
     const h=Math.sin(Math.PI*u)**1.28
     const rest=sign*.117
     p[j]=lerp(p[j],100*(rest+x)-(move.x||0),amount)
     p[j+1]=lerp(p[j+1],sign*side*(14.1+3.7*h)-(move.z||0),amount)
     p[j+2]=lerp(p[j+2],h*(13.7+2.4*sign),amount)
     p[j+3]=lerp(p[j+3],sign*8.3-7.7*side,amount)
     p[j+4]=lerp(p[j+4],h*(14-6.3*sign),amount)
     const foot=move.feet[i]
     if(amount>.5)foot.contact=t<duty
     foot.soleGap=(foot.soleGap||0)*(1-amount)
     foot.sweepClearance=(foot.sweepClearance||0)*(1-amount)
   }
 }
 const next=(move?.cross||0)*(1-(move?.gaitWeight||0))
 const sep=p[13]-p[7],depth=p[14]-p[8]
 const passing=ramp(37,-8,sep)*ramp(4,24,Math.abs(depth))*next
 const t=a.crossStep=lerp(a.crossStep||0,passing,damp(32,dt))
 if(t<.0001)return
 const fore=move?.front||Math.sign(depth||1)
 const speed=ramp(1.35,4.15,a.moveSpeed)
 const extreme=ramp(10,-35,sep)
 const desired=-fore*(41.6+9.3*speed+10*extreme)
 p[1]=lerp(p[1],desired,t)
 for(let i=0;i<2;i++){
   const sign=i?1:-1,index=12+i*6
   p[index]=lerp(p[index],sign*(sign===fore?18.2:34+13*speed+(17+27*speed)*extreme),t)
 }
}

// Preserve both leg lengths while keeping the two moving thighs apart.
// Each knee can travel on a circle about its fixed hip-to-ankle line.
// Resolve only the residual that remains after the directional gait.
export function kneeRoom(p,a){
 const amount=a.crossStep||0
 if(amount<.001)return
 const axis=new Vector3(1,0,0).applyQuaternion(p.hipsQ)
 const legs=[p.right,p.left]
 const spacing=p.left.knee.clone().sub(p.right.knee).dot(axis)
 const clearance=.169+.048*ramp(1.81,5.86,a.moveSpeed)
 if(spacing>clearance+.012)return
 const gap=clearance-spacing
 const need=(gap>.012?gap:(gap+.012)**2/.048)*ramp(.05,.677,amount)
 let capacity=0
 const arcs=legs.map((leg,i)=>{
   const u=leg.ankle.clone().sub(leg.hip).normalize()
   const arm=leg.knee.clone().sub(leg.hip)
   arm.addScaledVector(u,-arm.dot(u))
   const sign=i?1:-1
   const x=arm.dot(axis)*sign,y=arm.clone().crossVectors(u,arm).dot(axis)*sign
   const turn=1.18*ramp(.012,.069,arm.length())
   const best=clamp(Math.atan2(y,x),-turn,turn)
   const room=Math.max(0,x*(Math.cos(best)-1)+y*Math.sin(best))
   capacity+=room
   return {u,x,y,room,best,leg,radius:arm.length()}
 })
 if(capacity<.0001)return
 for(const [i,{u,x,y,room,best,leg,radius}] of arcs.entries()){
    const delta=room*Math.min(1,need/capacity)
    if(delta<.00005)continue
    let low=0,high=best
    for(let j=0;j<11;j++){
       const mid=(low+high)/2
       if(x*(Math.cos(mid)-1)+y*Math.sin(mid)<delta)low=mid
       else high=mid
    }
    const q=new Quaternion().setFromAxisAngle(u,high)
    p[i?'left':'right']={...leg,knee:leg.knee.clone().sub(leg.hip).applyQuaternion(q).add(leg.hip)}
    for(const b of ['thigh','shin']){
       const key=b+(i?'L':'R')
       const pose=p[i?'left':'right']
       const post=b==='thigh'?pose.hip:pose.ankle
       const from=leg.knee.clone().sub(post).normalize()
       const to=pose.knee.clone().sub(post).normalize()
       const transport=new Quaternion().setFromUnitVectors(from,to)
       p.frames[key]=p.frames[key].clone().premultiply(transport.slerp(q,ramp(.044,.121,radius)))
    }
 }
}
