import {V,Q,Y,X,Z,sat} from './forms.js'
import {Quaternion,Matrix4} from 'three'
import {jointWorld,place} from './rig.js'
import {bottomY} from './surface.js'
import {drum} from './specialist.js'

const plus=V(),delta=V(),p=V(),n=V(),x=V(),y=V(),z=V(),inc=V()
const rotate=new Matrix4(),q=new Quaternion(),poseQ=new Quaternion()
const lengths=[.139,.123,.152,.144,.094,.082,.057,.094,.082,.057,.086,.09,.072,.086,.09,.072,.058,.058]
const inverse=[.64,.71,.45,.86,.79,1.09,1.46,.79,1.09,1.46,.74,.99,1.31,.74,.99,1.31,1.47,1.47]
const anatomical=['torso','torso','torso','head','arm','arm','arm','arm','arm','arm','leg','leg','leg','leg','leg','leg','leg','leg']
const segments=[[4,5],[5,6],[7,8],[8,9],[10,11],[11,12],[13,14],[14,15],[12,16],[15,17]]
const freePieces=[16,17,18,23]
const noPair=[ [3,5],[3,8],[3,6],[3,9],[2,6],[2,9],[2,11],[2,14],[1,6],[1,9],
  [11,14],[12,15],[6,9],[11,15],[12,14],[5,8],[0,6],[0,9],[16,17],[13,12],[10,15] ]

export function terrain(ground,solids){
 const floor=typeof ground==='function'?ground:()=>Number.isFinite(ground)?ground:0
 const boxes=()=>typeof solids==='function'?solids():solids||[]
 const cache=new WeakMap()
 function near(center,reach=4.3){
   const result=[]
   for(const b of boxes()){
     if(!b||b.active===false||b.destroyed||(b.hp!=null&&b.hp<=0))continue
     if(!Number.isFinite(b.x)||!Number.isFinite(b.z)||!Number.isFinite(b.w)||!Number.isFinite(b.d)||!Number.isFinite(b.h))continue
     if(Math.abs(b.x-center.x)>reach+(b.w+b.d)*.51||Math.abs(b.z-center.z)>reach+(b.w+b.d)*.51)continue
     let hit=cache.get(b)
     if(!hit){hit={b};cache.set(b,hit)}
     hit.c=Math.cos(b.yaw||0);hit.s=Math.sin(b.yaw||0)
     result.push(hit)
   }
   return result
 }
 function resolve(a,r,nearby){
  let contact=0
  const bottom=floor(a.x,a.z)+r
  if(a.y<bottom){a.y=bottom;contact=1}
  for(let j=0;j<nearby.length;j++){
    const {b,c,s}=nearby[j]
    if(b.active===false||b.destroyed||(b.hp!=null&&b.hp<=0))continue
    const base=b.y??floor(b.x,b.z)
    const dy=a.y-base-b.h*.5,hy=b.h*.5
    if(Math.abs(dy)>hy+r)continue
    const dx=a.x-b.x,dz=a.z-b.z,hx=b.w*.5,hz=b.d*.5
    const u=c*dx-s*dz,v=s*dx+c*dz
    if(Math.abs(u)>hx+r||Math.abs(v)>hz+r)continue
    let X=u-Math.max(-hx,Math.min(hx,u))
    let Y=dy-Math.max(-hy,Math.min(hy,dy))
    let Z=v-Math.max(-hz,Math.min(hz,v))
    const sq=X*X+Y*Y+Z*Z
    if(sq>r*r)continue
    if(sq<1e-9){
      const m=hx+r-Math.abs(u),h=hy+r-Math.abs(dy),t=hz+r-Math.abs(v)
      if(h<m&&h<t){Y=Math.sign(dy||1)*h}
      else if(m<t)X=Math.sign(u||1)*m
      else Z=Math.sign(v||1)*t
    }else{
      const d=r/Math.sqrt(sq)-1
      X*=d;Y*=d;Z*=d
    }
    a.x+=c*X+s*Z;a.z+=c*Z-s*X;a.y+=Y
    if(Y>0)contact=1
  }
  return contact
 }
 return {near,resolve,floor}
}
function lock(j,k,strength=.99){
 const a=this.nodes[j],b=this.nodes[k]
 this.links.push({a,b,d:a.p.distanceTo(b.p),strength})
}
function solve(a,b,rest,power){
 delta.subVectors(b.p,a.p)
 const d2=delta.lengthSq()
 if(d2<1e-10)return
 const error=(1-rest/Math.sqrt(d2))*power/(a.inv+b.inv)
 a.p.addScaledVector(delta,a.inv*error)
 b.p.addScaledVector(delta,-b.inv*error)
}
const node=(p,r,inv,vel)=>({p,old:p.clone(),r,inv,vel,ground:false,clearance:0})

