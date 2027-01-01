// Single process CPU A/B. Pass a sibling project or a private JSON snapshot
// of these three modules. The rest of the world stays the same for both sides.
// node --no-maglev qa/traffic21-pair.mjs ../19.5
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {resolve} from 'node:path'
import {fileURLToPath,pathToFileURL} from 'node:url'
import {createHash} from 'node:crypto'
import * as T from 'three'

globalThis.location=new URL('./local.html',import.meta.url)
const root=fileURLToPath(new URL('../',import.meta.url))
const base=process.argv[2]??'../19.5',frames=+(process.argv[3]||1080)
const {survey}=await import('../game/metro/survey.js')
const {createShuttle}=await import('../game/world/line17.js')
const plan=survey()
async function previous(){
  if(!base.endsWith('.json'))return import(pathToFileURL(resolve(base,'game/world/flow.js')))
  const source=JSON.parse(readFileSync(base))
  const urls=new Map()
  for(const [file,text] of Object.entries(source)){
    const url=pathToFileURL(resolve(root,file))
    const js=text.replace(/from (['"])([^'"]+)\1/g,(_,quote,name)=>{
      const ref=name.startsWith('.')?new URL(name,url).href:import.meta.resolve(name)
      return 'from '+JSON.stringify(urls.get(ref)||ref)
    })
    urls.set(url.href,'data:text/javascript;base64,'+Buffer.from(js).toString('base64'))
  }
  return import(urls.get(pathToFileURL(resolve(root,'game/world/flow.js')).href))
}
function create({streetFlow}) {
  const scene=new T.Scene(),bus=createShuttle(scene,[])
  const parked=Array.from({length:17},(_,i)=>({id:'p'+i,x:422+i*5,z:-45,y:0,seed:i,kind:i%2?'van':'sedan',parked:true}))
  const flow=streetFlow(scene,bus,parked,plan)
  const values=new Float64Array(flow.cars.length*30+flow.groups.size*6)
  const hash=createHash('sha256'),draw=[],logic=[],total=[]
  function check(i){
    let n=0
    for(const c of flow.cars){
      values[n++]=c.id;values[n++]=c.x;values[n++]=c.y;values[n++]=c.z
      values[n++]=c.pitch;values[n++]=c.roll;values[n++]=c.yaw;values[n++]=c.steer
      values[n++]=c.s;values[n++]=c.speed;values[n++]=c.accel;values[n++]=c.stop
      values[n++]=c.k;values[n++]=c.cap;values[n++]=c.safe;values[n++]=c.brake
      values[n++]=c.stopped;values[n++]=c.tx;values[n++]=c.tz;values[n++]=c.hash
      values[n++]=c.updateAt;values[n++]=c.forced;values[n++]=c.gate?.s;values[n++]=c.priority?.s
      values[n++]=c.dist;values[n++]=!!c.visual
    }
    for(const g of flow.groups.values()){
      values[n++]=g.chosen?.id;values[n++]=g.score;values[n++]=g.waiter?.id;values[n++]=g.next?.id
      values[n++]=g.owners.length
      for(const owner of g.owners)values[n++]=owner.id
    }
    hash.update(values.subarray(0,n))
    hash.update(JSON.stringify(flow.stats()))
    if(i%19===0){
      scene.updateMatrixWorld(true)
      scene.traverseVisible(o=>{
        if(o.isInstancedMesh){
          hash.update(o.name+' '+o.count)
          hash.update(o.instanceMatrix.array.subarray(0,o.count*16))
          if(o.instanceColor)hash.update(o.instanceColor.array.subarray(0,o.count*3))
          if(o.userData.afWeights)hash.update(o.userData.afWeights.subarray(0,o.count))
        }else if(o.isMesh)hash.update(Float64Array.from(o.matrixWorld.elements))
      })
    }
  }
  function measure(dt,clock,i){
    bus.step(dt,clock,viewer,i>=412,people,objects)
    const a=performance.now()
    flow.update(dt,clock,viewer,i>=412,people,objects)
    const b=performance.now()
    flow.draw(viewer,camera)
    const c=performance.now()
    if(i>=250){logic.push(b-a);draw.push(c-b);total.push(c-a)}
  }
  function summary(){
    const stats=a=>{
      a.sort((a,b)=>a-b)
      return [.5,.95].map(f=>+a[Math.floor(f*a.length)].toFixed(4))
    }
    return {logic:stats(logic),draw:stats(draw),total:stats(total)}
  }
  return {measure,check,summary,hash,flow,dispose(){bus.dispose();flow.dispose()}}
}
const people=Array.from({length:1056},(_,i)=>({x:-710+(i*73)%1800,z:-913+(i*13)%1100,y:0,radius:.33}))
const camera=new T.PerspectiveCamera(59,16/9,.1,12900)
const objects=[{x:434,y:.1,z:-41,radius:2.33},{x:445,y:.1,z:-48,radius:.4}]
const viewer={x:445,y:0,z:-48,status:'free'}
const a=create(await previous()),b=create(await import('../game/world/flow.js'))
let clock=8.5
for(let i=0;i<frames;i++){
  const dt=i%132===0?1/30:1/60
  clock+=dt
  const outside=i>=605&&i<731
  viewer.x=(outside?1620:445)+Math.sin(i/80)*33
  viewer.z=(outside?-865:-48)+Math.cos(i/67)*17
  viewer.y=i>648&&i<690?244:0
  viewer.status=viewer.y>0?'air':i>=311&&i<451?'ride':'free'
  camera.position.set(viewer.x+Math.sin(i*.031)*4,viewer.y+3,viewer.z+5)
  if(i===504||i===610){camera.fov=i===504?38:59;camera.updateProjectionMatrix()}
  for(let j=0;j<20;j++){people[j].x=viewer.x-25+j*2.4;people[j].z=viewer.z+Math.sin(j+i*.02)*23}
  const p=i%2?a:b,q=i%2?b:a
  p.measure(dt,clock,i);q.measure(dt,clock,i)
  p.check(i);q.check(i)
}
const actual=b.hash.digest('hex')
assert.equal(actual,a.hash.digest('hex'))
console.log(JSON.stringify({frames,vehicles:b.flow.cars.length,hash:actual,before:a.summary(),after:b.summary()}))
a.dispose();b.dispose()
