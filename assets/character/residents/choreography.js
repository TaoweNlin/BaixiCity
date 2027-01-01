import * as T from 'three'
import {V,Q,TAU,ease,ramp,saturate} from './tailor.js'
// A cue describes palm centres, transverse grip axes, poles and finger
// contacts. The resident and Azure solvers consume the same cue in metres.
export const gestureDurations=Object.freeze({
 greet:1.58,reply:1.32,beckon:2.08,sip:1.82,wait:7.48,wipe:3.26,sit:.82
})
const cycleModes=new Set(['wipe','wait','sit'])
const raised=(t,a,b,c,d)=>ramp(a,b,t)*ramp(d,c,t)
const loop=(t,len)=>((t%len)+len)%len
const up=V(0,1,0),side=V(1,0,0)
export function hasAction(name){return Object.hasOwn(gestureDurations,name)}
export function palm(s,point,Qp,weight,close=.13,options={}){
 const centre=Array.isArray(point)?V(...point):point.clone()
 const grip=options.offset??V(0,-.059,0)
 const wrist=centre.clone().sub(grip.clone().applyQuaternion(Qp))
 const axis=(options.axis||up).clone().normalize()
 const pole=options.pole?.clone()||V(.637*s,-.951,-.314)
 return {s,point:centre,wrist,axis,pole,q:Qp,weight,close,
  fingers:options.fingers,spread:options.spread??.006,thumb:options.thumb??0,
  prop:options.prop||null,offset:grip,propQ:options.propQ,show:options.show??1}
}
function cup(s,pos,rot,weigh=1,show=1,kind='cup'){
 const hand=rot.clone().multiply(Q(-1.708,-s*.706,.021*s))
 return palm(s,pos,hand,weigh,.877,{offset:V(-s*.046,-.089,.005),axis:up.clone().applyQuaternion(rot),
    pole:V(.697*s,-1.16,-.246),prop:kind,propQ:rot,show,fingers:[.82,.903,.943,.966],thumb:.39})
}
function card(s,pos,rot,weigh=1,show=1){
 const hand=rot.clone().multiply(Q(-1.847,-s*1.051,.094*s))
 return palm(s,pos,hand,weigh,.62,{offset:V(-s*.027,-.072,.029),
    prop:'ticket',propQ:rot,show,fingers:[.367,.579,.719,.766],thumb:.448})
}
const blank=kind=>({kind,hands:[null,null],lean:0,look:0,chin:0,bank:0,twist:0,lift:0,blink:0,offset:0,sip:0})
function place(frame,h){frame.hands[h.s>0?1:0]=h}
export function choreography(name,time,options={}){
 if(!hasAction(name))return null
 const duration=gestureDurations[name]
 const t=cycleModes.has(name)?loop(time,duration):Math.max(0,time)
 if(t>duration)return null
 const pose=blank(name),s=options.side??1
 if(name==='greet'||name==='reply'||name==='beckon'){
    const response=name==='reply',call=name==='beckon'
    const raise=raised(t,0,response?.443:.51,duration-.492,duration)
    const fan=raised(t,.36,.592,duration-.574,duration-.314)
    const phase=(t-.411)*(call?10.514:response?9.21:12.19)
    const wave=fan*Math.sin(phase),inside=fan*(.5-.5*Math.cos(phase))
    const height=response?1.481:call?1.527:1.606
    const x=s*((response?.279:call?.327:.33)+.041*wave-.032*inside)
    const y=height+(.012*Math.sin(phase*1.85)+.05*wave)*fan
    const z=(response?.267:call?.289:.239)+.024*wave-.08*inside*Number(call)
    const rotation=Q(-2.936+(call?.756*inside:.0),s*1.416,-s*(.097+.244*wave),'ZXY')
    const point=V(x,y,z)
    const hand=palm(s,point,rotation,raise,.047+(call?.656*inside:.012),{
     axis:V(1,-s*(.137+.29*wave),.069),pole:V(.911*s,-1.217,.322),
     offset:V(0,-.055,0),spread:(.191+.126*fan)*(1.-.741*inside*Number(call)),
     thumb:-.341,fingers:call?[.126+.481*inside,.163+.603*inside,.158+.681*inside,.197+.718*inside]:[.048,.066,.111,.176]})
    place(pose,hand)
    const nod=raised(t,.114,.424,.528,.95)
    pose.chin=(response?.132:.064)*nod-.043*fan
    pose.bank=-s*(.053+.02*wave)*raise
    pose.twist=-s*(.117*raise+.037*wave)
    pose.look=s*.042*raise
    pose.lean=call?.085*nod:.022*nod
    pose.lift=.021*raise
    if(options.prop==='cup')place(pose,cup(-s,V(-s*.158,1.147,.293),Q(.02),.947,1))
 }else if(name==='sip'){
    const lift=raised(t,.183,.856,1.243,1.722)
    const sip=raised(t,.783,1.039,1.247,1.473)
    const fade=options.hold?1:raised(t,.027,.3,1.548,duration)
    const show=options.hold?1:raised(t,.063,.201,1.643,1.8)
    const angle=.029+.352*lift+.286*sip
    const rot=Q(-angle,.132*s*(1-lift),-.038*s*(1.-lift))
    const atMouth=options.lips?.clone()||V(0,1.522,.103)
    const rim=V(0,.074,-.032).applyQuaternion(rot)
    const centre=V(.156*s,1.158,.309).lerp(atMouth.sub(rim),lift)
    centre.x+=.041*s*Math.sin(Math.PI*lift);centre.z+=.114*Math.sin(Math.PI*lift)
    const grip=cup(s,centre,rot,fade,show)
    grip.pole.z+=.571*lift
    pose.sip=lift;pose.blink=.997*sip
    pose.chin=.126*lift-.232*sip;pose.twist=s*.098*lift
    pose.lean=.052*lift-.01*sip
    place(pose,grip)
 }else if(name==='wait'){
    const read=raised(t,.812,1.429,2.395,3.022)
    const down=raised(t,3.461,4.212,5.839,6.947)
    pose.look=s*(.081*read-.598*down+.037*Math.sin(t*3.67)*down)
    pose.chin=.351*read-.083*down
    pose.lean=.051*read+.019*down
    pose.twist=s*(.096*read-.129*down)
    pose.bank=s*.033*Math.sin(t*TAU/duration)
    pose.offset=s*.0147*(1-Math.cos(t*TAU/duration))
    if(options.prop==='cup'){
      const q=Q(.037,-s*.106,.019)
      place(pose,cup(s,V(s*(.181-.057*read),1.139+.142*read,.298+.028*read),q,.987))
    }else{
      const q=Q(.281+.396*read,-s*.349,.095*s)
      place(pose,card(s,V(s*(.16-.101*read),1.095+.181*read,.281+.045*read),q,.94,1.))
    }
 }else if(name==='wipe'){
    const tip=t*TAU/duration
    const cycle=Math.sin(tip*3.0)
    const polish=.5-.5*Math.cos(tip*3.)
    const inspect=raised(t,1.978,2.414,2.739,3.181)
    const turn=.311*Math.sin(tip)+.264*cycle
    const rot=Q(.013+.127*cycle,.61*turn,-s*(.128+.131*polish))
    const c=V(.056*s+.021*Math.sin(tip),1.184+.032*cycle+.135*inspect,.317+.015*Math.cos(tip))
    const handle=cup(s,c,rot,1,1,'mug')
    place(pose,handle)
    const where=V(-s*(.039+.048*inspect),.019+.044*cycle-.08*inspect,.029*polish)
    const spot=where.applyQuaternion(rot).add(c)
    const cloth=rot.clone().multiply(Q(.037+cycle*.234,s*(.041+.37*polish),-s*.104*cycle))
    place(pose,palm(-s,spot,cloth.clone().multiply(Q(-1.686,s*1.19,.119*s)),1,.49,{
      offset:V(s*.025,-.094,.012),axis:up.clone().applyQuaternion(cloth),
      prop:'rag',propQ:cloth,pole:V(-.679*s,-1.16,-.5),fingers:[.354,.447,.541,.637],thumb:.313}))
    pose.look=s*(.118+.112*inspect)
    pose.chin=.376+.031*cycle-.194*inspect
    pose.bank=.024*cycle
    pose.lean=.126-.084*inspect
    pose.twist=.127*turn
 }else if(name==='sit'){
    if(options.prop==='cup')place(pose,cup(s,V(.157*s,.858,.327),Q(.061),.99,1))
 }
 return pose
}
// These two overlays can be sampled independently by a crowd controller.
// Both actors continue to own their own fixed tick and their transforms.
export function greetingSample(elapsed,which=0,delay=.36){
 const mode=which?'reply':'greet'
 const age=elapsed-(which?delay:0)
 return age>=0&&age<gestureDurations[mode]?{mode,phase:age}:null
}
export function targetOf(input,root,eyes){
 const other=input.lookAt||input.partner
 if(!other||typeof other==='number')return null
 const object=other.root||other
 const goal=object.isObject3D?object.getWorldPosition(V()).add(V(0,other.eyes||1.58,0)):
     Array.isArray(object)?V(...object):Number.isFinite(object.x)?V(object.x,object.y??eyes,object.z):null
 if(!goal)return null
 const local=root.worldToLocal(goal)
 local.y-=eyes
 const yaw=Math.atan2(local.x,local.z),distance=Math.hypot(local.x,local.z)
 return {yaw:Math.max(-.641,Math.min(.641,yaw)),pitch:Math.max(-.301,Math.min(.314,Math.atan2(-local.y,distance)))}
}
