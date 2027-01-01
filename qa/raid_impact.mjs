import {strict as assert} from 'node:assert'
import {mkdirSync,writeFileSync} from 'node:fs'
import {Scene,PerspectiveCamera,Vector3} from 'three'
import {dynamics,makeRecoil,response,confirmKind,markerLife} from '../game/tps/impact-profile.js'
import {makeFeedback} from '../game/raid/feedback.js'
import {damageLabels} from '../game/raid/impact-labels.js'
import {makeHealth} from '../game/raid/core/health.js'
import {loadout} from '../game/tps/loadout.js'

const V=(...args)=>new Vector3(...args)
const dt=1/60
const log={pulses:{},contacts:{},records:[]}
for(const weapon of loadout){
 const s={aim:1,weapon,clock:1,detail:null,trigger:{burst:0}}
 const kick=response(s,0)
 const rows=[]
 assert.equal(kick.index,0)
 for(const hz of [30,60,120]){
    const r=makeRecoil(),track=[]
    r.push(kick)
    for(let f=1;f<=hz;f++){
      const p=r.step(1/hz)
      if(f%(hz/30)===0)track.push(p.pitch)
    }
    assert.equal(track.at(-1),0)
    rows.push(track)
 }
 const p=dynamics[weapon.id],atPeak=makeRecoil()
 atPeak.push(kick)
 const time=Math.log(p.attack/p.recovery)/(p.attack-p.recovery)
 assert.ok(Math.abs(atPeak.step(time).pitch-kick.vertical)<1e-11)
 for(const row of rows.slice(1))assert.ok(row.every((x,i)=>Math.abs(x-rows[0][i])<1e-10))
 const r=makeRecoil()
 let peak=0,at=0
 for(let i=0;i<140;i++){
   if(i<3){
    s.trigger.burst=i?3-i:0
    const pulse=response(s,.2)
    if(weapon.burst)assert.equal(pulse.index,i)
   }
   if(i===0)r.push(kick)
   const p=r.step(1/120)
   if(p.pitch>peak){peak=p.pitch;at=i+1}
 }
 log.pulses[weapon.id]={pitchDeg:+(peak*180/Math.PI).toFixed(3),peakMs:Math.round(at/120*1000)}
}
const cam=new PerspectiveCamera(39,16/9,.01,350)
cam.position.set(0,1.54,-4);cam.lookAt(0,1.54,4);cam.updateMatrixWorld()
const scene=new Scene(),city={}
const feedback=makeFeedback(scene,city,cam)
const find=name=>feedback.group.children.find(n=>n.material?.userData?.zxProgram?.id===name)
const sparks=find('tps.incandescent'),shards=find('tps.flakes')
const p=V(0,1.54,4),normal=V(0,0,-1)
function measure(mesh){
 const position=mesh.geometry.attributes.position
 let count=0,near=Infinity,far=0
 if(mesh.visible)for(let i=0;i<position.count;i++){
    const q=V().fromBufferAttribute(position,i)
    assert.ok(Number.isFinite(q.lengthSq()))
    if(!q.lengthSq())continue
    count++
    q.project(cam)
    const r=Math.hypot(720*q.x,405*q.y)
    near=Math.min(r,near);far=Math.max(far,r)
 }
 return {prisms:count/8,nearPx:Math.round(near),farPx:Math.round(far)}
}
for(const kind of Object.keys(markerLife)){
  feedback.clear();feedback.start(dt,0)
  feedback.impact(p,normal,'actor',{kind,part:'head'})
  feedback.finish()
  const f=measure(sparks),m=measure(shards)
  assert.ok(f.prisms>0&&f.nearPx>=3,'face '+kind+' '+JSON.stringify(f))
  assert.equal(city.raidEmitters.count,0,'no light on the face')
  log.contacts[kind]={sparks:f,flakes:m.prisms}
  for(let step=1;step<=24;step++){
    feedback.start(dt,step*dt);feedback.finish()
  }
  assert.equal(sparks.visible,false)
  assert.equal(shards.visible,false)
}
let now=2,last
const noop=()=>{}
const game={status:'active',measure:noop},s={shoulder:1},a={yaw:0,x:0,y:0,z:0}
const health=makeHealth({a,s,arena:{solids:[]},people:[],rig:{hit(...args){last=args.at(-1)}},quay:{},
  feedback,game,view:{yaw:0},cue:noop,voice:noop,notice:noop,rand:()=>.2,death:noop,down:noop,now:()=>now,exposure:()=>0})
health.reset()
const actor={alive:true,x:0,z:4,yaw:0,hp:130,armor:28,id:1,rank:'unit',hurtUntil:0}
const shoot=(part,damage)=>{
  feedback.start(dt,now)
  const info=health.round({hit:{actor,part},point:p,dir:V(0,0,1)},{damage})
  feedback.finish()
  assert.deepEqual(last,{absorbed:info.absorbed,broken:info.broken,disrupted:info.disrupted})
  assert.equal(confirmKind(info),info.kind)
  const row={kind:info.kind,damage:info.damage,absorbed:info.absorbed,hp:actor.hp,armor:actor.armor}
  log.records.push(row);return info
}
assert.equal(shoot('torso',26).kind,'armor')
now+=.094;assert.equal(shoot('torso',26).kind,'break')
now+=.094;assert.equal(shoot('torso',26).kind,'hit')
assert.equal(health.status.marks[0].kind,'break')
assert.equal(health.status.marks[0].hits,3)
assert.equal(health.status.marks[0].damage,78)
assert.equal(health.status.marks[0].absorbed,28)
now+=.19;assert.equal(shoot('head',26).kind,'crit')
now+=.08;assert.equal(shoot('torso',60).kind,'kill')
const guard={...actor,id:2,alive:true,boss:true,charging:true,hp:1000,armor:115,muzzle:V(0,1,5),core:10}
const stop=health.round({hit:{actor:guard,part:'core'},point:p,dir:V(0,0,1)},{damage:26})
assert.equal(stop.kind,'interrupt')
health.damagePlayer(16,guard,'rifle')
assert.ok(health.status.shieldPulse>0&&!health.status.red)
health.damagePlayer(73,guard,'rifle')
assert.ok(health.status.red>0&&health.status.shieldLost>0)
globalThis.innerWidth=1440;globalThis.innerHeight=810
const labels=Array.from({length:11},()=>({style:{},dataset:{},children:[{},{},{}]}))
const draw=damageLabels(labels,cam)
draw(health.status.marks,now,s,[],null)
const boxes=labels.filter(n=>!n.hidden)
assert.equal(boxes.length,2)
for(const box of boxes){
 const x=Number(box.style.transform.match(/translate\((-?\d+)px/)[1])
 assert.ok(Math.abs(x)>80)
}
log.labels=boxes.map(n=>({text:n.children.map(c=>c.textContent).join(' '),position:n.style.transform}))
assert.notEqual(log.labels[0].position,log.labels[1].position)
const out=new URL('../output/raid10/impact/',import.meta.url)
mkdirSync(out,{recursive:true})
writeFileSync(new URL('feedback.json',out),JSON.stringify(log,null,2))
console.log(JSON.stringify(log,null,1))
