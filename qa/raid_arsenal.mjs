// node --no-maglev qa/raid_arsenal.mjs [sample jamb brace auto damage field]
// Fixed simulation, live props, body, lens, trigger and two-ray resolution.
// The plate translates alongside the shooter to isolate tracking recoil.
import assert from 'node:assert/strict'
import {Scene,PerspectiveCamera,Vector3} from 'three'
import {Space,raySphere} from '@arcforge2/physics'
import {createCityHero} from '../game/actors/city-hero.js'
import {actor,walkStep} from '../game/client/ground.js'
import {createInteraction} from '../assets/character/residents/interaction.js'
import {makeCombat} from '../game/tps/combat.js'
import {loadout,damageAt} from '../game/tps/loadout.js'
import {makeArena} from '../game/raid/core/arena.js'
import {makeCover} from '../game/raid/core/cover.js'
import {makeHealth} from '../game/raid/core/health.js'
import {assignTeam,roleTraits} from '../game/raid/ai/teams.js'
import {equipKit} from '../game/raid/hostile/modules.js'
import {archetypes,makeSquad} from '../game/raid/squad.js'
import {wave,loadoutFor} from '../game/raid/mission.js'
import {FLOOR,WIDTH,LENGTH,X0,Z0,point,checkpoints,makeSolids} from '../game/raid/quay/plan.js'
import {equipmentSound,sample as pcm} from '../game/tps/sound.js'

const dt=1/60,idle={side:0,fwd:0},strafe={side:1,fwd:0},noop=()=>{}
const round=(n,d=2)=>+n.toFixed(d),ms=f=>Math.round(f*1000*dt)
const hero=createCityHero(),a=actor(),gestures=createInteraction(hero),view={yaw:0,pitch:0}
const scene=new Scene(),cam=new PerspectiveCamera(60,16/9,.01,250)
const world={combatSpace:new Space(),cast:(from,to,pad)=>world.combatSpace.cast(from,to,{pad}),
 near:()=>world.combatSpace,move:(...args)=>world.combatSpace.move(...args)}
const distance=24
let frame=0,records=[],centre=null
const combat=makeCombat({hero,a,cam,scene,world,look:{},camera:{view},events:{note:noop,sound:noop},time:()=>frame*dt})
const s=combat.state,lens=combat.lens
const player=(message)=>combat.handle(message)
const tap=()=>{player('fireDown');player('fireUp')}
const atPlate=()=>lens.eye.clone().addScaledVector(lens.axis,(distance-lens.eye.z)/lens.axis.z)
s.raid={active:true,playing:true,weapons:[],trace(origin,dir,max){
  if(dir.z<=0)return null
  const t=(distance-origin.z)/dir.z
  if(t<0||t>max)return null
  const point=origin.clone().addScaledVector(dir,t)
  return {target:'plate',part:'torso',point,distance:t}
 },round(hit,w){
  assert.ok(s.trigger.ready&&s.weaponAligned&&!s.wallStop&&!s.blocked&&!s.coverBreach)
  const {point,muzzle}=hit
  const stock=s.prop.stock.clone().applyMatrix4(s.prop.root.matrixWorld)
  assert.equal(world.combatSpace.cast(stock,muzzle,{pad:.024,mask:7,floor:false}),null)
  const x=point.x-a.x-(centre?.x||0),y=point.y-(centre?.y||0)
  const row={id:w.id,frame,point,muzzle,dir:hit.dir,hit:!!hit.hit,
     spread:s.spread,radial:Math.hypot(x,y),x,y,speed:s.speed,raise:lens.axis.y}
  records.push(row)
  return {damage:0}
 }}
