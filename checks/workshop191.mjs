// Exercise every asset constructor and state transition without a GPU. The
// real Canvas, WGSL, filtering and projection checks stay in the browser.
import * as T from 'three'
import assert from 'node:assert/strict'
const saved=[globalThis.document,globalThis.Path2D]
const noop=()=>{},gradient=()=>({addColorStop:noop})
const context=new Proxy({
  createImageData:(w,h)=>({data:new Uint8ClampedArray(w*h*4)}),
  createLinearGradient:gradient,createRadialGradient:gradient,measureText:s=>({width:s.length*8})
},{get:(o,k)=>o[k]??noop})
globalThis.document={createElement(){return {getContext:()=>context}}}
globalThis.Path2D=class {}
function inspect(tree){
 tree.updateMatrixWorld(true)
 let batches=0,triangles=0
 const seen=new Set()
 tree.traverse(m=>{
    if(!m.isMesh)return
    assert.ok(m.matrixWorld.elements.every(Number.isFinite),m.name)
    batches++
    const g=m.geometry,p=g.getAttribute('position')
    const count=g.index?.count??p.count
    triangles+=count/3
    if(seen.has(g))return
    seen.add(g)
    assert.ok(count>0&&count%3===0,m.name)
    for(const [name,b]of Object.entries(g.attributes)){
      assert.equal(p.count,b.count,m.name+' '+name)
      assert.ok(b.array.every(Number.isFinite),m.name+' '+name)
    }
    assert.ok(!g.index||g.index.array.every(i=>i<p.count),m.name)
 })
 assert.ok(batches>0)
 return {batches,triangles}
}
try{
 const {buildDepot}=await import('../game/contracts/depot/kit.js')
 const {stations,entry,beamAt}=await import('../game/contracts/depot/layout.js')
 const {makeBeacons}=await import('../game/contracts/beacons.js')
 const {locations,gates}=await import('../game/contracts/catalog.js')
 const depot=buildDepot(),world=depot.world
 const scans=world.renderRoot.getObjectByName('Apron / paired scanners')
 assert.ok(scans&&world.renderRoot.getObjectByName('Harbour / opposite wharf'))
 const depotStats=inspect(world.renderRoot)
 for(let i=0;i<=3;i++){
   const phase=.351+i,laser=beamAt(phase)
   depot.update(phase,laser,i===3?1:0,stations,i,.543,i===1,-.31)
   assert.equal(scans.visible,i<3)
   assert.equal(scans.position.z,laser)
   assert.ok(world.anchors.every(src=>Number.isFinite(src.power)))
 }
 const wall=world.contacts.find(v=>v.id==='dock-back')
 assert.ok(wall&&entry.z-(wall.z+wall.d*.5)>3.91,'clear entry boom')
 const boxes=world.contacts.filter(v=>v.id==='dispatch.pallet')
 assert.ok(boxes.some(q=>q.h>1.85&&q.x<0&&q.z<-8),'B sightline')
 assert.ok(boxes.some(q=>q.h>2.3),'upper tier bounds')
 const look={scene:new T.Scene(),cam:new T.PerspectiveCamera()},city={noReflection:[]}
 const fx=makeBeacons(look,city)
 const pilot={root:new T.Group(),pose:{contacts:[{centre:new T.Vector3(.22,1.1,.14)}]}}
 const draw=(id,stage,target,progress=0,photo=false,clock=31.7)=>{
    const site=locations[target]
    pilot.root.position.set(site.x,site.y,site.z)
    fx.draw({id,stage,target,gate:site.index==null?null:site,progress,photo,clock,pilot,visible:true})
    fx.root.updateMatrixWorld(true)
    const active=[]
    fx.colliders(site,active)
    return active.map(col=>col.id)
 }
 draw('parcel','collect','desk',.7)
 assert.ok(draw('parcel','outbound','dispatch',.5).includes('dispatch.suitcase'))
 assert.ok(draw('relay','arrival','freight').includes('depot.apron'))
 for(const t of ['pages','clock','wheel']){
    assert.ok(draw('frames','shoot',t).includes('frames.tripod'))
    assert.ok(!draw('frames','shoot',t,0,true).includes('frames.tripod'))
 }
 for(const gate of gates){
    draw('current',gate.id,gate.id)
    fx.pop(gate,31.6,{centered:true,x:gate.x,y:gate.y,z:gate.z},28)
    draw('current',gate.id,gate.id)
 }
 const cityStats=inspect(fx.root)
 fx.dispose()
 assert.ok(!city.noReflection.length&&!look.scene.children.length)
 console.log('Workshop constructors, contiguous geometry, three readers, entry and B sightlines, props and flight states passed',JSON.stringify({depotStats,cityStats}))
}finally{
 for(const [k,key]of ['document','Path2D'].entries()){
   if(saved[k]===undefined)delete globalThis[key];else globalThis[key]=saved[k]
 }
}
