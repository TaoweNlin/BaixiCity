import {Vector3} from 'three'
import {clamp,lerp,damp,smoothstep as ramp} from '@arcforge2/core'
const rad=Math.PI/180
const V=(x,y,z)=>new Vector3(x,y,z)
const ease=(a,k,v,f,dt)=>a[k]=lerp(a[k]??v,v,damp(f,dt))
const soften=x=>{x=clamp(x,0,1);return x*x*x*(10+x*(6*x-15))}
const sweep=(t,t0,t1)=>soften((t-t0)/(t1-t0))
const beat=(t,a,b,c,d)=>sweep(t,a,b)-sweep(t,c,d)

// Quiet time belongs to this stop, independent of the stride clock.
// Keep both shoes on their original marks. The first shape is supported
// by the advanced right leg. The rear leg takes over on a longer pause.
export function settle(s,a,dt,stand,phi,drive,free){
 const t=a.clock
 const quiet=a.quiet||0
 const stopped=quiet>0&&free>.99&&a.grounded&&Math.abs(a.turnRate)<.22
 if(stopped)a.calmClock=(a.calmClock||0)+dt
 else a.calmClock=0
 if(stopped||stand<.003)a.calmPhase=(a.calmClock||0)%21.7
 const cycle=a.calmPhase??0
 // A glance at the illuminated cuff comes after a long, uninterrupted stop.
 const dial=stopped?beat(cycle,10.42,11.59,12.99,14.02)*stand:0
 const watch=a.restWatch=clamp(lerp(a.restWatch||0,dial,damp(24,dt)),(a.restWatch||0)-3.22*dt,(a.restWatch||0)+2.86*dt)
 const check=beat(cycle,10.65,11.51,12.78,13.66)
 const turn=beat(cycle,11.64,12.2,12.32,12.96)
 const release=(1-ramp(.075,.417,quiet))*(1-drive)
 const gather=ease(a,'restEase',release,24,dt)
 const rest=beat(cycle,4.31,5.67,7.88,9.36)+.68*beat(cycle,14.04,15.33,17.1,18.76)
 // Repeated short stops should not replay the same flourish every time.
 if(!stopped||cycle<1.56)a.beltActive=false
 if(stopped&&cycle>=1.56&&cycle<1.58+dt&&!a.beltActive&&t>=(a.beltNext||0)){
    a.beltActive=true
    a.beltNext=t+8.6
 }
 const hand=stopped&&a.beltActive?beat(cycle,1.58,2.68,4.17,5.28)*stand:0
 const hip=a.restHip=clamp(lerp(a.restHip||0,hand,damp(21,dt)),(a.restHip||0)-3.69*dt,(a.restHip||0)+2.91*dt)
 const glance=beat(cycle,1.53,2.3,3.57,4.61)-beat(cycle,5.44,6.24,7.31,8.28)
    +.31*check-.86*beat(cycle,16.85,17.44,18.61,19.6)
 const tilt=beat(cycle,1.69,2.43,2.91,3.55)-.64*beat(cycle,5.35,6.2,6.93,7.84)
 const nod=beat(cycle,2.67,3.01,3.11,3.72)+.45*beat(cycle,6.58,7.08,7.21,7.71)
 const breath=Math.sin(t*1.82+.225*Math.sin(.65*t)-.35)
 const breeze=Math.sin(t*1.156+.58)
 const load=ease(a,'restLoad',rest,10,dt)
 const look=ease(a,'restLook',glance,15,dt)
 const bank=ease(a,'restBank',tilt,11,dt)
 const dip=4*load*(1-load)
 const drift=ease(a,'restTrail',load,5,dt)
 const chest=ease(a,'restChest',look,5.7,dt)
 const hold=ease(a,'handEase',1-ramp(1.84,3.63,a.moveSpeed),a.moveSpeed>2?24:15,dt)
 const directed=s.stride?.directed&&!s.stride.brake
 const velocity=directed?drive:0
 const follow=velocity>.025?35:13
 const arc=ease(a,'swingArc',velocity*Math.cos(phi+.223),follow,dt)
 const trail=ease(a,'swingTrail',velocity*Math.cos(phi-.087),follow,dt)
 const float=ease(a,'swingFloat',velocity*Math.sin(phi-.09),follow,dt)
 const nodWeight=ease(a,'quietBend',nod,12,dt)
 if(stand>.0001){
    const x=-.037+.064*load+.0031*breeze
    const z=-.031-.031*load+.003*breath
    const roll=-4.82+7.41*load+.25*breeze
    s.balance={weight:stand,roll,x,z}
    const set=(i,v)=>s[i]=lerp(s[i],v,stand)
    set(0,99.15-.23*load-.73*dip+.12*breath)
    set(1,1.8-3.1*load+.33*breeze)
    set(2,-1.98+3.27*drift+1.56*chest+.39*breeze-1.72*check)
    set(3,.63-.84*breath+1.7*dip+.9*nodWeight+4.31*check)
    set(4,1.86-3.32*drift+.24*breeze+.69*bank-1.62*check)
    set(5,1.73-3.1*drift+14.25*look-1.39*chest+.63*Math.cos(.96*t)+7.88*check+1.8*turn)
    set(6,.65+.56*breath-3.7*bank+3.52*nodWeight+23.5*check+2.7*turn)
 }
 return {watch,turn,gather,hip,hold,load,drift,look,bank,breath,breeze,dip,arc,trail,float}
}

