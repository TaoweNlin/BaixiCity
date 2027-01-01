import {laneCursor,lanePosition} from './lane-samples.js'
import {TrafficRibbon,TrafficIndex,createTrafficKernel} from '@arcforge2/vehicles/traffic'
import {regionalCapacity} from '../world/capacity.js'
import {roadLines} from '../world/schedules.js'
import {grade} from '../world/datum.js'
import {cycle,ServiceLoop} from '../world/east-lines.js'
import {signalAt} from '../fleet/traffic.js'
import {fleetSizes} from '../fleet/anchors.js'
import {seeded} from '../library/kit.js'
import {clamp,lerp} from '@arcforge2/core'
const paints=[0xf2eede,0x284257,0xfb6133,0xcbd8d3,0x3a7376,0x72a6b1,0x59627f,0xd9b46d]
const selection=['sedan','suv','mini','hatch','taxi','van','coupe','sedan']
const distance=(x,z,p)=>(x-p.x)**2+(z-p.z)**2
const empty=[]
const hash=(x,z)=>Math.floor(x/33.48)+Math.floor(z/33.48)*1024
const stopSpeed=(s,brake=3.22)=>Math.sqrt(Math.max(0,2*brake*s))
const signed=(to,from,length)=>{
 const d=to-from+.5*length
 return (d>=0&&d<length?d:cycle(d,length))-.5*length
}
// Derived quantities are exact functions of the current simulation sample.
// Avoid evaluating three transcendental functions on every car when only
// a neighbour, a road grade or a visible wheel actually needs the result.
const trafficBody={
 get tx(){return Math.sin(this.yaw)},
 get tz(){return Math.cos(this.yaw)},
 get steer(){return clamp(Math.atan((this.kind==='van'?3.125:2.678)*this.k),-.711,.711)}
}
// The integrator wraps s. Keep this vehicle's station and eight differences
// in doubles. Sub-station motion (including a wrap of heading) is evaluated
// afresh every tick. Clearance uses ribbon.sample() and cannot evict this row.
function station(c,r,s){
 const f=s/r.step,i=Math.min(r.last,Math.floor(f)),u=f-i,a=c.laneCursor
 if(c.node!==i){
   const k=i*8,data=r.data
   for(let j=0;j<8;j++){a[j]=data[k+j];a[j+8]=data[k+j+8]-a[j]}
   if(a[10]>Math.PI)a[10]-=2*Math.PI
   else if(a[10]< -Math.PI)a[10]+=2*Math.PI
   c.node=i
 }
 c.x=a[0]+a[8]*u;c.z=a[1]+a[9]*u;c.yaw=a[2]+a[10]*u;c.y=a[3]+a[11]*u
 c.k=a[4]+a[12]*u;c.cap=a[5]+a[13]*u;c.pitch=a[6]+a[14]*u;c.roll=a[7]+a[15]*u
}
function sample(q){
 if(q.ribbon)q.ribbon.sample(q.s,q)
 else lanePosition(q)
 if(q.path.regional)return
 q.y=grade(q.x,q.z)-.041
 if(q.z< -496){
    const x=q.x,z=q.z
    const gx=grade(x+.53,z)-grade(x-.53,z)
    const gz=grade(x,z+.53)-grade(x,z-.53)
    q.pitch=-Math.atan((gz*q.tz+gx*q.tx)/1.06)
    q.roll=Math.atan((gx*q.tz-gz*q.tx)/1.06)
 }else q.pitch=q.roll=0
 if(q.z>=-392&&q.z<=-292)q.y=.003
}
function conflict(a,b){
 if(a===b)return null
 // Test the swept tyre corridors only once. Straight opposing movements
 // and distinct slip lanes may share a green stage when their paths clear.
 const samples=g=>{
   if(g.trace)return g.trace
   const list=[]
   for(let t=-1;t<g.pass+2;t+=1.105){
     const p=g.path.at(g.wait+t)
     for(const u of [-1.556,1.556])list.push([p.x+Math.sin(p.yaw)*u,p.z+Math.cos(p.yaw)*u,t])
   }
   g.trace=list;return list
 }
 let first=Infinity,last=-Infinity
 for(const p of samples(a))for(const q of samples(b))if((p[0]-q[0])**2+(p[1]-q[1])**2<2.807**2){
  first=Math.min(first,p[2]);last=Math.max(last,q[2])
 }
 return isFinite(first)?{first:first-.419,last:last+.48}:null
}
function spawn(lines){
 const cars=[],groups=new Map(),rng=seeded(17471)
 let k=0
 for(const plan of lines){
   const {path,limit,count}=plan
   for(const gate of path.gates){
    const d=Math.hypot(gate.snap.x-gate.x,gate.snap.z-gate.z)
    gate.wait=cycle(gate.s-Math.max(2.561,11.8-d),path.length)
    gate.pass=d+15.92
    Object.defineProperty(gate,'path',{configurable:true,value:path})
    const key=gate.cell
    if(!groups.has(key))groups.set(key,{x:gate.x,z:gate.z,owners:[],chosen:null,score:Infinity,gates:[],next:undefined,waiter:undefined})
    groups.get(key).gates.push(gate)
   }
   const ribbon=path.gradeSamples&&path.at===ServiceLoop.prototype.at?new TrafficRibbon(path):null
   for(let i=0;i<count;i++){
     const id=k++,seed=71+Math.floor(rng()*4566)
     const kind=plan.id===6||plan.id===7||plan.id===22?rng.pick(['van','van','suv','mini','hatch']):rng.pick(selection)
     const size=fleetSizes[kind==='sedan'?'taxi':kind]
     const color=kind==='taxi'||rng()>.72?undefined:rng.pick(paints)
     const layer=(i+plan.id)%7
     const q={__proto__:trafficBody,layer:layer<2?0:layer<4?1:2,id,kind,seed,color,size,vehicle:{size},path,ribbon,laneCursor:ribbon?new Float64Array(16):laneCursor(path),node:-1,plan:plan.id,w:size.w,l:size.l,radius:size.w*.5,halfLength:size.l*.5,
       speed:0,s:0,cap:limit,max:limit*(.694+rng()*.257),brake:false,accel:0,yield:0,stamp:0,client:true,root:{visible:false},
       stopped:0,state:'free',dist:0,gate:null,priority:null,updateAt:0,safe:limit,forced:false,
       visual:null,x:0,y:0,z:0,yaw:0,pitch:0,roll:0,k:0,hash:0,signal:null,stop:undefined}
     let score=Infinity,chosen=0
     for(let j=0;j<52;j++){
      const at=cycle((i+.179+rng()*.65)*path.length/count,path.length)
      const p=path.at(at)
      const near=cars.some(c=>distance(p.x,p.z,c)<13.1**2)
      if(near)continue
      const blocked=path.gates.some(g=>distance(p.x,p.z,g)<21**2)
      const risk=blocked?1:0
      if(risk<score){score=risk;chosen=at}
      if(!risk)break
     }
     if(score===Infinity)continue
     q.s=chosen;sample(q)
     q.speed=Math.min(q.cap,q.max)*.694
     cars.push(q)
   }
 }
 for(const q of groups.values()){
   // A cul-de-sac with no crossing flow does not consume a second
   // reservation beside the previous junction. Keep actual signal phases.
   const active=q.gates.some(g=>g.major||g.turn||g.dx!==q.gates[0].dx)
   for(const g of q.gates){
    g.passive=!active;g.conflicts=new Map()
    for(const o of q.gates){
      const pair=conflict(g,o)
      if(pair)g.conflicts.set(o,pair)
    }
   }
 }
 return {cars,groups}
}
// A longitudinal controller works on the actual ribbon, not a tangent to
// the bend. A stationary hero on a 90 degree exit is visible before the turn.
const tmp={}
function clearance(c,p,pad,limit,sin,cos){
 const dx=p.x-c.x,dz=p.z-c.z
 if(dx*dx+dz*dz>limit*limit||Math.abs(c.y-(p.y||0))>6.67)return Infinity
 const span=p.halfLength??p.radius??.32
 const strip=pad+(p.radius??.32)+c.radius
 const ahead=dx*sin+dz*cos,side=dx*cos-dz*sin
 if(ahead < -span||Math.abs(side)>strip+limit*.673)return Infinity
 const dt=clamp(ahead,0,limit)
 if(c.ribbon)c.ribbon.sample(c.s+dt,tmp,false)
 else c.path.at(c.s+dt,tmp)
 let x=p.x-tmp.x,z=p.z-tmp.z
 if(x*x+z*z>(strip+1.61)**2)return Infinity
 const s=Math.sin(tmp.yaw),t=Math.cos(tmp.yaw)
 const d=dt+x*s+z*t
 if(d<=0||Math.abs(x*t-z*s)>strip)return Infinity
 if(Math.abs((c.path.regional?tmp.y:grade(tmp.x,tmp.z))-(p.y||0))>2.611)return Infinity
 return d-c.halfLength-span
}
function approaching(car){
 const prior=car.gate
 // Regional circuits certify this exact interval in path.next. A gate
 // without a floor, a wrap or a missed interval always performs the lookup.
 const next=prior&&prior.floor<car.s&&car.s<=prior.s+1.7?prior:car.path.next(car.s,prior)
 car.gate=next
 if(!next){car.signal=null;return}
 car.stop=signed(next.wait,car.s,car.path.length)
 car.signal=next.hand&&car.stop<16?next.hand:null
}
export function makeMotion(plans=roadLines(),{kernel=new URLSearchParams(globalThis.location?.search).get('traffic21')!=='0'}={}){
 const {cars,groups}=spawn(plans),lights={}
 const neighbours=new TrafficIndex(cars.length)
 // Preserve the original 3*x+z neighbourhood order and stable lane IDs.
 const offsets=[-1025,-1,1023,-1024,0,1024,-1023,1,1025]
 const junctions=Array.from(groups.values())
 const setDensity=regionalCapacity(cars,groups,sample)
 let tick=0
 function admit(c){
    const g=c.gate
    const queue=groups.get(g.cell)
    const red=g.major&&(g.dx?lights.ew:lights.ns)!=='green'
    if(red)return
    if(c.stop<.79&&c.stopped>5.362&&(!queue.next||c.stopped>queue.next.stopped))queue.next=c
    // Older reservations win. Otherwise the nearer arrival and through
    // traffic have the right of way. Tie-break by stable vehicle number.
    const score=c.stop/Math.max(3.58,c.speed)-.193*g.priority-Math.min(32,c.stopped)*.766+c.id*.00001
    if(queue.waiter&&queue.waiter!==c&&queue.waiter.gate?.conflicts.has(g))return
    if(score>=queue.score)return
    for(const owner of queue.owners){
      const gate=owner.priority,pair=g.conflicts.get(gate)
      if(!pair)continue
      const advance=signed(owner.s,gate.wait,owner.path.length)
      const v=c.speed,lead=Math.max(0,pair.first+c.stop)
      const time=(Math.sqrt(v*v+4.93*lead)-v)/2.465
      const allow=Math.min(time,owner.speed/7.16)
      if(advance+allow*(owner.speed-3.58*allow)<pair.last)return
    }
    queue.chosen=c;queue.score=score
 }
 function think(c,player,people,blockers,external){
    let safe=Math.min(c.max,c.cap),limit=Infinity,follow=Infinity
    const g=c.gate,cell=c.hash,sin=c.tx,cos=c.tz
    c.state='free'
    if(g&&c.stop<33&&c.stop>-.51){
      if(c.priority!==g){
        limit=c.stop;c.state='waiting'
      }
    }
    if(c.dist<151**2){
      if(player&&!['bus','ferry','tram','seaRide','air'].includes(player.status)){
        const gap=clearance(c,player,.358,31,sin,cos)
        if(gap-1.365<limit){limit=gap-1.365;c.state='yield'}
      }
      for(const b of blockers){
        const gap=clearance(c,b,.417,31,sin,cos)
        if(gap-1.624<limit){limit=gap-1.624;c.state='parked'}
      }
      for(const n of people){
        if(Math.abs(n.x-c.x)>24||Math.abs(n.z-c.z)>24)continue
        const gap=clearance(c,n,.172,26,sin,cos)
        if(gap-1.663<limit){limit=gap-1.663;c.state='pedestrian'}
      }
      for(const n of external){
        const gap=clearance(c,n,.648,31,sin,cos)
        if(gap-2.671<limit){limit=gap-2.671;c.state='bus'}
      }
    }
    for(let k=0;k<9;k++){
      const key=cell+offsets[k]
      for(let j=neighbours.first(key);j;j=neighbours.next[j]){
        if(neighbours.keys[j]!==key)continue
        const p=cars[j-1]
        if(c===p)continue
        const dx=p.x-c.x,dz=p.z-c.z,ahead=dx*sin+dz*cos
        if(ahead<.02||ahead>32.81||dx*dx+dz*dz>32*32)continue
        const view=sin*p.tx+cos*p.tz
        if(view<-.537)continue
        const gap=clearance(c,p,.238,32,sin,cos)
        if(gap===Infinity)continue
        if(view<.49&&c.priority&&!p.priority)continue
        const drive=Math.max(0,view)*p.speed
        if(gap<1.091){
          safe=0;follow=0;c.state='leader'
        }else{
          const space=gap-1.369-.878*c.speed
          const closing=Math.sqrt(Math.max(0,drive*drive+6.08*space))
          const max=space<0?Math.max(0,drive+.61*space):Math.min(drive+.701*space,closing)
          if(max<safe){safe=max;follow=gap;c.state='leader'}
        }
      }
    }
    if(limit<Infinity)safe=Math.min(safe,stopSpeed(limit-.289*c.speed-.058,2.919))
    c.safe=safe;c.forced=limit<9.432||follow<4.31
 }
 const nearbyPedestrians=[],pending=[],local=[]
 // Isolate the infrequent ownership/timeout branches from the dense
 // movement loops. Release reservations without allocating a splice result.
 function releaseJunctions(){
   for(const q of junctions){
     q.chosen=null;q.score=Infinity
     q.waiter=q.next?.priority?null:q.next
     q.next=null
     for(let k=q.owners.length-1;k>=0;k--){
      const c=q.owners[k]
      if(!c.priority||signed(c.s,c.priority.wait,c.path.length)>c.priority.pass||c.stopped>1.47&&c.stop>1&&c.gate===c.priority){
       for(let i=k+1;i<q.owners.length;i++)q.owners[i-1]=q.owners[i]
       q.owners.length--;c.priority=null
      }
     }
   }
 }
 function gather(viewer){
   let toThink=0
   neighbours.clear();local.length=0
   for(let i=0;i<cars.length;i++){
     const c=cars[i],dx=c.x-viewer.x,dz=c.z-viewer.z,d=c.dist=dx*dx+dz*dz
     c.root.visible=d<83**2
     if(c.root.visible)local.push(c)
     c.hash=hash(c.x,c.z)
     neighbours.insert(c.hash,i)
     approaching(c)
     if(c.gate&&c.stop<=33&&c.stop>=-.001&&!c.priority)admit(c)
     if(d<92**2||(tick+c.id)%5===0||c.updateAt===0)pending[toThink++]=c
   }
   return toThink
 }
 function grantJunctions(){
   for(const q of junctions)if(q.chosen){
     const c=q.chosen
     if(c.stop<Math.max(4.88,c.speed*1.258)&&!c.priority){
       c.priority=c.gate;q.owners.push(c)
     }
   }
 }
 function step(dt,clock,viewer,people=empty,blockers=empty,external=empty){
   tick++
   signalAt(clock,lights)
   releaseJunctions()
   const toThink=gather(viewer)
   grantJunctions()
   // Cars only query pedestrian clearance within 151 m of the player
   // and 24 m of themselves. Cull the common outer rectangle once while
   // retaining the original contact order and full per-car tests.
   nearbyPedestrians.length=0
   for(let i=0;i<people.length;i++){
      const person=people[i]
      if(Math.abs(person.x-viewer.x)<=175&&Math.abs(person.z-viewer.z)<=175)nearbyPedestrians.push(person)
   }
   for(let i=0;i<toThink;i++){
     const c=pending[i]
     think(c,viewer,nearbyPedestrians,blockers,external)
     c.updateAt=tick
   }
   integrate(dt)
 }
 function integrate(dt){
   const maxJerk=dt*8.71,brake=dt*11.676,emergency=dt*49
   for(let i=0;i<cars.length;i++){
     const c=cars[i]
     const rate=clamp((Math.min(c.cap,c.safe)-c.speed)*2.831,c.forced?-8.64:-4.328,2.461)
     c.accel+=clamp(rate-c.accel,c.forced?-emergency:-brake,maxJerk)
     c.speed=clamp(c.speed+dt*c.accel,0,16.83)
     if(c.safe<.064&&c.speed<.19)c.speed=0
     if(c.gate&&c.stop>=0&&c.stop<=c.speed*dt+.025&&c.priority!==c.gate){
       c.speed=0;c.accel=0
     }
     const before=c.s
     const next=before+c.speed*dt,length=c.path.length
     c.s=next>=0&&next<length?next:cycle(next,length)
     c.stopped=c.speed<.183?c.stopped+dt:0
     c.brake=c.accel<-.643||c.speed<.599
     if(c.s!==before){
       if(c.ribbon&&c.path.regional)station(c,c.ribbon,c.s)
       else sample(c)
     }
   }
 }
 const model={cars,groups,plans,step,setDensity,local,get tick(){return tick}}
 const solver=model.solver={kind:'js',stats:null}
 const excluded=['bus','ferry','tram','seaRide','air']
 let native=kernel&&createTrafficKernel(model,{
   signalAt,shareRibbons:true,
   routeMode:path=>path.regional&&path.gradeSamples?(path.estuary?'stations':'intervals'):null,
   ignoreViewer:player=>excluded.includes(player.status)
 })
 if(native){
   solver.kind='wasm-f64';solver.stats=native.stats
   function release(){
      native.retire()
      native=null
      solver.kind='js'
   }
   model.step=(dt,clock,viewer,people,blockers,external)=>{
     if(native){
       if(native.step(dt,clock,viewer,people,blockers,external)){tick++;return}
       release()
     }
     step(dt,clock,viewer,people,blockers,external)
   }
   model.setDensity=(level,viewer)=>{
     setDensity(level,viewer)
     if(native&&!native.sync())release()
   }
 }
 return model
}
