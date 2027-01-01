import * as T from 'three'
import {skimmer} from './disc.js'
import {rangeEffects} from './range-fx.js'

const V=()=>new T.Vector3
const sat=x=>Math.max(0,Math.min(1,x))
const probes=[0,.19,-.19,.42,-.42,.78,-.78,1.22,-1.22,1.73,-1.73,2.36,-2.36,Math.PI]
const lanes=[[14,.16,1.64,.67],[16.6,-2.52,2.9,1.39],[19.8,4.58,2.1,1.85]]
const xAxis=new T.Vector3(1,0,0),yAxis=new T.Vector3(0,1,0),zAxis=new T.Vector3(0,0,1)

// Clip the local ray against both the round shield and the two lift pods.
// The screen-space reticle and an actual shot can probe the same frame
// independently. The only distance accepted is in front of the world hit.
function cylinder(o,d,r,back,front){
 let near=0,far=Infinity
 if(Math.abs(d.z)<1e-7){
   if(o.z<back||o.z>front)return Infinity
 }else{
   const a=(back-o.z)/d.z,b=(front-o.z)/d.z
   near=Math.max(0,Math.min(a,b));far=Math.max(a,b)
 }
 const k=d.x*d.x+d.y*d.y,h=o.x*d.x+o.y*d.y,w=o.x*o.x+o.y*o.y-r*r
 if(k<1e-12){
   if(w>0)return Infinity
 }else{
   const det=h*h-k*w
   if(det<0)return Infinity
   const s=Math.sqrt(det)
   near=Math.max(near,(-h-s)/k);far=Math.min(far,(-h+s)/k)
 }
 return near<=far?near:Infinity
}
function pod(o,d,s){
 let enter=0,exit=Infinity
 for(let j=0;j<3;j++){
   const p=j===0?s*o.x-.592:j===1?o.y-.023:o.z
   const v=j===0?s*d.x:j===1?d.y:d.z,r=j===0?.103:j===1?.152:.091
   if(Math.abs(v)<1e-7){
     if(Math.abs(p)>r)return Infinity
   }else{
     const m=-p/v,a=r/Math.abs(v)
     enter=Math.max(enter,m-a);exit=Math.min(exit,m+a)
   }
 }
 return enter<=exit?enter:Infinity
}

