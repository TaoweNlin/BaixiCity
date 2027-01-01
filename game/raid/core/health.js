import {Vector3} from 'three'
import {clamp} from '@arcforge2/core'
import {difficulties} from '../mission.js'
import {confirmKind} from '../../tps/impact-profile.js'
import {damageAt} from '../../tps/loadout.js'
import {resolveRound,resolveBlast} from '../hostile/modules.js'
import {teamHit} from '../ai/teams.js'

const V=()=>new Vector3()
const factors={head:2.12,core:1.44,arm:.78,leg:.76,torso:1}
const parts={head:'头部',core:'转炮',arm:'手臂',leg:'腿部',torso:'躯干'}
const dummy=()=>({hp:125,maxHp:125,shield:70,maxShield:70,meds:2,heal:0,healStart:0,
 healFrom:0,hitAt:-9,hurt:0,repair:false,saved:0,shieldLost:0,red:0,flash:0,
 from:[],marks:[],last:null,down:0,cause:'',streak:0,shieldPulse:0})
export function makeHealth({a,s,arena,people,rig,quay,feedback,game,view,cue,voice,notice,rand,death,down,now,exposure}){
 const status=dummy(),fuses=[],tmp=V(),origin=V(),dir=V()
 let hurtTime=-1,shout=-1,killTime=-1,number=0
 function reset(){
  Object.assign(status,dummy());fuses.length=0
  Object.assign(s,{downed:false,down:0,hurt:0,hurtSide:1,cover:null,coverBreach:false,coverLine:null})
  hurtTime=killTime=shout=-1
  for(const b of arena.solids)if(b.kind==='crate'||b.kind==='barrel'){
    b.hp=b.kind==='barrel'?36:66;b.fuse=false
  }
 }
 function advance(dt){
   const t=now(),p=status
   p.hurt*=Math.exp(-dt*5.81);p.flash*=Math.exp(-dt*4.26);p.red*=Math.exp(-dt*2.5)
   p.shieldPulse*=Math.exp(-dt*7.4)
   s.hurt=p.hurt
   p.shieldLost=Math.max(0,p.shieldLost-dt)
   for(const list of [p.from,p.marks]){
    for(let i=list.length-1;i>=0;i--)if(list[i].until<=t)list.splice(i,1)
   }
   if(s.downed){s.down=p.down=Math.min(1,p.down+dt/1.03);return}
   const sheltered=s.cover?.mode==='post'&&s.cover.weight>.96&&s.cover.exposure<.05&&s.cover.box.active
   const regen=t-p.hitAt>(sheltered?3.26:4.5)&&p.shield<p.maxShield
   if(regen){
     if(!p.repair)cue('repair',null,.6)
     p.shield=Math.min(p.maxShield,p.shield+dt*(sheltered?25:17))
   }
   p.repair=regen
   if(p.heal>0){
     p.heal=Math.max(0,p.heal-dt)
     p.hp=Math.min(p.maxHp,p.hp+dt*62.5)
   }
   for(let j=fuses.length-1;j>=0;j--){
    const f=fuses[j]
    if((f.timer-=dt)>0)continue
    fuses.splice(j,1)
    if(!f.box.active)continue
    const b=f.box
    quay.destroy(b,f.dir);arena.sync()
    const center=V().set(b.x,b.y+.493,b.z)
    explode(center,5.37,236,'barrel',b)
   }
 }
 function heal(){
   const p=status
   if(s.downed||p.heal>0)return
   if(!p.meds||p.hp>=p.maxHp-.01){notice(p.meds?'生命值已满':'急救针已用完',1.05);return}
   p.meds--;p.heal=1.28;p.healFrom=p.hp;p.healStart=now()
   voice('med',null,1);cue('med');game.measure('heals',1,true)
 }
 function resupply(){
   const p=status
   p.shield=p.maxShield;p.hp=Math.min(p.maxHp,p.hp+54);p.meds=Math.min(2,p.meds+1)
   p.heal=0;p.repair=false;p.hitAt=-8;p.from.length=0
   cue('checkpoint')
 }
 function damagePlayer(amount,m,kind,zone=-1){
   const p=status,t=now()
   if(s.downed||game.status!=='active'||amount<=0||t<.54)return
   const damage=Math.max(1,Math.round(amount)),shield=Math.min(p.shield,damage)
   p.shield-=shield;p.hp=Math.max(0,p.hp-(damage-shield))
   if(shield&&!p.shield){p.shieldLost=1.1;cue('break',null,.83)}
   p.hitAt=t;p.hurt=s.hurt=clamp(.41+damage/30,.41,1)
   if(shield)p.shieldPulse=p.shield?Math.min(1,.56+shield*.026):1.21
   if(damage>shield)p.red=1
   p.wound=zone<0?'blast':zone===0?'head':zone>=7&&zone<13?'leg':zone>=5?'arm':'torso'
   const angle=m?Math.atan2(m.x-a.x,m.z-a.z):view.yaw
   s.hurtSide=Math.sin(view.yaw-angle)<0?-1:1
   const last=p.from.find(u=>Math.cos(u.angle-angle)>.97)
   const values={angle,until:t+.84,health:damage>shield}
   if(last)Object.assign(last,values)
   else p.from.push(values)
   game.measure('incoming',damage,true)
   if(t>hurtTime){
    cue(shield?'shield':'tissue',null,.73)
    if(!shield||!p.shield)voice('hurtA',null,0)
    hurtTime=t+.413
   }
   if(!p.hp){
    p.cause=kind==='barrel'?'燃料桶爆炸':kind==='mortar'?'锚王的迫击弹':kind==='rail'?'锚王的电磁炮':m?.display||'交叉火力'
    s.downed=true;down(p)
   }
 }
 function damageActor(m,part,point,ray,base,weapon={},joint='',key='',blast=null){
   if(!m?.alive||s.downed)return null
   const t=now(),p=status
   const mult=blast?1:part==='head'&&m.boss?1.74:factors[part]??1
   const raw=Math.round(base*mult)
   const result=blast||resolveRound(m,part,key,raw,weapon,t)
   if(!result)return null
   const {absorbed,broken,event}=result
   const damage=Math.min(m.hp,result.hp)
   m.hp-=damage;m.lastHit=t
   const killed=m.hp<=0
   const interrupted=teamHit(m,part,base,weapon,t,killed,broken)
   let disrupted=interrupted||!!(event?.equipment&&event.moduleBroken)
   if(interrupted&&!killed){
     game.measure(m.role==='radio'?'radioStops':'suppressStops',1,true)
     if(!broken)notice(m.role==='radio'?'呼援中断　·　电台仍在工作':'压制中止　·　趁机转移',1.29)
   }
   if(event?.moduleBroken){
      for(const o of result.components||[event])if(o.moduleBroken){
         game.measure(o.equipment?'equipment':'plates',1,true)
      }
      if(!killed&&event.equipment){
        const transmitted=!!m.radioSent
        notice(event.module==='feed'?'供弹箱损毁　·　压制手改用短点射':
          transmitted?'电台损毁　·　敌方失联':'电台损毁　·　呼援失效',1.83)
      }
   }
   if(part==='core'&&m.boss&&m.charging){
     m.core-=base*(weapon.interrupt??1)
     if(m.core<=0){
       m.charging=false;m.charge=0;m.burst=0;m.shotIn=1.87
       m.disabled=t+1.71;m.specialAt=t+4.43;m.hurtUntil=t+1.17
       game.measure('interrupts',1,true)
       voice('cut',m,4);cue('shatter',m,1.31);notice('转炮短路　·　蓄能中断',1.68)
       feedback.impact(m.muzzle,dir.copy(ray).negate(),'metal')
       disrupted=true
     }
   }
   if(part==='arm'||part==='leg'){
    const lateral=(point.x-m.x)*Math.cos(m.yaw)-(point.z-m.z)*Math.sin(m.yaw)
    m.injurySide=joint?.endsWith('.R')?-1:joint?.endsWith('.L')?1:lateral<0?-1:1
   }
   if(part==='arm'&&(!absorbed||broken)){m.armUntil=t+(m.boss?.66:1.88);m.burst=0}
   if(part==='leg'){
     m.legSide=m.injurySide
     m.legUntil=Math.max(m.legUntil||0,t+(m.boss?1.47:2.43))
   }
   if(broken||!m.boss&&!absorbed&&t>=(m.stagger??0)){
     m.hurtUntil=Math.max(m.hurtUntil||0,t+(broken?.44:part==='head'?.244:m.elite?.088:.147))
     m.stagger=t+(m.elite?.68:.41)
   }
   if(killed){m.alive=false;m.deathAge=0;m.charging=false;m.fire=0;m.action='';m.actionProgress=0}
   rig.hit(m,part==='core'?'arm':part==='gear'?'torso':part,point,ray,Math.min(156,raw),killed,{absorbed,broken,disrupted})
   const total=damage+absorbed
   const info={id:++number,target:m.id,display:m.display,point:point.clone(),
      part,name:blast?'爆燃':event?.moduleName||parts[part],disrupted,broken,
      ...event,components:result.components,interrupted:interrupted||disrupted&&part==='core',
      hpDamage:damage,damage:total,absorbed,plated:!!absorbed,destroyed:killed,at:t,until:t+.72}
   info.kind=confirmKind(info)
   if(!blast)feedback.impact(point,dir.copy(ray).negate(),'actor',info)
   p.last=info
   // One readable, accumulating hit callout per enemy during a burst.
   const prior=p.marks.findIndex(o=>o.target===m.id)
   const last=prior<0?null:p.marks.splice(prior,1)[0]
   const fresh=last&&t-last.at<.272
   // Keep a short-lived break/interrupt readable through the next automatic
   // round. The actual damage and hit counts keep accumulating independently.
   const hold=fresh&&last.emphasis>t&&!killed&&!disrupted&&!broken
   p.marks.push({...info,damage:total+(fresh?last.damage:0),hits:1+(fresh?last.hits:0),
     absorbed:absorbed+(fresh?last.absorbed:0),kind:hold?last.kind:info.kind,
     emphasis:hold?last.emphasis:broken||disrupted?t+.274:t,
     module:hold?last.module:info.module,moduleName:hold?last.moduleName:info.moduleName,
     moduleBroken:hold?last.moduleBroken:info.moduleBroken,interrupted:hold?last.interrupted:info.interrupted,
     start:fresh?last.start:t,broken:broken||!!(hold&&last.broken)})
   if(p.marks.length>11)p.marks.shift()
   if(!blast)game.measure('hits',1,true)
   if(part==='head')game.measure('headshots',1,true)
   game.measure('damage',total,true)
   const score=total+(killed?(m.boss?1650:m.elite?450:200):0)+(part==='head'?37:0)
   game.measure('score',Math.round(score*(difficulties[game.run?.metrics.difficulty]?.award??1)),true)
   if(m.boss&&killed)voice('bossD1',m,5)
   else if(!event?.equipment&&(killed||t>shout||broken)){
     if(broken&&!killed&&!m.boss)voice('armor',m,1)
     else voice(m.rank+(killed?'D1':'H1'),m,0)
     shout=t+(killed?.32:.79)
   }
   if(broken&&(blast||killed||disrupted))cue('shatter',m,blast?.84:disrupted?.95:.42)
   if(killed){
     game.measure('kills',1,true)
     if(blast)game.measure('explosive',1,true)
     p.streak=t<killTime?1+p.streak:1;killTime=t+2.6
     death(m,info)
   }
   return info
 }
 function damageObject(b,amount,ray,player){
    if(!b?.active||b.fuse||!(b.kind==='barrel'||b.kind==='crate'))return
    b.hp-=amount
    if(b.hp>0)return
    game.measure(b.kind==='barrel'?'barrels':'crates',1,true)
    if(b.kind==='barrel'){
     b.fuse=true;fuses.push({box:b,timer:player?.051:.162+rand()*.095,dir:ray.clone()})
     cue('fuse',b,.59)
    }else{
     quay.destroy(b,ray);arena.sync()
     cue('splinter',b,.87)
     feedback.impact(tmp.set(b.x,b.y+.63,b.z),ray,'wood')
    }
 }
 function explode(at,radius,amount,kind,owner){
   const barrel=kind==='barrel',p=status
   feedback.blast(at,kind)
   cue(barrel?'blast':'boom',at,1.24)
   // The centre starts inside the former barrel. Remove its collider first.
   const start=at.clone()
   if(!barrel)start.y+=.46
   function falloff(pt){
    const d=start.distanceTo(pt)
    if(d>=radius)return 0
    const hit=arena.segment(start,pt,.014,.08)
    const block=hit?.body?.ref
    const cover=!hit?1:block?.kind==='crate'?.55:block?.kind==='low'?.33:.107
    return Math.pow(1-d/radius,.77)*cover
   }
   if(barrel&&!s.downed)for(const m of people)if(m.alive){
    if(start.distanceToSquared(m.chest)>(radius+1.65)**2)continue
    const result=resolveBlast(m,start,amount,falloff,now())
    if(result){
     const impulse=V().subVectors(m.chest,start).normalize()
     damageActor(m,'torso',m.chest,impulse,amount*falloff(m.chest),{},'','',result)
    }
   }
   for(const box of arena.solids)if(box.active&&(box.kind==='barrel'||box.kind==='crate')&&box!==owner&&!box.fuse){
     tmp.set(box.x,box.y+.5,box.z)
     const d=tmp.distanceTo(start)
     if(d>=radius*.91)continue
     const stop=arena.segment(start,tmp,0)
     if(stop&&stop.body?.ref!==box)continue
     damageObject(box,amount*(1-d/radius)*.97,dir.subVectors(tmp,start).normalize(),false)
   }
   origin.set(a.x,a.y+1.08,a.z)
   const dose=exposure(falloff)
   p.flash=Math.max(p.flash,clamp(1-start.distanceTo(origin)/12,0,.91))
   if(dose)damagePlayer(amount*dose*(barrel?.52:1),barrel?at:owner,kind)
 }
 function round(hit,weapon){
   game.measure('shots',1,true)
   const damage=damageAt(weapon,hit.muzzle?.distanceTo(hit.point)??hit.distance??0)
   if(hit.hit)return damageActor(hit.hit.actor,hit.hit.part,hit.point,hit.dir,damage,weapon,hit.hit.joint,hit.hit.module)
   if(hit.body)damageObject(hit.body,damage,hit.dir,true)
   return null
 }
 return {round,damageObject,damagePlayer,explode,advance,reset,heal,resupply,status,fuses}
}