function step(ticks=1,input=idle){
 for(let i=0;i<ticks;i++){
   const motion=combat.step(dt,input,++frame*dt)
   if(!s.raid.cover?.update(dt,motion,input))walkStep(a,motion,dt,world,view.yaw)
   hero.root.position.set(a.x,a.y,a.z)
   hero.root.rotation.set(0,a.yaw,0,'YXZ')
   combat.place(dt)
   gestures.update(dt,{mode:a.mode,clock:s.clock,side:s.side,forward:s.forward,speed:s.speed,
     turn:a.turn,field:{active:true,tool:true,load:1},beforeGrip:combat.before,afterGrip:combat.after})
   combat.finish()
   assert.ok(s.stability>=0&&s.stability<=1&&Number.isFinite(s.spread))
 }
}
function until(done,limit,input=idle){
 const at=frame
 while(!done()&&frame-at<limit)step(1,input)
 assert.ok(done(),s.id+' timed out '+JSON.stringify(s.trigger))
 return frame-at
}
async function load(id){
 world.combatSpace=new Space()
 Object.assign(a,actor());view.yaw=view.pitch=0
 s.cover=s.raid.cover=null
 s.raid.weapons=loadoutFor(id==='41'?['02','08']:[id,id==='02'?'08':'02'])
 records=[];centre=null
 await combat.boot();step(95)
 if(id==='41'){
    await combat.props.preload(id)
    player('3');until(()=>s.swap<0,45);step(25)
 }
 assert.ok(s.draw===1&&!s.loading&&s.id===id)
}
function fire(w,n,input=idle){
 const from=records.length,begin=frame
 centre=atPlate();centre.x-=a.x
 if(w.auto)player('fireDown')
 while(records.length-from<n&&frame-begin<((w.rate+.25)*n+5)*60){
   if(!w.auto&&!s.trigger.pending&&!s.trigger.burst)tap()
   step(1,input)
 }
 player('fireUp')
 assert.equal(records.length-from,n,w.id+' shot count')
 const rounds=records.slice(from)
 assert.ok(rounds.every(o=>o.hit&&Math.abs(o.point.z-distance)<.00001))
 return rounds
}
function muzzle(){
 return s.prop.muzzle.clone().applyMatrix4(s.prop.root.matrixWorld).sub(hero.root.position)
}
function group(shots){
 return {count:shots.length,radius:round(100*Math.max(...shots.map(o=>o.radial))),
  hit:shots.filter(o=>Math.abs(o.x)<=.16&&Math.abs(o.y)<=.18).length}
}
const rows=[],weapons=new Map()
async function sample(w){
 await load(w.id)
 const t=frame
 player('aimDown')
 until(()=>s.aim>.95,30)
 const aimed=ms(frame-t)
 step(35)
 const sight=muzzle(),still=s.spread
 const n=w.scope?3:w.compact?6:12
 const first=fire(w,n)
 step(70)
 step(35,strafe)
 const moving=s.spread
 const second=fire(w,w.scope?1:6,strafe)
 const stop=until(()=>s.speed<.01,14)
 const settle=until(()=>s.stability>.95,40)
 const result={first,second,still,moving,aimed,settle}
 weapons.set(w.id,result)
 const home=group(first),walk=group(second)
 rows.push({id:w.id,ads95Ms:aimed,speed:round(second[0].speed),stopMs:ms(stop),settleMs:ms(settle),
   muzzleMm:sight.toArray().map(x=>Math.round(x*1000)).join('/'),stillMrad:round(1000*still),moveMrad:round(1000*moving),
   first3ms:ms(first[2].frame-first[0].frame),first3cm:group(first.slice(0,3)).radius,
   restCm:home.radius,restHits:home.hit+'/'+home.count,movingCm:walk.radius,movingHits:walk.hit+'/'+walk.count})
 const mag=s.mags[w.id]
 mag.spare=0
 fire(w,mag.loaded)
 assert.equal(mag.loaded,0)
 until(()=>s.reload>=0,70)
 until(()=>s.reload<0,150)
 assert.equal(mag.loaded,w.clip)
 assert.equal(s.stamp,w.clip)
 assert.ok(!s.trigger.burst&&!s.trigger.buffered)
 assert.ok(still<moving)
}
async function jamb(w){
 await load(w.id)
 await combat.props.preload('41')
 // The camera and the pistol can see the plate around this oblique jamb.
 // The rifle needs to be folded and a tap may not survive the switch.
 const space=world.combatSpace
 const post={x:.364,y:0,z:.916,w:.8,d:.18,h:2.3,yaw:.024,id:'jamb'}
 space.addBox(post)
 space.addBox({...post,id:'upright',x:-.309,w:.20})
 player('aimDown');step(32)
 tap();step(10)
 assert.ok(s.wallStop&&s.blocked&&records.length===0,w.id+' long gun at jamb')
 const begin=frame
 player('3')
 until(()=>s.swap>=0&&(1-s.swap)*s.exchange<.065,44)
 assert.equal(s.id,'41')
 assert.ok(!s.fireIntent)
 tap()
 assert.ok(s.trigger.buffered)
 until(()=>records.length>0,16)
 const delay=ms(frame-begin),shot=records[0]
 assert.equal(s.id,'41')
 assert.ok(delay<570&&shot.hit)
 assert.ok(space.cast(shot.muzzle,shot.point,{pad:.002,mask:7,floor:false})===null)
 step(24)
 assert.equal(records.length,1)
 const x=shot.muzzle.x,stock=s.prop.stock.clone().applyMatrix4(s.prop.root.matrixWorld)
 // A separate obstruction through the receiver still vetoes the pistol.
 space.addBox({id:'pin',x:stock.x,z:stock.z,w:.012,d:.012,h:2.2})
 assert.ok(combat.trace.anchors())
 tap();step(18)
 assert.equal(records.length,1)
 space.removeBox('pin')
 space.addBox({id:'wall',x:0,z:.61,w:3,d:.1,h:2.4})
 step(12);tap();step(5)
 assert.ok(s.wallStop&&s.blocked&&records.length===1)
 space.removeBox('wall');step(20)
 assert.equal(records.length,1)
 return {from:w.id,drawToRoundMs:delay,pistolXmm:Math.round(1000*x),rounds:records.length}
}
async function brace(w){
 await load(w.id)
 const rail={x:0,y:0,z:0,w:4.43,d:1.04,h:1.063,kind:'low',id:'rail',active:true,cover:true}
 const arena=makeArena(world,[rail],{west:-20,east:20,north:-20,south:30,y:0})
 arena.enter()
 Object.assign(a,actor({x:.193,z:-3.05}))
 s.raid.cover=makeCover({a,view,arena,s})
 s.raid.cover.toggle();step(85)
 assert.equal(s.cover?.mode,'post')
 player('aimDown');step(68)
 assert.ok(s.trigger.ready&&s.cover.clearGun)
 const n=w.scope?3:w.compact?6:12
 const aimed=fire(w,n)
 const residual=Math.max(...aimed.map(o=>o.raise))
 player('aimUp');step(76)
 tap()
 until(()=>records.length>n,50)
 const blind=records[n].spread
 assert.ok(s.cover.blind>=.95)
 assert.ok(blind>aimed[0].spread*4)
 s.raid.cover.detach(true);s.raid.cover=null
 return {id:w.id,aimMrad:round(1000*aimed[0].spread),blindMrad:round(1000*blind),
   residualMrad:round(1000*residual),radiusCm:group(aimed).radius}
}
async function automatic(w){
 await load(w.id)
 player('aimDown');step(41)
 const mag=s.mags[w.id]
 let resumed
 for(const release of [false,true]){
   mag.loaded=1;mag.spare=0
   const before=records.length
   player('fireDown')
   until(()=>s.reload>=0,33)
   assert.equal(records.length,before+1)
   if(release){
     step(25);player('fireUp')
   }
   until(()=>s.reload<0,145)
   if(!release){
     until(()=>records.length>before+1,12)
     assert.ok(s.held)
     assert.equal(mag.loaded,w.clip-1)
     resumed=ms(records.at(-1).frame-records.at(-2).frame)
     player('fireUp')
     step(30)
   }else{
     step(30)
     assert.equal(mag.loaded,w.clip)
     assert.equal(records.length,before+1)
   }
 }
 return {id:w.id,emptyToResumedMs:resumed,afterRelease:mag.loaded}
}

