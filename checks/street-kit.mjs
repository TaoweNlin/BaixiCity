import assert from 'node:assert/strict'
import {openStreet,storefrontOptions} from '../tools/street-author.mjs'
import {streetCatalog,createStreetAsset,createStreetGroup,storefrontPlan,uses,displays} from '../assets/street/index.js'

const inspect=({root,anchors,colliders})=>{
 assert(root.children.length>0)
 for(const m of root.children){
  assert(m.isInstancedMesh&&m.count>0)
  assert(m.instanceMatrix.array.every(Number.isFinite))
  assert(m.geometry.attributes.position.array.every(Number.isFinite))
 }
 for(const q of [...anchors,...colliders])assert([q.x,q.y,q.z,q.yaw].every(Number.isFinite))
}
for(const {id} of streetCatalog)inspect(createStreetAsset(id))
for(const trade of uses)inspect(createStreetAsset('storefront',{trade,width:11,name:'Sea',seed:2}))
for(const show of displays)inspect(createStreetAsset('window',{show,seed:5}))
assert.throws(()=>storefrontPlan({width:0}))
assert.throws(()=>storefrontPlan({style:{bay:0}}))
const group=createStreetGroup([{id:'bench',x:7,z:8,yaw:Math.PI/2},{id:'lamp',x:3},{id:'hydrant',z:4}])
inspect(group)
assert.equal(group.colliders.length,3)
assert.equal(group.anchors.find(a=>a.action==='sit').z,8)
assert.equal(group.anchors.find(a=>a.fixture==='street').x,3)

const project=openStreet(),{world,registry,sites}=project
const cold=await project.compile(),warm=await project.compile()
assert.equal(warm.rebuilt.length,0)
assert.equal(warm.skipped.length,cold.rebuilt.length)
assert.equal(cold.navigation.routeChecks.length,1)
assert(cold.navigation.stats.allWalkInsReachable)
const portals=cold.collision.shells.flatMap(s=>s.openings||[])
assert.deepEqual(portals.map(p=>[p.x,p.z,p.width]),[[445,-43,2.431],[454.527,-49,2.431]])
for(const [i,record]of world.buildings.entries()){
 const opts=storefrontOptions(registry,record.prefabRef),plan=storefrontPlan(opts)
 assert.deepEqual(plan.main.bays.map(b=>[b.show,b.series]),sites[i].main.bays.map(b=>[b.show,b.series]))
 assert(Math.abs(plan.main.center-sites[i].main.center)<.001)
}
const rendered=[0,1,2].map(lod=>createStreetAsset('storefront',{...storefrontOptions(registry,'shop.dy050'),lod}))
for(const group of rendered)inspect(group)
assert.deepEqual(rendered[0].colliders,rendered[2].colliders)
assert.deepEqual(rendered[0].anchors,rendered[2].anchors)
assert.equal(rendered[0].anchors.find(a=>a.name==='entrance').width.toFixed(3),'2.431')
assert.throws(()=>registry.patch([{op:'replace',path:'/prefabs/shop.dy050/name',value:'Oops'}]),e=>e.code==='LOCK_CONFLICT')
registry.variant({id:'shop.bakery.b',base:'shop.dy039',params:{awning:'sail'},palette:{accent:'#ce508c'}})
const variant=storefrontOptions(registry,'shop.bakery.b')
assert.equal(variant.palette[1],0xce508c)
assert.equal(variant.trade,'bakery')
inspect(createStreetAsset('storefront',variant))
const next=structuredClone(world)
next.buildings.find(b=>b.id==='DY050').name='Oops'
next.buildings.find(b=>b.id==='DY039').name='New'
const merged=project.regenerate(next)
assert.equal(merged.buildings.find(b=>b.id==='DY050').name,'晴海书房')
assert.equal(merged.buildings.find(b=>b.id==='DY039').name,'New')
const greener=structuredClone(world)
greener.ecology[0].scale+=.05
const partial=await project.compile(greener)
assert.deepEqual(partial.rebuilt,['ecology','sectors','bakeManifest'])
assert.equal(cold.navigation.sha256,partial.navigation.sha256)
assert.equal(cold.collision.sha256,partial.collision.sha256)
console.log('Street assets',JSON.stringify({factories:streetCatalog.length,trades:uses.length,windowStyles:displays.length,
 shops:sites.length,trees:world.ecology.length,portals:portals.length,routeMetres:cold.navigation.routeChecks[0].length,
 incremental:partial.rebuilt}))
