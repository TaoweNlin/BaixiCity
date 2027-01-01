import {Vector3} from 'three'
import {clamp} from '@arcforge2/core'

// Relative leg travel and angular momentum, not a second walk cycle.
// The shoulder pendulums are damped, so reversing midway through a step
// cannot reverse a hand in a single frame. Tasks may claim either hand.
export function counterMotion(d){
 const delta=new Vector3(),right=new Vector3(),forward=new Vector3(),error=new Vector3()
 const span=d.thigh+d.shin,arm=d.upper+d.lower,gravity=9.81
 const pulse=Math.sqrt(gravity/(.64*arm))
 const channels=Array.from({length:5},()=>({value:0,speed:0}))
 function reset(){for(const a of channels)a.speed=a.value=0}
 function filter(id,goal,omega,z,h){
    const a=channels[id]
    const k=h*omega*omega,b=1+h*(2*omega*z+k)
    a.speed=(a.speed+k*(goal-a.value))/b
    a.value+=h*a.speed
    return a.value
 }
 function apply(p,h,heading,planned,f,effort,lead){
    const l=p.feet.L,r=p.feet.R,s=Math.sin(heading),c=Math.cos(heading)
    right.set(c,0,-s);forward.set(s,0,c)
    delta.subVectors(l.point,r.point)
    const width=delta.dot(right),along=delta.dot(forward)+.028
    const carry=filter(0,effort,pulse*2.4,.95,h)
    const forecast=lead==null?along:along+.91*(lead-along)
    const leg=clamp(forecast/span,-.54,.54)*carry
    const stride=filter(1,leg,pulse*2.51,.78,h)
    const rate=channels[1].speed
    const deficit=f?.plan?error.subVectors(f.plan.capture,f.plan.target):error.setScalar(0)
    const surge=deficit.dot(forward),veer=deficit.dot(right)
    const ahead=f?.v?.dot(forward)??0,across=f?.v?.dot(right)??0
    const guard=clamp(2.13*surge+.044*ahead,-.27,.41)
    const extension=filter(2,guard,pulse*1.71,.87,h)
    const drift=planned.clone().sub(l.point).lerp(planned.clone().sub(r.point),.5).dot(right)
    const open=clamp(.56*Math.max(0,(width-2.604*d.hip)/span)*carry+
      .142*Math.abs(across)+.59*Math.abs(veer)+.48*Math.abs(surge),0,.29)
    const spread=filter(3,open,pulse*1.88,.83,h)
    const side=filter(4,clamp(.11*across+1.4*veer+.39*drift*carry,-.17,.17),pulse*1.51,.85,h)
    const weight=1-.69*p.squat
    const cycle=.43*Math.tanh(1.89*stride+.119*rate)
    const twist=clamp(.32*stride+.018*rate,-.159,.159)
    const turn=clamp(p.yaw-p.heading,-.63,.63)
    const pivot=.84*twist*weight
    p.heading-=.38*pivot
    p.yaw+=.57*pivot-.13*side
    p.pelvicRoll-=.21*side
    p.tilt+=.26*side
    p.armSpread={L:spread+Math.max(0,side),R:spread+Math.max(0,-side)}
    p.armFlex=clamp(.56*spread+.234*Math.abs(cycle)+.123*Math.abs(turn),0,.32)
    p.swing.R+=extension+weight*cycle-.154*turn
    p.swing.L+=extension-weight*cycle+.154*turn
 }
 return {reset,apply}
}