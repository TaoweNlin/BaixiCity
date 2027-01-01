import {Euler,Quaternion,Vector3} from 'three'
import {clamp,lerp as mix,smoothstep as ease} from '@arcforge2/core'
import {joint,orientRig} from '../core/motion.js'
import {soleFloor} from '../core/ankle.js'

const V=(x=0,y=0,z=0)=>new Vector3(x,y,z)
const Q=(yaw=0,pitch=0,roll=0)=>new Quaternion().setFromEuler(new Euler(pitch,yaw,roll,'YXZ'))
const deg=180/Math.PI,up=V(0,1)
const window=(x,a,b,c,d)=>ease(a,b,x)*(1-ease(c,d,x))
const pulse=(x,a,b,c)=>window(x,a,b,b,c)

// The control poses below are metric references for the standing stride
// motor. No skin, bone, prop, motor history or solved pose is written here.
// One temporal envelope drives the support, pelvis and carried equipment.
function clearPanel(t){
 const {u,prep,recover}=t
 const load=ease(.063,.856,prep)*(1-ease(.034,.31,u))
 const fly=window(u,.03,.362,.629,.951)
 const catchStep=pulse(u,.812,1.054,1.321)
 const reach=ease(.064,.719,prep)*(1-ease(.342,.713,u))
 const press=t.lost?0:ease(.582,.935,prep)*(1-ease(.108,.266,u))
 const w=ease(.023,.842,prep)*(1-ease(.109,1,recover))
 const clear=window(u,.038,.367,.527,.912)
 // Left palm posts, right hip leads. Turn the belt toward the free
 // side before the trailing knee comes through. Stagger the two boots
 // in both depth and height instead of opening the thighs sideways.
 const heading=-.187-.734*clear+.09*catchStep
 const lean=.282+.647*load+.466*fly+.321*catchStep
 const bank=-.159*load-.565*clear+.046*catchStep
 const room=.105*(1-ease(.319,.512,t.near))*load
 const lower=clamp(1.063-t.top-t.lift,-.091,.413)*(.856*(1-ease(.174,.433,u))+.105*fly)
 const base=V(-.034-.129*clear,.898-.128*load+.019*fly-.184*catchStep-lower,
   -.037-.079*load+.078*fly-.066*catchStep-room)
 const tip=.307+.128*load-.184*fly
 const hips=Q(heading,tip,-.287*clear)
 const chest=Q(-.258-.165*load-.113*clear,lean,bank)
 const head=Q(-.058-.09*clear,.142+.261*load+.191*fly+.092*catchStep,.38*bank)
 const feet=[]
 for(const i of [0,1]){
    const sign=i?1:-1
    const tuck=i?window(u,.007,.356,.697,1.075):window(u,-.042,.291,.553,.938)
    const land=ease(i?.691:.487,i?1.065:.855,u)
    const x=mix(sign*.128,i?-.184:-.399,clear)
    const pass=i?window(u,.112,.438,.662,.946):clear
    const z=(i?mix(-.194,.145,pass):mix(mix(.026-.132*load,-.046,pass),.246,land))-room
    const toe=i?.149+.279*tuck+.331*catchStep:.096+.456*clear-.174*land
    const yaw=sign*.119+heading*(.54+.47*clear)
    const gap=tuck*Math.max(.104,t.height+(i?.099:.159)-t.lift)
    const pole=V(mix(sign*.317,-1.07+.112*sign,clear),.284*fly,1)
    feet.push({x,z,gap,toe,yaw,pole})
 }
 return {w,base,hips,chest,head,feet,reach,press,load,fly,catchStep,free:reach}
}