// Reuse the real shot timestamps and directions with a specified contact.
// This table is conditional on hitting the chosen part every time. It
// separates the campaign's damage rules from misses in the plate test.
const game={status:'active',measure:noop,run:{metrics:{difficulty:0}}}
let stamp
const health=makeHealth({a,s,arena:{solids:[]},people:[],rig:{hit:noop},quay:{},feedback:{impact:noop},
 game,view,cue:noop,voice:noop,notice:noop,rand:()=>.5,death:noop,down:noop,now:()=>stamp})
function target(w,shots,metres,part,rank='guard',module='',role=''){
 const c=roleTraits({rank,role},archetypes[rank]),boss=rank==='boss'
 const m={rank,role,c,alive:true,hp:c.health,id:rank+part+role+module,elite:rank==='elite',boss,
   x:0,z:metres,yaw:Math.PI,stagger:0,shotIn:0,reserve:c.clip,charging:boss,core:50,
   muzzle:new Vector3(0,1.51,metres),hurtUntil:0,legUntil:0}
 equipKit(m);assignTeam(m)
 let count=0,plate=0,pin=0
 for(const shot of shots){
   count++;stamp=shot.frame*dt
   const {muzzle,dir}=shot,point=muzzle.clone().addScaledVector(dir,metres)
   const key=m.kit[module]?.broken?'':module
   const info=health.round({hit:{actor:m,part,module:key},muzzle,point,dir},w)
   assert.ok(info)
   if(part==='gear')assert.equal(m.hp,c.health)
   if(info.moduleBroken&&!plate)plate=count
   if(m.pinnedUntil>stamp&&!pin)pin=count
   if(info.destroyed||info.disrupted){
     return {count,ms:ms(shot.frame-shots[0].frame),plate,pin}
   }
 }
 return {count:null,ms:null,plate,pin}
}
function gunAudio(w,shots){
 const rate=48000,takes=[0,1,2].map(i=>pcm(w.id,rate,i))
 let wave
 const ctx={currentTime:0,createBuffer(n,size){const data=new Float32Array(size);return {getChannelData:()=>data}},
  createBufferSource(){return {connect:noop,disconnect:noop,start(){wave=this.buffer.getChannelData();this.onended()}}}}
 function play(t){
   ctx.currentTime=t
   equipmentSound(ctx,{},w.id)
 }
 if(w.burst)play(-1) // A single report before a wall breaks the burst.
 const frames=shots.at(-1).frame-shots[0].frame
 const mix=new Float32Array(frames*rate/60+takes[0].length)
 for(const [i,shot] of shots.entries()){
   const offset=shot.frame-shots[0].frame
   play(offset*dt)
   assert.deepEqual(wave,takes[i%3])
   for(let k=0;k<wave.length;k++)mix[offset*rate/60+k]+=.43*wave[k]
 }
 const peak=mix.reduce((v,x)=>Math.max(v,Math.abs(x)),0)
 assert.ok(peak>.1&&peak<1)
 return round(peak,3)
}
async function damage(w){
 await load(w.id)
 player('aimDown');step(57)
 const shots=fire(w,w.clip)
 health.reset()
 const guard=target(w,shots,17,'torso')
 const head=target(w,shots,22,'head')
 const close=target(w,shots,6,'torso')
 const far=target(w,shots,32,'torso')
 const elite=target(w,shots,17,'torso','elite','chest')
 const support=target(w,shots,24,'gear','guard','feed','support')
 const radio=target(w,shots,28,'gear','guard','radio','radio')
 const rotor=target(w,shots,32,'core','boss')
 assert.ok(support.plate&&radio.plate&&elite.plate&&rotor.count)
 assert.equal(damageAt(w,w.reach),w.damage)
 assert.ok(Math.abs(damageAt(w,125)-w.floor*w.damage)<1e-5)
 for(let i=0;i<125;i++)assert.ok(damageAt(w,i)>=damageAt(w,i+1))
 return {id:w.id,body6:close.count,body17:guard.count,body17Ms:guard.ms,head22Ms:head.ms,
  body32:far.count,chest17:elite.plate,elite17Ms:elite.ms,pin17:elite.pin,
  feed24:support.plate,radio28:radio.plate,core32:rotor.count,core32Ms:rotor.ms,gunPeak:gunAudio(w,shots)}
}

