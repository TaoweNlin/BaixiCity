// Exercise insertions, removals, slot recycling and changed relief pages
// without a GPU. Comparing the flattened draw order matters for depth ties.
import assert from 'node:assert/strict'
import {SceneStreams} from '@arcforge2/streaming/geometry'
import {sidewalkBins} from '../game/client/sidewalk.js'
const stream=Object.assign(Object.create(SceneStreams.prototype),{
  serial:0, bundleEpoch:0, bundles:new Map(), batched:true, useIndirect:true,
  recorded:0,reused:0,keptPackets:0,changedPackets:0,indirectDraws:0,
  d:{createRenderBundleEncoder(){
    const calls=[]
    return {finish:()=>calls,drawIndexedIndirect(buf,offset){calls.push([offset,this.v])},
       setPipeline(){},setBindGroup(){},setIndexBuffer(){},
       setVertexBuffer(k,v){if(!k)this.v=v}}
  }},commands:{buffer:{}},viewBinds:[{},{},{}],materials:{shell:{}}
})
const mat={surface:{},shadow:{},bind:{},mirror:()=>({})}
const source=id=>({vb:{id,size:256},ib:{},format:'uint16'})
const item=i=>({index:i,geo:source(i),mat})
let rows=Array.from({length:1536},(_,i)=>item(i))
function run(which='opaque',layer=0){
  const start=stream.changedPackets
  stream.opaque=stream.shadowGroups=stream.tideGroups=stream.envelopes=rows
  stream.serial++
  stream.draw({executeBundles(bundles){
     const all=bundles.flat()
     assert.equal(all.length,rows.length)
     for(let i=0;i<all.length;i++){
       const [offset,v]=all[i],g=rows[i]
       const channel=which==='shadow'?1+layer:which==='tide'?4:0
       assert.equal(offset,(g.index*5+channel)*20)
       assert.equal(v,(g.geo.compiled||g.geo).vb)
     }
  }},which,layer)
  return stream.changedPackets-start
}
for(const name of ['opaque','tide','shadow','shell']){
 const layer=name==='shadow'?2:0
 stream.bundles.clear()
 assert.equal(run(name,layer),rows.length)
 assert.equal(run(name,layer),0)
 rows=rows.slice()
 rows.splice(32,0,item(1600))
 const edited=run(name,layer)
 assert(edited>0&&edited<120,'single insertion dirtied too much of the street')
 rows=rows.slice()
 rows.splice(32,1)
 rows[288]=item(288)
 assert(run(name,layer)<160)
 rows[631].geo.compiled=source(1742)
 stream.bundleEpoch++
 assert(run(name,layer)<100)
 delete rows[631].geo.compiled
 stream.bundleEpoch++
 assert(run(name,layer)<100)
}
const bins=sidewalkBins()
const all=Array.from({length:245},(_,i)=>({x:Math.sin(i*4.7)*(i%96),z:Math.cos(i*7.2)*(i%57)}))
for(let i=0;i<9;i++){
 bins.reset(all,{x:i-7,z:i-3})
 for(let k=0;k<all.length;k++){
    const n=all[k]
    const close=q=>Math.abs(q.x-n.x)<=3.54&&Math.abs(q.z-n.z)<=3.54
    assert.deepEqual(bins.at(n.x,n.z).filter(close),all.filter(close))
    const x=n.x,z=n.z
    n.x+=.69*Math.cos(k);n.z+=.98*Math.sin(k)
    bins.moved(n,x,z)
 }
}
bins.moved({x:4,z:0},0,0)
assert.equal(bins.at(0,0),all)
console.log('Stable draw order, page replacement, indirect slot reuse and sidewalk neighbour order passed')
