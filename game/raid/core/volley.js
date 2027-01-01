import {Vector3} from 'three'
import {clamp} from '@arcforge2/core'
import {playerVolumes} from './body.js'
const vec=()=>new Vector3()

// Enemy fire uses swept segments on the fixed clock. A player can clear a
// line of fire after a shot leaves the weapon. Cover gets the same first
// intersection priority from either side, including at thin edges.
export function makeVolley({arena,hero,a,rand,feedback,damageObject,damagePlayer,explode,sound}){
 const pool=Array.from({length:88},()=>({p:vec(),dir:vec(),tail:vec(),alive:false,velocity:0,damage:0,kind:'',owner:null}))
 const {hitZones,volumes,body,ray,center,exposure}=playerVolumes(hero)
 const list=[],warnings=[]
 const tmp=vec(),last=vec(),to=vec(),side=vec()
 let head=0,clock=0,passTime=0,trace=null
 function bindActors(fn){trace=fn}
 function aperture(m,point){
   const stop=arena.segment(m.muzzle,point)
   const end=stop?tmp.copy(stop.point):point
   if(!trace)return end
   to.subVectors(end,m.muzzle)
   const reach=to.length()
   return trace(m.muzzle,to.normalize(),reach,m)?.point||end
 }
 function bullet(m,start,dir,speed,damage,kind){
   const q=pool[head++%pool.length]
   q.alive=true;q.p.copy(start);q.dir.copy(dir).normalize();q.velocity=speed
   q.damage=damage;q.kind=kind;q.age=0;q.owner=m
   feedback.enemyFlash(start,kind)
   sound(kind,m,kind==='rail'?1.04:.64)
 }
 function launch(m,target,policy,predict=true){
   if(!m.muzzle)return
   to.copy(target)
   const origin=m.muzzle
   const d=Math.max(1.2,to.distanceTo(origin))
   const approach=d/(m.elite?83:66)
   const lead=predict?(m.elite?.63:m.boss?.683:.406):0
   to.x+=a.vx*approach*lead;to.z+=a.vz*approach*lead
   const arc=rand()*Math.PI*2,injured=m.armUntil>clock
   const dispersion=(m.action==='suppress'?.0252:m.boss?.018:m.elite?.0159:.0214)*policy.accuracy
   const error=(.088+d*dispersion)*Math.sqrt(rand())*(injured?2.2:1)*(1.35-.44*m.focus+.098*m.speed)
   side.set(-Math.cos(m.yaw),0,Math.sin(m.yaw))
   to.addScaledVector(side,Math.sin(arc)*error)
   to.y+=Math.cos(arc)*error-.061
   const blocked=arena.segment(m.chest,origin,.009)
   if(blocked){feedback.impact(tmp.copy(blocked.point),blocked.normal,'metal');return}
   bullet(m,origin,tmp.subVectors(to,origin),m.elite?83:m.boss?76:66,m.c.damage*policy.damage,
      m.boss?'rotor':m.elite||m.action==='suppress'?'rifleB':'rifleA')
 }
 function signal(m,kind){
   if(kind==='jam'){
     feedback.impact(m.kit.radio.point,tmp.copy(m.shootDir).negate(),'actor',{kind:'interrupt',part:'gear'})
     sound('shatter',m,1.18)
   }else if(kind==='call')sound('read',m,1.07)
   else if(kind==='ping')sound('pause',m,.53)
   else if(kind==='sent')sound('accept',m,.78)
   else if(kind==='cut')sound('break',m,.84)
   else if(kind==='deploy')sound('lure',m,.85)
   else if(kind==='belt')sound('steel',m,.83)
 }
 function warn(m){sound(m.attack==='rail'?'capacitor':'lure',m,.92)}
 function special(m,policy){
  if(m.attack==='rail'){
   const stop=arena.segment(m.chest,m.muzzle,.017)
   if(stop){
    feedback.impact(tmp.copy(stop.point),stop.normal,'metal');sound('steel',m,.98)
    if(stop.body?.ref)damageObject(stop.body.ref,91,m.shootDir,false)
    return
   }
   to.subVectors(m.marked,m.muzzle).normalize()
   bullet(m,m.muzzle,to,142,62*policy.damage,'rail')
  }else{
   const n=m.phase>0?3:2
   const line=Math.atan2(m.marked.z-m.z,m.marked.x-m.x)
   for(let j=0;j<n;j++){
    const sign=j===1?1:j===2?-1:0
    const p=m.marked.clone()
    p.x=clamp(p.x-Math.sin(line)*2.85*sign,arena.bounds.west+.53,arena.bounds.east-.53)
    p.z=clamp(p.z+Math.cos(line)*2.85*sign,arena.bounds.north+.53,arena.bounds.south-.53)
    p.y=arena.bounds.y+.039
    warnings.push({p,delay:.51+j*.168,duration:.51+j*.168,damage:58*policy.damage,owner:m})
   }
   sound('launcher',m,1)
  }
 }
 function tick(dt,now,actors,playing){
  clock=now
  if(!playing)return
  for(const m of actors)if(m.alive&&m.action==='deploy'&&m.aim>.61){
   if(arena.segment(m.chest,m.muzzle,.017))continue
   feedback.deploy?.(m.muzzle,aperture(m,m.mount.aim),m.actionProgress)
  }else if(m.charging&&m.alive){
   const ray=m.attack==='rail'
   if(ray){
     if(!arena.segment(m.chest,m.muzzle,.017)){
      feedback.beam(m.muzzle,aperture(m,m.marked),m.charge)
     }
   }else feedback.warning(m.marked,m.charge,2.83)
  }
  for(let j=warnings.length-1;j>=0;j--){
    const w=warnings[j]
    w.delay-=dt
    if(w.delay<=0){
      explode(w.p,3.34,w.damage,'mortar',w.owner)
      warnings.splice(j,1)
    }else{
      const t=w.delay/w.duration
      feedback.warning(w.p,1-t*.55,2.68)
      tmp.copy(w.p);tmp.y+=13*t*t
      to.copy(tmp);to.y+=.88
      feedback.streak(to,tmp,'rail',.91)
    }
  }
  list.length=0
  for(const q of pool){
    if(!q.alive)continue
    q.age+=dt
    const len=dt*q.velocity
    last.copy(q.p)
    const ob=arena.space.ray(last,q.dir,len,{mask:7,pad:q.kind==='rail'?.033:.009,floor:true})
    const hit=ray(last,q.dir,ob?.t??len)
    // A crossing ally may enter after the gunner checked the aperture.
    // Resolve the earliest live skinned hit on this segment as well.
    const stop=hit?.distance??ob?.t??len
    const ally=trace?.(last,q.dir,stop,q.owner)
    q.p.addScaledVector(q.dir,ally?.distance??stop)
    q.tail.copy(q.p).addScaledVector(q.dir,-Math.min(q.age*q.velocity,q.kind==='rail'?4.92:1.31))
    feedback.streak(q.tail,q.p,q.kind,1)
    if(ally){
      feedback.impact(q.p,ally.normal,ally.module?'metal':'fabric')
      q.alive=false
    }else if(hit){
      const amount=hit.index>=5?.78:hit.index===0?1.15:1
      damagePlayer(q.damage*amount,q.owner,q.kind,hit.index)
      q.alive=false
    }else if(ob){
      const box=ob.body?.ref
      if(box?.kind==='barrel'||box?.kind==='crate'){
        damageObject(box,q.kind==='rail'?91:q.damage*.48,q.dir,false)
      }
      feedback.impact(q.p,ob.normal,box?.kind==='crate'?'wood':box?'metal':'stone')
      if(q.kind==='rail'&&q.p.distanceTo(center)<3.8)sound('steel',q.p,.84)
      q.alive=false
    }else if(q.age>1.47)q.alive=false
    else{
      if(now>passTime&&center.distanceToSquared(q.p)<1.34){passTime=now+.24;sound('pass',q.p,.46)}
      list.push(q)
    }
  }
 }
 function clear(){
   for(const p of pool)p.alive=false
   warnings.length=list.length=0
   clock=passTime=0
 }
 return {body,hitZones,volumes,exposure,launch,warn,signal,special,tick,clear,warnings,list,bindActors}
}
