// Batch periodic road traffic in one double-precision SIMD call. The host
// owns the stable body objects, collision inputs, signals and density policy.
// Only the first bind or a roster change uploads the fleet.
import {binary} from './traffic-kernel-binary.js'
let compiled
const states=['free','waiting','yield','parked','pedestrian','bus','leader']
const ids=list=>new Map(list.map((p,i)=>[p,i]))
const none=[]

/**
 * Compile fixed periodic TrafficRibbon routes and their conflict tables.
 * The host specifies station-indexed or ordered crossing lookup with
 * a 1.7 m continuation window. Unsupported routes keep the JS controller.
 * Call sync() after an external state edit or a density change.
 */
export function createTrafficKernel(model, options={}){
 const {capacity=4096,signalAt,routeMode}=options
 if(!Number.isSafeInteger(capacity)||capacity<=0||capacity>1048576||
    typeof signalAt!=='function'||typeof routeMode!=='function'||!model?.cars?.length||
    !Array.isArray(model.local)||!(model.groups instanceof Map))return null
 try{
   if(!compiled)compiled=new WebAssembly.Module(Uint8Array.from(atob(binary),c=>c.charCodeAt(0)))
   return bindKernel(model,options)
 }catch{
   // Wasm and SIMD can be unavailable in sandboxed/offline hosts.
   return null
 }
}

