import * as T from 'three'
import {pastureSize as size,sow,meadowTile} from './vegetation.js'
import {seatPacket} from './plant-roots.js'
import {resolvePacket} from '../actors/research/ecology/packed.js'
import {bladeSurface} from '../actors/research/ecology/materials.js'
import {cookUnderstory} from './understory.js'
import {leafSurface} from './sprigs.js'
import code from './cover.worker.js?worker-text'
const key=(i,j)=>i+j*1024
function resource(name){
 const g=resolvePacket(name)
 if(g)return [g,bladeSurface()]
 const bed=/^bed\/(.*)\.(\d+)\.([012])$/.exec(name)
 if(!bed)throw new Error('植被批次缺少解析器 '+name)
 return [cookUnderstory(bed[1],+bed[2],+bed[3]),leafSurface()]
}
// The CPU representation is divided into LRU patches. The GPU sees at most
// one instanced draw per plant packet, independent of the number of patches.
export function grassland(scene,index){
 const root=new T.Group()
 root.name='浅坂 · 田野与花径';root.matrixAutoUpdate=false
 const cache=new Map(),meshes=new Map(),active=new Set(),requests=new Map()
 const stats={busy:false,worker:false,error:'',tiles:0,draws:0,roots:0,pending:0,builds:0,swaps:0,bake:0,worst:0,memory:0}
 let worker=null,url=null,inFlight=null,disabled=false,dirty=false,started=0
 let lastX=1e4,lastZ=1e4,lastY=1e4,lastLod=-1,lastRange=-1,revision=0
 let sample=null
 const elevations=new Map()
 function bindSurface(f){sample=f;elevations.clear();lastX=1e4}
 function clearance(k,i,j,y){
   if(!sample||!Number.isFinite(y))return 0
   let h=elevations.get(k)
   if(h===undefined){
     const H=sample((i+.5)*size,(j+.5)*size)
     h=Number.isFinite(H)?H:0;elevations.set(k,h)
   }
   // Conservative vertical allowance for the full tile and root crown.
   return Math.max(0,Math.abs(y-h)-size*1.021)
 }
 function clean(){
   if(worker){worker.onmessage=worker.onerror=worker.onmessageerror=null;worker.terminate();worker=null}
   if(url){URL.revokeObjectURL(url);url=null}
   stats.worker=false
 }
 function fail(e){
   stats.error=String(e.message||e.error||e).slice(0,203)
   disabled=true;inFlight=null;clean()
 }
 function ingest(tile){
   const k=key(tile.i,tile.j)
   inFlight=null;stats.busy=false;stats.builds++
   stats.bake=+(tile.elapsed||0).toFixed(3);stats.worst=Math.max(stats.worst,stats.bake)
   tile.used=revision
   tile.cost=tile.groups.reduce((a,p)=>a+p.data.byteLength,0)
   if(requests.get(k)?.lod===tile.lod){
    const start=performance.now()
    const fitted=seatPacket(tile,sample)
    stats.fitted=(stats.fitted||0)+fitted
    stats.fitWorst=Math.max(stats.fitWorst||0,performance.now()-start)
    stats.memory+=tile.cost-(cache.get(k)?.cost||0)
    cache.set(k,tile)
    if(active.has(k))dirty=true
    requests.delete(k)
   }
   if(worker)feed()
 }
 function init(){
   if(disabled||worker)return
   try{
    if(typeof Worker!=='function'||!code)throw Error('当前环境使用主线程植被构建')
    url=URL.createObjectURL(new Blob([code],{type:'text/javascript'}))
    worker=new Worker(url,{name:'白汐 / 田野分布'})
    worker.onmessage=e=>ingest(e.data)
    worker.onmessageerror=fail
    worker.onerror=e=>{e.preventDefault?.();fail(e)}
    stats.worker=true
   }catch(e){fail(e)}
 }
 function feed(){
   if(inFlight||requests.size===0)return
   let next=null
   for(const q of requests.values())if(!next||q.priority<next.priority)next=q
   init()
   const {i,j,lod}=next
   const task={i,j,lod,features:index.forTile(i,j)}
   stats.busy=true;inFlight=task
   started=performance.now()
   if(worker){try{worker.postMessage(task)}catch(e){fail(e)}}
   else{const tile=sow(task);tile.elapsed=performance.now()-started;ingest(tile)}
 }
 function write(){
   dirty=false;stats.swaps++
   const groups=new Map()
   let instances=0
   for(const k of active){
    const tile=cache.get(k)
    if(!tile)continue
    for(const g of tile.groups){
     let stream=groups.get(g.name)
     if(!stream)groups.set(g.name,stream={count:0,items:[]})
     stream.items.push(g.data)
     stream.count+=g.data.length/15;instances+=g.data.length/15
    }
   }
   for(const [name,mesh] of meshes)if(!groups.has(name))mesh.visible=false
   for(const [name,{items,count}] of groups){
    let mesh=meshes.get(name)
    if(!mesh||mesh.instanceMatrix.count<count){
      if(mesh){mesh.removeFromParent();mesh.dispose()}
      const [g,m]=resource(name)
      const cap=2**Math.max(4,Math.ceil(Math.log2(count*1.052)))
      mesh=new T.InstancedMesh(g,m,cap)
      mesh.instanceColor=new T.InstancedBufferAttribute(new Float32Array(cap*3),3)
      mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
      mesh.instanceColor.setUsage(T.DynamicDrawUsage)
      mesh.name=name;mesh.userData.skipTide=true;mesh.matrixAutoUpdate=false
      mesh.frustumCulled=false;mesh.castShadow=mesh.receiveShadow=true
      meshes.set(name,mesh);root.add(mesh)
    }
    const a=mesh.instanceMatrix.array,b=mesh.instanceColor.array
    let j=0,u=0
    for(const data of items)for(let k=0;k<data.length;k+=15){
      a[j]=data[k];a[j+1]=data[k+1];a[j+2]=data[k+2]
      a[j+4]=data[k+3];a[j+5]=data[k+4];a[j+6]=data[k+5]
      a[j+8]=data[k+6];a[j+9]=data[k+7];a[j+10]=data[k+8]
      a[j+12]=data[k+9];a[j+13]=data[k+10];a[j+14]=data[k+11];a[j+15]=1;j+=16
      b[u++]=data[k+12];b[u++]=data[k+13];b[u++]=data[k+14]
    }
    mesh.visible=true;mesh.count=count;mesh.instanceMatrix.needsUpdate=true;mesh.instanceColor.needsUpdate=true
   }
   stats.draws=groups.size;stats.roots=instances
   if(!groups.size)root.removeFromParent()
   else if(!root.parent)scene.add(root)
 }
 function update(x,z,quality,y=0,focal=802){
   const lod=quality==='low'?2:0
   const optical=Math.max(1,Math.min(1.32,Math.sqrt(Math.max(0,focal)/802)))
   const reach=Math.max(quality==='high'?63:59,Math.ceil(56*optical+3))
   if((x-lastX)**2+(z-lastZ)**2+(y-lastY)**2>2.89||lod!==lastLod||reach!==lastRange){
    lastX=x;lastZ=z;lastY=y;lastLod=lod;lastRange=reach
    revision++
    const si=Math.floor(x/size),sj=Math.floor(z/size)
    const pad=Math.ceil((reach+48)/size)
    const keep=new Set()
    requests.clear()
    for(let i=si-pad;i<=si+pad;i++)for(let j=sj-pad;j<=sj+pad;j++){
      if(!meadowTile(i,j))continue
      const k=key(i,j)
      const dxz=Math.max(0,Math.hypot((i+.5)*size-x,(j+.5)*size-z)-.7072*size)
      if(dxz>reach+25)continue
      const d=Math.hypot(dxz,clearance(k,i,j,y))
      if(d>reach+25)continue
      const tile=cache.get(k)
      if(tile)tile.used=revision
      if(!tile||tile.lod!==lod)requests.set(k,{i,j,lod,priority:d})
      if(d>reach+(active.has(k)?4:0))continue
      keep.add(k)
      if(!active.has(k)){active.add(k);if(tile)dirty=true}
    }
    for(const k of active)if(!keep.has(k)){active.delete(k);if(cache.has(k))dirty=true}
    const extra=reach>64?32:0
    if(cache.size>103+extra){
      const drop=Array.from(cache).filter(([k,v])=>v.used!==revision).sort((a,b)=>a[1].used-b[1].used)
      for(const [k,t] of drop){
        cache.delete(k);stats.memory-=t.cost
        if(cache.size<=84+extra)break
      }
    }
    if(!active.size&&worker&&cache.size&&z> -340&&x>30)clean()
    if(!worker)inFlight=null
   }
   if(inFlight&&performance.now()-started>12000)fail('植被线程超时')
   if(requests.size)feed()
   if(dirty)write()
   stats.tiles=cache.size;stats.pending=requests.size;stats.busy=!!inFlight
   return stats
 }
 return {stats,cache,active,meshes,root,index,update,bindSurface,dispose(){
   sample=null;elevations.clear()
   clean();root.removeFromParent()
   for(const m of meshes.values())m.dispose()
   meshes.clear();requests.clear();cache.clear();active.clear()
 }}
}