export function makeRange({scene,world,a,cam,city}){
 const rack=new T.Group
 rack.name='白汐市 · 巡飞练习';rack.visible=false;scene.add(rack)
 const template=skimmer()
 const targets=lanes.map((_,index)=>{
   const model=index?template.clone():template
   model.visible=false;rack.add(model)
   return {index,model,pos:model.position,center:V(),across:V(),radius:.508,maxHp:100,hp:100,
     alive:false,respawn:0,launch:0,stun:0,span:0,phase:0}
 })
 const fx=rangeEffects({scene,a,cam,city,world,template})
 const startPt=V(),candidate=V(),check=V(),origin0=V(),inverse=new T.Quaternion(),o=V(),d=V()
 let running=false,time=0

 // Probe alternate bearings only when the normal fan is obstructed. Shrink
 // each patrol lane at obstacles, so training also fits a confined alley.
 function place(t,yaw){
   const [range,side,height,travel]=lanes[t.index]
   const dist=Math.hypot(range,side),heading=yaw-Math.atan2(side,range)
   let best=-Infinity
   const clear=(p)=>world?.clear?.(p.x,p.y-.63,p.z,.74,1.26)!==false
   for(const step of probes){
     const angle=heading+step,s=Math.sin(angle),c=Math.cos(angle)
     candidate.set(origin0.x+s*dist,origin0.y+height,origin0.z+c*dist)
     const hit=world?.cast?.(startPt,candidate,.36)
     let reach=Math.min(dist,(hit?.t??Infinity)-.72)
     for(;reach>=1.86;reach-=1.04){
       candidate.set(origin0.x+s*reach,origin0.y+height,origin0.z+c*reach)
       if(!clear(candidate))continue
       let free=true
       for(let i=0;i<t.index;i++){
         if(targets[i].alive&&targets[i].center.distanceToSquared(candidate)<4.9){free=false;break}
       }
       if(!free)continue
       const score=reach/dist-Math.abs(step)*(t.index?.59:1.24)
       if(score>best){
         best=score;t.center.copy(candidate);t.across.set(-c,0,s)
       }
       break
     }
     if(best>.985)break
   }
   if(!Number.isFinite(best)){
     // A very tight interior may have no valid point. Do not put a hidden
     // target inside a wall or count it as a kill.
     t.alive=t.model.visible=false;t.respawn=Infinity
     return
   }
   t.span=0
   for(let width=.18;width<travel+.17;width+=.18){
     const r=Math.min(width,travel)
     if(!clear(check.copy(t.center).addScaledVector(t.across,r))||!clear(check.copy(t.center).addScaledVector(t.across,-r)))break
     t.span=r
   }
   reset(t)
 }
 function reset(t){
   t.hp=t.maxHp;t.alive=t.model.visible=true
   t.respawn=t.stun=0;t.launch=.39
   t.phase=0;pose(t,0)
 }
 function pose(t,dt){
   const i=t.index
   t.phase+=dt*(i===0?.8:i===1?-1.09:.89)
   const move=t.span*Math.sin(t.phase)*(i?1:sat((time-2.28)*.73))
   const base=t.center,p=t.pos
   p.copy(base).addScaledVector(t.across,move)
   p.y+=(i?.184:.085)*Math.sin(time*1.77+2.47*i)+.032*Math.sin(time*3.33)
   const x=a.x-p.x,z=a.z-p.z
   const yaw=Math.atan2(x,z),tilt=Math.atan2(p.y-a.y-1.5,Math.hypot(x,z))
   const push=t.stun*t.stun
   t.model.rotation.set(tilt+.166*push+.016*Math.sin(time*2.9+i),yaw,.052*Math.cos(t.phase)+.071*push,'YXZ')
   p.x-=Math.sin(yaw)*push*.19;p.z-=Math.cos(yaw)*push*.19
   t.model.children[2].rotation.z=(i%2?-1:1)*(.75*time+1.7*i+push*.32)
 }
 function start(origin,yaw){
   time=0;running=rack.visible=true
   origin0.copy(origin);startPt.copy(origin);startPt.y+=1.48
   for(const t of targets)place(t,yaw)
 }
 function stop(){
   running=rack.visible=false
   for(const t of targets)t.alive=t.model.visible=false
   fx.clear()
 }
 function tick(state){
   const dt=state.dt
   if(running&&!state.training)stop()
   fx.begin(state)
   if(running){
     time+=dt
     for(const t of targets){
       if(!t.alive){
         t.respawn-=dt
         if(t.respawn>1e-6)continue
         reset(t)
       }
       t.stun=Math.max(0,t.stun-dt*5.9);t.launch=Math.max(0,t.launch-dt)
       pose(t,dt)
       fx.flyer(t,xAxis,yAxis,zAxis)
     }
   }
   fx.end()
 }
 function trace(origin,dir,maxDist=Infinity){
   if(!running||maxDist<=0)return null
   let target=null,distance=maxDist,critical=false
   for(const t of targets){
     if(!t.alive)continue
     inverse.copy(t.model.quaternion).invert()
     o.subVectors(origin,t.pos).applyQuaternion(inverse)
     d.copy(dir).applyQuaternion(inverse)
     const near=Math.min(cylinder(o,d,.508,-.111,.115),cylinder(o,d,.343,-.195,.132),pod(o,d,-1),pod(o,d,1))
     if(near>=distance)continue
     target=t;distance=near
     critical=Math.hypot(o.x+d.x*near,o.y+d.y*near)<=.172
   }
   return target?{target,distance,critical,point:V().copy(origin).addScaledVector(dir,distance)}:null
 }
 function shot(info){
   const t=info.hit?.target
   let destroyed=false
   if(running&&t?.alive&&targets.includes(t)){
     t.hp=Math.max(0,t.hp-Math.max(0,info.damage));t.stun=1
     if(!t.hp){
       destroyed=true;t.alive=t.model.visible=false
       t.respawn=2.6
     }
   }
   fx.shot(info,destroyed)
   return {destroyed}
 }
 return {start,stop,tick,trace,shot,targets,stats:fx.stats}
}
