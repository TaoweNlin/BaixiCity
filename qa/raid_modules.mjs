// Live accessory geometry, ballistic contacts and ragdoll regression.
// Run with node --no-maglev qa/raid_modules.mjs. No renderer is needed.
import assert from 'node:assert/strict'
import {Scene,Vector3} from 'three'
import {setup} from '../output/hostile/setup.js'
import {wave} from '../game/raid/mission.js'
import {makeHostiles} from '../game/raid/hostile/index.js'
import {intersectSurface,bottomY} from '../game/raid/hostile/surface.js'
import {jointWorld} from '../game/raid/hostile/rig.js'
import {assignTeam,roleTraits} from '../game/raid/ai/teams.js'
import {archetypes} from '../game/raid/squad.js'
import {makeHealth} from '../game/raid/core/health.js'
import {arsenal} from '../game/tps/loadout.js'
const v=(...p)=>new Vector3(...p),ground=.32,dt=1/60,noop=()=>{}
const roster=[0,1,2].flatMap(z=>[0,1].flatMap(i=>wave(z,i)))
const people=[],kills=new Set()
let clock=0
await setup()
const rig=makeHostiles({scene:new Scene(),ground})
const health=makeHealth({a:v(),s:{},view:{yaw:0},arena:{solids:[]},people,rig,quay:{},
  feedback:{impact:noop},game:{measure:noop},cue:noop,voice:noop,notice:noop,
  death:m=>kills.add(m.id),now:()=>clock,exposure:()=>0})
