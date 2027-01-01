import {clamp,damp,lerp,wrap} from '@arcforge2/core'
import {makeNavigator} from './core/arena.js'
import {makeFeet} from './ai/feet.js'
import {makePositions} from './ai/positions.js'
import {makeHarbor} from './ai/harbor.js'
import {makeContact} from './ai/contact.js'
import {V,active,bearing,range,makeSignals} from './ai/signals.js'
import {roleTraits,assignTeam,crewStep,reloadDuration,beginBelt} from './ai/teams.js'
import {equipKit} from './hostile/modules.js'
import {FLOOR} from './quay/plan.js'

export const archetypes={
 guard:{health:125,armor:0,pace:3.61,spacing:11.5,delay:1.47,cycle:.149,damage:13,clip:15},
 elite:{health:265,armor:144,pace:4.03,spacing:9.6,delay:1.28,cycle:.132,damage:15,clip:20},
 boss:{health:1120,armor:260,pace:2.25,spacing:14,delay:1.17,cycle:.128,damage:14,clip:24}
}
const names={guard:'断潮突击手',elite:'破阵卫士',boss:'锚王'}

// The controller changes intent a few times a second, senses at fixed-step
// rate and lets the body solve every step. No moving agent turns toward a
// firing solution while running down a lane. Arrive, brace, then fire.
export function makeSquad({arena,people,rig,player,world,fields,gun,voice,announce,rand}){
 fields.bindActors?.(rig.trace)
 const nav=makeNavigator(arena)
 const contact=makeContact(arena,people,player,world)
 const feet=makeFeet(arena,nav,people,player,contact)
 const network=makeSignals({arena,people,fields,player,gun,rand})
 const posts=makePositions({arena,people,feet,network,rand})
 const harbor=makeHarbor({arena,people,feet,posts,network,announce,bark:announceOnce})
 const origin=V(),to=V()
 let now=0,sector=-1,since=0,spoken=0,decision=0,slots=0,advance=0
 function announceOnce(id,m,cool=3.89){
    if(now<spoken||!network.talk(now,cool))return
    voice(id,m,1);spoken=now+cool
 }
 function spawn(spec,zone,delay=.7){
   if(zone!==sector){
     sector=zone;network.reset(zone,now);harbor.reset();since=now;spoken=now+(zone===0?6.62:zone===2?4.21:2.25)
     decision=now+1.23;advance=now+2.61;slots=0
   }
   const c=roleTraits(spec,archetypes[spec.rank]),elite=spec.rank==='elite',boss=spec.rank==='boss'
   const flank=spec.tactic==='left'||spec.tactic==='right'
   const lane=flank?(spec.tactic==='left'?-1:1):spec.z<102?-1:1
   const m={...spec,zone,elite,boss,c,display:c.display||names[spec.rank],maxHp:c.health,hp:c.health,maxArmor:c.armor,armor:c.armor,
    aim:0,fire:0,crouch:0,lean:0,pitch:0,charge:0,phase:0,speed:0,vx:0,vz:0,alive:true,reload:0,
    shotIn:Math.max(.56,delay)+(zone===0?.073:.035)+rand()*.24,
    burst:0,reserve:c.clip,focus:0,blocked:0,deathAge:0,spawned:now,wake:now+Math.min(.423,.04+delay*.084+rand()*.092),
    path:[],pathAt:0,post:null,dest:null,stuck:0,repath:0,recoveries:0,settle:0,
    visible:false,firing:false,lastSeen:network.last.clone(),observed:network.last.clone(),
    track:network.last.clone(),seenAt:-100,intel:-32,acquire:now+.13,heard:false,
    hurtUntil:0,armUntil:0,legUntil:0,injurySide:1,armInjury:0,legInjury:0,
    specialAt:now+delay+3.36,volley:0,marked:V(),chargeAt:0,charging:false,lastHit:-20,disabled:0,
    gait:'idle',gaitPower:0,gaze:spec.yaw,aimYaw:spec.yaw,turn:0,job:'standing',stride:.935+.13*rand(),
    stance:'guard',lane,flank,flanked:0,began:now,committed:0,busy:0,arrived:0,nextPlan:now+delay+.36+rand()*.31,
    relocate:now+delay+2.52+rand()*1.68,burstsHere:0,blockedShot:0,
    intent:'guard',brainAt:now+.086,shotMark:V(),aimPoint:V(),suppress:false,initialized:false,
    previous:null,previousUntil:0,holdUntil:0,
    inPosition:false,ready:false}
   assignTeam(m);equipKit(m);network.enlist(m)
   people.push(m);rig.spawn(m)
   if(!zone)harbor.enlist(m,now)
   return m
 }
 function eligible(m){
   return m.alive&&m.zone===sector&&m.wake<=now&&now>=m.hurtUntil&&!m.charging&&!m.reload
 }
 function conceal(m,duration){
   m.burst=0;m.busy=now+duration;m.stance='hide';m.holdUntil=m.busy
   if(m.post?.high&&!feet.order(m,m.post.rest,'hide',now)){
     m.post=null;m.stance='search'
   }
 }
 function finishBurst(m,policy){
   m.burstsHere++
   m.shotIn=(m.c.delay+rand()*.41)*policy.cadence
   if(m.post)conceal(m,Math.max(.51,m.shotIn-(m.post.high?.68:.57))+.11+rand()*.464)
   else{
     m.stance='check';m.nextPlan=now+.193+rand()*.217
     if(m.boss)m.holdUntil=now+.36
   }
 }
 function assign(m,how){
   const ok=posts.go(m,now,how)
   if(!ok)return false
   m.intent=how;m.blockedShot=0
   if(how==='flank'){
    network.reserve(m,now);announceOnce('flank',m)
   }
   if(how==='push')announceOnce(now-Math.max(m.reloadSeen,network.reload)<.78?'exposed':'push',m)
   return ok
 }
 function plan(m){
   const lost=now-m.intel,rangeTo=range(m,m.observed)
   if(m.stance==='sidestep')return
   if(!posts.valid(m)){
      feet.stop(m);m.post=null;m.stance='search';m.nextPlan=now
      m.relocate=now;m.burst=0
   }
   if(m.charging||m.burst||m.action||now<m.hurtUntil||now<m.disabled)return
   if(m.dropFlank){
     m.dropFlank=false
     if(assign(m,'withdraw'))return
   }
   // Leave the signaller on station until first contact or the initial
   // listening window expires. No pursuit of a silent, hidden intruder.
   if(m.role==='radio'&&!network.call?.attempts&&network.linked&&now-m.spawned<6.25)return
   if(m.mount&&!m.mount.disabled&&m.visible&&!m.dest&&m.blockedShot<.24&&
      m.stance!=='hide'&&m.stance!=='settle'&&m.burstsHere<2&&rangeTo>5.2)return
   if(m.harbor&&harbor.plan(m,now))return
   if(!m.initialized){
     m.initialized=true
     if(m.tactic==='cover'&&assign(m,'secure'))return
     if(m.flank&&!network.flanker&&people.some(q=>q.alive&&q!==m&&q.zone===sector)&&assign(m,'flank'))return
   }
   if(m.stance==='moving'){
     // Running to cover is a commitment. Do not replan merely because a
     // glimpse of the target becomes available between two containers.
     if(m.dest){
       const exposed=m.visible&&now-m.began>1.52&&rangeTo<12.75&&m.job!=='withdraw'
       if(m.visible&&rangeTo<4.89||exposed&&m.job==='flank'&&
          Math.abs(m.z-m.observed.z)>5.13&&!arena.segment(m.head,m.observed,.041)){
         m.post=null;feet.stop(m)
       }else if(now-m.began>8.38){
         feet.stop(m);m.post=null;m.stance='search';m.nextPlan=now+.3;return
       }else return
     }
     posts.arrive(m,now)
     return
   }
   if(m.dest)return
   if(m.stance==='settle'){
     if(now<m.settle)return
     if(m.post&&!m.reload){
       conceal(m,m.post.high?.39:.316);return
     }
     m.stance='scan';m.nextPlan=now+.64
   }
   if(m.stance==='hide'){
     if(now<m.holdUntil||m.reload)return
     // A second exposure from the same corner is risky. If nobody has
     // walked into the lane, transfer to a new post from concealment.
     if(m.post&&(m.burstsHere>=(m.elite?2:3)||now>m.relocate&&m.burstsHere)){
       if(assign(m,m.lastHit>now-1.5?'withdraw':rangeTo>14?'push':'secure'))return
     }
     if(m.post&&posts.shift(m,now,true)){
       m.stance='peek';m.nextPlan=now+1.24;return
     }
     m.post=null;m.stance='search'
   }
   if(now<m.nextPlan||m.busy>now||m.holdUntil>now)return
   m.nextPlan=now+.31+rand()*.38
   if(m.reload>0){
     if(!m.post&&!m.boss&&m.reload<.27)assign(m,'withdraw')
     return
   }
   if(m.boss){
     if(now>m.specialAt-.96&&(m.visible||lost<4.73))return
     if(now<m.relocate&&m.blocked<2.41&&m.burstsHere<2)return
     if(m.visible&&m.shotIn<.37&&rangeTo<22)return
     assign(m,'advance');return
   }
   if(network.flanker===m&&now>m.flanked){
     if(assign(m,'flank'))return
   }
   if(now-Math.max(m.reloadSeen,network.reload)<.52&&now>advance&&!m.post&&rangeTo>8.71){
      if(assign(m,'push')){advance=now+5;return}
   }
   if(m.lastHit>now-1.09&&m.hp<m.maxHp*.58&&!m.post&&m.aim<.37&&now-m.arrived>1.42){
      if(assign(m,'withdraw'))return
   }
   if(m.visible&&m.shotIn<.42&&m.blockedShot<.38)return
   if(m.visible&&rangeTo<4.93&&m.burstsHere){assign(m,'withdraw');return}
   if(m.post&&m.blocked<1.27&&m.blockedShot<.51&&now<m.relocate&&m.burstsHere<3)return
   if(m.blockedShot>.46||(!m.visible&&m.blocked>1.11&&now-m.arrived>.94)||
       m.burstsHere>=2||now>m.relocate||m.burstsHere>0&&!m.post){
     const push=(!m.visible&&rangeTo>9.7||rangeTo>18||lost>4.03)&&advance<now
     const how=push?'push':m.visible&&m.lastHit>now-1.6?'withdraw':'secure'
     if(assign(m,how)&&push)advance=now+2.38
   }
 }
 function special(m,policy){
   const phase=m.hp<=m.maxHp/3?2:m.hp<=m.maxHp*2/3?1:0
   if(phase>m.phase){
     m.phase=phase
     voice('phase'+phase,m,3)
     m.specialAt=Math.min(m.specialAt,now+1.18)
     announce(phase===1?'锚王 · 转入侧翼压制':'锚王 · 电磁炮过载',2.2)
     if(m.dest){m.post=null;feet.stop(m)}
   }
   if(now<m.disabled||m.reload)return
   if(!m.charging&&now>=m.specialAt&&!m.burst){
      if(!m.visible&&now-m.intel>5.67&&now-since>7.8)return
      if(m.dest){feet.stop(m);m.stance='settle';m.settle=now+.163;return}
      if(m.speed>.28||Math.abs(wrap(bearing(m,m.observed)-m.yaw))>.69)return
      m.charging=true;m.burst=0;m.chargeAt=now;m.core=50;m.charge=0;m.stance='special'
      m.attack=!m.visible||network.friendly(m,m.muzzle,m.observed)||(m.phase===2?m.volley%3!==0:m.volley%2)?'mortar':'rail'
      m.warning=m.attack==='rail'?1.58:m.phase===2?1.41:1.83
      m.marked.copy(m.observed)
      m.marked.y=FLOOR+(m.attack==='rail'?1.167:.06)
      m.volley++;voice(m.attack==='rail'?'rail':'danger',m,3);fields.warn(m)
   }
   if(m.charging){
      m.charge=clamp((now-m.chargeAt)/m.warning,0,1)
      if(m.charge<.435){
        m.marked.x=m.observed.x+(m.visible?player.vx*.17:0)
        m.marked.z=m.observed.z+(m.visible?player.vz*.17:0)
      }
      if(m.charge>=1){
       if(m.attack!=='rail'||!network.friendly(m,m.muzzle,m.marked)){
         fields.special(m,policy);rig.bang(m)
       }
       m.charging=false;m.charge=0;m.specialAt=now+(m.phase===0?6.13:m.phase===1?4.51:3.24)*policy.cadence
       m.shotIn=.91;m.holdUntil=now+.58;m.stance='recover';m.relocate=now+.753
      }
   }
 }
 function acquire(m){
   m.suppress=false
   const t=m.aimPoint
   if(m.charging)return t.copy(m.marked)
   if(m.action==='deploy'||m.action==='suppress'){
     m.suppress=m.action==='suppress'
     return t.copy(m.mount.aim)
   }
   if(m.visible)return t.copy(m.track)
   t.copy(m.observed)
   if(m.harbor)return t
   // Attack a witnessed destructible screen or suppress a recently
   // occupied aperture for a flanking partner. Do not follow unseen motion.
   const knows=now-m.intel<2.24||m.heard
   const supporting=network.flanker&&network.flanker!==m&&network.flanker.alive
   if((knows||supporting&&now-m.intel<3.38)&&!m.boss){
     origin.copy(m.head);fromPoint(m,origin)
     const hit=arena.segment(origin,t,.016)
     const b=hit?.body?.ref
     if(b?.kind==='crate'||b?.kind==='barrel'&&range(b,m)>6.24){
       t.set(b.x,b.y+.692,b.z);m.suppress=true
     }else if(supporting&&m.blocked<1.91&&m.seenAt>now-2.49&&(!b||b.kind==='low')){
       t.y=FLOOR+1.26
       if(!arena.segment(origin,t,.022))m.suppress=true
     }
   }
   return t
 }
 function fromPoint(m,v){
   v.y=Math.max(FLOOR+.89,m.head.y-(m.boss?.276:.147))
   return v
 }
 function handle(m,dt,policy){
   const hurt=now<m.hurtUntil||now<m.disabled
   const port=m.job==='hide'||m.job==='reveal'||m.job==='shuffle'||m.job==='sidestep'
   const resting=m.stance==='hide'||m.stance==='settle'
   const duck=!!(m.post&&!m.post.high&&!m.dest&&(resting||m.reload||hurt))
   const calling=m.action==='call'
   const planted=m.action==='deploy'||m.action==='suppress'
   const attacking=!calling&&!m.reload&&!hurt&&!resting&&!m.dest&&now>=m.acquire
   const p=acquire(m),az=bearing(m,p),distance=range(m,p)
   m.closeGuard=!m.charging&&m.visible&&distance<(m.boss?1.62:1.35)
   const raised=!m.closeGuard&&!!(m.charging||planted||attacking&&(m.visible||m.suppress||m.burst||m.blocked<.37)&&m.shotIn<.83)
   // A guard who just saw a head disappear stays trained on that aperture.
   // This does not satisfy acquisition or grant permission to shoot blind.
   const watchingGap=m.harbor&&m.stance==='peek'&&!m.dest&&!hurt&&!m.reload&&now-m.seenAt<1.61&&m.shotIn<.74
   const aim=calling||m.closeGuard?0:raised?1:watchingGap?.81:m.dest&&port&&m.job==='reveal'?.47:!m.dest&&m.visible&&!m.reload&&!hurt?.27:0
   let watching=m.dest&&!port&&now-m.intel>1.48?bearing(m,m.dest):az
   if(!m.visible&&!m.heard&&!m.dest&&!raised&&!m.charging&&m.blocked>1.24&&!resting){
     watching=wrap(az+Math.sin(.91*now+m.slot*2.127)*clamp((now-m.intel)*.17,.28,1.29))
   }
   feet.move(m,dt,now,{lock:hurt||calling||planted||m.charging||!!m.burst,watch:watching,aiming:raised})
   m.aim=lerp(m.aim,aim,damp(aim>m.aim?(m.boss?7.5:m.elite?13.57:11.2):13,dt))
   m.crouch=lerp(m.crouch,duck?1:0,damp(11.76,dt))
   const lean=m.post?.high&&m.stance==='peek'&&!m.dest?-.67*m.post.side:
     m.post&&!duck&&m.aim>.72?m.post.side*.18:0
   m.lean=lerp(m.lean,lean,damp(10,dt))
   // Use the actual gun mount height. A standing guard, a petite operator
   // and the captain carry their weapons at visibly different heights.
   const height=m.aim>.77&&m.muzzle?m.muzzle.y:fromPoint(m,origin.copy(m.head)).y
   const pitch=Math.atan2(p.y-height,Math.max(.39,distance-(m.boss?1.14:.714)))
   m.pitch=lerp(m.pitch,clamp(pitch,-.62,.54),damp(12.34,dt))
   const basis=wrap(az-m.yaw)
   m.ready=raised&&!m.charging&&m.action!=='deploy'&&m.aim>.88&&m.speed<.367&&m.crouch<.13&&
     Math.abs(basis)<.694&&Math.abs(wrap(az-m.aimYaw))<.087
 }
 function shoot(m,dt,policy){
   if(!m.ready||m.shotIn>0||m.dest||!eligible(m)||!m.visible&&!m.suppress)return
   if(m.mount&&!m.mount.disabled&&m.action!=='suppress')return
   const t=m.aimPoint
   const blocked=arena.segment(m.chest,m.muzzle,.019)||arena.segment(m.muzzle,t,.01,.18)
   const obstacle=blocked?.body?.ref
   const canBreak=obstacle&&(obstacle.kind==='crate'||obstacle.kind==='barrel'&&range(m,obstacle)>5.73)
   const near=network.friendly(m,m.muzzle,t)
   const direction=to.subVectors(t,m.muzzle).normalize()
   const bad=Math.abs(wrap(Math.atan2(m.shootDir.x,m.shootDir.z)-Math.atan2(direction.x,direction.z)))>.215
   if(near||blocked&&(!canBreak||m.harbor&&m.action!=='suppress')||bad){
     m.blockedShot+=dt
     if(m.blockedShot>.21&&m.burst){m.burst=0;m.shotIn=.293}
     if(m.blockedShot>.46){m.nextPlan=Math.min(m.nextPlan,now+.07);m.relocate=now}
     return
   }
   m.blockedShot=0
   if(!m.burst){
     if(slots>=(policy.damage>1?3:2)&&!m.boss){m.shotIn=.122+rand()*.16;return}
     const size=m.harbor?harbor.volley(m,now,policy):m.action==='suppress'?m.reserve:
       m.mount?.disabled?2:m.boss?6+m.phase*2:m.elite?4:3
     if(!size)return
     m.burst=Math.min(size,m.reserve);slots++
     if(m.suppress)announceOnce('coverFire',m)
     else if(rand()<.18&&!m.boss)announceOnce(m.elite?'callC':rand()>.49?'callA':'callB',m)
   }
   m.burst--;m.reserve--;m.firing=true;m.fire=1;m.shotMark.copy(t)
   rig.bang(m)
   fields.launch(m,t,policy,!m.suppress&&!canBreak)
   m.shotIn=m.c.cycle*(1-.064*m.phase)
   if(m.action==='suppress'){
     m.mount.count++
     if(!m.reserve){
        m.burstsHere++
        beginBelt(m,now,fields)
        if(m.post)conceal(m,reloadDuration(m)-.11)
        announceOnce('load',m,3.11)
     }
     return
   }
   if(!m.burst)finishBurst(m,policy)
   if(!m.reserve){
     m.reload=.0001;m.burst=0
     if(m.post)conceal(m,1.51)
     if(!m.boss&&m.visible)announceOnce('load',m,3.11)
   }
 }
 function update(dt,clock,target,policy,live){
   now=clock;slots=0
   for(const m of people){
     m.fire=0;m.firing=false;m.ready=false
     if(!m.alive){m.deathAge+=dt;continue}
     if(m.burst)slots++
   }
   if(live){
     network.update(now,dt,target,policy)
     if(now>decision){
       const flanking=people.find(q=>q.alive&&q.zone===sector&&q.dest&&q.job==='flank')
       if(!flanking&&!(sector===0&&people.some(q=>q.alive&&q.harbor?.orders)))network.role(now)
       decision=now+.636
     }
     for(const m of people){
        if(!active(m,now))continue
        if(m.requestStop||m.dropFlank&&m.dest){
          feet.stop(m);m.requestStop=false;m.post=null;m.stance='search';m.nextPlan=now
          if(m.harbor)m.harbor.orders=false
        }
        if(m.reload>0){
          m.reload+=dt/reloadDuration(m)
          if(m.reload>=1){m.reload=0;m.reserve=m.c.clip}
        }
        m.shotIn=Math.max(0,m.shotIn-dt)
        contact.step(m,feet,now)
        if(m.boss&&m.stance!=='sidestep')special(m,policy)
        if(m.mount)crewStep(m,now,policy,fields)
        if(now>m.brainAt){
          if(!m.boss&&m.seenAt>0&&now-m.seenAt>4.42&&now-m.seenAt<4.65&&now-network.raw>3.3)announceOnce('lost',m)
          plan(m);m.brainAt=now+.092+rand()*.061}
        handle(m,dt,policy)
     }
   }
   rig.tick(dt,people,now)
   if(live)for(const m of people)if(m.alive)shoot(m,dt,policy)
 }
 function reset(){now=0;sector=-1;slots=0;decision=0;network.reset(0,0)}
 return {spawn,update,reset,route:nav.route,walkWorld:contact.walkWorld,network,jam:(t=now)=>network.jam(t,rig)}
}