// The field pass uses actual deck colliders, campaign spawns,
// equipped rigs and their hit surfaces. Hold the enemy's position while
// testing a repeatable sight picture. 02 has a constant tracking input.
async function field(){
 const {setup}=await import('../output/hostile/setup.js')
 const {makeHostiles}=await import('../game/raid/hostile/index.js')
 await setup()
 const solids=makeSolids(),people=[]
 const arena=makeArena(world,solids,{west:X0,east:X0+LENGTH,north:Z0-WIDTH/2,south:Z0+WIDTH/2,y:FLOOR})
 const rig=makeHostiles({scene,ground:FLOOR,solids,props:combat.props})
 const squad=makeSquad({arena,people,rig,player:a,fields:{},gun:s,rand:()=>.5,voice:noop,announce:noop})
 const hp=makeHealth({a,s,arena,people,rig,quay:{},feedback:{impact:noop},
   game,view,cue:noop,voice:noop,notice:noop,rand:()=>.5,death:noop,down:noop,now:()=>frame*dt})
 const trials=[
   ['02',0,1,checkpoints[0],'torso',4],
   ['08',0,1,checkpoints[0],'head',3],
   ['09',1,2,checkpoints[1],'feed',1],
   ['36',2,0,point(83,.5),'core',1],
   ['41',0,1,point(17.65,3.36),'torso',3]
 ]
 const savedTrace=s.raid.trace,savedRound=s.raid.round,rows=[]
 try{
   await rig.prime(trials.map(([,zone,i])=>wave(zone,0)[i]))
   for(const [id,zone,index,start,part,count] of trials){
     await load(id)
     arena.enter();hp.reset();people.length=0;squad.reset()
     assert.ok(arena.clear(start.x,start.z))
     Object.assign(a,actor(start),{y:FLOOR})
     view.yaw=start.yaw
     const enemy=squad.spawn(wave(zone,0)[index],zone)
     if(enemy.boss)Object.assign(enemy,{aim:1,charging:true,charge:.54,core:50})
     if(part==='feed')Object.assign(enemy,{aim:1,action:'suppress',actionProgress:1})
     for(let i=1;i<=35;i++)rig.tick(dt,people,i*dt)
     const goal=enemy.kit[part]?.point??(part==='core'?enemy.muzzle:part==='head'?enemy.head:enemy.chest)
     const rounds=[]
     s.raid.trace=(origin,dir,max)=>{
       const hit=rig.trace(origin,dir,max)
       if(enemy.boss&&enemy.charging){
         const rotor=raySphere(origin,dir,enemy.muzzle,hit?.distance??max,.149)
         if(rotor)return {actor:enemy,target:enemy,distance:rotor.t,point:new Vector3().copy(rotor.point),
           part:'core',joint:'rotor',critical:true}
       }
       return hit&&{...hit,target:enemy}
     }
     s.raid.round=(hit,w)=>{
       const result=hp.round(hit,w)
       rounds.push({at:frame,metres:hit.point.distanceTo(hit.muzzle),part:hit.hit?.module||hit.hit?.part||'-',
         speed:s.speed,damage:result?.damage??0,kind:result?.kind||'-'})
       return result
     }
     player('aimDown');step(40)
     function focus(){
       for(let i=0;i<44;i++){
         const d=goal.clone().sub(lens.eye)
         view.yaw=Math.atan2(d.x,d.z);view.pitch=Math.atan2(-d.y,Math.hypot(d.x,d.z))
         step(1,id==='02'&&i>=30?strafe:idle)
       }
     }
     focus()
     if(id==='41'&&s.blocked){
       // The hoist stanchion occludes the shoulder camera on this approach.
       // Step left for a clear sight line. The blocked tap must be gone.
       const eyeHit=combat.trace.occluder(lens.eye,lens.axis,30)
       assert.match(eyeHit?.body?.id,/stanchion/)
       tap();step(4);step(23,{fwd:0,side:-1});focus()
       assert.equal(rounds.length,0)
     }
     const projected=combat.trace.resolve()
     assert.ok(!s.blocked&&s.trigger.ready,id+' '+s.trigger.reason+' '+projected.body?.id)
     assert.equal(projected.hit?.module||projected.hit?.part,part,id+' centre')
     const turn=id==='02'?s.speed/Math.hypot(a.x-enemy.x,a.z-enemy.z):0
     if(id==='02')player('fireDown')
     else tap()
     for(let i=0;i<70&&rounds.length<count;i++){
        view.yaw+=turn*dt
        if(id==='41'&&!s.trigger.pending&&rounds.length<count)tap()
        step(1,id==='02'?strafe:idle)
        rig.tick(dt,people,(36+i)*dt)
     }
     player('fireUp');player('aimUp')
     const data={id,zone,metres:round(rounds[0]?.metres),speed:round(rounds[0]?.speed),
       hits:rounds.map(o=>o.part).join('/'),effect:rounds.map(o=>o.kind).join('/'),
       elapsedMs:ms(rounds.at(-1)?.at-rounds[0]?.at)}
     rows.push(data)
     assert.equal(rounds.length,count,JSON.stringify(data))
     const success=id==='02'?enemy.pinnedUntil>frame*dt&&rounds[0].speed>1.7:
       id==='09'?enemy.kit.feed.broken&&enemy.mount.disabled:id==='36'?!enemy.charging:!enemy.alive
     assert.ok(success,JSON.stringify(data))
     rig.clear(true)
   }
   console.table(rows)
 }finally{
   s.raid.trace=savedTrace;s.raid.round=savedRound;rig.dispose();arena.leave()
 }
}

