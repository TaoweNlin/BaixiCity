import {Vector3 as V,Euler} from 'three'
import {createCityHero} from '../game/actors/city-hero.js'
import {createInteraction} from '../assets/character/residents/interaction.js'
import {makePose} from '../game/tps/pose.js'
import {makeProps} from '../game/tps/props.js'

const {sin,cos,min,max,abs,PI,exp}=Math
const hero=createCityHero(),gestures=createInteraction(hero),pose=makePose(hero),clock={t:0}
const props=makeProps(hero)
const v=new V(),a=new V()
const qa={}
async function run(hz,id){
 const prop=await props.show(id),dt=1/hz
 const s={clock:clock.t,prop,id,active:true,draw:0,forming:1,stocked:false,speed:0,grounded:true,side:0,forward:0,turn:0,yaw:0,pitch:0,kick:0,fire:0,aim:0,sprint:0,reload:-1,wallBlend:0}
 const stats=qa[id+'@'+hz]={n:0}
 let last=null,priorStage
 function record(field,val){
   if(!isFinite(val))throw Error('Bad '+field+' '+JSON.stringify(s.id))
   stats[field]=Math.max(stats[field]||0,Math.round(val*1e5)/1e5)
 }
 function stage(tag,dur,step=()=>({})){
   last=null
   for(let i=0;i<=Math.ceil(hz*dur);i++){
    const t=i/Math.ceil(hz*dur)
    const patch=step(t)
    Object.assign(s,patch)
    clock.t+=dt;s.clock=clock.t
    gestures.update(dt,{mode:s.grounded?(s.speed>0?s.sprint?'sprint':'walk':'idle'):'jump',
      beforeGrip:(p,t,h)=>pose.before(p,t,h,s),afterGrip:(p,h)=>pose.after(p,h,s),
      speed:s.speed,forward:s.forward,side:s.side,turn:s.turn,phase:t*dur})
    const p=hero.pose,r=p.contacts[0],l=p.contacts[1]
    if(!s.active){if(p.tpsHandLock)throw Error('lock leak');continue}
    stats.n++
    record('arm',max(abs(r.elbow.distanceTo(r.wrist)-.255),abs(l.elbow.distanceTo(l.wrist)-.255),abs(r.elbow.distanceTo(p.a.sh)-.251),abs(l.elbow.distanceTo(p.o.sh)-.251)))
    record('waist',abs(new Euler().setFromQuaternion(p.hipsQ,'YXZ').y-new Euler().setFromQuaternion(p.bodyQ,'YXZ').y))
    if(s.draw>.999&&s.fire>=.915&&s.wallBlend<=.16&&s.reload<0){
      const actual=v.set(0,0,1).applyQuaternion(prop.root.quaternion)
      const want=a.set(sin(s.yaw)*cos(s.pitch),sin(s.pitch),cos(s.yaw)*cos(s.pitch))
      record('aim',actual.angleTo(want))
    }
    if(s.draw>.999&&s.reload<0){record('Grip',r.gap);record('Rest',l.gap)}
    if(s.reload<.2||s.reload>.78){
      if(s.magHand||s.magRotation)throw Error('Magazine leak')
    }else{
      if(!s.magHand||!s.magRotation)throw Error('Should be held')
      record('mag',l.centre.distanceTo(s.magHand))
    }
    if(last&&['draw','swap','stow'].includes(tag)){
      record('er60',last[0].distanceTo(r.elbow)*hz/60)
      record('el60',last[1].distanceTo(l.elbow)*hz/60)
    }
    if(s.wallBlend>.999&&s.draw>.999){
      const muzzle=prop.muzzle.clone().applyQuaternion(prop.root.quaternion).add(prop.root.position)
      record('wallDepth',muzzle.dot(v.set(sin(s.yaw),0,cos(s.yaw))))
    }
    last=[r.elbow,l.elbow]
   }
  }
 pose.reset()
 stage('back',.5)
 stage('draw',.62,t=>({draw:t}))
 stage('carry',.54,t=>({forward:t*1.6,speed:t*1.6}))
 stage('fire',.5,t=>({fire:1-exp(-(t*.5+dt)*28),kick:max(0,sin(t*22))}))
 stage('aim',.68,t=>({fire:1,aim:min(1,t*4),yaw:.72*sin(t*PI*2),pitch:.99*sin(t*PI*2),kick:0}))
 stage('wall',.92,t=>({wallBlend:min(1,t*2),pitch:.6*sin(t*PI*2),yaw:.78*sin(t*PI*2),aim:max(0,1-t*2)}))
 stage('wallLoad',1.56,t=>({reload:t,fire:0,pitch:0,yaw:0}))
 stage('leaveWall',.45,t=>({reload:-1,wallBlend:1-t,fire:t,aim:t}))
 stage('strafe',1.6,t=>({side:2.2*sin(t*PI*2),forward:2.2*cos(t*PI*2),speed:2.2}))
 stage('load',1.7,t=>({reload:t,fire:0,aim:0}))
 stage('run',.9,t=>({reload:-1,speed:min(6,t*12+2),forward:min(6,t*12+2),sprint:min(1,t*3)}))
 stage('jump',.58,t=>({grounded:t===1}))
 stage('stop',.45,t=>({sprint:max(0,1-t*3),speed:max(0,6-12*t),forward:max(0,6-12*t)}))
 stage('stow',.4,t=>({draw:1-t}))
 stage('rest',.22)
 stage('swap',.42,t=>({draw:t}))
 stage('reset',.4,t=>({draw:0,active:false}))
 console.log(hz,id,JSON.stringify(stats))
}
for(const hz of [30,60,120])for(const id of ['02','08','09','36','41'])await run(hz,id)
for(const [id,r] of Object.entries(qa)){
 if(Math.max(r.Grip,r.aim,r.arm)>1e-5||r.wallDepth>.31)throw Error(id+' '+JSON.stringify(r))
}
props.dispose();gestures.dispose();hero.dispose()

