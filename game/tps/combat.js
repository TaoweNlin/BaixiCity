import {clamp,lerp,damp,smoothstep,wrap} from '@arcforge2/core'
import {loadout,arsenal,freshMags,damageAt} from './loadout.js'
import {makePose} from './pose.js'
import {makeProps} from './props.js'
import {makeRange} from './range.js'
import {shoulder} from './shoulder.js'
import {makeTrace} from './trace.js'
import {confirmKind,dynamics,markerLife,response,updateSpread} from './impact-profile.js'
import {makeTrigger,switchSeconds,exchangeDuration} from './trigger.js'

const clearStats=()=>({hits:0,shots:0,kills:0,crits:0,combo:0,points:0,lastHit:-99})
export function makeCombat(env){
 const {hero,camera,a,look,events}=env
 const props=makeProps(hero),pose=makePose(hero),range=makeRange(env)
 const s={active:false,training:false,prop:null,weapon:arsenal['02'],id:'02',next:null,loading:false,
   fire:0,kick:0,forming:0,draw:0,stocked:false,aim:0,reload:-1,swap:-1,exchange:switchSeconds,sprint:0,
   clock:0,dt:0,pitch:0,yaw:0,side:0,forward:0,speed:0,grounded:true,turn:0,scope:false,
   shoulder:1,mags:freshMags(),stats:clearStats(),marker:0,pulse:0,hitType:'',damage:0,
   spread:0,stability:1,blocked:false,onTarget:null,alert:'',until:0,detail:null,stamp:0,magHand:null,magRotation:null}
 const lens=shoulder(env,s),trace=makeTrace(env,range,lens,s),trigger=makeTrigger(s)
 let token=0,wantAim=false,rest=0,cool=0,stow=false,lastInput=0,first=0,bloom=0
 let reloadQueued=false,reloading=false,repeat=-1,queued=null,atSwitch=false,swapping=false
 let seed=238591
 const rnd=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
 const say=(text,duration=1.1)=>{s.alert=text;s.until=s.clock+duration}
 const sound=name=>{events.sound('tps.'+name);s.onCue?.(name,s.clock)}
 s.cue=sound
 const deployed=()=>!!s.raid?.active
 const options=()=>deployed()?s.raid.weapons.map(id=>arsenal[id]):loadout
 const mag=()=>s.mags[s.id]
 function release(){
  wantAim=s.sighted=s.inspect=false;rest=0;trigger.reset()
  s.raid?.cover?.side?.('shoulderCancel')
 }
 function exit(){
  if(!s.active)return
  token++;release();s.active=s.training=s.scope=s.loading=false;s.prop=s.onTarget=null
  props.hide();pose.reset();range.stop();hero.root.visible=true
  document.body.removeAttribute('data-tps');camera.view.tps=null
  camera.view.pitch=clamp(camera.view.pitch,-.48,.8);camera.view.idle=0
  look.native?.frame?.reset()
 }
 async function load(id){
  const key=++token
  s.loading=true
  try{
   const prop=props.claim(id)??await props.show(id)
   if(key!==token||!s.active)return false
   if(!prop)throw Error('Missing prop '+id)
   s.prop=prop;s.weapon=arsenal[id];s.id=id;s.next=null
   props.root.visible=true
   if(s.swap>=0)props.tick(s)
   s.loading=false
   return true
  }catch(e){
   if(key!==token)return false
   console.error(e);exit();events.note('装备加载失败，请再试一次')
   return false
  }
 }
 function boot(training=false){
  if(s.active)exit()
  release()
  stow=swapping=atSwitch=reloading=reloadQueued=false;queued=null
  first=cool=bloom=0;repeat=-1;s.stability=1;s.spread=0
  Object.assign(s,{active:true,training,aim:0,kick:0,fire:0,sprint:0,forming:0,draw:0,stocked:false,
     marker:0,pulse:0,alert:'',until:0,magHand:null,magRotation:null,reload:-1,swap:-1,
     detail:null,blocked:false,scope:false,onTarget:null,shoulder:1,next:null,stamp:0,distance:0})
  if(deployed()){
   s.mags=freshMags();s.stats=clearStats();s.id=options()[0].id;s.weapon=arsenal[s.id]
  }
  if(training){
   s.mags=freshMags();s.stats=clearStats();s.id='02';s.weapon=arsenal[s.id]
   range.start(a,a.yaw)
   camera.view.yaw=wrap(a.yaw+.033)
   camera.view.pitch=.0008
  }
  s.clock=env.time();s.entrance=0;s.wallBlend=0;s.wallStop=false;s.observing=false;lastInput=s.clock
  camera.view.tps=lens;lens.reset()
  document.body.dataset.tps='on'
  return load(s.id)
 }
 function swap(id){
  if(s.traversal?.lock||!arsenal[id]||deployed()&&!s.raid.weapons.includes(id)||id===s.id&&s.swap<0)return
  trigger.cancel()
  if(s.swap>=0||s.loading||first<.59){queued=id;return}
  s.exchange=exchangeDuration(s.id,id);s.next=id;s.swap=0;atSwitch=false;swapping=true
  s.reload=-1;reloadQueued=reloading=stow=false;rest=cool=bloom=0
  props.preload?.(id)?.catch?.(()=>{})
  sound('away');lastInput=s.clock
 }
 function reload(force=false){
  if(s.traversal?.lock||s.reload>=0||s.swap>=0||s.loading)return
  const m=mag()
  if(m.loaded===s.weapon.clip){if(!force)say('弹匣已满',.7);return}
  // A training recharge supplies reserve magazines only at the end of
  // the same reload gesture. Exploring the city keeps finite reserves.
  if(!m.spare&&!s.training&&!deployed()){say('备弹已用完 · F3 返回训练场');return}
  trigger.reload(force&&!m.loaded);stow=false;lastInput=s.clock
  if(s.draw<.98){reloadQueued=true;return}
  s.reload=0;reloading=true;reloadQueued=false;rest=0
  sound('open')
 }
 function handle(cmd){
  if(!s.active)return
  if(deployed()&&s.downed&&cmd!=='release')return
  if(cmd==='release'){release();return}
  if(s.traversal?.lock&&cmd==='inspect')return
  if(cmd==='inspect'){trigger.cancel();s.inspect=true;return}
  if(cmd==='inspectUp'){s.inspect=false;return}
  if(cmd==='fireUp'){trigger.up();return}
  if(cmd==='aimUp'){
    if(wantAim)trigger.aimUp()
    wantAim=s.sighted=false;return
  }
  if(cmd==='shoulderUp'||cmd==='shoulderCancel'){
    if(deployed())s.raid.cover?.side?.(cmd)
    return
  }
  lastInput=s.clock
  if(cmd==='fireDown'||cmd==='aimDown'){
   if(cmd==='aimDown')wantAim=s.sighted=true
   else trigger.down(reloadQueued||queued!==null||deployed()&&!s.raid.playing,cool)
   stow=false
  }else if(cmd==='aimTap'){
   if(wantAim)trigger.aimUp()
   wantAim=s.sighted=!wantAim;stow=false
  }else if(cmd==='shoulder'||cmd==='shoulderDown'){
   if(!deployed()||!s.raid.cover?.side?.(cmd))s.shoulder*=-1
   sound('tick')
  }
  else if(cmd==='reload')reload()
  else if(cmd==='back'){
   if(deployed()||s.swap>=0||s.reload>=0||s.loading)return
   stow=!stow;release();sound('away')
  }else if(cmd==='next'||cmd==='prev'){
   const list=options(),i=list.findIndex(w=>w.id===(queued||s.next||s.id))
   swap(list[(i+(cmd==='next'?1:list.length-1))%list.length].id)
  }else if(/^[1-5]$/.test(cmd))swap(options()[Number(cmd)-1]?.id)
 }
 function step(dt,input,clock){
  if(!s.active)return input
  s.clock=clock;s.dt=dt;s.heading=a.yaw
  const shape=dynamics[s.id]||dynamics['02']
  s.kick*=Math.exp(-shape.returnRate*dt);s.pulse=Math.max(0,s.pulse-dt);s.marker=Math.max(0,s.marker-dt)
  bloom*=Math.exp(-shape.settle*dt)
  if(clock-s.stats.lastHit>3.8)s.stats.combo=0
  if(s.entrance>0)s.entrance-=dt
  else if(!s.loading){
   if(!first)sound('form')
   first+=dt
   s.forming=clamp(first/.38,0,1)
   if(!swapping&&queued!==null&&first>=.59){
    const id=queued;queued=null;swap(id)
   }
   if(swapping){
    const before=s.swap
    s.swap+=dt/s.exchange
    if(s.swap>1-1e-7)s.swap=1
    if(s.swap<.4)s.draw=Math.max(0,s.draw-dt/(.4*s.exchange))
    else if(s.swap<.5-1e-7){s.draw=0;s.forming=1-smoothstep(.4,.5,s.swap)}
    else if(!atSwitch){
     atSwitch=true;s.forming=0;s.draw=0;s.swap=.5;load(s.next)
    }else{
     s.forming=smoothstep(.5,.6,s.swap);s.draw=clamp((s.swap-.6)/.4,0,1)
     if(before<.52&&s.swap>=.52)sound('form')
    }
    if(s.swap>=1){s.swap=-1;swapping=false;lastInput=clock}
   }else if(first>.58){
    if(!deployed()&&clock-lastInput>12&&!wantAim&&!s.held&&!reloading)stow=true
    const last=s.draw
    s.draw=clamp(last+dt*(stow?-2.5:1/.62),0,1)
    if(last<.69&&s.draw>=.69)sound('draw')
   }
  }
  if(reloadQueued&&s.draw>.99)reload(true)
  if(reloading){
   const prev=s.reload
   s.reload+=dt/s.weapon.cycle
   if(prev<.22&&s.reload>=.22)sound('out')
   if(prev<.77&&s.reload>=.77)sound('insert')
   if(prev<.91&&s.reload>=.91)sound('close')
   if(s.reload>=1){
    const m=mag()
    if(deployed()||!m.spare&&s.training)m.spare=s.weapon.reserve
    const moved=Math.min(m.spare,s.weapon.clip-m.loaded)
    m.loaded+=moved;m.spare-=moved
    s.reload=-1;reloading=false;lastInput=clock
   }
  }
  s.stocked=stow&&!s.draw
  cool=cool>0?cool-dt:0;rest=Math.max(rest-dt,0)
  trigger.tick(dt,input)
  trigger.prepare(dt,first,rest)
  const ready=!s.traversal?.lock&&s.draw>.98&&!s.loading&&s.swap<0&&!reloading
  const trying=!!(wantAim||s.held||s.fireIntent)
  if(trying)lastInput=clock
  const sprint=!!(!s.cover&&!s.downed&&input.sprint&&input.fwd>.2&&!trying&&!input.creep&&!reloading)
  const dash=s.cover?.mode==='rush'?s.cover.flight:0
  s.sprint=lerp(s.sprint,Math.max(Number(sprint),dash),damp(15,dt))
  const scopeWeight=s.cover?s.cover.peek:1
  s.aim=lerp(s.aim,Number(ready&&wantAim&&!s.wallStop&&!s.downed)*scopeWeight,damp(wantAim?s.weapon.aimRate:21,dt))
  s.fire=lerp(s.fire,Number(ready&&(trying||rest>0)&&!sprint),damp(trying?28:9,dt))
  const aimSpeed=s.weapon.strafe+.34*(1-s.aim)
  const speed=lerp(3.91,aimSpeed,Math.max(s.aim,.38*s.fire))
  return {...input,sprint,tps:!s.stocked&&!sprint,strafeSpeed:input.creep?Math.min(1.42,.81*speed):speed}
 }
 function place(dt){
  if(!s.active)return
  s.actorX=a.x;s.actorZ=a.z;s.heading=a.yaw
  lens.tick(dt)
  if(!s.prop||s.loading)return
  // While peeling off, blend into the same wall-safe carry as free movement.
  // Keeping the probe off until the last tick would drop the barrel in a cut.
  const fixed=s.cover&&(s.cover.mode==='post'||s.cover.mode==='corner')
  const limit=fixed||s.downed?0:trace.clearance()
  s.wallBlend=lerp(s.wallBlend,limit,damp(limit>s.wallBlend?31:21,dt))
  s.wallStop=limit>.22||s.wallBlend>.16
  if(s.wallStop)s.scope=false
  const sn=Math.sin(a.yaw),cs=Math.cos(a.yaw)
  Object.assign(s,{forward:a.vx*sn+a.vz*cs,side:a.vx*cs-a.vz*sn,speed:a.speed,turn:a.turn,grounded:a.grounded})
  updateSpread(s,bloom)
 }
 // Keep evaluating the planted stance while the old prop dissolves
 // and the new one is loaded. Shooting still waits for full readiness.
 // Switching a cached model also crosses one asynchronous frame.
 function before(p,t,h){
  if(!s.active||!s.prop)return
  s.weaponTolerance=s.cover?.blind>s.cover?.peek?4:2.5
  pose.before(p,t,h,s)
 }
 function after(p,h){if(s.active&&s.prop)pose.after(p,h,s)}
 function block(reason){
  s.blocked=true;s.obstruction=reason||'muzzle';s.onTarget=null
  if(s.cover)s.scope=false
  if(reason==='middle')trigger.middle()
  else trigger.clear()
  trigger.phase('blocked',s.obstruction)
 }
 // The centre ray clears the sights and physical muzzle first. If spread
 // then clips a surface farther out, resolve that impact at the first wall.
 // Never reroll a bad sample or let a target behind the wall take damage.
 function obstruction(shot,discharge=false){
  if(shot.blocked)return shot.reason||'muzzle'
  if(discharge&&shot.wall&&!shot.hit&&shot.muzzle.distanceToSquared(shot.point)>=.15*.15)return ''
  if(shot.obstruction&&shot.body?.kind!=='crate'&&shot.body?.kind!=='barrel')return 'sight'
  return ''
 }
 function preview(aligned){
  // City queries use a short broad-phase probe when there is no target.
  if(!deployed()){trace.preview();return s.blocked?'muzzle':''}
  if(trace.anchors())return 'barrel'
  const shot=trace.resolve()
  s.distance=shot.distance||0
  if(s.cover)s.cover.preview=shot.point
  // The receiver and sight remain live while raising the weapon. A
  // distant intersection of the *projected* muzzle-to-reticle ray is not
  // a contact with either of them. Resolve that line again at alignment.
  // Hard camera stops, cover, close contact and crossed barrels still veto
  // immediately, even when no trigger is held.
  const lifting=!aligned&&!s.cover&&!shot.blocked&&shot.obstruction&&shot.wall&&
    !shot.hit&&shot.muzzle.distanceToSquared(shot.point)>=.15*.15
  const reason=lifting?'':obstruction(shot)
  if(!reason&&!s.cover?.blind&&!shot.obstruction)s.onTarget=shot.hit?.target||null
  return reason
 }
 function finish(){
  if(!s.active)return
  s.blocked=false;s.onTarget=null;s.obstruction=''
  trigger.validate()
  s.trigger.boreDeg=null
  if(s.cover){s.cover.preview=null;s.cover.clearGun=false;s.cover.barrel=''}
  if(s.prop)props.tick(s)
  range.tick(s)
  if(s.downed||s.observing||deployed()&&!s.raid.playing){
    trigger.cancel();trigger.phase('inactive',s.downed?'down':'pause');return
  }
  if(s.traversal?.lock){
    s.scope=false;trigger.clear();trigger.phase('inactive',s.traversal.kind);return
  }
  if(s.loading||!s.prop||s.draw<.98||s.swap>=0||s.reload>=0){
    if(s.fireIntent&&(s.wallStop||s.cover?.stopReason||s.outsideArc))trigger.clear()
    trigger.phase(s.trigger.buffered?'wait':'inactive',s.reload>=0?'reload':s.swap>=0?'swap':'draw');return
  }
  const w=s.weapon,m=mag()
  const guard=s.cover,aligned=trigger.aligned(lens.axis)
  if(!m.loaded&&cool<=0){
   if(m.spare||s.training||deployed())reload(true)
   else if(s.fireIntent&&s.clock-repeat>.29){repeat=s.clock;sound('empty');say('备弹已用完 · 切换武器')}
   // reload(true) retains uninterrupted automatic pressure, but drops
   // every tap and burst. A dry gun without a reload has no such source.
   if(s.reload<0)trigger.clear()
   trigger.phase('inactive',s.reload>=0?'reload':'empty');return
  }
  if(guard?.waitForEdge&&!s.outsideArc&&!s.wallStop){
    trigger.phase('wait','step');return
  }
  if(guard?.stopReason==='middle'&&s.held&&Math.abs(guard.slide)>.05&&!s.outsideArc&&!s.wallStop){
    trigger.phase('wait','travel');return
  }
  if(s.wallStop||guard&&(guard.stopReason||s.outsideArc)){
    block(guard?.stopReason||(s.outsideArc?'arc':'muzzle'));return
  }
  const trying=s.fireIntent||s.held||s.sighted
  if(guard&&(guard.mode!=='post'||!guard.ready||s.coverTracking||
      Math.max(guard.peek,guard.blind)<.954||guard.auto||guard.cross?.phase==='move')){
    s.scope=false
    if(s.coverTracking&&guard.exposure>.95&&!s.held)trigger.clear()
    trigger.phase(trying?'wait':'rest',s.coverTracking?'tracking':'expose')
    return
  }
  if(guard&&s.coverBreach){block('barrel');return}
  const obstacle=preview(aligned)
  if(obstacle){block(obstacle);return}
  if(!aligned||s.sprint>.22){
    if(!s.held&&s.aim>.95&&s.trigger.boreDeg>6)trigger.clear()
    trigger.phase(trying?'wait':'rest',s.sprint>.22?'sprint':'lift');return
  }
  if(cool>0||!m.loaded){trigger.phase('wait','cycle');return}
  trigger.phase('ready')
  if(!s.fireIntent)return
  const angle=rnd()*Math.PI*2,delta=Math.sqrt(rnd())*s.spread
  const hit=trace.resolve(Math.cos(angle)*delta,Math.sin(angle)*delta,true)
  const reason=obstruction(hit,true)
  if(reason){block(reason);return}
  const side=rnd()*2-1,impulse=response(s,side)
  m.loaded--;rest=1.18
  trigger.consume(m.loaded)
  cool=Math.max(0,w.rate+Math.min(0,cool)+(w.burst&&!s.trigger.burst?w.pause:0))
  if(!m.loaded)cool=Math.max(.31,cool)
  bloom=Math.min(.029,bloom+impulse.scatter)
  s.kick=impulse.stock;s.pulse=.09;s.stamp++;lastInput=s.clock
  props.flash(impulse.flash);lens.impulse(w.power,side,impulse);sound(w.id)
  const metres=hit.muzzle.distanceTo(hit.point)
  let damage=0,result
  if(deployed()){
   result=s.raid.round(hit,w)
   damage=result?.damage||0
   // Enemy contacts are authored by the raid effect pool. Keep the
   // ballistic tracer and brass here without drawing a second metal plume.
   range.shot(hit.hit?.actor?{...hit,hit:null,wall:true,material:'fabric',damage,impulse}:{...hit,damage,impulse})
  }else{
   if(hit.hit)damage=Math.round(damageAt(w,metres)*(hit.hit.critical?1.65:1))
   result=range.shot({...hit,damage})
  }
  const stats=s.stats;stats.shots++
  if(hit.hit){
    const kill=!!result?.destroyed,crit=!!hit.hit.critical
    stats.hits++;stats.lastHit=s.clock;stats.combo++
    stats.kills+=Number(kill);stats.crits+=Number(crit)
    stats.points+=damage+(kill?100:0)+Math.min(60,(stats.combo-1)*3)
    s.hitType=confirmKind(hit.hit.actor?.practice?null:result,crit)
    s.marker=markerLife[s.hitType];s.damage=damage;s.impact=hit.point.clone()
    sound(s.hitType)
  }
  s.detail={time:s.clock,id:w.id,index:impulse.index,confirm:hit.hit?s.hitType:'',part:hit.hit?.part,
            module:hit.hit?.module||'',metres,spread:s.spread,stability:s.stability,
            absorbed:result?.absorbed||0,damage,kill:!!result?.destroyed,wall:hit.wall,where:hit.material,
            muzzle:hit.muzzle,impact:hit.point}
 }
 return {state:s,props,pose,range,trace,lens,step,place,before,after,finish,boot,handle,release,exit,
  render(){lens.render()},get active(){return s.active}}
}