function tick(n=1){
 for(let i=0;i<n;i++)rig.tick(dt,people,clock+=dt)
}
async function assemble(specs){
 rig.clear();people.length=0;health.reset()
 await rig.prime(specs)
 for(const [i,spec] of specs.entries()){
   const c=roleTraits(spec,archetypes[spec.rank])
   const m={...spec,c,x:4*i,z:0,y:ground,alive:true,elite:spec.rank==='elite',boss:spec.rank==='boss',
     hp:c.health,maxHp:c.health,shotIn:1,hurtUntil:0,legUntil:0,armUntil:0,
     yaw:0,pitch:0,lean:0,crouch:0,aim:1,reload:0,speed:0,vx:0,vz:0,reserve:c.clip}
   assignTeam(m);rig.spawn(m);people.push(m)
   const e=rig.inspect(m)
   assert.equal(e.rig.citizen.lod,0)
   assert.equal(e.rig.body.list.length,67)
   assert.equal(e.rig.modules.size,Object.keys(m.kit).length)
 }
 tick(27)
}
function direct(m,part,weapon='09'){
 const entry=rig.inspect(m),dir=v(),origin=v()
 for(const h of entry.hulls){
    if(!h.size||(h.module||h.part)!==part)continue
    for(let i=0;i<24;i++){
      const angle=m.yaw+i*Math.PI/12
      dir.set(-Math.sin(angle),0,-Math.cos(angle))
      origin.lerpVectors(h.a,h.b,.36).addScaledVector(dir,-1.75)
      const hit=rig.trace(origin,dir,2.4)
      if(hit?.actor!==m||(hit.module||hit.part)!==part)continue
      assert.ok(Math.abs(hit.normal.length()-1)<1e-6)
      assert.ok(!rig.trace(origin,dir,hit.distance-.001),'cover must win before a body')
      const info=health.round({hit,dir,muzzle:origin,point:hit.point},arsenal[weapon])
      assert.equal(info.target,m.id)
      assert.equal(info.damage,info.hpDamage+info.absorbed)
      if(info.moduleBroken){
        assert.notEqual(rig.trace(origin,dir,2.4)?.module,part,'stale hit surface')
        assert.equal(h.size,0)
      }
      return info
    }
 }
 assert.fail('missing shot on '+part+' '+m.id)
}
let tested=0,hits=0,intrusions=0
function chest(m){
 const entry=rig.inspect(m)
 const center=m.kit.chest.point
 const panel=entry.hulls.find(h=>h.module==='chest')
 let seen=0,bypass=0
 for(let i=-9;i<=9;i++)for(let j=-10;j<=10;j++){
   const o=center.clone().add(v(i*.01,j*.01,6)),dir=v(0,0,-1)
   const distance=intersectSurface(panel,o,dir,12)
   if(!Number.isFinite(distance))continue
   const hit=rig.trace(o,dir,12)
   assert.ok(hit&&hit.actor===m)
   assert.ok(hit.distance<=distance+1e-6)
   tested++
   if(hit.module==='chest'){seen++;hits++}
   else if(hit.part==='torso'&&!hit.module){intrusions++;bypass++}
 }
 assert.ok(bypass<6,m.id+' torso occlusion '+bypass)
 assert.ok(seen>=90,m.id+' chest exposure '+seen)
 return {id:m.id,seen,bypass}
}
async function release(){
 const results=[]
 let modules=0,fallen=0,low=Infinity
 for(let start=0;start<roster.length;start+=6){
   await assemble(roster.slice(start,start+6))
   for(const m of people){
     const entry=rig.inspect(m)
     const full=m.armor
     if(m.kit.chest){
        results.push(chest(m))
        const d=v(0,0,1)
        const o=m.chest.clone().addScaledVector(d,-1.95)
        const hit=rig.trace(o,d,2.1)
        assert.equal(hit?.part,'torso');assert.equal(hit?.module,undefined)
        const outcome=health.round({hit,dir:d,muzzle:o,point:hit.point},arsenal['02'])
        assert.equal(outcome.absorbed,0)
        assert.equal(m.armor,full)
     }
     for(const part of ['radio','feed','right','left','chest']){
       const item=m.kit[part]
       if(!item)continue
       const before=Object.values(m.kit).filter(q=>q!==item).map(q=>[q,q.hp])
       const n=entry.fragments.length
       const first=direct(m,part)
       if(!item.broken)direct(m,part)
       if(item.device)assert.equal(first.hpDamage,0)
       assert.ok(item.broken&&m.alive)
       assert.equal(entry.fragments.length,n+1)
       for(const [p,hp] of before)assert.equal(p.hp,hp,'cross-module damage')
       modules++
     }
     assert.equal(m.armor,0)
   }
   tick(84)
   for(const m of people){
     const e=rig.inspect(m)
     for(const f of e.fragments){
       const height=bottomY(f.surface,e.rig.parts[f.mount].matrixWorld)-ground
       low=Math.min(low,height);assert.ok(height>-.002)
     }
     for(let shot=0;shot<7&&m.alive;shot++)direct(m,'head','36')
     assert.ok(e.fall&&!m.alive)
     assert.equal(rig.trace(m.head.clone().add(v(0,0,4)),v(0,0,-1),4.3),null)
     fallen++
   }
   tick(165)
   for(const m of people){
     const e=rig.inspect(m)
     assert.ok(e.rig.body.list.every(b=>b.matrix.elements.every(Number.isFinite)))
     assert.ok(e.fragments.every(f=>e.rig.parts[f.mount].scale.x<.001))
   }
 }
 assert.equal(fallen,17);assert.equal(kills.size,17)
 console.log('independent release',{fallen,modules,fragmentMinMm:Math.round(low*1000)||0,chest:{tested,hits,intrusions},results})
}
async function exchange(){
 await assemble(roster.filter(m=>m.role==='support'))
 let error=0,maxStep=0
 for(const m of people){m.action='belt';m.aim=0}
 for(let k=1;k<=72;k++){
   for(const m of people)m.reload=k/150
   tick()
   if(k<24)continue
   for(const m of people){
     const e=rig.inspect(m),p=e.h.hands[1].palm
     const point=jointWorld(e.rig,9,p.x,p.y,p.z)
     const local=point.applyMatrix4(e.rig.parts[26].matrixWorld.clone().invert())
     error=Math.max(error,local.distanceTo(v(.211,-.016,-.008)))
   }
 }
 const points=people.map(m=>jointWorld(rig.inspect(m).rig,9))
 for(const m of people)direct(m,'feed')
 for(let k=0;k<29;k++){
   tick()
   for(const [j,m] of people.entries()){
     const next=jointWorld(rig.inspect(m).rig,9)
     maxStep=Math.max(maxStep,points[j].distanceTo(next))
     points[j]=next
   }
 }
 assert.ok(error<.005&&maxStep<.088,JSON.stringify({error,maxStep}))
 assert.ok(people.every(m=>m.mount.disabled&&!rig.inspect(m).h.release))
 console.log('handle contact',{rigs:people.length,palmDriftMm:+(error*1e3).toFixed(3),maxRegripStepMm:+(maxStep*1e3).toFixed(2)})
}
async function floor(){
 const specs=roster.filter(q=>q.role==='support'||q.role==='radio'||q.rank==='boss')
 const lowest={}
 let bodies=0
 for(let i=0;i<6;i++){
   await assemble(specs)
   for(const m of people){m.aim=i%2;m.yaw=i*.9}
   tick(25)
   for(const m of people){
     const impulse=v(Math.sin(i*.92)*.87,.2,-1).normalize()
     rig.hit(m,'torso',m.chest,impulse,60+i*11,true)
     m.alive=false
   }
   tick(130)
   for(const m of people){
     const e=rig.inspect(m)
     assert.ok(e.fall)
     bodies++
     for(const item of Object.values(m.kit)){
       const matrix=e.rig.parts[item.mount].matrixWorld
       const height=bottomY(e.rig.modules.get(item.mount),matrix)-ground
       assert.ok(Number.isFinite(height))
       const key=item.key
       lowest[key]=Math.min(lowest[key]??Infinity,Math.round(height*1000))
     }
   }
 }
 console.log('attached equipment after settling',{bodies,minMm:lowest})
 assert.ok(Object.values(lowest).every(n=>n>=0))
}
try{
 await release()
 await exchange()
 await floor()
}finally{
 rig.dispose()
}
