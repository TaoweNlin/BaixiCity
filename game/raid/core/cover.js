import {wrap,turn,clamp,smoothstep} from '@arcforge2/core'
import {station,separation,wallMember} from '@arcforge2/gameplay'
import {setMotion} from '../../client/ground.js'
import {makeNavigator} from './arena.js'
import {stanceProfile as P,suit,moveToward as toward,sideOf} from '../cover/profile.js'
import {contact,bind,home,edgeRoute,jumpRoute,available,supported} from '../cover/field.js'
import {createPath,approachPath,advancePath} from '../cover/transit.js'
import {bindPost,postStep,poseSide,retract} from '../cover/motor.js'
import {shoulder,updateShoulder,cancelShoulder} from '../cover/intent.js'

export const findCover=contact
const phase=(q,mode,state)=>{q.mode=mode;q.state=state;q.elapsed=0}
export function makeCover({arena,a,view,s,notice=()=>{},route,people=[]}){
 let held=null,near=null,path=null,offer=null,refresh=0,away=0,revision=-1,queued=false
 const fallback=route?null:makeNavigator(arena)
 const navigate=route||fallback.route
 function clear(){
   cancelShoulder(held,s)
   held=s.cover=path=offer=near=null;away=refresh=0;queued=false
   s.coverBreach=s.coverTracking=false;s.coverLine=null;s.obstruction=null
 }
 function detach(fast=false){
   if(fast){clear();return}
   if(!held||held.mode==='release')return
   cancelShoulder(held,s)
   phase(held,'release','exit');held.ready=false;held.sliding=false
   path=offer=null;held.auto=0;held.flight=0;held.launch=0;away=0;queued=false
 }
 function toggle(){
   if(held){
     if(held.mode==='release'){queued=true;return}
     detach();return
   }
   const found=contact(arena,a,view,P.walkIn,near)
   if(!found){notice('面向掩体，靠近后按空格',1.08);return}
   held=s.cover=bindPost(found,a,s.shoulder)
   revision=arena.revision;near=offer=null;refresh=away=0
   s.shoulder=held.side
   path=approachPath(a,held)
 }
 function updateOffer(force=false){
   const q=held
   if(!q||q.mode!=='post'||q.cross||q.exposure>.01||s.held||s.sighted||s.reload>=0||s.swap>=0){offer=null;return}
   if(!force&&refresh>0)return
   refresh=.108
   if(q.edge<=suit(q).rest+.106&&Math.abs(q.along)>.057){
     const c=edgeRoute(arena,q,sideOf(q.along))
     if(c){offer={kind:'corner',...c};return}
   }
   const next=jumpRoute(arena,a,q,view,navigate,offer)
   offer=next?{kind:'rush',...next}:null
 }
 function action(){
   if(!held)return false
   if(held.mode!=='post')return true
   cancelShoulder(held,s)
   updateOffer(true)
   if(!offer){notice(s.sighted||s.held?'先收枪，再转移':'附近没有可抵达的掩体',.88);return true}
   const order=offer,end=order.end
   if(people.some(m=>m.alive&&Math.hypot(m.x-end.anchor.x,m.z-end.anchor.z)<.81)){
     notice('落位处有人',.92);return true
   }
   const arc=order.kind==='corner'
   path=createPath(order.kind,arc?order.curve:order.path,a,end,order.exitSide??held.side,held.yaw)
   path.orbit=wrap(view.yaw-held.yaw)
   phase(held,order.kind,order.kind)
   held.ready=false;held.cameraSide=held.manual=0;held.keepStation=false
   held.stopReason='';held.sliding=false;offer=null;away=0
   return true
 }
 function recheck(q){
   if(revision===arena.revision)return true
   revision=arena.revision;refresh=0
   if(q.mode==='rush'||q.mode==='corner'){
     const end=path.goal
     return end.box.active&&available(arena,end.face,end.along,P.body)
   }
   if(!q.box.active||q.box.fuse)return false
   const f=arena.coverGraph.owners.get(q.box)?.find(o=>o.nx*q.nx+o.nz*q.nz>.9999)
   if(!f)return false
   const u=station(f,q.mode==='attach'?q.anchor:a)
   if(Math.abs(u)>f.span+.03||!supported(arena,f,u))return false
   Object.assign(q,bind(f,u),{along:u,edge:f.span-Math.abs(u)})
   return true
 }
 function move(q,dt){
   q.elapsed+=dt
   const p=path,arc=p.kind==='corner',rush=p.kind==='rush'
   const previous=a.yaw
   const result=advancePath(p,a,arena,dt)
   if(result==='blocked'){
     notice('路线受阻，停止转移',1.04);detach();return
   }
   const left=p.length-p.progress,end=p.goal
   const close=1-smoothstep(.13,1.59,left)
   q.flight=rush?smoothstep(0,.21,p.elapsed)*(1-close):0
   if(arc){
     q.weight=toward(q.weight,.945+.055*close,dt*1.2)
     q.yaw=p.lastYaw
     q.nx=Math.sin(q.yaw);q.nz=Math.cos(q.yaw);q.rx=-q.nz;q.rz=q.nx
     q.dist=Math.max(.47,q.radius)
     poseSide(q,p.side,dt)
     view.yaw=wrap(q.yaw+p.orbit)
   }else{
     const enteringRush=rush&&p.elapsed<.22
     if(!enteringRush&&rush&&q.face!==end.face&&q.weight<=.002){
        Object.assign(q,end);q.side=q.desired=q.facing=Math.abs(end.along)>.18?sideOf(end.along):s.shoulder
        s.shoulder=q.side
     }
     const target=enteringRush?0:close
     q.weight=toward(q.weight,target,dt/(enteringRush?.154:suit(q).blend))
     q.dist=separation(q.face,a);q.edge=q.span-Math.abs(station(q.face,a))
     if(rush&&left>1.12)a.yaw=turn(previous,p.lastYaw,dt*9.1)
   }
   if(!rush||left<=1.12)a.yaw=turn(previous,q.yaw,dt*10.86)
   if(result==='done'){
      const side=arc?-p.side:Math.abs(end.along)>(end.low?.51:.19)?sideOf(end.along):q.side
      Object.assign(q,bind(end.face,end.along))
      q.along=station(q.face,a);q.dist=separation(q.face,a)
      q.edge=q.span-Math.abs(q.along);q.flight=0
      q.catch=P.catchTime;q.speed=0;q.slide=0;q.launch=0
      q.cameraSide=0;q.brake=0;q.stop=0
      poseSide(q,side,dt)
      s.shoulder=q.side
      phase(q,'post','settle');path=null;refresh=0
      revision=-1
   }
 }
 function update(dt,input,raw=input){
   if(!held){
     if(queued){queued=false;toggle()}
     if(!held){near=contact(arena,a,view,P.walkIn,near);return false}
   }
   const q=held
   // A respawn or streamed relocation invalidates the old body-to-wall
   // constraint. Never sweep from a detached character to a stale station.
   if(q.mode==='post'&&(Math.abs(separation(q.face,a)-q.radius)>.165||
      Math.abs(station(q.face,a)-q.along)>.219)){clear();return false}
   refresh-=dt;near=null;q.age+=dt
   if(q.mode!=='release'&&!recheck(q)){
     clear();notice('掩体失效',1.09);return false
   }
   // Taking cover from a sprint consumes that held modifier. Only a fresh
   // sprint command can break the attach, even on a long run-in.
   if(q.carrySprint==null)q.carrySprint=!!raw.sprint
   if(!raw.sprint)q.carrySprint=false
   const shift=!q.carrySprint&&raw.sprint&&Math.hypot(raw.side,raw.fwd)>.26
   away=raw.fwd<-.4?away+dt:0
   if(q.mode!=='release'&&(away>.137||shift||
      q.mode==='rush'&&q.elapsed>.17&&(s.sighted||s.held||Math.abs(input.side)>.58))){
       detach()
   }
   if(q.mode==='release'){
      retract(q,dt);q.slide=0;q.elapsed+=dt
      q.dist=separation(q.face,a);q.edge=q.span-Math.abs(station(q.face,a))
      q.weight=toward(q.weight,0,dt/(shift?.138:P.exit))
      if(shift){input.sprint=true;input.tps=false}
      if(q.weight<=.0001){const retry=queued;clear();queued=retry}
      return false
   }
   const x=a.x,z=a.z,yaw=a.yaw
   if(path)move(q,dt)
   else{
     q.elapsed+=dt
     updateShoulder(q,s,dt,input,raw,arena,people,notice)
     // Integrate the stop, side exchange and acceleration on the same
     // short steps across display rates. Sample animation once at the
     // resulting physical station and expose its true frame velocity.
     const n=Math.max(1,Math.ceil(dt*120-1e-7))
     for(let i=0;i<n;i++)postStep(q,arena,a,s,input,dt/n)
     a.yaw=turn(yaw,q.yaw,dt*10.94)
   }
   if(q.mode!=='rush'){
     const yawLimit=P.lookLimit
     view.yaw=wrap(q.yaw+clamp(wrap(view.yaw-q.yaw),-yawLimit,yawLimit))
     view.pitch=clamp(view.pitch,-P.upLimit,P.downLimit)
   }
   a.turn=wrap(a.yaw-yaw)/dt;a.vx=(a.x-x)/dt;a.vz=(a.z-z)/dt
   a.vy=0;a.speed=Math.hypot(a.vx,a.vz)
   q.slide=a.vx*q.rx+a.vz*q.rz
   a.grounded=true;a.land=0;a.buffer=0
   setMotion(a,a.speed<.04?'idle':a.speed<2.54?'walk':a.speed<4.62?'run':'sprint',dt)
   updateOffer()
   return true
 }
 return {toggle,update,action,side:(op='shoulder')=>shoulder(held,s,op,arena,people),detach,
  get held(){return held},get near(){return near},get offer(){return offer},
  get approaching(){return held?.mode==='attach'},get path(){return path}}
}
