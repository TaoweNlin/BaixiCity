// Standalone behavior harness. The measurement path moves a dummy target,
// not the live player. Real encounters are tested again in raid_route.py.
import {Vector3,Scene} from 'three'
import {setup} from '../output/hostile/setup.js'
import {makeHostiles} from '../game/raid/hostile/index.js'
import {makeSquad} from '../game/raid/squad.js'
import {makeFootfalls} from '../game/raid/footfalls.js'
import {makeArena} from '../game/raid/core/arena.js'
import {makeQuay} from '../game/raid/quay/index.js'
import {wave,difficulties} from '../game/raid/mission.js'
import {writeFileSync,mkdirSync} from 'node:fs'
import {strict as check} from 'node:assert'
const quay=makeQuay()
const arena=makeArena({},quay.solids,{west:696,east:818,north:86,south:118,y:.32})
const V=()=>new Vector3()
const wrap=a=>Math.atan2(Math.sin(a),Math.cos(a))
const player={x:699,y:.32,z:102,vx:0,vz:0},gun={stats:{shots:0},reload:-1}
const people=[],fires=[],specials=[],phrases=[]
let clock=0,seed=650,qa={},stats=[],positions=[]
const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
const body=process.argv.includes('--rig')
if(body)await setup()
const rig=body?makeHostiles({scene:new Scene(),ground:.32,solids:quay.solids.filter(q=>!q.rayOnly)}):{
 spawn(m){
  for(const id of ['head','muzzle','chest','shootDir'])m[id]=V()
  m.female=m.slot%2===0
  pose(m)
 },
 tick(){for(const m of people)pose(m)},bang(){}
}
function pose(m){
 m.chest.set(m.x,m.y+1.24-.665*m.crouch,m.z)
 m.head.set(m.x,m.y+1.566-.675*m.crouch,m.z)
 m.shootDir.set(Math.sin(m.aimYaw),0,Math.cos(m.aimYaw))
 m.muzzle.copy(m.chest).addScaledVector(m.shootDir,.746);m.muzzle.y+=.1
}
const fields={hitZones:Array.from({length:15},V),
 launch(m,t,policy,lead){
   fires.push([clock,m.id,m.maneuver,m.visible,lead])
   qa[m.id].shots++
   if(!m.visible)qa[m.id].hidden++
   check.ok(m.speed<.367)
   check.ok(m.visible||m.suppress)
   check.ok(m.visible||!lead)
 },
 warn(m){specials.push([clock,m.id,m.attack,'warn'])},
 special(m){specials.push([clock,m.id,m.attack,'fire'])}
}
const squad=makeSquad({arena,people,fields,gun,player,rig,voice:(t,m)=>phrases.push([clock,m?.id,t]),announce(){},rand:random})
const contacts=[]
const traceBoots=body&&makeFootfalls({arena,rig,listener:player,emit:e=>contacts.push([clock,e.name,e.gain,e.foot,e.rate,e.take]),
 spatial:(pos,gain)=>({gain:gain/(1+.044*pos.distanceTo(pick.set(player.x,player.y,player.z)))})})
const pick=new Vector3()
for(let zone=0;zone<3;zone++){
 const site=quay.markers.checkpoints[zone],p=V()
 player.x=site.x+(zone===2?3.64:3.1);player.z=site.z
 player.vx=player.vz=0;people.length=0;squad.reset();clock=0;seed=67307+zone*371
 for(const b of quay.solids)if(b.kind==='gate')quay.gate(b.gateIndex,b.gateIndex<zone,true)
 arena.sync()
 if(body)await rig.prime(wave(zone,0))
 function add(i){
  for(const spec of wave(zone,i)){
    const m=squad.spawn(spec,zone,.46)
    qa[m.id]={id:m.id,shots:0,hidden:0,distance:0,stride:0,wild:0,drift:0,cover:0,sideMoves:0,stints:0,maxSide:0,shortStops:0,intents:new Set(),last:''}
  }
 }
 add(0)
 for(let i=0;i<60*36;i++){
   clock+=1/60
   if(i===810)add(1)
   const t=clock
   if(i%31===0)gun.stats.shots++
   gun.reload=t>9.6&&t<11.3?.32:-1
   const low=t>1.7&&t<8.93||t>18.9&&t<21.07||t>27&&t<32
   if(t>10.8&&t<17.4){
    const z=site.z+Math.sin((t-10.8)/6.6*2*Math.PI)*5.8
    player.vz=(z-player.z)*60;player.z=z
   }else player.vz=0
   p.set(player.x,player.y+(low?.656:1.25),player.z)
   for(let j=0;j<fields.hitZones.length;j++){
     fields.hitZones[j].copy(p)
     fields.hitZones[j].y+=j===0?.241:j===7||j===8?-.48:0
   }
   squad.update(1/60,t,p,difficulties[0],true)
   if(body)traceBoots(people,t)
   for(const m of people){
    const a=qa[m.id]
    check.ok(Number.isFinite(m.x+m.z+m.yaw+m.aimYaw+m.gaze))
    a.distance+=m.speed/60
    a.intents.add(m.intent)
    if(m.crouch>.68||m.stance==='hide')a.cover++
    if(m.gait==='strafe')a.sideMoves++
    if(m.speed>.98){
     const angle=Math.abs(wrap(m.yaw-Math.atan2(m.vx,m.vz)))
     a.stride++
     if(angle>.96&&m.gait!=='strafe'&&m.gait!=='brake'){a.wild++;a.drift++}else a.drift=0
     a.maxSide=Math.max(a.maxSide,a.drift)
    }else a.drift=0
    if(m.gait!==a.last){a.last=m.gait;a.stints++}
    if(i%9===0)positions.push([t,m.id,m.intent,m.stance,m.job,m.gait,m.speed,m.x,m.z,m.yaw,m.aim,m.visible,m.dest?.x,m.dest?.z])
   }
 }
 if(body)rig.clear()
 for(const m of people){
  const a=qa[m.id]
  stats.push({...a,distance:+a.distance.toFixed(1),intents:[...a.intents]})
 }
}
mkdirSync('output/raid10',{recursive:true})
writeFileSync('output/raid10/tactics'+(body?'-live':'')+'.json',JSON.stringify({stats,fires,specials,phrases,positions,contacts}))
for(const s of stats)console.log(s.id,s.distance,s.shots,s.hidden,s.stride,s.wild,s.maxSide,s.sideMoves,s.cover,s.intents.join('/'))
console.log('events',fires.length,specials.length,phrases.length,'lateral',stats.reduce((s,o)=>s+o.wild,0),'/',stats.reduce((s,o)=>s+o.stride,0))
check.ok(fires.length>19&&specials.length>=2)
check.ok(stats.filter(m=>m.cover>5).length>=3)
check.ok(stats.every(m=>m.maxSide<21))
if(body){
 const roles=['sole','kit','plated'].map(kind=>contacts.filter(c=>c[1]===kind).length)
 console.log('steps by boot',roles)
 check.ok(roles.every(n=>n>0))
 check.ok(contacts.every(c=>c[2]>0&&c[2]<1&&Number.isFinite(c[4])))
}
rig.dispose?.();quay.dispose()
