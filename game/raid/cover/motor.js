import {clamp,smoothstep} from '@arcforge2/core'
import {station,separation,wallPoint,wallMember} from '@arcforge2/gameplay'
import {stanceProfile as P,suit,moveToward as toward,sideOf,stopSpeed,timeCurve} from './profile.js'
import {home,port,openSide,available} from './field.js'
import {mayStep,rearm,acquisition} from './reach.js'
import {cancelShoulder,endCross} from './intent.js'

export function bindPost(q,actor,activeSide=1){
  const f=q.face,u=station(f,actor)
  const choice=Math.abs(u)>(f.low?.51:.19)?sideOf(u):activeSide
  Object.assign(q,{mode:'attach',state:'approach',age:0,elapsed:0,
    weight:0,along:q.along,edge:f.span-Math.abs(u),dist:separation(f,actor),
    blind:0,peek:0,flight:0,slide:0,brake:0,turning:false,exposure:0,
    ready:false,speed:0,aimType:null,port:null,auto:0,desired:choice,side:choice,
    facing:choice,sideAge:0,sideFrom:choice,carrySprint:null,
    cameraSide:0,shoulderHeld:false,cross:null,keepStation:false,
    stuck:false,stopReason:'',manual:0,lastMotion:0,travel:0,stop:0,launch:0,
    sliding:false,catch:0})
  rearm(q)
  return q
}
export function poseSide(q,dir,dt){
 if(q.desired!==dir){
   q.desired=dir;q.sideFrom=q.facing;q.sideAge=0
 }
 if(q.facing!==dir){
   q.sideAge=Math.min(1,q.sideAge+dt/(q.low?.385:P.reverse))
   q.facing=q.sideFrom+(dir-q.sideFrom)*timeCurve(q.sideAge)
   if(q.sideAge===1)q.facing=dir
 }
 q.turning=Math.abs(q.facing-dir)>.055
 if(dir*q.facing>.075)q.side=dir
}
export function retract(q,dt){
 q.ready=false
 present(q,null,dt)
}
// Extension from cover and two-hand/one-hand grip are independent axes.
// A change of aim requests a small station adjustment at a side port.
// Never collapse the arms into the wall just to move those centimetres.
function present(q,kind,dt,limit=1){
 const aiming=kind==='aim',blind=kind==='blind'
 const over=q.port==='top'
 const duration=!kind?(over?P.lowerTop:P.withdraw):blind?(over?P.blindTop:P.blind):over?P.peekTop:P.peekSide
 const extension=toward(q.exposure,kind?limit:0,dt/duration)
 const previous=q.exposure>.0001?q.peek/q.exposure:+aiming
 const ratio=kind?toward(previous,+aiming,dt/P.exchange):previous
 q.peek=clamp(extension*ratio,0,extension)
 q.blind=extension-q.peek
 q.exposure=extension;q.aimType=kind
}
function steering(q,axis,aim,trigger,dt,arena){
 const f=q.face,kit=suit(q),held=aim||trigger
 const input=Math.abs(axis)>.16?Math.sign(axis):0
 if(input||!held)q.keepStation=false
 if(input||held)q.manual=0
 let desired=q.auto||q.manual||input||q.desired
 const atEnd=q.edge<=kit.rest+.115,nearest=Math.abs(q.along)<.039?q.side:sideOf(q.along)
 const edgeWanted=q.auto||nearest
 const edgeInset=aim?0:P.blindInset
 const length=Math.max(0,port(f)-edgeInset)
 const committed=mayStep(q,edgeWanted,input,held,dt)
 let target=clamp(q.along,-home(f),home(f)),v=0,show=false,side=0
 q.stopReason='';q.sliding=false
 if(q.keepStation){
   q.stopReason='middle'
   return {speed:0,show:false,desired:q.side}
 }
 // The selected shooting port is held through recoil and until the gun is
 // back inside. A low ledge has both an over-top and a lateral solution.
 if(q.port&&q.exposure<.001&&!held)q.port=null
 const top=q.low&&q.port!=='side'&&(!atEnd||q.port==='top')
 const corner=q.port==='side'||!top
 const change=q.port==='side'&&q.exposure>.001&&
   (!held||input&&input!==q.side||q.auto&&q.auto!==q.side)
 if(change||!held&&q.exposure>.001){
   const lead=change&&q.exposure<.365&&(input||q.auto)
   return {speed:0,show:false,desired:lead||q.side}
 }
 if(!held&&q.port==='side')q.port=null
 // A confirmed move without aim stays behind cover. Aiming on the way
 // extends only the final step to the validated firing port.
 if(q.auto&&!held){
   target=q.auto*home(f)
   const gap=target-q.along
   q.sliding=true
   if(Math.abs(gap)<.002){q.sliding=false;endCross(q)}
   const speed=Math.sign(gap)*Math.min(P.traverse,stopSpeed(Math.abs(gap),kit.brake,dt))
   return {speed,target,desired,show:false}
 }
 // Deliberate travel AWAY from a port outranks the acquisition radius.
 // Otherwise the same port wins every time the recoil return reaches zero.
 if(corner&&held&&(!input||input===edgeWanted)){
   if(committed){
     if(openSide(arena,f,edgeWanted)){
       desired=edgeWanted;side=edgeWanted
       target=side*length
       if((q.auto&&q.exposure<.01)||Math.abs(target-q.along)>.009)q.sliding=true
       q.port='side'
     }else q.stopReason='sealed'
   }else if(!q.low){
     if(acquisition(q)==='step')q.waitForEdge=true
     else q.stopReason='middle'
   }
 }
 if(q.low&&held&&!side&&!change){
   if(q.port==='side'&&q.exposure>.03)return {speed:0,show:false,desired:q.side}
   q.port='top';q.stopReason=''
   desired=q.desired
   show=true
 }
 if(!side&&input){
   target=input*home(f)
   if(held&&q.port==='top')desired=q.desired
 }
 if(!side&&!input&&!held&&atEnd&&!q.manual&&Math.abs(q.along)>.18)desired=nearest
 const gap=target-q.along
 if(Math.abs(gap)>.001){
   const ceiling=side?(q.auto?P.traverse:2.12):!input?2.03:(q.port==='top'&&held?.83:kit.run)*Math.abs(axis)
   v=Math.sign(gap)*Math.min(ceiling,stopSpeed(Math.abs(gap),kit.brake,dt))
   if(!input&&!side&&Math.abs(gap)<.005)v=gap/dt
 }
 if(side&&Math.abs(gap)<P.portTolerance){
   show=true;q.sliding=false
   if(q.auto)endCross(q)
 }
 if(held&&!side&&!q.low&&!q.stopReason)q.stopReason='middle'
 return {speed:v,target,desired,show}
}
export function postStep(q,arena,a,s,input,dt){
 const f=q.face,kit=suit(q)
 const old=q.along,oldV=q.speed
 q.weight=toward(q.weight,1,dt/kit.blend)
 q.catch=Math.max(0,q.catch-dt)
 const loaded=s.reload<0&&s.swap<0&&!s.loading&&s.draw>.965&&!s.downed
 const aim=s.sighted&&loaded,trigger=!!(s.held||s.queuedShot)&&loaded
 q.waitForEdge=false
 const order=steering(q,input.side,aim,trigger,dt,arena)
 const lowerFirst=q.low&&q.exposure>.128&&order.desired!==q.side
 poseSide(q,lowerFirst?q.side:order.desired,dt)
 if(q.cameraSide===q.side&&(q.auto||Math.abs(input.side)>.16))q.cameraSide=0
 s.shoulder=q.cameraSide||q.side
 const pivot=q.turning?(q.low?.184+.816*smoothstep(.247,.8,q.sideAge):.127+.873*smoothstep(.368,.841,q.sideAge)):1
 // A long kneel starts with a roll off the ball of the trailing foot. The
 // same envelope drives pelvic rise, so quick taps still result in motion.
 if(q.low&&q.stop>.151&&Math.abs(order.speed)>.17&&!q.launch&&q.exposure<.01)q.launch=.134
 q.launch=Math.max(0,q.launch-dt)
 const toeOff=q.launch>0?.132+.868*smoothstep(.058,.138,.134-q.launch):1
 const dv=order.speed*pivot*toeOff
 const reversing=dv*q.speed<0
 const brake=Math.abs(dv)<Math.abs(q.speed)||reversing
 q.speed=toward(q.speed,dv,dt*(brake?kit.brake:kit.accel))
 const target=order.target??old
 let delta=q.speed*dt
 if(!reversing&&q.speed*(target-old)>0&&Math.abs(delta)>Math.abs(target-old))delta=target-old
 if(!dv&&Math.abs(old)>home(f)&&q.exposure>.02)delta=0
 const cap=port(f)
 const next=clamp(old+delta,-cap,cap)
 const goal=wallPoint(f,next,q.radius)
 if(Math.abs(next-old)>.00001||Math.abs(q.dist-q.radius)>.003){
   if(available(arena,f,next,P.body)){
     arena.move(a,goal.x-a.x,goal.z-a.z,P.body)
   }else{q.speed=0;q.stopReason='blocked';cancelShoulder(q,s)}
 }
 q.along=station(f,a);q.dist=separation(f,a)
 q.slide=(q.along-old)/dt
 q.edge=f.span-Math.abs(q.along)
 q.box=wallMember(f,q.along)
 if(Math.abs(q.slide)<.038&&Math.abs(q.speed)>.2){q.speed=0}
 if(Math.abs(q.slide)>.04){
   q.travel+=Math.abs(q.slide)*dt
   q.lastMotion=sideOf(q.slide);q.stop=0
 }else q.stop+=dt
 q.brake=toward(q.brake,brake&&Math.abs(oldV)>.38?1:0,dt*(brake?11:6))
 q.stuck=q.stopReason==='sealed'||q.stopReason==='blocked'
 if(q.stuck&&q.auto)cancelShoulder(q,s)
 const legal=q.weight>.96&&!lowerFirst&&!q.turning&&!q.stuck&&
   (q.port==='top'||q.port==='side'&&q.side*q.along>0&&q.edge<=kit.reach+P.portTolerance+(aim?0:P.blindInset)&&Math.abs(q.slide)<.265)
 q.ready=!!(legal&&order.show)
 // A wall step has a shared preparation interval. With the leading foot
 // committed, let the trunk rotate and the grip rise as the hip brakes.
 // Limit by *measured* progress. If contact or a pivot prevents travel
 // the barrel stays tucked, and only a settled post can enable discharge.
 const presenting=aim?'aim':trigger?'blind':null
 const approach=!q.ready&&presenting&&!q.turning&&!q.stuck&&!lowerFirst&&
   q.port==='side'&&q.side===order.desired&&q.side*q.along>0&&
   q.weight>.94&&!q.stopReason&&order.target!=null&&(q.sliding||order.show)
 let limit=q.ready?1:0
 if(approach){
   const gap=Math.abs(order.target-q.along)
   const lead=P.leadIn*(q.low?.78:1)
   limit=.86*(1-smoothstep(.006,lead,gap))
   // The handoff from one to two hands only travels a palm's breadth.
   // Keep an already extended arm outside, never dip into the return.
   if(q.exposure>.57&&gap<=P.blindInset+.034)limit=Math.max(q.exposure,limit)
 }
 present(q,limit>0?presenting:null,dt,limit)
 if(q.exposure<.001&&!q.ready&&!(q.sliding&&(aim||trigger)))q.port=null
 q.state=q.brake>.34&&q.exposure<.01?'brake':q.turning?'reverse':q.exposure>.001?
   (!q.ready?(approach?'prepare':'retract'):q.aimType==='blind'?'blind':q.port==='top'?'over':q.side===1?'right':'left'):
   Math.abs(q.slide)>.08?'slide':q.catch>0?'settle':q.low?'crouch':'guard'
}
