// Fixture from the verified 17.1 AF2 bridge on Node v24, before asset extraction.
// Compare support, all joints, and cloth trajectories in addition to the geometry.
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import '../game/bind-af2.js'
import {createPerson} from '../game/actors/index.js'
const hash=()=>createHash('sha256')
const finish=h=>h.digest('hex')
const numbers=(h,x)=>{for(const n of x)assert.ok(Number.isFinite(n));h.update(Buffer.from(Int32Array.from(x,n=>Math.round(n*1e6)).buffer))}
function geometry(model){
 const h=hash(),used=new Set()
 model.root.traverse(node=>{
   const geom=node.geometry
   if(!geom||used.has(geom))return
   used.add(geom)
   for(const attr of [geom.index,...Object.keys(geom.attributes).sort().map(k=>geom.attributes[k])]){
      if(!attr)continue
      h.update(Buffer.from(attr.array.buffer,attr.array.byteOffset,attr.array.byteLength))
   }
 })
 assert.ok(used.size)
 return finish(h)
}
// Retain the original 123-joint digest. The 18 appended garment guides
// form a separate palette; include each in its own numerical checks.
const guides=['RightDeltoid','LeftDeltoid','RightHipFold','LeftHipFold','Lumbar','Thoracic']
   .flatMap(key=>[1,2,3].map(n=>key+n))