const saved=globalThis.document
globalThis.document={body:{dataset:{},removeAttribute:noop}}
try{
 const run=mode=>process.argv.length===2||process.argv.includes(mode)
 if(run('sample')){
   for(const w of loadout)await sample(w)
   console.table(rows)
   const [a,b,c,d,e]=loadout.map(w=>weapons.get(w.id))
   assert.ok(a.moving<b.moving&&a.moving<c.moving&&a.moving<d.moving&&a.moving<e.moving)
   assert.ok(a.second[0].speed>b.second[0].speed&&a.second[0].speed>c.second[0].speed)
   assert.ok(b.first[2].frame-b.first[0].frame<=8&&b.first[3].frame-b.first[2].frame>=17)
   assert.ok(group(b.first.slice(0,3)).radius<8)
   assert.ok(d.still<b.still&&b.still<a.still&&d.settle>c.settle)
   assert.ok(e.aimed<Math.min(a.aimed,b.aimed,c.aimed,d.aimed))
 }
 if(run('jamb')){
   const reports=[]
   for(const w of loadout)if(!w.compact)reports.push(await jamb(w))
   console.table(reports)
 }
 if(run('brace')){
   const reports=[]
   for(const w of loadout)reports.push(await brace(w))
   console.table(reports)
 }
 if(run('auto')){
   const reports=[]
   for(const w of loadout)if(w.auto)reports.push(await automatic(w))
   console.table(reports)
 }
 if(run('damage')){
   const reports=[]
   for(const w of loadout)reports.push(await damage(w))
   console.table(reports)
   const [a,b,c,d,e]=reports
   assert.ok(a.pin17===2&&a.body17Ms<b.body17Ms&&a.body17Ms<c.body17Ms)
   assert.ok(b.head22Ms<a.head22Ms&&b.head22Ms<c.head22Ms)
   assert.ok(c.feed24===1&&c.chest17===1&&c.elite17Ms<a.elite17Ms)
   assert.ok(d.core32===1&&[a,b,c,e].every(o=>o.core32>1))
   assert.ok(e.body6===3&&e.body32>a.body32)
 }
 if(run('field'))await field()
}finally{
 combat.exit();combat.props.dispose();gestures.dispose();hero.dispose()
 if(saved)globalThis.document=saved
 else delete globalThis.document
}
