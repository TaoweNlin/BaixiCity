import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import {createDrawVisitor} from '../src/draw-visitor.js'
import {visitFrame,fixedInstances} from '../src/traversal.js'

test('draw visitation preserves live world matrices, lights, reparenting, disabled updates and camera layers',()=>{
 const scene=new T.Scene(),camera=new T.PerspectiveCamera(),loom=createDrawVisitor()
 const block=new T.Group(),empty=new T.Group(),lamp=new T.Object3D()
 scene.add(block,empty,lamp)
 lamp.userData.headlights={enabled:true}
 const manual=new T.Mesh(),normal=new T.Mesh(),special=new T.Mesh()
 block.add(normal,manual,special)
 manual.matrixAutoUpdate=false
 manual.matrix.makeRotationY(-.17)
 const wrapped=special.updateWorldMatrix
 let calls=0
 special.updateWorldMatrix=function(...args){calls++;return wrapped.apply(this,args)}
 const cloud=new T.Group()
 cloud.add(new T.InstancedMesh(new T.BoxGeometry(),new T.MeshBasicMaterial(),3))
 fixedInstances(cloud);scene.add(cloud)
 const capture=fn=>{
    const objects=[]
    fn(scene,camera,o=>{
      if(o.isMesh||o.userData.headlights)objects.push([o.id,...o.matrixWorld.elements])
    },false,(list,o)=>objects.push([o.id,...list.map(x=>x.id)]))
    return objects
 }
 for(let i=0;i<30;i++){
    normal.position.set(i===3?0:i*.75,i===3?0:i*.2,0)
    normal.scale.setScalar(i%2?1:2)
    block.rotation.y=i%4===0?i*.311:0
    lamp.visible=!!(i%3)
    special.matrixWorldAutoUpdate=i%4!==0
    if(i===7)empty.add(normal)
    if(i===13)block.add(normal)
    if(i===16)scene.position.x=200
    if(i===21){manual.matrixWorldAutoUpdate=false;manual.matrixWorld.makeTranslation(-7,4,2)}
    const current=capture(loom)
    assert.deepEqual(current,capture(visitFrame))
 }
 assert.equal(calls,60)
})
test('mutating and detached rigs retain lazy binding and visible-only traversal',()=>{
 const scene=new T.Scene(),root=new T.Group(),hip=new T.Bone(),palette=[]
 const m=new T.SkinnedMesh()
 const state={prepare(h,l){palette.push([h.id,l])},bind(){return true}}
 hip.draw=[hip]
 hip.pose=state
 m.skeleton={pose:state}
 root.add(hip,m);scene.add(root)
 const run=createDrawVisitor({joints:'draw',pose:'pose'}),seen=[]
 run(scene,null,o=>seen.push(o.id),true)
 root.visible=false
 run(scene,null,o=>seen.push(o.id))
 assert.deepEqual(seen,[m.id]);assert.deepEqual(palette,[[hip.id,true]])
})