const guideGround=hash(),guideAir=hash()
function pose(h,model){
 model.root.updateMatrixWorld(true)
 const all=model.rig.skeleton.bones
 const n=model.rig.bridges?123:all.length
 for(let j=0;j<all.length;j++)numbers(j<n?h:guideGround,all[j].matrixWorld.elements)
}
const snapshots={}
let contacts=0,total=0
const hero=createPerson()
try{
 const body=hash(),feet=hash(),sheets=hash()
 const tick=(mode,side,forward,turn=0,hit=false)=>{
   total++
   const dt=1/60
   const physics={enabled:true,yaw:hero.driver.yaw,vx:side,vy:0,vz:forward,x:0,y:0,z:0,turn,ground:true}
   if(hit)physics.strike={x:.5,z:-.4,speed:4.5}
   hero.update(dt,{mode,side,forward,turn,physics,floorAt:(x,z)=>.04*x-.032*z})
   pose(body,hero)
   for(const side of ['right','left']){
      const leg=hero.pose[side]
      numbers(feet,[...leg.ankle.toArray(),...leg.knee.toArray(),...leg.q.toArray()])
   }
   for(const foot of hero.terrain.feet){
      if(foot.contact)contacts++
      numbers(feet,[foot.clear,+foot.contact,...foot.point.toArray()])
   }
   for(const panel of hero.wardrobe.pieces?.cloth?.panels??[]){
     assert.ok(panel.sheet.links&&panel.sheet.iterations)
     numbers(sheets,panel.sheet.output)
   }
 }
 for(const [mode,count,x,z,turn] of [['idle',12,0,0],['walk',43,0,1.5],['run',28,0,4.15],['sprint',24,0,6.56,.72],['walk',28,2.02,0],['walk',28,-2.02,0],['idle',23,0,0],['wave',12,0,0]]){
    for(let j=0;j<count;j++)tick(mode,x,z,turn,mode==='run'&&j===12)
 }
 assert.ok(contacts>20)
 assert.equal(hero.rig.skeleton.bones.length,123+guides.length)
 assert.deepEqual(hero.rig.skeleton.bones.slice(123).map(b=>b.name),guides)
 assert.equal(hero.physical.bodies.length,17)
 for(const id of ['relay','tide','lune','relay']){
    hero.setOutfit(id)
    assert.equal(hero.outfit,id)
    for(let j=0;j<7;j++)tick('run',0,4.15)
    snapshots[id]=geometry(hero)
 }
 Object.assign(snapshots,{contacts,body:finish(body),feet:finish(feet),cloth:finish(sheets)})
}finally{hero.dispose()}
for(const [role,seed] of [['commuter',1],['clerk',6],['courier',3],['passenger',5]]){
 const model=createPerson({role,seed,lod:0}),poses=hash(),shapes=[]
 try{
   for(const lod of [0,1,2]){
     for(let f=0;f<6;f++){
       model.update(1/60,{lod,mode:'walk',forward:1.44})
       pose(poses,model)
     }
     assert.equal(model.lod,lod)
     shapes.push(geometry(model))
   }
 }finally{model.dispose()}
 snapshots[role]={poses:finish(poses),shapes}
}
// SHA-256 of raw generated attributes and positions at micrometre precision.
// These identify changes in content. Never use the reference as geometry.
const expected={
 // New packed weights only. Compare to the reference asset table with
 // qa/field_compare_models.mjs. All other reference hashes stay locked.
 "relay": "8dd46e050ed06adbc682cce80ed09342e8dd09d6e9ead75c4935a13bae13d020",
 "tide": "415a2ca34054b7a7fc10819747114260480ec59615e1cf1dc0b18330434e7a07",
 "lune": "f5723370df4a2c7f219f8cc4f53db5f77756e5bc89b32d96bb7ae7307340994e",
 "contacts": 178,
 "body": "2b7f80b92090b00820b8c6dc96e654c663767290e372642f60497937b731245c",
 "feet": "526fbeb71d79e80e197c1a73716ee5710935042a2e58197640c281c62a06f98a",
 "cloth": "d280efa9ff423c7b3df4ac427f4645d4cf13376e0feef76bbf2837664162040b",
 "commuter": {
  "poses": "c09f8eceb4fef685e666ea145f06d566438e16d93b18fd6c446ad92d679c089a",
  "shapes": [
   "738ecfd806339bd080a4e9919a26839f639fd1078f957eda0756a81bf3d9bcdd",
   "ba77018adca1455eb1d3251bf00e7ce518dd39560b0fb68978117ea3c90e51a3",
   "fc8c10e1e15697285ccdb12569f3ab222981f3aae0fac007f687b8a922ae5c80"
  ]
 },
 "clerk": {
  "poses": "1d0ec631e499370eb00dfba50f89a0f1a0d7e7e1ac48ad9a3791a0207012ac0b",
  "shapes": [
   "d481a339a1e28a815f3778e7ee2d5d487be45a22b808426de87d55cca2c6176a",
   "c1bfe7e111c831d2c88480010a561993bd6a5437decd2158527f9ab67c49d98b",
   "39ad1698da92945839ea7526f19c04b14e851fe258dc9d59b11b083008fd8ce8"
  ]
 },
 "courier": {
  "poses": "869f251183a4aad1e34ac89992d51de47e178d1e9d15aa83416c87e72d20f449",
  "shapes": [
   "94b3fb423382f132827457a3e77fe5ca06db50e5b7992413ac678b606783ed30",
   "63b7e542d6330ff71d0b942b35a0eca5503761ff2ee01a1fea602389e5da826b",
   "40d9a2a9bfd2d4c00582cedcfd35a87c850e65e82c3a1ecf84f2c0aa398a635e"
  ]
 },
 "passenger": {
  "poses": "7333e682b00992f26c57fb3ffc22ec4971ace58e4ab23ac4dcd1ae83ccb4d78f",
  "shapes": [
   "836a306b3848e80158d7e7851ec73bec9ece324159783909df30d9b3af823715",
   "a5025c9efe6db724890de2684a34b4d430da4e47fb5a901fa7cae82a315407b4",
   "0c382df8cadddd58611b7a2842a587d48c9708efb6198108b13f12d4b3b6adcb"
  ]
 }
}
assert.deepEqual(snapshots,expected)
// Flight handoff, cable tension, touchdown and a short wall contact.
{
const a=createPerson()
let contacts=0
const hash=createHash('sha256')
for(let n=0;n<116;n++){
 const mode=n<21?'jet':n<41?'glide':n<73?'swing':'jet', x=Math.sin(n*.1), z=Math.cos(n*.1)
 const air=n<96?{mode,drive:.85,bank:.2*x,steer:.5*z,climb:n<26?.25:-.14,attached:mode==='swing'&&n<68,lineX:.15,lineY:.866,lineZ:.476,hand:1,jerk:n===41?.9:0,altitude:30,boost:.6,force:.75}:null
 const physics={air,ground:!air,x:0,y:0,z:0,enabled:true,vx:air?3*x:0,vy:air?-.75:0,vz:air?22:0,yaw:.15,turn:.12,altitude:air?30:0,impact:n===96?3:0,near:n<96?[]:[{x:.35,z:.03,y:0,h:1.9,d:.6,w:.14,s:0,c:1,mask:1}]}
 {
    const h=a
    h.update(1/60,{mode:air?'jump':'idle',air,physics,turn:.12,vy:physics.vy})
    h.root.updateMatrixWorld(true)
 }
 for(let i=0;i<a.rig.skeleton.bones.length;i++){
    const x=a.rig.skeleton.bones[i].matrixWorld.elements
    numbers(i<123?hash:guideAir,x)
 }
 contacts+=a.physical.contacts
}
assert.equal(contacts,19)
assert.equal(hash.digest('hex'),'0d6d7280c4e5dd3f156b9e7f9eae604d8017861b14d5266abb5ca29c985a665b')
a.dispose()
}
assert.equal(finish(guideGround),'6eb8a9a9363343d32bbcf45632adcc3e723c79d4ad9adf0e2455b585699a4fc1')
assert.equal(finish(guideAir),'50288ad1398514ba18ddedd0517834bd454962253ec209ea237ca0f094d40e08')
console.log('Character parity: '+total+' grounded ticks and 116 flight/landing ticks, '+contacts+' sole contacts, 123 base bones, 18 garment guides, 17 physics nodes, tide/lune cloth and 12 NPC LOD meshes unchanged.')
