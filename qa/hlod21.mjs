// node --no-maglev qa/hlod21.mjs [--baseline=../19.5]
// CPU-only metro equivalence check, deliberately independent of browser
// pixels and frame-rate tests. The signwriting canvas is a stub. Real mesh
// generation, windows, finish charts, material keys and HLOD runs are used.
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {resolve} from 'node:path'
import {pathToFileURL, fileURLToPath} from 'node:url'
import * as T from 'three'

const root=fileURLToPath(new URL('../',import.meta.url))
const baseline=process.argv.find(s=>s.startsWith('--baseline='))?.slice(11)
// Use the released city routing instead of the pre-estuary authoring layout.
globalThis.location=new URL('./local.html',import.meta.url)
const drawing=new Proxy({}, {get(_,k){
 if(k==='measureText')return ()=>({width:25})
 if(k==='createLinearGradient'||k==='createRadialGradient')return ()=>({addColorStop(){}})
 return ()=>{}
}})
globalThis.document={createElement:()=>({getContext:()=>drawing})}

const hash=()=>createHash('sha256'), assetKeys=new WeakMap()
function surface(g){
 let key=assetKeys.get(g)
 if(key)return key
 const h=hash()
 if(g.index)h.update(g.index.array)
 for(const name of Object.keys(g.attributes).sort()){
    const attr=g.attributes[name]
    h.update(name+'/'+attr.itemSize+'/'+attr.normalized).update(attr.array)
 }
 key=h.digest('hex')
 assetKeys.set(g,key)
 return key
}
function inspect(scene){
 const keys=new Map(),atlas=hash()
 let objects=0,instances=0,tris=0,charts=0
 function append(mesh,first,count,flags,word){
   const key=[mesh.name.split(' · ')[0],surface(mesh.geometry),mesh.material.name,mesh.receiveShadow,
      mesh.userData.skipTide,mesh.userData.afTrim,flags,word].join('/')
   let group=keys.get(key)
   if(!group)keys.set(key,group={matrix:hash(),color:hash()})
   group.matrix.update(mesh.instanceMatrix.array.subarray(first*16,(first+count)*16))
   if(mesh.instanceColor)group.color.update(mesh.instanceColor.array.subarray(first*3,(first+count)*3))
   instances+=count
   tris+=mesh.geometry.index.count/3*count
 }
 scene.traverseVisible(m=>{
   if(!m.isMesh)return
   if(m.material.userData.cityAds){
     const b=m.userData.afBand
     atlas.update(surface(m.geometry)+'/'+b.word+'/'+b.flags+'/'+m.receiveShadow+'/'+m.castShadow)
     charts++
   }
   if(!m.userData.afTrim)return
   objects++
   const table=m.afHLOD
   if(!table){
     const b=m.userData.afBand
     append(m,0,m.count,b.flags|+m.castShadow,b.word)
     return
   }
   const jobs=new Uint32Array(table.jobs*8)
   assert.equal(table.emit(jobs,0,0,3,0,+m.castShadow,false,1),table.jobs)
   for(let j=0;j<jobs.length;j+=8)append(m,jobs[j],jobs[j+1],jobs[j+4],jobs[j+7])
 })
 const h=hash()
 for(const [k,v] of [...keys].sort(([a],[b])=>a<b?-1:a>b?1:0)){
   h.update(k).update(v.matrix.digest()).update(v.color.digest())
 }
 return {objects,visible:{instances,tris,charts,signs:atlas.digest('hex'),signature:h.digest('hex')}}
}