function sidestep(t){
 const {u,localX:x,localZ:z,recover}=t
 const w=(t.fromPost?ease(.076,.291,t.elapsed):ease(.006,.152,t.elapsed))*(1-ease(.778,1.212,u))
 const strike=window(u,-.029,.173,.247,.571)
 const check=window(u,.418,.72,.815,1.119)
 const airborne=window(u,.085,.374,.528,.84)
 const low=.075+.136*strike+.134*check+.076*airborne
 const advance=.079*strike-.071*check
 const base=V(x*advance,.918-low+.067*recover,z*advance-.045)
 const bank=x*(-.432*strike+.183*check-.254*airborne)
 const lean=.311+.302*z*strike-.119*z*check+.143*check+.091*airborne
 const twist=.516*x*(1-.44*check)
 const hips=Q(twist,.108+.314*lean,bank*.42)
 const chest=Q(-.162+.131*x,lean,bank)
 const head=Q(-.044,.13+.156*lean,.39*bank)
 const feet=[]
 const lead=Math.abs(x)>.38?(x>0?1:0):(z>0?0:1)
 const lateral=ease(.198,.96,Math.abs(x))
 for(const i of [0,1]){
   const active=i===lead,sign=i?1:-1
   const launch=active?window(u,-.132,.165,.579,.716):window(u,.12,.373,.722,1.008)
   // The push-off knee folds behind the leading thigh during a lateral
   // bound. A symmetrical spread would read as a stationary squat.
   const start=active?.096:-.175
   const end=active?.247:-.21+.144*lateral
   const side=active?mix(start,.393-.151*lateral,ease(.062,.623,u)):
      mix(start,-.332+.277*lateral,ease(.103,.472,u))
   const along=active?mix(side,Math.min(.429-.146*lateral,.041+t.remaining),ease(.577,.751,u)):
      mix(side,end,ease(.684,1.067,u))
   const twistBoot=sign*(.158+.21*Math.abs(x))
   const stagger=mix(i?-.082:.088,active?.173:-.211,lateral)
   feet.push({x:sign*.132+along*x,z:along*z+stagger,gap:launch*(active?.086:.148+.058*lateral),
      toe:active?-.112*check+.166*airborne:.327*strike+.698*airborne+.19*check,
      yaw:twistBoot+.284*x,pole:V(sign*.277+.362*x,.115*airborne,1)})
 }
 return {w,base,hips,chest,head,feet,strike,check,free:0}
}

function slide(t){
 const {drag,side,blend,remaining}=t
 const settle=ease(.589,1.085,drag)
 const brake=ease(-.023,.438,drag)
 const w=ease(-.117,.304,drag)*ease(0,.172,t.elapsed)*(1-ease(.126,.978,blend))
 const turn=-(.155+.271*brake+1.18*settle)*side
 const drop=.654-.23*brake+.015*settle
 const base=V(-.031*side,drop,-.059-.024*brake-(t.low?.014:.089)*settle)
 const hips=Q(turn,.184+.146*settle,-.037*side)
 const lean=.423+.174*brake+.148*settle
 const chest=Q(turn-.124*side,lean,-.133*side)
 const head=Q(.49*turn,.089+.122*settle,-.062*side)
 const feet=[]
 for(const i of [0,1]){
    const sign=i?1:-1,lead=sign===side
    const x=sign*(lead?.139+.024*brake:.147+.035*brake)
    const z=lead?Math.min(remaining+(t.low?.227:.113),.267+.089*brake):-.258-.049*brake
    const yaw=lead?-.24*side:turn+.266*side
    const toe=lead?-.112*brake:.687+.613*brake
    const pole=lead?V(.267*sign,.14,1):V(-side*.478,-.641,.784)
    feet.push({x,z,yaw,toe,pole,gap:0,rear:!lead})
 }
 return {w,base,hips,chest,head,feet,brake,settle,free:0,heading:mix(turn,-2.137*side,ease(.28,.941,blend)),
    hold:t.low?ease(.268,.449,drag)*(1-ease(.813,.968,blend)):0,
    kneel:window(drag,.157,.419,.81,1.14),
    skid:window(drag,.021,.336,.922,1.091)}
}

// Close the kneeling chain from the patella out. A toe target alone
// leaves the rear knee floating, especially when the belt is rotating.
// The two horizontal reaches are projections of the measured thigh and
// shin and the sole height is evaluated from the actual boot pitch.
function kneelingSeed(hip,ankle,pole,shape,step,profile,weight){
 const floor=.051
 const contact=Math.max(weight*shape.kneel,shape.hold)*(1-ease(.486,.584,hip.y))
 if(contact<.001)return
 const height=Math.max(floor,hip.y-profile.thigh+.001)
 const lead=Math.sqrt(Math.max(.0001,profile.thigh**2-(hip.y-height)**2))
 const run=Math.sqrt(Math.max(.0001,profile.shin**2-(ankle.y-height)**2))
 const knee=hip.clone().add(V(Math.sin(shape.heading)*lead,height-hip.y,Math.cos(shape.heading)*lead))
 const boot=knee.clone().add(V(-Math.sin(step.yaw)*run,ankle.y-height,-Math.cos(step.yaw)*run))
 const direction=knee.sub(hip.clone().lerp(boot,profile.thigh/(profile.thigh+profile.shin))).normalize()
 ankle.lerp(boot,contact);pole.lerp(direction,contact).normalize()
 shape.pressure=contact
}

