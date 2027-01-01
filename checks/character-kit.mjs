// Standalone kit first. Actor generation and shoe construction need no game,
// DOM, worker, device, global cloth registration or filesystem asset loader.
import assert from 'node:assert/strict'
import {createResident,residentStats,createTrainerGeometry,createPilot,uniforms,characterCatalog} from '../assets/character/index.js'
import {ActivePilot,ClothSheet} from '@arcforge2/physics'
assert.equal(new Set(characterCatalog.map(e=>e.id)).size,characterCatalog.length)
const cfg={role:'courier',seed:3,style:'day',lod:0}
const actor=createResident(cfg),peer=createResident(cfg)
try{
 const skeleton=actor.rig.skeleton
 assert.notEqual(skeleton,peer.rig.skeleton)
 assert.equal(actor.mesh.geometry,peer.mesh.geometry)
 const a=actor.mesh.geometry
 const resting=peer.bones.hip.b.matrix.clone()
 for(const lod of [0,1,2,0]){
   actor.update(1/60,{mode:'walk',forward:1.44,lod})
   actor.root.updateMatrixWorld(true)
   assert.equal(actor.rig.skeleton,skeleton)
   assert.equal(actor.lod,lod)
   assert.ok(skeleton.bones.every(b=>b.matrixWorld.elements.every(Number.isFinite)))
   assert.ok(resting.equals(peer.bones.hip.b.matrix))
 }
 assert.equal(a,actor.mesh.geometry)
 assert.equal(residentStats().worker.alive,false)
}finally{actor.dispose();peer.dispose()}
assert.equal(residentStats().assets,0)
assert.equal(residentStats().residents,0)

const left=createTrainerGeometry(),right=createTrainerGeometry({side:'right'})
try{
 assert.equal(left.attributes.position.count,10713)
 assert.equal(left.index.count,57546)
 assert.equal(left.userData.soleMM.length,48)
 for(let i=0;i<left.attributes.position.count;i++){
   const a=left.attributes.position,b=right.attributes.position
   assert.equal(a.getX(i),-b.getX(i))
   assert.equal(a.getY(i),b.getY(i))
   assert.equal(a.getZ(i),b.getZ(i))
 }
 for(let i=0;i<left.index.count;i+=3)assert.equal(left.index.getX(i+1),right.index.getX(i+2))
}finally{left.dispose();right.dispose()}
console.log('Standalone kit passed. Shared meshes, independent skeletons, 3 LODs, left and right trainers, no live workers.')

// Exercise an alternate *compatible* 123-joint Q07 skin, prior to the city's
// portrait and hair edits. The caller owns these inputs, never the library.
const {AzureSkin:Skin,AZURE:body}=await import('../game/actors/qinglan/azure.js')
const {default:hand}=await import('../game/actors/qinglan/data/hand.json',{with:{type:'json'}})
const {sculptGloves}=await import('../game/actors/hero12/relay03/gloves.js')
const pilot=createPilot({Skin,body,hand,sculptGloves})
const panels=[]
try{
 assert.equal(pilot.physical instanceof ActivePilot,true)
 assert.equal(pilot.rig.skeleton.bones.length,123)
 assert.ok(pilot.rig.root.children.some(m=>m.material===pilot.rig.mats.face&&m.geometry.attributes.position.count===9998))
 for(const {id} of uniforms){
    pilot.setOutfit(id)
    for(let frame=0;frame<4;frame++)pilot.update(1/60,{mode:'run',forward:4.15})
    assert.equal(pilot.outfit,id)
    const list=pilot.wardrobe.pieces?.cloth?.panels??[]
    panels.push(list.length)
    for(const {sheet} of list){
        assert.ok(sheet instanceof ClothSheet)
        assert.ok(sheet.output.every(Number.isFinite))
        assert.ok(sheet.vel.some(v=>Math.abs(v)>1e-8))
    }
 }
 assert.deepEqual(panels,[0,1,7,4,5])
}finally{pilot.dispose()}
console.log('Second compatible Q07 skin passed. Five outfits, 17 moving XPBD panels, AF2 pilot physics.')
