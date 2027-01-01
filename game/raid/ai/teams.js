import {clamp,wrap} from '@arcforge2/core'
import {V,bearing,range} from './signals.js'

const crews={
 support:{display:'支援压制手',health:156,pace:3.09,spacing:15.3,delay:1.36,cycle:.113,damage:10,clip:8},
 radio:{display:'通讯兵',health:116,pace:3.54,spacing:13.2,delay:1.68,cycle:.174,damage:12,clip:12},
 flanker:{display:'侧翼兵',health:118,pace:4.36,spacing:8.6,delay:1.27,cycle:.133,damage:11,clip:12}
}
const elite={
 support:{display:'重装压制手',health:246,pace:3.53,spacing:16.3,delay:1.22,cycle:.101,damage:11,clip:10},
 flanker:{display:'破阵侧翼兵',health:216,pace:4.55,spacing:9.3,delay:1.21,cycle:.127,damage:13,clip:15}
}
export function roleTraits(spec,base){
 const role=(spec.rank==='elite'?elite:crews)[spec.role]
 return role?{...base,...role}:base
}
export function assignTeam(m){
 m.action='';m.actionProgress=0
 m.reloadSeen=-100;m.pressure=0;m.pressureAt=-100;m.pinnedUntil=0
 if(m.role!=='support')return
 m.mount={anchor:V(),aim:V(),from:0,end:0,count:0,start:0,sign:1,
   cycle:0,heat:0,stop:0,disabled:false}
}

export function breakAim(m,now,wait){
 if(m.action==='deploy'||m.action==='suppress'){
    m.action='';m.actionProgress=0;m.suppress=false
 }
 m.burst=0;m.ready=false
 m.shotIn=Math.max(m.shotIn,wait)
 if(m.mount)m.mount.stop=now+wait
}

function dismount(m,t){
 const f=m.mount
 if(!f||f.disabled||!m.kit.feed.broken)return
 f.disabled=true
 m.c={...m.c,pace:m.elite?3.89:3.56,spacing:9.4,delay:1.69,cycle:.183,damage:m.elite?12:10,clip:6}
 m.reserve=Math.max(1,Math.min(m.c.clip,m.reserve))
 m.reload=0;m.action='';m.actionProgress=0;m.post=null
 m.stance='search';m.burstsHere=0;m.nextPlan=t+.6;m.relocate=t
 m.initialized=true
 m.hurtUntil=Math.max(m.hurtUntil,t+.61)
 if(m.harbor)m.harbor.orders=false
 breakAim(m,t,1.53)
}

// A falling limb cannot keep a sprint order or a planted firing solution.
// Interrupt strength and suppression are separate from HP and plate work.
export function teamHit(m,part,base,weapon,t,killed,broken){
 const power=base*(weapon.interrupt??1)*(part==='head'?1.6:1)
 const interrupted=m.radioHit?.(t,power,killed)||false
 if(killed||m.boss)return interrupted
 const aiming=m.action==='deploy'||m.action==='suppress'
 if(m.mount&&m.kit.feed.broken&&!m.mount.disabled){
   dismount(m,t)
   return aiming
 }
 if(part==='leg'&&m.flank){
   m.dropFlank=true;m.flanked=t+5.42
   m.legUntil=Math.max(m.legUntil,t+3.12)
 }
 if(!Number.isFinite(m.pressure))return interrupted
 m.pressure=clamp((t-m.pressureAt<=.41?m.pressure:0)+Math.min(base,52)*(weapon.suppress??1),0,130)
 m.pressureAt=t
 const pinned=m.pressure>=(m.elite?71:63)&&t>=(m.recoverAt||0)
 if(pinned){
   m.pressure=0;m.recoverAt=t+1.43;m.pinnedUntil=t+(m.elite?.47:.65)
   m.hurtUntil=Math.max(m.hurtUntil,m.pinnedUntil)
 }
 if(pinned||aiming&&(broken||part==='arm'&&power>17||power>=52)){
   breakAim(m,t,aiming?1.12:.67)
   return aiming||interrupted
 }
 return interrupted
}

export function beginBelt(m,now,fields){
 m.burst=0;m.reload=.0001
 m.action='belt';m.actionProgress=0
 m.mount.stop=now+.59
 m.shotIn=.46
 m.suppress=false
 fields.signal?.(m,'belt')
}
export function reloadDuration(m){
 return m.action==='belt'?(m.elite?2.38:2.92):m.elite?1.49:m.boss?1.68:1.94
}

// The converging lines freeze on the last aperture the gunner saw. The
// burst sweeps this lane in both directions, never an invisible player.
export function crewStep(m,now,policy,fields){
 const f=m.mount
 if(!f||f.disabled)return
 if(m.action==='belt'){
   if(m.reload){m.actionProgress=m.reload;return}
   m.action='';m.actionProgress=0
 }
 const engaged=m.action==='deploy'||m.action==='suppress'
 if(!engaged){
   if(!m.visible||!m.reserve||m.dest||m.reload||m.speed>.23||m.stance==='hide'||m.stance==='settle'||
      now<m.acquire||now<m.hurtUntil||now<m.disabled||now<f.stop||m.shotIn>.87||
      Math.abs(wrap(bearing(m,m.track)-m.yaw))>.77)return
   m.action='deploy'
   f.anchor.copy(m.track);f.count=0;f.start=m.reserve;f.sign=f.cycle++%2?1:-1
   f.from=now;f.end=now+(m.elite?.94:1.21)*(.53+.47*policy.cadence)
   fields.signal?.(m,'deploy')
 }
 if(m.action==='deploy'){
   m.actionProgress=clamp((now-f.from)/(f.end-f.from),0,1)
   if(m.visible&&m.actionProgress<.57)f.anchor.copy(m.track)
   f.aim.copy(f.anchor)
   if(m.actionProgress<1)return
   m.action='suppress';m.actionProgress=0
   f.from=now;f.end=now+.96+m.reserve*(m.c.cycle+.028)
   m.shotIn=0
 }
 if(now>f.end||m.blockedShot>.35){
   m.relocate=now;m.nextPlan=now
   if(m.harbor)m.harbor.orders=false
   if(f.count)beginBelt(m,now,fields)
   else breakAim(m,now,.73)
   return
 }
 const u=m.actionProgress=f.count/Math.max(1,f.start-1)
 const a=bearing(m,f.anchor),d=range(m,f.anchor)
 const sweep=Math.sin(2*Math.PI*u)*clamp(.031*d,.19,.76)*f.sign
 f.aim.set(f.anchor.x+Math.cos(a)*sweep,f.anchor.y+.063*Math.sin(5*u)-.074*u,
    f.anchor.z-Math.sin(a)*sweep)
}