export function collapse(entry,part,point,dir,power,floor){
 const {rig,actor:a}=entry,{parts:b,spec}=rig
 const particles=[],rest=[],locals=[]
 const speed=Math.min(4.05,1.94+power*.018)*(entry.rig.rank==='boss'?.72:1)
 const k=spec.scale,start=rig.group.position.clone()
 rig.group.updateMatrixWorld(true)
 const translation=dir.clone().normalize()
 const links=rig.body.list.map(o=>{
    if(o.parent<0)return null
    return rig.body.list[o.parent].q.clone().invert().multiply(o.q)
 })
 const keys=new Map(b.slice(0,16).map((p,i)=>[p.key,i]))
 for(let i=0;i<18;i++){
  const id=i>=16?i===16?12:15:i
  const p=i===3?jointWorld(rig,id,0,spec.headRise,.021):jointWorld(rig,id,0,i>=16?-.034:0,i>=16?.153:0)
  const q0=b[id].getWorldQuaternion(Q())
  const area=part===anatomical[i]?1:.18
  const influence=Math.exp(-2.9*p.distanceTo(point))
  const accel=(.41+area*.36+influence*.77)*speed
  const vel=translation.clone().multiplyScalar(accel)
  vel.x+=(a.vx||0)*.41;vel.z+=(a.vz||0)*.41
  vel.y+=Math.min(2.18,.23+influence*1.62)
  if(i===3&&translation.y<.31)vel.y+=.47
  // A foot plant briefly resists the initial impulse, allowing the
  // direction of the struck joint to determine the fall.
  if(i>=10&&i!==13&&i!==10)vel.multiplyScalar(part==='leg'?.67:.27)
  const extra=rig.rank==='boss'?(i===3?.048:i===0||i===2||i===4||i===7?.052:i>=10?.012:0):0
  particles.push(node(p,(lengths[i]+extra)*k,inverse[i],vel))
  rest.push({p:p.clone(),q:q0})
 }
 const basis=new Quaternion().setFromAxisAngle(Y,a.yaw||0)
 const state={nodes:particles,awake:0,bind:links,keys,links:[],age:0,quiet:0,rest,solids:floor.near(start),start,scale:k,basis,restChest:Q(),restPelvis:Q(),sleep:false}
 for(const pair of segments)lock.call(state,...pair)
 for(const pair of [[0,1],[1,2],[2,3],[0,10],[0,13],[10,13],[1,10],[1,13],[2,4],[2,7],[4,7],[1,4],[1,7],
   [3,4,.68],[3,7,.68],[0,2,.84],[4,13,.49],[7,10,.49],[4,10,.63],[7,13,.63],[1,3,.46],
   [4,6,.069],[7,9,.069],[10,12,.119],[13,15,.119],[11,16,.43],[14,17,.43]])lock.call(state,...pair)
 const frame=(left,right,base,top,out)=>{
   x.subVectors(particles[right].p,particles[left].p).normalize()
   y.subVectors(particles[top].p,particles[base].p).normalize()
   z.crossVectors(x,y)
   if(z.lengthSq()<.0001)return
   z.normalize();y.crossVectors(z,x).normalize()
   out.setFromRotationMatrix(rotate.makeBasis(x,y,z))
 }
 state.frame=frame
 frame(4,7,1,2,state.restChest)
 frame(10,13,0,1,state.restPelvis)
 // A disconnected weapon gets two end particles and an off-axis particle
 // instead of being glued to a dead character's hand.
 const weapon=b[16],w=weapon.getWorldQuaternion(Q())
 const A=jointWorld(rig,16,0,0,-.217),B=jointWorld(rig,16,0,0,spec.weapon*.94),C=jointWorld(rig,16,0,-.166,.065)
 for(const [i,v] of [A,B,C].entries()){
   const speed0=translation.clone().multiplyScalar(.676+.68*i)
   speed0.addScaledVector(plus.copy(X).applyQuaternion(w),-.574-.16*i)
   speed0.y+=.25+i*.72
   particles.push(node(v,(entry.rig.rank==='boss'?.111:.049)*k,1.5,speed0))
 }
 lock.call(state,18,19);lock.call(state,19,20);lock.call(state,18,20)
 // The drum extends well past the centre plane of the weapon. Its own
 // contact turns the three-point gun onto its free side during a fall.
 if(a.kit?.feed&&!entry.instrument){
   const D=jointWorld(rig,16,...drum)
   particles.push(node(D,.127*spec.gunScale,1.36,particles[20].vel.clone()))
   for(const j of [18,19,20])lock.call(state,j,21)
 }
 state.shells=[];state.floor=floor.floor
 for(const [key,parent] of [['chest',2],['left',7],['right',4],['radio',2],['feed',21]]){
   const item=a.kit?.[key]
   if(!item||item.broken||!particles[parent])continue
   state.shells.push({node:particles[parent],matrix:b[item.mount].matrixWorld,surface:rig.modules.get(item.mount)})
 }
 for(const id of [19,20,21,22,24]){
   const parent=id===19?3:id===20?2:id===21?4:id===22?7:2
   if((id===21||id===22)&&entry.detached[id-21])continue
   const diff=jointWorld(rig,id).sub(rest[parent].p).applyQuaternion(q.copy(rest[parent].q).invert()).divideScalar(k)
   const rot=q.clone().multiply(b[id].getWorldQuaternion(Q()))
   locals.push({id,parent,diff,rot})
 }
 state.locals=locals
 rig.meshes[1].visible=false
 rig.citizen.group.blink(1)
 b[23].scale.setScalar(.0001)
 return state
}
function substep(s,dt,terrain){
 const nodes=s.nodes
 let energy=0
 for(const a of nodes){
  a.old.copy(a.p)
  a.vel.y-=10.38*dt
  a.p.addScaledVector(a.vel,dt)
  a.ground=false
 }
 for(let i=0;i<8;i++){
  for(const c of s.links)solve(c.a,c.b,c.d,c.strength)
  for(const [m,n] of noPair){
    const a=nodes[m],b=nodes[n],r=(a.r+b.r)*.819
    if(a.p.distanceToSquared(b.p)<r*r)solve(a,b,r,.66)
  }
   for(const a of nodes){
      if(terrain.resolve(a.p,a.r,s.solids))a.ground=true
      if(a.clearance>a.r){
        const floor=terrain.floor(a.p.x,a.p.z)+a.clearance
        if(a.p.y<floor){a.p.y=floor;a.ground=true}
      }
   }
 }
 const damp=Math.exp(-1.26*dt)
 for(const a of nodes){
   a.vel.subVectors(a.p,a.old).multiplyScalar(damp/dt)
   if(a.ground){a.vel.x*=.58;a.vel.z*=.58;a.vel.y=Math.max(0,a.vel.y*.36)}
   const speed=a.vel.length()
   if(speed>7.9)a.vel.multiplyScalar(7.9/speed)
   energy+=speed*speed
 }
 if(energy<.26&&s.age>.72)s.quiet+=dt
 else s.quiet=0
 s.awake+=dt
 if(s.quiet>.206||s.awake>3.94)s.sleep=true
}
function transfer(entry,s){
 const {rig}=entry,{group,parts:b}=rig
 const {rest,nodes,scale:k}=s
 group.position.copy(nodes[0].p)
 group.quaternion.identity()
 for(let j=0;j<16;j++){
   const joint=b[j]
   joint.position.subVectors(nodes[j].p,group.position).divideScalar(k)
   joint.quaternion.copy(rest[j].q)
 }
 // Derive the chest and hip frames from the whole triangle so that a
 // tumbling torso twists in three dimensions without reversing the face.
 s.frame(4,7,1,2,q)
 poseQ.copy(s.restChest).invert();q.multiply(poseQ)
 b[2].quaternion.premultiply(q)
 b[3].quaternion.premultiply(q)
 s.frame(10,13,0,1,q)
 poseQ.copy(s.restPelvis).invert();q.multiply(poseQ)
 b[0].quaternion.premultiply(q)
 b[1].quaternion.copy(b[0].quaternion).slerp(b[2].quaternion,.5)
 for(const [j,l] of segments){
   x.subVectors(rest[l].p,rest[j].p).normalize()
   y.subVectors(nodes[l].p,nodes[j].p).normalize()
   q.setFromUnitVectors(x,y)
   b[j].quaternion.copy(rest[j].q).premultiply(q)
 }
 // A soft chin constraint tracks the neck-to-skull vector.
 x.subVectors(rest[3].p,rest[2].p).applyQuaternion(q.copy(rest[2].q).invert()).applyQuaternion(b[2].quaternion).normalize()
 y.subVectors(nodes[3].p,nodes[2].p).normalize()
 q.setFromUnitVectors(x,y);poseQ.identity().slerp(q,.65);b[3].quaternion.premultiply(poseQ)
 b[3].position.sub(p.set(0,rig.spec.headRise,.021).applyQuaternion(b[3].quaternion))
 // The ragdoll drives the exact same cast skeleton. Keep the local
 // relationship of all secondary links (hair, fingers, cuffs and toes)
 // and distribute roll across the existing intermediate skin joints.
 const {set,link,map:m,list}=rig.body
 for(const i of [6,9]){
   const joint=b[i],source=list[m[joint.key].parent]
   joint.quaternion.copy(source.q).multiply(s.bind[m[joint.key].id])
 }
 for(const o of list){
   const id=s.keys.get(o.key)
   if(id!==undefined){
     set(o.key,b[id].position,b[id].quaternion)
     continue
   }
   const sign=o.key.endsWith('-1')?'-1':'1'
   if(o.key==='neck'){
      const neck=m.chest.q.clone().slerp(m.head.q,.5)
      link(o.key,neck)
   }else if(o.key.startsWith('joint')){
      set(o.key,m['elbow'+sign].pos,m['arm'+sign].q.clone().slerp(m['elbow'+sign].q,.5))
   }else if(o.key.startsWith('patella')){
      set(o.key,m['knee'+sign].pos,m['thigh'+sign].q.clone().slerp(m['knee'+sign].q,.5))
   }else{
      link(o.key,poseQ.copy(list[o.parent].q).multiply(s.bind[o.id]))
   }
 }
 for(const {id,parent,diff,rot} of s.locals){
   b[id].position.copy(diff).applyQuaternion(b[parent].quaternion).add(b[parent].position)
   b[id].quaternion.copy(b[parent].quaternion).multiply(rot)
 }
 z.subVectors(nodes[19].p,nodes[18].p).normalize()
 y.subVectors(nodes[18].p,nodes[20].p).normalize()
 x.crossVectors(y,z).normalize();y.crossVectors(z,x)
 q.setFromRotationMatrix(rotate.makeBasis(x,y,z))
 p.copy(nodes[18].p).sub(group.position).divideScalar(k).addScaledVector(z,.217*rig.spec.gunScale)
 for(const j of freePieces)place(b[j],p,q)
}
export function stepRagdoll(entry,dt,terrain){
 const s=entry.fall
 if(!s)return
 s.age+=dt
 if(s.sleep&&s.solids.some(({b})=>b.active===false||b.destroyed||b.hp<=0)){
   // A sleeping body loses support when a crate or tank is destroyed.
   s.solids=terrain.near(s.nodes[0].p);s.sleep=false;s.awake=s.quiet=0
 }
 if(!s.sleep){
   // Use the last solved world orientation, then constrain the carrier
   // in the next projection. Never inflate side clearance at a wall.
   for(const h of s.shells)h.node.clearance=0
   for(const {node,matrix,surface} of s.shells){
     const depth=node.p.y-bottomY(surface,matrix)
     node.clearance=Math.max(node.clearance,Math.min(.33,depth+.003))
   }
   const count=Math.max(1,Math.ceil(dt*90))
   for(let k=0;k<count;k++)substep(s,dt/count,terrain)
   transfer(entry,s)
 }
 if(s.age>7.9){
   const fade=sat((s.age-7.9)/.6)
   entry.rig.group.position.y-=dt*fade*3.6
   if(fade>=1)entry.rig.group.visible=false
 }
}