function bindKernel(model,{signalAt,routeMode,ignoreViewer=()=>false,capacity=4096,shareRibbons=false}){
 const {cars,groups,local}=model
 if(!cars.every(c=>c.ribbon&&c.path&&c.root&&Number.isSafeInteger(c.id)&&c.id>=0&&c.id<0x7fffffff))return null
 const {memory,base,advance}=new WebAssembly.Instance(compiled,{math:Math}).exports
 const list=[null,...cars],roster=ids(list)
 const routes=[...new Set(cars.map(c=>c.path))],routeIDs=ids(routes)
 const ribbons=new Map(cars.map(c=>[c.path,c.ribbon]))
 const modes=routes.map(routeMode)
 if(modes.some(m=>m!=='stations'&&m!=='intervals')||list.length!==roster.size)return null
 for(const c of cars)if(c.ribbon!==ribbons.get(c.path))return null
 for(const path of routes){
   const r=ribbons.get(path)
   if(!Array.isArray(path.gates)||typeof path.next!=='function'||r.step!==path.step||
      r.length!==path.length||path.size!==r.last+1||!(r.data instanceof Float64Array)||
      r.data.length!==(path.size+1)*8||!Number.isFinite(r.length))return null
 }
 const gates=[null,...routes.flatMap(p=>p.gates)],gateIDs=ids(gates)
 if(gates.length!==gateIDs.size)return null
 const queues=Array.from(groups.values()),queueIDs=ids(queues)
 const directions=[null,...new Set(gates.slice(1).map(g=>g.hand||null).filter(Boolean))]
 const hands=ids(directions)
 const slots=new Map()
 for(const q of queues)for(let i=0;i<q.gates.length;i++){
   if(groups.get(q.gates[i].cell)!==q||slots.has(q.gates[i]))return null
   slots.set(q.gates[i],i)
 }
 if(gates.some(g=>g&&(!slots.has(g)||!(g.conflicts instanceof Map))))return null
 let p=base()
 function reserve(n){
   const at=p
   p+=Math.ceil(n/16)*16
   if(!Number.isSafeInteger(p)||p>0xffff0000)throw RangeError('Traffic arena exceeds wasm32')
   return at
 }
 const bytes0=reserve(list.length*256),r0=reserve(routes.length*64)
 const g0=reserve(gates.length*96),q0=reserve(queues.length*48)
 const o0=reserve(capacity*64),size=2**Math.ceil(Math.log2(Math.max(32,list.length*8)))
 const b0=reserve(size*8),pending=reserve(list.length*4),order=reserve(list.length*4)
 const rows=routes.map(path=>reserve(ribbons.get(path).data.byteLength))
 const tables=routes.map((path,i)=>modes[i]==='stations'?reserve(path.size*4):0)
 const pairs=gates.map(g=>g?reserve(groups.get(g.cell).gates.length*16):0)
 if(p>memory.buffer.byteLength)memory.grow(Math.ceil((p-memory.buffer.byteLength)/65536))
 const f64=offset=>new Float64Array(memory.buffer,offset)
 const u32=offset=>new Uint32Array(memory.buffer,offset)
 const A=f64(bytes0),R=f64(r0),G=f64(g0),Q=f64(q0),B=f64(o0),T=u32(order)
 let tick=model.tick??0,lights={},retired=false,activeCount=cars.length
 for(let i=0;i<routes.length;i++){
   const path=routes[i],r=ribbons.get(path)
   R.set([path.length,path.step,path.size,rows[i],tables[i],gateIDs.get(path.gates[0])??0,path.gates.length,0],8*i)
   f64(rows[i]).set(r.data)
   if(tables[i]){
     const next=u32(tables[i])
     for(let j=0;j<path.size;j++){
       const gate=path.next((j+.5)*path.step)
       if(gate&&!gateIDs.has(gate))return null
       next[j]=gateIDs.get(gate)||0
     }
   }
 }
 for(let i=1;i<gates.length;i++){
   const g=gates[i],q=groups.get(g.cell)
   G.set([g.wait,g.pass,g.s,g.floor,g.priority,+!!g.major,+!!g.dx,hands.get(g.hand||null),+!!g.passive,queueIDs.get(q),pairs[i],slots.get(g)],12*i)
   const pairsAt=f64(pairs[i])
   for(let j=0;j<q.gates.length;j++){
     const a=g.conflicts.get(q.gates[j])
     pairsAt[j*2]=a?.first??Infinity
     pairsAt[j*2+1]=a?.last??Infinity
   }
 }
 // Car rows match struct Car in traffic-kernel.cpp. A roster sync keeps
 // gate ownership and the original queue order through density changes.
 function sync(){
   activeCount=-1
   if(retired||cars.length>=list.length)return false
   // A duplicate index in either linked list would make a cycle. Validate
   // on roster changes only, outside the fixed-step hot path.
   const active=new Set(cars),owners=new Set()
   if(active.size!==cars.length)return false
   for(const q of queues)for(const c of q.owners){
     if(!active.has(c)||owners.has(c)||groups.get(c.priority?.cell)!==q)return false
     owners.add(c)
   }
   for(const c of cars){
     if(!roster.has(c)||!routeIDs.has(c.path)||!(c.s>=0&&c.s<c.path.length)||
        (c.gate&&!gateIDs.has(c.gate))||(c.priority&&!gateIDs.has(c.priority)))return false
   }
   activeCount=cars.length
   for(let i=0;i<cars.length;i++){
     const c=cars[i],id=roster.get(c)
     T[i]=id
     A.set([c.x,c.z,c.yaw,c.y,c.k,c.cap,c.pitch,c.roll,c.s,c.speed,c.accel,c.stopped,c.safe,c.stop,c.dist,c.max,
       c.radius,c.halfLength,c.id,routeIDs.get(c.path),c.hash,gateIDs.get(c.gate)||0,gateIDs.get(c.priority)||0,states.indexOf(c.state),
       c.updateAt,+c.brake,+c.forced,+c.root.visible,hands.get(c.signal)||0,c.node,0,0],id*32)
   }
   for(let i=0;i<queues.length;i++){
     const q=queues[i],s=q.owners
     Q.set([q.score,roster.get(q.chosen)||0,roster.get(q.next)||0,roster.get(q.waiter)||0,roster.get(s[0])||0,roster.get(s.at(-1))||0],i*6)
     for(let j=1;j<s.length;j++)A[roster.get(s[j-1])*32+31]=roster.get(s[j])
   }
   return true
 }
 if(!sync())return null
 const stats={arenaBytes:memory.buffer.byteLength,sharedBytes:0,steps:0}
 // Only the ribbon payload changes owners. The heap never grows after bind.
 if(shareRibbons)for(let i=0;i<routes.length;i++){
   const r=ribbons.get(routes[i])
   r.data=new Float64Array(memory.buffer,rows[i],r.data.length)
   stats.sharedBytes+=r.data.byteLength
 }
 function retire(){
   if(retired)return
   retired=true
   // Rehydrate the old controller's station cursor without changing the
   // current sample. A stopped car can keep the same node for many ticks.
   for(let j=1;j<list.length;j++){
      const c=list[j],a=c.laneCursor,k=c.node*8
      if(k<0||!a||a.length<16)continue
      const data=c.ribbon.data
      for(let i=0;i<8;i++){a[i]=data[k+i];a[i+8]=data[k+i+8]-a[i]}
      if(a[10]>Math.PI)a[10]-=Math.PI*2
      else if(a[10]< -Math.PI)a[10]+=Math.PI*2
   }
   if(shareRibbons)for(const r of ribbons.values())if(r.data.buffer===memory.buffer)r.data=r.data.slice()
 }
 let nObs=0
 function append(p,pad,cut,mode){
   const i=nObs++*8
   B[i]=p.x;B[i+1]=p.z;B[i+2]=p.y||0
   B[i+3]=p.radius??.32;B[i+4]=p.halfLength??p.radius??.32
   B[i+5]=pad;B[i+6]=cut;B[i+7]=mode
 }
 function publish(){
   local.length=0
   for(let i=0;i<cars.length;i++){
     const k=T[i]*32,c=cars[i]
     c.x=A[k];c.z=A[k+1];c.yaw=A[k+2];c.y=A[k+3]
     c.k=A[k+4];c.cap=A[k+5];c.pitch=A[k+6];c.roll=A[k+7]
     c.s=A[k+8];c.speed=A[k+9];c.accel=A[k+10];c.stopped=A[k+11];c.safe=A[k+12]
     c.stop=Number.isNaN(A[k+13])?undefined:A[k+13]
     c.dist=A[k+14];c.hash=A[k+20];c.gate=gates[A[k+21]];c.priority=gates[A[k+22]]
     c.state=states[A[k+23]];c.updateAt=A[k+24];c.brake=!!A[k+25];c.forced=!!A[k+26]
     c.root.visible=!!A[k+27];c.signal=directions[A[k+28]];c.node=A[k+29]
     if(c.root.visible)local.push(c)
   }
   for(let i=0;i<queues.length;i++){
     const q=queues[i],k=i*6
     q.score=Q[k];q.chosen=list[Q[k+1]]
     q.waiter=q.next===undefined?undefined:list[Q[k+3]];q.next=list[Q[k+2]]
     let count=0
     for(let j=Q[k+4];j;j=A[j*32+31])q.owners[count++]=list[j]
     if(q.owners.length!==count)q.owners.length=count
   }
 }
 function step(dt,clock,viewer,people=none,blockers=none,external=none){
    if(retired||cars.length!==activeCount||!(dt>=0&&dt<=1)||!Number.isFinite(clock)||
       !Number.isFinite(viewer?.x)||!Number.isFinite(viewer?.z)||
       people.length+blockers.length+external.length+1>capacity||tick>0x7ffffffe)return false
    nObs=0
    if(!ignoreViewer(viewer))append(viewer,.358,1.365,2)
    for(const p of blockers)append(p,.417,1.624,3)
    for(let i=0;i<people.length;i++){
      const p=people[i]
      if(Math.abs(p.x-viewer.x)<=175&&Math.abs(p.z-viewer.z)<=175)append(p,.172,1.663,4)
    }
    for(const p of external)append(p,.648,2.671,5)
    signalAt(clock,lights)
    const green=(lights.ns==='green'?1:0)|(lights.ew==='green'?2:0)
    try{
      advance(bytes0,r0,g0,q0,o0,b0,pending,order,cars.length,queues.length,nObs,size-1,++tick,dt,viewer.x,viewer.z,green)
    }catch{
      retire()
      return false
    }
    publish()
    stats.steps++
    return true
 }
 return {step,sync,retire,stats}
}
