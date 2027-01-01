import * as T from 'three'
import {setup} from './setup.js'
import {makeHostiles} from '../../game/raid/hostile/index.js'
import {wave} from '../../game/raid/mission.js'
const assert=(condition,msg)=>{if(!condition)throw Error(msg)}
async function run(){
 await setup()
 const scene=new T.Scene(),rig=makeHostiles({scene,ground:.32,solids:[{x:0,y:.32,z:-.865,w:3,d:.61,h:1.063,active:true}]})
 const roster=[]
 for(let i=0;i<3;i++)for(let j=0;j<2;j++)roster.push(...wave(i,j))
 let t=0
 const V=(...args)=>new T.Vector3(...args)
 const elapsed=[],heads=[]
 for(let batch=0;batch<roster.length;batch+=5){
 const players=roster.slice(batch,batch+5).map((a,i)=>Object.assign(a,{x:3*i,z:0,y:.32,yaw:0,alive:true,aim:0,crouch:0,fire:0,hp:125,maxHp:125,maxArmor:80,armor:80}))
 const cold=performance.now()
 await rig.prime(players)
 const warm=performance.now()
 for(const a of players)rig.spawn(a)
 console.log('fit',(warm-cold).toFixed(2),'spawn',(performance.now()-warm).toFixed(2))
 const next=(n,perf=false)=>{
 for(let step=0;step<n;step++){
  const start=performance.now()
  rig.tick(1/60,players,t+=1/60)
  if(perf)elapsed.push(performance.now()-start)
  for(const a of players)for(const v of ['muzzle','head','chest','pelvis','shootDir']){
    assert(Number.isFinite(a[v].lengthSq()),'bad '+a.id+' '+v)
  }
 }}
 next(48,true)
 for(const a of players){
  const h=rig.trace(a.head.clone().add(V(0,0,4)),V(0,0,-1),12)
  assert(h?.actor===a&&h.part==='head'&&h.crit,'expected head '+a.id+' got '+h?.part)
  a.aim=1;a.speed=3.74;a.vz=3.74
 }
 next(68,true)
 for(const a of players){
  rig.bang(a)
  rig.hit(a,'arm',a.chest,V(0,0,-1),80,false)
  a.armor=15;a.crouch=1;a.aim=0;a.speed=0;a.vz=0
 }
 next(60,true)
 for(const a of players){
  const r=rig.inspect(a)
  if(a.rank!=='boss'){
    const h=a.head.y-a.y
    heads.push(h)
    assert(h>.843&&h<.902,'crouch '+a.id+' '+h)
  }
  a.reload=.43;a.armor=0
 }
 next(18)
 for(const a of players){
  const r=rig.inspect(a)
  assert(r.rig.citizen.lod===0&&r.rig.citizen.rig.list.length===67,'skeleton or lod')
  if(a.rank!=='guard')assert(r.detached.every(Boolean),'armor')
  a.reload=0;a.crouch=0;a.lean=-1;a.aim=.86;a.pitch=-.24
 }
 next(58)
 for(const a of players){
   rig.hit(a,'head',a.head,V(.22,.13,-1).normalize(),53,true);a.alive=false
 }
 next(137)
 for(const a of players){
   const e=rig.inspect(a)
   for(const joint of e.rig.body.list)assert(joint.matrix.elements.every(Number.isFinite),'invalid '+joint.key)
   for(const n of e.fall.nodes)assert(n.p.y>.318+n.r,'through floor')
 }
 assert(!rig.trace(players[0].head.clone().add(V(0,0,3)),V(0,0,-1)),'dead body traced')
 for(let i=0;i<100;i++)rig.tick(.08,players,t+=.08)
 assert(rig.size===0,'corpses remain')
 }
 elapsed.sort((a,b)=>a-b)
 console.log('n',new Set(roster.map(a=>a.citizen)).size,'heads',Math.min(...heads),Math.max(...heads),'timing',elapsed[Math.floor(elapsed.length*.5)],elapsed[Math.floor(elapsed.length*.95)])
 rig.clear()
}
run().catch(e=>{console.error(e.stack);process.exitCode=1})
