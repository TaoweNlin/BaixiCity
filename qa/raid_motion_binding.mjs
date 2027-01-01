// One owner of the animation palette. Switching actor A into physical
// movement must not edit actor B's garment, pose, or subsequent TPS output.
import {test} from 'node:test'
import assert from 'node:assert/strict'
import {createCityHero} from '../game/actors/city-hero.js'
import {Vector3} from 'three'
function outer(actor){
 let mesh
 actor.root.traverseVisible(o=>{if(o.name==='relay.Q07.paint'&&!o.geometry.morphAttributes.position)mesh=o})
 return mesh.geometry
}
test('a local physical actor owns a private cloth stream and detaches cleanly',()=>{
 const a=createCityHero(),b=createCityHero()
 const g=outer(a),other=outer(b),before=other.attributes.position.array.slice(),base=b.pose
 const prev=b.rig.skeleton.bones.map(o=>o.matrixWorld.clone())
 const state={bodyIntent:{kneel:'R'}}
 a.update(1/60,state)
 const entry=a.articulate(),dynamic=outer(a)
 assert.notEqual(g,dynamic)
 assert.equal(dynamic.index,g.index)
 assert.equal(dynamic.attributes.skinIndex,g.attributes.skinIndex)
 assert.notEqual(dynamic.attributes.position,g.attributes.position)
 for(let i=0;i<205;i++)a.update(1/60,state)
 assert.equal(a.pose,entry.pose)
 assert.equal(a.pose.articulated,true)
 assert.equal(b.pose,base)
 assert.equal(entry.intent.kneel,'R')
 assert.ok(entry.body.sim.contacts.some(c=>c.id==='R knee'&&c.lambda>.025))
 assert.ok(dynamic.attributes.position.array.some((v,i)=>Math.abs(v-g.attributes.position.array[i])>.0008))
 assert.deepEqual(other.attributes.position.array,before)
 assert.ok(b.rig.skeleton.bones.every((o,i)=>o.matrixWorld.equals(prev[i])))
 const grasp={R:{position:new Vector3(-.209,1.27,.443)},L:{position:new Vector3(.203,1.31,.425)}}
 for(let i=0;i<230;i++)a.update(1/60,{bodyIntent:{hands:grasp}})
 for(const side of ['R','L']){
   const k=entry.body.rig,loc=k.point(k.byName['hand'+side],new Vector3(0,-.069,.011))
   assert.ok(loc.distanceTo(grasp[side].position)<.028)
 }
 a.update(1/60,{})
 assert.ok(!a.pose.articulated)
 assert.equal(outer(a),g)
 assert.deepEqual(other.attributes.position.array,before)
 a.dispose();b.dispose()
})