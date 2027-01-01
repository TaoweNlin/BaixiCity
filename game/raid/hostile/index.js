import * as T from 'three'
import {V,Q,Y,Z,sat} from './forms.js'
import {makeRig,syncSockets,retireUnused} from './rig.js'
import {arsenal} from './arsenal.js'
import {createMotion,animate,struck,recoil,poseKit} from './motion.js'
import {defensive,equipKit} from './modules.js'
import {lowPoint} from './surface.js'
import {makeVolumes,updateVolumes,cast} from './trace.js'
import {collapse,stepRagdoll,terrain} from './ragdoll.js'
import {makeMuzzle} from '../../tps/muzzle.js'
import {casing} from '../../tps/disc.js'

const seed=i=>{const n=Math.sin(i*2.491+13.84)*6181.48;return n-Math.floor(n)}
const v=V(),spin=Q(),inv=Q()
const key=a=>a?.id??a
const breakFrame=()=>new Promise(resolve=>{
 if(typeof requestIdleCallback==='function')requestIdleCallback(resolve,{timeout:64})
 else setTimeout(resolve,0)
})
export function makeHostiles({scene,ground=0,solids=[],props}){
 const issued=arsenal(props)
 const create=(a,rank)=>{const rig=makeRig(a,rank);issued.equip(rig);return rig}
 const floor=terrain(ground,solids)
 const group=new T.Group(),fx=new T.Group(),entries=new Map(),standby=new Map()
 group.name='断潮 · 人形敌人';fx.name='断潮 · 交火'
 group.add(fx);scene.add(group)
 const emitter=makeMuzzle({scene:fx})
 const state={active:true,scope:false,aim:0,draw:1,dt:0}
 const shell=casing()
 const cases=Array.from({length:22},()=>{
   const obj=shell.clone();obj.visible=false;fx.add(obj)
   return {obj,v:V(),w:0,age:99}
 })
 let frame=0,time=0,bangs=0,epoch=0,disposed=false,nativeStreams=null
 function prepareRig(rig){
   if(!nativeStreams||rig.releasePin)return
   nativeStreams.materials.prime(rig.group)
   rig.releasePin=nativeStreams.actor?.prepareCast?.(rig.group)
 }
 // Keep a bounded number of ready performers detached from the scene.
 // A spawn racing the idle queue is serviced immediately, never doubled.
 async function prime(specs=[]){
   if(disposed)return
   const run=epoch
   await issued.warm()
   if(run!==epoch)return
   for(const a of specs){
     const id=key(a)
     if(entries.has(id)||standby.has(id))continue
     await breakFrame()
     if(epoch!==run||standby.size>=6)return
     if(entries.has(id)||standby.has(id))continue
     const rig=create(a)
     standby.set(id,rig)
     prepareRig(rig)
   }
 }
 function remove(actor){
   const e=entries.get(key(actor));if(!e)return
   e.rig.dispose()
   entries.delete(key(actor))
 }
 function spawn(actor){
   if(disposed)throw Error('Hostile pool retired')
   const id=key(actor)
   if(entries.has(id))remove(actor)
   const rank=actor.rank==='boss'||actor.rank==='elite'?actor.rank:'guard'
   if(!Number.isFinite(actor.y))actor.y=floor.floor(actor.x,actor.z)
   for(const name of ['muzzle','head','chest','pelvis','shootDir','casing'])actor[name]=actor[name]?.isVector3?actor[name]:V()
   let rig=standby.get(id)
   standby.delete(id)
   if(rig){rig.releasePin?.();rig.releasePin=null}
   if(rig&&(rig.rank!==rank||rig.role!==(actor.role||'rifle'))){rig.dispose();rig=null}
   rig??=create(actor,rank)
   if(!actor.kit)equipKit(actor)
   actor.female=rig.person.F;actor.citizen=rig.person.number
   const h=createMotion(actor,seed(rig.person.number))
   const e={actor,rig,h,hulls:makeVolumes(rig.spec,rank,actor.kit,rig.modules),
     detached:[null,null,null],instrument:null,fragments:[],fall:null,lastFire:0,lastBang:-99}
   entries.set(id,e);group.add(rig.group)
   animate(e,0,time);poseKit(e,time);syncSockets(rig,actor);updateVolumes(e)
   return actor
 }
 function detach(e,item){
   const {key,mount}=item
   const bone=e.rig.parts[mount],a=e.actor,sign=key==='right'||key==='feed'?-1:1
   const hull=e.hulls.find(h=>h.item===item)
   if(hull)hull.size=0
   bone.updateWorldMatrix(true,false)
   const surface=e.rig.modules.get(mount)
   const pivot=surface.bounds.getCenter(V())
   const at=pivot.clone().applyMatrix4(bone.matrixWorld)
   const velocity=V(key==='chest'?.47:1.46*sign,item.device?1.44:1.85,key==='chest'?1.74:-.37).applyAxisAngle(Y,a.yaw||0)
   velocity.x+=(a.vx||0)*.71;velocity.z+=(a.vz||0)*.71
   const angular=V(.58,sign*.95,-.38).normalize()
   const d={p:at,pivot,mount,surface,scale:bone.scale.x,velocity,axis:angular,q:bone.getWorldQuaternion(Q()),
      age:0,surfaces:floor.near(at),speed:10.41+(mount%3)*3.71}
   e.fragments.push(d)
   return d
 }
 function armor(e){
  const {kit,armor}=e.actor
  if(kit.chest)for(let i=0;i<defensive.length;i++){
     const piece=kit[defensive[i]]
     if(armor<=0){piece.hp=0;piece.broken=true}
     if(piece.broken&&!e.detached[i])e.detached[i]=detach(e,piece)
  }
  const device=kit.feed||kit.radio
  if(device?.broken&&!e.instrument)e.instrument=detach(e,device)
 }
 const offset=V()
 function fragments(e,dt){
   const {parts,group:g}=e.rig
   for(const d of e.fragments){
    if(d.age>2.2)continue
    d.age+=dt;d.velocity.y-=10.97*dt
    d.p.addScaledVector(d.velocity,dt)
    d.q.premultiply(spin.setFromAxisAngle(d.axis,d.speed*dt))
    const scale=d.scale*Math.max(.0001,sat((2.1-d.age)*2.07))
    const axis=offset.copy(Y).applyQuaternion(inv.copy(d.q).invert())
    const ground=scale*(d.pivot.dot(axis)-lowPoint(d.surface,axis.x,axis.y,axis.z))
    if(floor.resolve(d.p,Math.max(.001,ground),d.surfaces)){
      d.velocity.y=Math.abs(d.velocity.y)*.201;d.velocity.x*=.78;d.velocity.z*=.78;d.speed*=.72
    }
    inv.copy(g.quaternion).invert()
    const joint=parts[d.mount]
    joint.position.subVectors(d.p,g.position).applyQuaternion(inv).divideScalar(e.rig.spec.scale)
    joint.quaternion.copy(inv).multiply(d.q)
    joint.scale.setScalar(scale)
    joint.position.sub(offset.copy(d.pivot).multiplyScalar(joint.scale.x).applyQuaternion(joint.quaternion))
   }
 }
 function bang(actor){
   const e=entries.get(key(actor))
   if(!e||e.fall||e.lastBang===frame||actor.alive===false)return
   e.lastBang=frame;recoil(e.h,e.rig.rank)
   const boss=e.rig.rank==='boss'
   emitter.shot({id:boss?'36':e.rig.rank==='elite'?'09':'08',muzzle:actor.muzzle,dir:actor.shootDir})
   const b=cases[bangs++%cases.length],o=b.obj
   o.position.copy(actor.casing);o.visible=true;o.scale.setScalar(boss?.94:.635)
   o.quaternion.copy(e.rig.parts[16].quaternion).premultiply(e.rig.group.quaternion)
   b.age=0;b.v.set(-1.36,.94+seed(bangs)*.71,-.47).applyAxisAngle(Y,actor.yaw||0)
   b.w=17.17+seed(bangs+71)*12.09
 }
 function hit(actor,part='torso',point=actor.chest,dir=Z,power=30,killed=false,feedback={}){
   const e=entries.get(key(actor));if(!e||e.fall)return
   const at=point||actor.chest,normal=v.copy(dir||Z).normalize()
   armor(e)
   struck(e.h,actor,part,at,normal,power,feedback)
   if(killed){
     if(!e.instrument&&actor.kit.feed&&actor.reload>.16&&actor.reload<.81)e.instrument=detach(e,actor.kit.feed)
     e.fall=collapse(e,part,at,normal,power,floor)
     e.rig.meshes[1].visible=false
   }
 }
 function tick(dt,actors,clock){
   frame++;time=clock??time+dt
   dt=Math.min(.09,Math.max(0,dt))
   state.dt=dt;emitter.step(state)
   for(let i=0;i<cases.length;i++){
     const b=cases[i],m=b.obj
     if(!m.visible)continue
     b.age+=dt;b.v.y-=9.84*dt;m.position.addScaledVector(b.v,dt)
     const y=floor.floor(m.position.x,m.position.z)+.012
     if(m.position.y<y){
       m.position.y=y;b.v.y=Math.abs(b.v.y)*.22;b.v.x*=.65;b.v.z*=.65;b.w*=.59
     }
     m.rotation.x+=dt*b.w;m.rotation.z+=dt*b.w*.49
     if(b.age>1.16)m.visible=false
   }
   for(const [id,e] of entries){
    const {rig,actor}=e
    if(!e.fall&&actor.alive===false)hit(actor,'torso',actor.chest,Z,27,true)
    if(e.fall){
      if(dt)stepRagdoll(e,dt,floor)
      if(e.fall.age>8.55){remove(actor);continue}
    }else{
      armor(e);animate(e,dt,time)
    }
    poseKit(e,time)
    fragments(e,dt)
    syncSockets(rig,actor)
    if(!e.fall){
      updateVolumes(e)
      const now=actor.fire||0
      if(now>.83&&e.lastFire<.83)bang(actor)
      e.lastFire=now
    }
   }
 }
 function trace(origin,dir,limit=Infinity,owner=null){return cast(entries.values(),origin,dir,limit,owner)}
 function discardPrime(){
   epoch++
   for(const r of standby.values()){r.releasePin?.();r.dispose()}
   standby.clear()
 }
 function clear(keepPrime=false){
   if(keepPrime)epoch++;else discardPrime()
   for(const e of entries.values())e.rig.dispose()
   entries.clear()
   emitter.clear();for(const c of cases)c.obj.visible=false
 }
 function dispose(){
   if(disposed)return
   disposed=true
   clear();group.removeFromParent()
   const owned=new Set()
   fx.traverse(o=>{
      if(o.isMesh){owned.add(o.geometry);owned.add(o.material)}
      if(o.isInstancedMesh)owned.add(o)
   })
   for(const v of owned)v.dispose?.()
   issued.release();retireUnused()
 }
 function preparePass(streams){
   // Prepared enemies are not children of the live scene until spawn.
   // Compile their opaque and skinned passes without moving their poses.
   nativeStreams=streams
   for(const rig of standby.values())prepareRig(rig)
 }
 return {spawn,prime,preparePass,discardPrime,remove,tick,trace,bang,hit,clear,group,dispose,weaponStats:issued.stats,inspect:a=>entries.get(key(a)),get size(){return entries.size}}
}

