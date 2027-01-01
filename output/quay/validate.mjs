import {strict as A} from 'node:assert'
import {writeFileSync} from 'node:fs'
import {Scene,Vector3,PerspectiveCamera} from 'three'
import {makeQuay} from '../../game/raid/quay/index.js'
import {FLOOR,X0,Z0,point} from '../../game/raid/quay/plan.js'
import {makeArena,makeNavigator} from '../../game/raid/core/arena.js'
import {findCover} from '../../game/raid/core/cover.js'
import {shoulder} from '../../game/tps/shoulder.js'
const scene=new Scene(),start=performance.now()
const quay=makeQuay({scene})
const report={time:performance.now()-start,meshes:0,instances:0,triangles:0,colliders:0,rayProxies:0,covers:0,gates:0,spawns:0,routes:0,shots:0,poses:0,exterior:0,destroyed:0}
quay.root.traverse(m=>{
 if(!m.isInstancedMesh)return
 report.meshes++;report.instances+=m.count
 report.triangles+=(m.geometry.index?.count??m.geometry.attributes.position.count)*m.count/3
 A.ok(m.instanceMatrix.array.every(Number.isFinite))
})
const world={cast(a,b,p=.14){return this.combatSpace.cast(a,b,{mask:2,pad:p})}}
const bounds={west:X0,east:X0+122,north:Z0-16,south:Z0+16,y:FLOOR}
const arena=makeArena(world,quay.solids,bounds),nav=makeNavigator(arena)
arena.enter()
const solids=quay.solids,refs=solids.slice()
A.equal(world.combatSpace,arena.space)
const shoot=(s,y,r,dx,dy,dz,len,pad=.002)=>{
 const o={x:s+X0,y:y+FLOOR,z:r+Z0}
 report.shots++
 const v=new Vector3(dx,dy,dz).normalize()
 const h=arena.space.ray(o,v,len,{pad,mask:7,floor:false})
 return h?.body?.ref?.id??null
}
for(const o of solids){
 if(o.rayOnly){report.rayProxies++;continue}
 report.colliders++
 A.ok(!arena.clear(o.x,o.z,.34))
 if(o.cover){
   report.covers++
   A.equal(shoot(o.s-o.w*.5-.04,Math.min(.871,o.h*.8),o.r,1,0,0,.16),o.id)
   A.equal(shoot(o.s+o.w*.5+.04,Math.min(.871,o.h*.8),o.r,-1,0,0,.16),o.id)
   A.equal(shoot(o.s,Math.min(.871,o.h*.8),o.r-.04-o.d*.5,0,0,1,.16),o.id)
   A.equal(shoot(o.s,Math.min(.871,o.h*.8),o.r+.04+o.d*.5,0,0,-1,.16),o.id)
   if(o.h<1.4)A.equal(shoot(o.s-o.w*.5-.04,1.28,o.r,1,0,0,.15),null)
 }
}
for(const [i,pts] of quay.spawns.entries()){
 const p=quay.markers.checkpoints[i]
 A.ok(arena.clear(p.x,p.z,.412))
 const c=findCover(arena,p,{yaw:Math.PI/2})
 A.ok(c?.low,'Missing first cover in zone '+i)
 for(const q of pts){
   A.ok(arena.clear(q.x,q.z,.414))
   report.spawns++
   const path=nav.route(q,p)
   A.ok(path.length,'No path from '+i+' / '+q.s)
   let a=q
   for(const b of path){
     A.ok(arena.freePath(a.x,a.z,b.x,b.z,.308),'Illegal segment in '+i+' / '+q.s+' / '+JSON.stringify([a,b]))
     a=b
   }
   report.routes++
 }
}
for(const [i,g] of quay.markers.gates.entries()){
 const box=solids.find(b=>b.id==='quay.g'+i)
 A.ok(box.active)
 A.equal(shoot(g.s-1,.992,g.r,1,0,0,2),box.id)
 A.equal(shoot(g.s-1,5.915,g.r,1,0,0,2),'quay.shell.shed')
 A.ok(!arena.clear(g.x,g.z,.34))
 A.equal(nav.route(quay.markers.checkpoints[i],quay.markers.checkpoints[i+1]).length,0)
 quay.gate(i,true)
 for(let k=0;k<68;k++){
   quay.tick(1/60,k/60);arena.sync()
   A.equal(box.active,box.lift<1.926)
   for(const height of [.76,1.56,2.23,2.89,3.83]){
     const hit=shoot(g.s-1,height,g.r,1,0,0,2)
     A.equal(hit===box.id,height>=box.lift-.002,'Shutter leakage '+JSON.stringify({i,height,lift:box.lift,hit}))
   }
   A.equal(arena.clear(g.x,g.z,.34),!box.active)
 }
 A.ok(arena.clear(g.x,g.z,.34))
 A.ok(nav.route(quay.markers.checkpoints[i],quay.markers.checkpoints[i+1]).length)
 report.gates++
}
for(const o of solids.filter(o=>o.kind==='barrel')){
 A.equal(shoot(o.s+.33,.7,o.r+.316,-1,0,0,.08),null)
 A.equal(shoot(o.s,.66,o.r-.393,0,0,1,.22),o.id)
 A.equal(shoot(o.s,1.178,o.r,0,-1,0,.3),o.id)
}
A.equal(shoot(50,1.75,-6.72,0,1,0,12),'quay.shell.shed')
A.equal(shoot(105.08,2.73,-1.1,0,1,0,11),'quay.shell.crane')
A.equal(shoot(100.94,5.78,7.56,0,0,1,5),'quay.shell.crane')
A.equal(shoot(121,1.45,-3.16,1,0,0,7),'quay.shell.bridge')
A.equal(shoot(121,4.61,-5.93,1,0,0,7),'quay.shell.bridge')
A.equal(shoot(38,1.11,-3.5,1,0,0,3),null)
const candidates=[...quay.markers.checkpoints,...quay.spawns.flat(),quay.markers.terminal,quay.markers.exit,quay.markers.boss]
for(const o of solids.filter(o=>o.cover)){
 for(const side of [-1,1]){
   const p=point(o.s+side*(o.w*.5+.454),o.r)
   if(arena.clear(p.x,p.z,.334))candidates.push(p)
 }
}
for(const s of [1,37.9,39.22,41.5,56.7,68.1,79.62,81.21,95.6,100.81,105.1,116.7,121.2]){
 for(const r of [-15,-13.5,-3.54,0,4,11.5,15]){
   const p=point(s,r)
   if(arena.clear(p.x,p.z,.337))candidates.push(p)
 }
}
report.outside={shed:0,quay:0,bow:0,start:0,maxOverhang:0}
for(const p of candidates){
 const a={...p,vx:0,vz:0,speed:0,grounded:true,phase:0}
 const hero={root:{position:new Vector3(a.x,a.y,a.z)},driver:{}}
 const cam=new PerspectiveCamera(61,16/9,.04,1100)
 cam.userData={blur:0,run:0}
 const camera={view:{yaw:p.yaw,pitch:.05}}
 const s={active:true,draw:1,aim:0,scope:false,sprint:0,shoulder:1,weapon:{id:'02',zoom:46}}
 const lens=shoulder({a,hero,cam,camera,world},s)
 for(const pitch of [-.623,.013,.654]){
   for(let j=0;j<12;j++){
     camera.view.yaw=j*Math.PI/6
     camera.view.pitch=pitch
     s.shoulder=j%2?1:-1
     lens.reset();lens.tick(.5);lens.render()
     const v=cam.position
     A.ok(v.y>=FLOOR+.171)
     A.ok(v.distanceTo(lens.eye)<.000001)
     const obstruct=arena.space.ray(v,new Vector3(0,1,0),.005,{pad:.013,mask:2,floor:false})
     A.ok(!obstruct,'Camera entered '+obstruct?.body?.id+' at '+JSON.stringify({p,v,j,pitch}))
     if(Math.abs(v.z-Z0)>16||v.x-X0>122||v.x-X0<0){
       report.exterior++
       report.outside[v.x-X0<0?'start':v.x-X0>122?'bow':v.x-X0>38&&v.x-X0<80?'shed':'quay']++
       report.outside.maxOverhang=Math.max(report.outside.maxOverhang,Math.abs(v.z-Z0)-16,v.x-X0-122,X0-v.x)
     }
     report.poses++
   }
 }
}
A.equal(report.outside.shed,0)
const props=solids.filter(b=>b.kind==='barrel'||b.kind==='crate')
const scars=quay.root.children.filter(m=>m.name.startsWith('quay/burnt/'))
A.ok(scars.length>0&&scars.every(m=>!m.visible&&m.count===0))
const firstDrum=props.find(p=>p.kind==='barrel')
const adjacent=solids.filter(p=>!p.rayOnly&&p!==firstDrum&&Math.abs(p.s-firstDrum.s)<6&&Math.abs(p.r-firstDrum.r)<6)
quay.destroy(firstDrum,new Vector3(.22,.02,.974))
const shell=quay.root.getObjectByName('quay/casing')
report.debrisTests=0
for(let j=0;j<113;j++){
 quay.tick(1/60,j/60)
 for(let i=0;i<shell.count;i++){
   const index=16*i,a=shell.instanceMatrix.array
   const x=a[index+12],y=a[index+13],z=a[index+14]
   for(const p of adjacent)if(p.active){
      report.debrisTests++
      A.ok(y>p.h-.008||Math.abs(x-p.s)>=.5*p.w-.015||Math.abs(z-p.r)>=.5*p.d-.015,'Fragment inside '+p.id)
   }
 }
}
quay.reset();arena.sync()
const splinters=quay.root.getObjectByName('quay/splinters'),casing=quay.root.getObjectByName('quay/casing')
for(const o of props){
 A.ok(quay.destroy(o,new Vector3(1,.01,.01)))
 A.ok(!quay.destroy(o))
 A.ok(!o.active)
 arena.sync()
 A.ok(arena.clear(o.x,o.z,.293))
 A.equal(shoot(o.s-.07,.78,o.r,1,0,0,.14),null)
 report.destroyed++
}
A.ok(splinters.visible&&casing.visible)
A.ok(splinters.count<=142&&casing.count<=116)
for(let i=0;i<244;i++)quay.tick(1/60,i/60)
A.ok(!splinters.visible&&!casing.visible)
A.ok(scars.every(m=>m.visible&&m.count>0))
A.ok(splinters.instanceMatrix.array.every(Number.isFinite)&&casing.instanceMatrix.array.every(Number.isFinite))
quay.reset();arena.sync()
A.ok(scars.every(m=>!m.visible&&m.count===0))
for(const [i,b] of refs.entries()){
 A.equal(b,solids[i])
 A.ok(b.active)
}
for(const g of solids.filter(o=>o.kind==='gate'))A.equal(g.lift,0)
A.ok(props.every(o=>o.active&&!arena.clear(o.x,o.z,.32)))
arena.leave();quay.dispose()
A.ok(!world.combatSpace&&!quay.root.parent)
console.log(report)
writeFileSync('output/quay/validation.json',JSON.stringify(report,null,2))