// Rotate measured segment offsets in the proposed body frame. Targets
// enter the same two-link seed, anatomical stops, inertial solve and
// support projection as a normal step, including during entry and exit.
export function traversalBody(p,t,profile,h){
 if(!t||p.travelShape)return
 const shape=t.kind==='vault'?clearPanel(t):t.kind==='evade'?sidestep(t):slide(t)
 const w=shape.w*=1-(t.cancel||0)
 if(shape.hold)shape.hold*=1-(t.cancel||0)
 p.travelShape=shape
 if(w<1e-5)return
 const prior=p.base
 const transform=(next,old)=>next.clone().multiply(old.clone().invert())
 const hips=p.hipsQ.clone().slerp(shape.hips,w)
 const trunk=p.bodyQ.clone().slerp(shape.chest,w)
 const back=p.spineQ.clone().slerp(shape.hips.clone().slerp(shape.chest,.456),w)
 const gaze=p.headQ.clone().slerp(shape.head,w)
 const neckQ=(p.neckQ||p.headQ).clone().slerp(shape.chest.clone().slerp(shape.head,.443),w)
 const pelvis=prior.clone().lerp(shape.base,w)
 if(shape.hold)pelvis.y=mix(pelvis.y,.428,shape.hold)
 const waist=pelvis.clone().add(p.waist.clone().sub(prior).applyQuaternion(transform(hips,p.hipsQ)))
 const chest=waist.clone().add(p.chest.clone().sub(p.waist).applyQuaternion(transform(back,p.spineQ)))
 const turn=transform(trunk,p.bodyQ),hipTurn=transform(hips,p.hipsQ)
 const neck=chest.clone().add(p.neck.clone().sub(p.chest).applyQuaternion(turn))
 const head=neck.clone().add(p.head.clone().sub(p.neck).applyQuaternion(transform(neckQ,p.neckQ||p.headQ)))
 for(const [i,name] of ['a','o'].entries()){
    const arm=p[name]
    const sh=chest.clone().add(arm.sh.clone().sub(p.chest).applyQuaternion(turn))
    if(i&&shape.press)sh.addScaledVector(V(.013,-.041,.052),shape.press*w)
    const elbow=sh.clone().add(arm.elbow.clone().sub(arm.sh).applyQuaternion(turn))
    const hand=sh.clone().add(arm.hand.clone().sub(arm.sh).applyQuaternion(turn))
    p[name]={...arm,sh,elbow,hand}
 }
 for(const [i,key] of ['right','left'].entries()){
    const old=p[key],step=shape.feet[i]
    const hip=old.hip.clone().sub(prior).applyQuaternion(hipTurn).add(pelvis)
    const q=old.q.clone().slerp(Q(step.yaw,step.toe),w)
    const angles=new Euler().setFromQuaternion(q,'YXZ')
    const height=soleFloor(profile.soleMM,angles.x*deg)
    const ankle=old.ankle.clone().lerp(V(step.x,height+step.gap,step.z),w)
    const pole=old.knee.clone().sub(old.hip.clone().lerp(old.ankle,.49)).normalize()
    pole.lerp(step.pole.normalize(),w).normalize()
    if(step.rear)kneelingSeed(hip,ankle,pole,shape,step,profile,w)
    const floor=t.kind==='slide'?mix(.065,.051,w):profile.kneeFloor
    const knee=joint(hip,ankle,pole,profile.thigh,profile.shin,i?1:-1,null,h,floor)
    p[key]={...old,hip,knee,ankle,q,yaw:angles.y*deg,pitch:angles.x*deg}
 }
 Object.assign(p,{base:pelvis,waist,chest,neck,head,hipsQ:hips,spineQ:back,bodyQ:trunk,neckQ,headQ:gaze})
 const frames=orientRig(p,null,h)
 for(const name of ['thighR','thighL','shinR','shinL'])p.frames[name]=frames[name]
}

