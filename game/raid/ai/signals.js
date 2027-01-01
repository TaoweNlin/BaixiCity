import {Vector3} from 'three'
import {clamp,wrap} from '@arcforge2/core'
import {makeChannel} from './channel.js'

export const V=()=>new Vector3()
export const range=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z)
export const bearing=(a,b)=>Math.atan2(b.x-a.x,b.z-a.z)
export const active=(m,now)=>m.alive&&now>=m.wake
export const alarmAt=(zone)=>[696+3,696+41,696+83][zone]

// One memory per fireteam. Information from a spotter needs time to reach
// the rest of the squad. Behind a wall, observations do not follow the player.
export function makeSignals({arena,people,fields,player,gun,rand}){
 const last=V(),relay=V(),noise=V(),eye=V(),edge=V()
 let contact=-100,since=-100,heard=-100,reloading=-100,transmit=-100,deliver=0,stamp=0,known=false
 let radio=-7,leader=null,zone=-1,channel=null
 const linked=()=>!channel?.state.lostAt
 function enlist(m){
   if(m.role==='radio')channel=makeChannel(m,fields)
 }
 function reset(id,t){
   zone=id;contact=since=heard=reloading=transmit=-100
   channel=null;radio=t-1.9;leader=null;known=false;deliver=0;stamp=gun?.stats.shots||0
   last.set(alarmAt(zone),player.y+1.33,102+[0,-3.5,4][zone])
   relay.copy(last);noise.copy(last)
 }
 function canSee(m,p,d,facing){
   if(d>49||Math.abs(facing)>(m.boss?1.71:1.514)&&d>3.7&&m.lastHit<m.now-.5)return false
   eye.copy(m.head);eye.y+=.035
   if(!arena.segment(eye,p,.012,.065))return p
   const head=fields.hitZones[0]
   if(!arena.segment(eye,head,.013,.061))return head
   // A raised hand is a valid target during blind fire. Observers retain
   // that visible point, not the position of the hidden torso behind it.
   if(gun?.cover&&d<31){
     for(let i=15;i<=18;i++){
       const hand=fields.hitZones[i]
       if(hand&&!arena.segment(eye,hand,.017,.024))return hand
     }
   }
   // The near foot can also give away a sprint past a waist-high screen.
   for(let j=7;j<=8;j++){
    edge.copy(fields.hitZones[j]);edge.y+=.038
    if(!arena.segment(eye,edge,.014,.04))return edge
   }
   return false
 }
 function update(now,dt,target,policy){
   const shots=gun?.stats.shots||0
   if(shots!==stamp){
     stamp=shots
     const v=gun?.detail?.muzzle||target
     noise.set(v.x+(rand()-.5)*1.91,player.y+1.31,v.z+(rand()-.5)*1.91)
     heard=now
   }
   // A broken receiver cannot deliver an in-flight sight report. Old
   // observations already held by individual soldiers remain valid.
   if(!linked()){known=false;contact=reloading=-100}
   if(known&&now>=deliver){
      last.copy(relay);contact=transmit;known=false
   }
   let focus=0,see=null
   for(const m of people){
     if(!active(m,now)||m.zone!==zone)continue
     const prev=m.visible,d=range(player,m)
     m.now=now
     const headYaw=m.yaw+clamp(wrap(m.gaze-m.yaw),-.81,.81)
     const delta=wrap(bearing(m,target)-headYaw)
     const pt=canSee(m,target,d,delta)
     m.visible=!!pt
     m.heard=now-heard<.72&&d<(m.elite||m.boss?39:31)
     if(pt){
       if(!prev){
        const lost=now-m.seenAt
        if(lost>.14){
           const ready=m.aim>.49||m.stance==='peek'
           const wait=(ready?.105:m.boss?.278:m.elite?.263:.373)+rand()*.137
           m.acquire=now+wait*policy.cadence
        }
       }
       m.blocked=0;m.lastSeen.copy(pt);m.seenAt=now
       m.observed.copy(pt);m.intel=now
       const weight=clamp((now-m.acquire+.42)*2,0,1)
       m.track.lerp(pt,1-Math.exp(-dt*(m.elite||m.boss?24.7:17.6)))
       if(!prev)m.track.copy(pt)
       m.focus=clamp(m.focus+dt*(m.aim>.6?1.27:.63),0,1)
       if(gun?.reload>=.04&&gun.reload<.84){
          m.reloadSeen=now
          if(linked())reloading=now
       }
       const rank=weight+(m.elite?.25:m.boss?.21:0)+1/(d+1)
       if(rank>focus){focus=rank;see=m}
     }else{
       m.blocked+=dt;m.focus=Math.max(0,m.focus-dt*.69)
       if(m.heard&&heard>m.intel&&now>heard+.166){
          m.observed.copy(noise);m.intel=heard
       }else if(contact>m.intel&&now-contact<5){
          m.observed.copy(last);m.intel=contact
       }
       if(m.burst&&m.blocked>.154&&!m.suppress&&m.action!=='suppress'){m.burst=0;m.shotIn=Math.max(.53,m.shotIn)}
     }
   }
   if(see){
     since=now
     if(linked()&&!known&&now-transmit>.106){
       relay.copy(see.lastSeen);transmit=now;known=true;deliver=now+(see.elite?.167:.274)
     }
   }
   channel?.tick(now,policy)
   if(leader&&(!leader.alive||leader.legUntil>now))leader=null
 }
 // A fire lane can be denied by allies. Re-route instead of shooting a
 // teammate in the back or clustering around a single firing point.
 function friendly(m,from,to){
   const dx=to.x-from.x,dz=to.z-from.z,span=dx*dx+dz*dz
   if(span<.29)return false
   for(const n of people){
    if(!n.alive||n===m||n.zone!==m.zone)continue
    const u=((n.x-from.x)*dx+(n.z-from.z)*dz)/span
    if(u<.013||u>.996)continue
    const y=from.y+(to.y-from.y)*u
    if(y>n.head.y+.137||y<n.y)continue
    const vx=from.x+dx*u-n.x,vz=from.z+dz*u-n.z
    if(vx*vx+vz*vz<(n.boss?.17:.092))return true
   }
   return false
 }
 function reserve(m,now){leader=m;m.committed=now+7.13;m.inPosition=false}
 function role(now){
   if(leader&&(!leader.alive||leader.committed<now||leader.reload||leader.inPosition))leader=null
   if(leader)return leader
   // Prefer the unit that already has a covered lane on the opposite
   // side of the player. Only one is allowed to leave security at once.
   let best=-99
   const group=people.filter(m=>active(m,now)&&m.zone===zone)
   if(group.length<2||!group.some(m=>!m.dest&&!m.reload&&now>=m.hurtUntil))return null
   for(const m of group){
     if(m.boss||m.action||m.role==='radio'||m.role==='support'||m.reload||m.busy>now||
        m.flanked>now||m.armUntil>now||m.legUntil>now||m.burst||m.dest||m.aim>.66)continue
     if(!linked()&&now-m.intel>1.9)continue
     const flank=['left','right'].includes(m.tactic)
     if(m.tactic==='sentry'&&now-m.spawned<4.82)continue
     const price=(flank?2.77:0)+(m.elite?.93:0)+Math.min(1,Math.abs(m.z-102)/13)+(m.visible?-.86:.22)
     if(price>best){best=price;leader=m}
   }
   if(leader){leader.committed=now+6.8;leader.inPosition=false}
   return leader
 }
 function talk(now,interval=3.65){
   if(now<radio)return false
   radio=now+interval
   return true
 }
 function jam(t,rig){
   if(!channel?.jam(t,rig))return false
   known=false;contact=reloading=-100
   return true
 }
 return {reset,update,friendly,role,reserve,talk,enlist,jam,last,
  get call(){return channel?.state||null},get linked(){return linked()},
  get time(){return contact},get raw(){return since},
  get reload(){return reloading},get flanker(){return leader}}
}
