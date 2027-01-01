// CPU-only. Feed both backends the same world matrices captured from the
// actual city walker and both cover heights. Compare all Float32 bits,
// including the paint mesh outside the dynamically updated ranges.
import {setPriority,constants} from 'node:os'
import {mkdirSync,readFileSync,writeFileSync} from 'node:fs'
import {performance} from 'node:perf_hooks'
import assert from 'node:assert/strict'
import {fileURLToPath} from 'node:url'
import {join} from 'node:path'
import {Matrix4} from 'three'
setPriority(0,constants.priority.PRIORITY_BELOW_NORMAL)
const root=fileURLToPath(new URL('../',import.meta.url))
const out=join(root,'output/raid10/cloth')
const cache=join(root,'work/cloth-inputs')
const args=process.argv.slice(2)
const tag=args.find(x=>x.startsWith('tag='))?.slice(4)||'verify'
assert.match(tag,/^[a-z0-9_-]+$/i)
const fast=args.includes('--short')
const {hero,s,step,equip,dispose}=await import('../output/wallmotion/harness.mjs')
const {makeCover}=await import('../game/raid/core/cover.js')
const {makeArena}=await import('../game/raid/core/arena.js')
const {makeWalk}=await import('./field_harness.mjs')
const {liveGarment}=await import('../assets/character/relay/elastic.js')
let source
hero.root.traverseVisible(o=>{
 if(o.name==='relay.Q07.paint'&&o.isSkinnedMesh&&!o.geometry.morphAttributes.position)source=o.geometry
})
assert.ok(source,'original wardrobe unavailable')
const bones=hero.rig.world.length,stride=bones*16,layout=[]
function collect(name,actor,dt){
 assert.equal(actor.rig.world.length,bones)
 const pose=new Float64Array(stride)
 for(let i=0;i<bones;i++)pose.set(actor.rig.world[i].elements,16*i)
 layout.push({name,dt,pose})
}
async function capture(){
 const city=makeWalk({outfit:'relay'})
 try{
    for(const [action,cmd,n] of [
       ['idle',{},23],['walk',{fwd:1,creep:true},53],['run',{fwd:1},49],
       ['sprint',{fwd:1,sprint:true},63],['turn',{side:1,heading:1.62},38],
       ['brake',{},27],['jump',{fwd:.8,jump:true},24],['land',{},59]]){
       for(let i=0;i<(fast?8:n);i++){
          const dt=1/60
          city.step(cmd,dt);collect(action,city.hero,dt)
       }
    }
 }finally{city.dispose()}
 await equip('02')
 for(const low of [true,false]){
    const id=low?'low':'high'
    const obj={id,kind:id,x:0,z:0,y:0,w:low?1.04:3.92,d:low?4.43:2.82,h:low?1.063:2.28,cover:true,active:true}
    const arena=makeArena({},[obj],{west:-20,east:20,north:-20,south:20,y:0})
    const a={x:-obj.w*.5-2.53,y:0,z:low?.193:-.792,yaw:Math.PI/2,vx:0,vz:0,mode:'idle'}
    const view={yaw:a.yaw,pitch:0},cover=makeCover({a,view,s,arena})
    Object.assign(s,{id:'02',cover:null,reload:-1,draw:1,fire:0,aim:0,hurt:0,down:0,swap:-1,kick:0,yaw:0,pitch:0,turn:0,
       heading:a.yaw,actorX:a.x,actorZ:a.z,held:false,sighted:false,shoulder:low?1:-1,sprint:0,speed:0,side:0,forward:0})
    step({},21,1/60)
    cover.toggle()
    for(let i=0;i<(fast?43:316);i++){
       const dt=1/60
       s.sighted=(i>68&&i<134)||(i>199&&i<270)
       s.held=i>145&&i<177
       if(i===101&&!low)cover.side('shoulderDown')
       if(i===123&&!low)cover.side('shoulderUp')
       cover.update(dt,{side:i>=180&&i<224?(low?1:-1):0,fwd:0,sprint:false})
       const q=s.cover
       assert.ok(q)
       step({actorX:a.x,actorZ:a.z,heading:a.yaw,turn:a.turn,speed:a.speed,side:-q.slide,
         forward:a.vx*q.nx+a.vz*q.nz,aim:q.peek||0,fire:s.held?1:0},1,dt)
       collect(id,hero,dt)
    }
 }
}
const poses=join(cache,'poses'+(fast?'-short':''))
if(args.includes('--cached')){
 const names=JSON.parse(readFileSync(poses+'.json','utf8'))
 const bytes=readFileSync(poses+'.bin')
 assert.equal(bytes.length,names.length*stride*8)
 for(const [i,[name,dt]] of names.entries()){
   layout.push({name,dt,pose:new Float64Array(bytes.buffer,bytes.byteOffset+i*stride*8,stride)})
 }
}else{
 await capture()
 mkdirSync(cache,{recursive:true})
 writeFileSync(poses+'.bin',Buffer.concat(layout.map(e=>Buffer.from(e.pose.buffer))))
 writeFileSync(poses+'.json',JSON.stringify(layout.map(e=>[e.name,e.dt])))
}
console.log('Cloth matrices',layout.length,'frames',bones,'bones')
const rig={skeleton:hero.rig.skeleton,world:Array.from({length:bones},()=>new Matrix4())}
function build(backend){
 const mesh={name:'relay.Q07.paint',isSkinnedMesh:true,geometry:source}
 const root={traverseVisible(fn){fn(mesh)},traverse(fn){fn(mesh)}}
 const start=performance.now()
 const garment=liveGarment({root,rig},{backend})
 const bindMs=performance.now()-start
 const attr=mesh.geometry.attributes
 const bytes=['position','normal'].map(name=>{
    const a=attr[name].array
    return Buffer.from(a.buffer,a.byteOffset,a.byteLength)
 })
 return {mesh,garment,attr,bytes,bindMs}
}
const js=build('js'),native=build('wasm')
assert.equal(native.garment.backend,'wasm','unexpected fallback')
for(const k of ['points','trim','edges','ranges'])assert.deepEqual(js.garment[k],native.garment[k],k)
const times={js:[],wasm:[],hidden:[]},scenes={}
let compared=0,mismatch=0,worstPositionMM=0,worstNormal=0,first=null,hidden=0
const start0=performance.now()
function compare(id){
 for(let i=0;i<2;i++){
    if(js.bytes[i].equals(native.bytes[i]))continue
    const name=i?'normal':'position',a=js.attr[name].array,b=native.attr[name].array
    for(let k=0;k<a.length;k++){
       if(Object.is(a[k],b[k]))continue
       first??={id,name,k,reference:a[k],result:b[k]}
       mismatch++
       const diff=Math.abs(a[k]-b[k])
       if(i)worstNormal=Math.max(worstNormal,diff)
       else worstPositionMM=Math.max(worstPositionMM,diff*1000)
    }
 }
 compared++
 assert.deepEqual(js.attr.position.updateRanges,native.attr.position.updateRanges)
 assert.deepEqual(js.attr.normal.updateRanges,native.attr.normal.updateRanges)
}
function run(mixed){
 js.garment.reset();native.garment.reset()
 for(let j=0;j<layout.length;j++){
    const {name,dt,pose}=layout[j]
    if(mixed&&j%129===0){js.garment.reset();native.garment.reset()}
    for(let i=0;i<bones;i++)rig.world[i].fromArray(pose,i*16)
    const visible=!mixed||j%3===2||j===layout.length-1
    const h=mixed?[1/120,1/60,1/30,1/144,1/48][j%5]:dt
    const before=native.attr.position.version
    const t=performance.now()
    if(j&1)js.garment.update(h)
    else native.garment.update(h,visible)
    const mid=performance.now()
    if(j&1)native.garment.update(h,visible)
    else js.garment.update(h)
    const end=performance.now()
    const ref=j&1?mid-t:end-mid,got=j&1?end-mid:mid-t
    if(j>=52&&!mixed){
       const scene=scenes[name]??={js:[],wasm:[]}
       times.js.push(ref);times.wasm.push(got);scene.js.push(ref);scene.wasm.push(got)
    }else if(j>=52&&!visible)times.hidden.push(got)
    assert.equal(native.attr.position.version,before+Number(visible))
    if(visible)compare(j)
    else hidden++
 }
}
run(false);run(true)
// Rebinding a second copy of the same suit must never share mutable
// buffers or inherit an earlier elastic history.
const rebound=build('wasm')
assert.notEqual(rebound.attr.position.array.buffer,native.attr.position.array.buffer)
const detached=Buffer.from(native.bytes[0])
js.garment.reset()
for(let j=0;j<12;j++){
 const {pose,dt}=layout[j]
 for(let i=0;i<bones;i++)rig.world[i].fromArray(pose,i*16)
 js.garment.update(dt);rebound.garment.update(dt)
 for(let k=0;k<2;k++)assert.ok(js.bytes[k].equals(rebound.bytes[k]),'independent garment memory')
}
assert.ok(detached.equals(native.bytes[0]))
rebound.garment.dispose()
assert.equal(rebound.mesh.geometry,source)
for(const entry of [js,native]){
 entry.garment.dispose()
 assert.equal(entry.mesh.geometry,source)
}
dispose()
const pct=rows=>{
 const x=rows.toSorted((a,b)=>a-b)
 return Object.fromEntries([50,90,95,99].map(p=>['p'+p,+x[Math.floor(x.length*p/100)].toFixed(4)]))
}
const summarize=row=>Object.fromEntries(Object.entries(row).map(([key,v])=>[key,pct(v)]))
const timing=summarize(times)
const report={node:process.version,samples:layout.length,compared,hidden,
 bindingMs:{js:+js.bindMs.toFixed(3),wasm:+native.bindMs.toFixed(3),rebind:+rebound.bindMs.toFixed(3)},
 vertexCount:js.attr.position.count,simulated:native.garment.points,edges:native.garment.edges,groups:native.garment.groups,
 memory:native.garment.bytes,componentsCompared:compared*js.attr.position.count*6,
 mismatch,worstPositionMM,worstNormal,first,timing,
 gain:+(100*(1-timing.wasm.p50/timing.js.p50)).toFixed(1),ms:Math.round(performance.now()-start0),
 scenes:Object.fromEntries(Object.entries(scenes).map(([k,v])=>[k,summarize(v)]))}
console.log(JSON.stringify({...report,scenes:undefined}))
mkdirSync(out,{recursive:true})
writeFileSync(join(out,tag+'.json'),JSON.stringify(report,null,2))
assert.equal(mismatch,0,JSON.stringify(first))