// Convex contact pads in the open palm's wrist frame. The heel takes
// pressure before the extended fingertips. The hand is constrained only
// to the finite top, never to an infinite horizontal plane.
const handCloud=[
 [-.039,-.145,.018],[.008,-.168,.02],[.034,-.151,.019],
 [-.047,-.099,.013],[.039,-.095,.015],[-.051,-.057,.019],
 [-.017,-.051,.026],[.016,-.049,.025],[0,-.012,.021],
 [-.019,.011,.008],[.019,.011,.011]
].map(p=>V(...p))
const anchor=V(0,-.0495,.026)
const tangent=V(1),forward=V(0,0,1)
const flatGlove={
   bend(f,j,point,axis,curl){curl[0]=4.8-.54*j;curl[1]=4.1;curl[2]=2.3},
   thumb(v){v.copy(V(-.067,-.068,.015))},
   saddle(v){v.set(-.74,-.636,.169).normalize()},
   thumbPole(v){v.set(-.728,.57,-.242).normalize()}
}
export function traversalHands(p,t,controls){
 const shape=p.travelShape
 if(!shape||shape.w<1e-5)return
 const {w}=shape,occupied=!!p.humanTask
 const work=p.humanTask??={hands:[0,0],lock:[0,0],attachment:[0,0],trunk:0,brace:0}
 work.trunk=Math.max(work.trunk,w)
 work.brace=Math.max(work.brace,w*(t.kind==='slide'?.78:.43))
 if(!occupied){
   for(const [j,ctrl] of controls.entries()){
      const sign=j?1:-1
      const sweep=t.kind==='evade'?t.localX*shape.strike:0
      const target=V(.255*sign-.095*sweep,-.31,j?.14:.012).applyQuaternion(p.bodyQ).add(p.chest)
      ctrl.point.lerp(target,w)
      ctrl.pole.lerp(V(sign*.705,-.67,-.49),w)
      ctrl.close=mix(ctrl.close,.26,w)
   }
 }
 if(occupied&&t.kind==='slide'&&work.hands[1]<1){
    const hand=controls[1],balance=w*(1-work.hands[1])
    hand.point.lerp(p.chest.clone().add(V(.187,-.121,.288)),balance)
    hand.pole.lerp(V(.672,-.938,-.464),balance)
    hand.close=mix(hand.close,.197,balance)
 }
 if(t.kind!=='vault'||shape.reach<.001)return
 const hand=controls[1]
 const press=shape.press*(1-(t.cancel||0))
 const release=shape.reach*(1-(t.cancel||0))
 const yaw=Math.atan2(t.localX,t.localZ)
 const frame=Q(Math.PI+.372+yaw,Math.PI*.5)
 const pin=V(.271,t.top+.003,t.near+Math.min(.108,.5*t.depth)).applyAxisAngle(up,yaw)
 const land=pin.clone().add(V(0,.001,-.02).applyQuaternion(frame))
 const escape=ease(.213,.59,t.u)
 const gather=V(.315,-.237,-.041).add(p.chest)
 const point=land.lerp(gather,escape)
 point.y+=.073*(1-press)*(1-escape)
 hand.point.lerp(point,release)
 hand.pole.lerp(V(.718,-.447,-.728),release)
 hand.axis.lerp(V(-1,0,0).applyQuaternion(frame),release).normalize()
 hand.close=mix(hand.close,.017,release);hand.away*=1-release
 hand.palmFrame=hand.palmFrame?.clone().slerp(frame,release)??frame
 hand.palmLock=Math.max(hand.palmLock||0,release)
 hand.palmLimit=1.374;hand.plant=press
 work.hands[1]=Math.max(work.hands[1],release)
 work.lock[1]*=1-release
 if(press>.001){
   const bounds={min:V(-t.span-t.offset,-Infinity,t.near-.005),
     max:V(t.span-t.offset,Infinity,t.near+t.depth+.005)}
   const plane={normal:up,height:t.top+.0017,bounds,unilateral:true,cloud:handCloud,strength:24600*press}
   const load=ease(.15,.914,press)
   work.surfaces=[null,{pressure:press,frame,plane,anchor,pin,load,tangents:[tangent,forward]}]
 }
}
export function traversalGlove(p){
 const r=p.travelShape?.press
 if(r>.286&&p.contacts?.[1]){
   p.contacts[1].pad=flatGlove
   p.contacts[1].fingerPose={curl:[.51,.14,.13,.17,.22],spread:.063,thumb:-.202}
 }
}