async function capture(folder){
 const load=name=>import(pathToFileURL(resolve(folder,'game/metro',name+'.js')).href)
 const {survey}=await load('survey'),{MeshBook}=await load('mesh'),{envelope}=await load('towers')
 const {infrastructure}=await load('promenade'),{frontages}=await load('frontage'),{details}=await load('residency')
 const plan=survey(),buckets=new Map(),workspace={},scene=new T.Scene(),shells=[]
 for(const q of plan.sites){
    const key=Math.floor(q.x/570)+Math.floor(q.z/570)*96
    if(!buckets.has(key))buckets.set(key,[])
    buckets.get(key).push(q)
 }
 for(const [,sites] of buckets){
   const b=new MeshBook(workspace)
   for(const q of sites)envelope(b,q)
   shells.push(b.finish('shell').geometry)
 }
 const signals=infrastructure(plan,scene),facades=details(scene,plan),fronts=frontages(plan,scene)
 // Channel-letter alpha extraction requires real Canvas2D. It does not
 // participate in this batching pass, so leave it to browser acceptance.
 fronts.letters.update=()=>{}
 const skyline=hash()
 for(const g of shells)skyline.update(surface(g))
 const cam=new T.PerspectiveCamera(60,16/9,.1,12900), snapshots=[]
 function draw(){
   facades.update(cam,'high')
   fronts.update(cam.position)
   signals.update(cam.position)
 }
 function pose(x,y,z,yaw,pitch,fov){
   cam.fov=fov;cam.updateProjectionMatrix()
   cam.position.set(x,y,z);cam.rotation.set(pitch,yaw,0,'YXZ')
   cam.userData.flying=+(y>80)
 }
 const poses=[
  ['east',445,3,-46,-Math.PI/2,0,60],
  ['turn',458,3,-72,-1.39,.21,60],
  ['west',458,3,-72,1.61,-.01,59],
  ['cut',1650,16,-870,-.7,.19,64],
  ['air',1690,297,-800,-1.1,-.68,52],
  ['tele',2870,645,-1900,2.48,-.59,36],
  ['return',445,3,-46,-Math.PI/2,0,60]
 ]
 for(const [name,...keys] of poses){
   pose(...keys)
   for(let i=0;i<320;i++){
     draw()
     if(!facades.report.queued)break
   }
   assert.equal(facades.report.queued,0,'residency did not converge')
   const result=inspect(scene)
   snapshots.push({name,objects:result.objects,visible:result.visible,tested:facades.report.hlod?.index.tested})
 }
 const samples=[]
 for(let i=0;i<360;i++){
   const t=(i%180)/180
   pose(445+t*16,3,-46-t*24,-2*Math.PI*t,Math.sin(t*Math.PI*2)*.11,60)
   const start=performance.now()
   draw()
   // Include the real visibility traversal. No GPU tasks are executed.
   scene.traverseVisible(o=>{if(o.afHLOD)assert.ok(o.afHLOD.count<=o.count)})
   if(i>=180)samples.push(performance.now()-start)
 }
 samples.sort((a,b)=>a-b)
 return {
   snapshots,skyline:skyline.digest('hex'),sites:plan.sites.length,
   cpuOnlyMs:{p50:+samples[90].toFixed(4),p95:+samples[171].toFixed(4)},
   pages:[facades.report.hlod?.sky,fronts.hlod,signals.hlod].map(v=>v?.pages??0)
 }
}
const before=baseline?await capture(resolve(baseline)):null
const after=await capture(root)
if(before){
 assert.equal(after.sites,before.sites)
 assert.equal(after.skyline,before.skyline,'modified facade attributes')
 for(const [i,snapshot] of after.snapshots.entries()){
   const old=before.snapshots[i]
   assert.deepEqual(snapshot.visible,old.visible,snapshot.name+' changed visible geometry or ownership')
   assert.ok(snapshot.objects<=old.objects,'more managed objects at '+snapshot.name)
 }
}
assert.deepEqual(after.snapshots.at(-1).visible,after.snapshots[0].visible)
console.log(JSON.stringify({
 checked:before?'static vertex and visible instance equivalence':'self-check',
 sites:after.sites,pages:after.pages,skyline:after.skyline,
 cpuOnlyMs:{before:before?.cpuOnlyMs,after:after.cpuOnlyMs},
 views:after.snapshots.map(({name,objects,visible,tested},i)=>({
   name,before:before?.snapshots[i].objects,after:objects,tested,...visible
 }))
},null,2))