// Blend at the joints so a moving wrist follows a curved path even if
// a new step releases the pose while the arm is still lifted.
function restArm(u,f,sh,target,guide,amount){
 const d=target.clone().sub(sh)
 const l=clamp(d.length(),.21,.502)
 d.normalize()
 const a=(l*l+.251*.251-.255*.255)/(2*l)
 const away=guide.addScaledVector(d,-guide.dot(d)).normalize()
 const upper=d.clone().multiplyScalar(a).addScaledVector(away,Math.sqrt(.251*.251-a*a))
 const fore=d.multiplyScalar(l).sub(upper).normalize()
 u.lerp(upper.normalize(),amount).normalize()
 f.lerp(fore,amount).normalize()
}

// Swing a two-segment arm around the actual shoulder. The wrist trails
// the upper arm. Its lane follows the hip instead of a fixed world X.
// The offset to the grip centre must agree with TwoHandSolver's socket.
export function promenade(a,i,arm,base,point,axis,pole,close){
 const {walk,run,sprint,stand,curve,free,relax:k}=a.relay
 const side=i?1:-1
 const amount=Math.max(k.hold,i?ramp(.014,.425,k.hip+k.watch):0)*free*(1-(i?0:Math.max(a.city.wave,a.city.reach,a.city.drink)))
 if(amount<.0001)return close
 const scale=a.style==='stroll'?.87:a.style==='rush'?1.045:1
 const beat=side*k.arc*scale,swing=side*k.trail*scale
 const inner=.5*(1+side*(1-2*k.drift))
 const balance=stand*(inner-.5)
 const sh=arm.sh
 const pitching=stand*(6.8-11.4*inner+1.12*k.breath+.93*k.look)
 const angle=-7.35+18.6*beat+pitching+.7*k.breath*(1-walk)
 const front=8.45+3.1*walk+24.9*swing+pitching+.66*k.breeze-1.72*side*k.float
 const elbow=lerp(sh.x,base.x,.56)+side*(.130+.001*walk+.0055*stand+.003*balance-.004*beat+.02*k.gather)
 const ex=clamp((elbow-sh.x)/.251*side,.12,.48)
 const upper=Math.sqrt(1-ex*ex)
 const u=V(side*ex,-Math.cos(rad*angle)*upper,Math.sin(rad*angle)*upper)
 const elbowX=sh.x+.251*u.x
 const lane=.219+.005*balance+.012*walk+.003*k.breeze*stand+.026*k.gather+.012*(1-stand)*(1-walk)
    -.061*ramp(.15,1,swing)-.014*ramp(.51,1,-swing)+.0035*side*curve+.005*Math.abs(curve)
 const wristX=base.x+side*lane
 const fx=clamp((wristX-elbowX)/.255,-.42,.42)
 const lower=Math.sqrt(1-fx*fx)
 const f=V(fx,-Math.cos(rad*front)*lower,Math.sin(rad*front)*lower)
 const hip=i?k.hip:0,watch=i?k.watch:0
 if(hip>.0001){
    const hook=V(.174+.003*k.breath,.103+.003*k.breeze,.061).add(base)
    restArm(u,f,sh,hook,V(.88,-.83,-.65),hip)
 }
 if(watch>.0001){
    const cuff=V(.048-.022*k.turn,.324+.021*k.turn+.004*k.breath,.341-.009*k.turn).add(base)
    restArm(u,f,sh,cuff,V(.84,-1.31,.14),watch)
 }
 if(hip+watch>.0001){
    const lift=4*hip*(1-hip),arc=4*watch*(1-watch)
    const leave=1-stand
    u.x+=lift*(.036+.119*leave)+arc*(.04+.144*leave)
    f.x+=lift*(.113+.136*leave)+arc*(.172+.245*leave)
    f.z+=lift*.104+arc*(.096+.125*leave)
    u.normalize();f.normalize()
 }
 const wrist=sh.clone().addScaledVector(u,.251).addScaledVector(f,.255)
 const normal=V(-side,-.075,.021+.22*swing-.195*stand+.085*k.breeze-.62*hip)
 if(watch>0)normal.lerp(V(-.08,-1,.09-.47*k.turn),watch)
 const y=f.clone().negate(),x=y.clone().cross(normal).normalize()
 const z=x.clone().cross(y).normalize()
 const tilt=rad*side*(1.47+.3*stand-3.8*swing+3.2*side*k.float+3.5*hip+5.3*watch)
 const across=x.clone().multiplyScalar(Math.cos(tilt)).addScaledVector(y,Math.sin(tilt))
 const down=y.multiplyScalar(Math.cos(tilt)).addScaledVector(x,-Math.sin(tilt))
 const curl=.13+.026*walk+.028*swing+.032*balance+.017*k.breath-.057*hip+.058*watch
 const centre=wrist.addScaledVector(down,-.049-.005*curl).addScaledVector(z,.006+.032*curl)
 point.lerp(centre,amount)
 axis.lerp(across.multiplyScalar(side),amount).normalize()
 pole.lerp(u,amount).normalize()
 return lerp(close,curl,amount)
}
