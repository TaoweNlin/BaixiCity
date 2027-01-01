import {clamp,lerp,smoothstep as ease,turn,wrap} from '@arcforge2/core'
import {penetration} from '@arcforge2/physics'
import {WALK,setMotion,asphaltHeight} from './ground.js'

// Author distances in metres and contacts in simulation time. The root of a
// folded character is still the origin of the standing rig. Its swept lower
// extent follows the soles up and over the obstacle, not the camera.
const radius=.31,headroom=1.79
const zero={fwd:0,side:0,sprint:false}
const sat=t=>clamp(t,0,1)
const toward=(v,goal,amount)=>v+clamp(goal-v,-amount,amount)
const project=(v,x,z)=>(v.vx||0)*x+(v.vz||0)*z
const arc=t=>{const u=sat(t);return 4*u*(1-u)}
const streetSupport=/^(bench|seat|fence|rail|barrier|wall|planter|parapet)(\.|$)/
const hermite=(a,b,va,vb,u)=>lerp(a,b,u*u*(3-2*u))+u*(1-u)*((1-u)*va-u*vb)
function pathPoint(p,d,t=0){
 const x=p.x+p.dx*d,z=p.z+p.dz*d
 if(!p.inertia)return {x,z}
 const coast=p.inertia,u=sat(t/coast.time)
 // Preserve incoming momentum when cutting across a sprint. An open
 // bound may finish off-axis. A slide must converge on the actual post.
 const drift=coast.time*u*(p.kind==='evade'?1-.5*u:(1-u)*(1-u))
 return {x:x+coast.x*drift,z:z+coast.z*drift}
}

// Both actions that cross open ground have a drive, a flight / coast and
// a finite braking distance. Integrating speed avoids display-rate drift.
function travel(p,t){
 const {push,coast,brake,speed,initial}=p
 if(t<push)return t*(initial+.5*(speed-initial)*t/push)
 const first=.5*(initial+speed)*push
 if(t<push+coast)return first+(t-push)*speed
 const u=sat((t-push-coast)/brake)
 const integral=p.friction?(1-(1-u)**(1+p.friction))/(1+p.friction):u*(1-.5*u)
 return first+coast*speed+brake*speed*integral
}
function vaultSample(p,t){
 const {wind,flight,near,depth,height}=p
 const u=(t-wind)/flight
 const approach=wind+.242*flight,begin=near-.492-.018*(1-ease(.71,.962,height))
 const across=near+depth+.348
 const landing=across+.61
 let d
 if(u<.242){
   const touch=wind*.805,plant=near-.527
   const remaining=approach-touch
   const drive=Math.min(1.21*(begin-plant)/remaining,1.92*Math.max(0,plant)/touch)
   if(t<touch)d=hermite(0,plant,Math.min(p.initial*touch,2.55*Math.max(0,plant)),drive*touch,t/touch)
   else d=hermite(plant,begin,drive*remaining,0,(t-touch)/remaining)
 }else if(u<.705){
   d=hermite(begin,across,0,4.28*.463*flight,(u-.242)/.463)
 }else{
   d=hermite(across,landing,4.28*.295*flight,1.57*.295*flight,sat((u-.705)/.295))
 }
 const lift=p.apex*arc(u)
 const folded=ease(.006,.239,u)*(1-ease(.706,.994,u))
 const bottom=Math.max(lift,(height+.054)*folded)
 return {d,u,lift,bottom}
}
function sample(p,t){
 if(p.kind==='vault')return vaultSample(p,t)
 const time=t-p.wind
 const u=time/p.drive
 const d=travel(p,Math.max(0,time))
 const lift=p.kind==='evade'?p.apex*arc((u-.208)/.506):0
 return {d,u,lift,bottom:lift}
}

// The standing shoulder ray cannot see a waist-high lip. Share a finite
// supporting face with the tread and grip solvers on both sides of the
// transition. Input comes from the existing neighbourhood query.
export function travelEdge(physics,action){
 if(!physics?.near||action?.kind==='vault'&&action.near<.138)return null
 const {x,y,z,yaw}=physics,fx=Math.sin(yaw),fz=Math.cos(yaw)
 let edge=null,cost=Infinity
 for(const b of physics.near){
   const top=b.y+b.h-y
   if(!(b.mask&WALK)||!Number.isFinite(b.c+b.s)||b.section||top<.42||b.y>y+.12||top>1.26&&!action)continue
   const x0=b.x-x,z0=b.z-z
   if(Math.abs(x0)>1.3+.5*(b.w+b.d)||Math.abs(z0)>1.3+.5*(b.w+b.d))continue
   for(let i=0;i<2;i++){
      const half=.5*(i?b.d:b.w),depth=i?b.w:b.d
      let dx=i?b.c:b.s,dz=i?-b.s:b.c
      if(dx*x0+dz*z0<0){dx=-dx;dz=-dz}
      const near=dx*x0+dz*z0-.5*depth
      const side=dx*z0-dz*x0,localZ=dx*fx+dz*fz
      if(localZ<.43||near<.102||near>1.424||Math.abs(side)>half+.235)continue
      const score=near+.49*(1-localZ)
      if(score>=cost)continue
      cost=score
      edge={near,top,localX:dx*fz-dz*fx,localZ,side,half}
   }
 }
 return edge
}

export function makeTraversal({a,world,view,s,arena=null,people=null,cover=null,notice=()=>{},cue=()=>{}}){
 let route=null,pending=null,cooldown=0,cache=null,refresh=0
 const floor=(x,z,y)=>arena?arena.bounds.y:world.walkFloor(x,z,y)
 const visual=(x,z,y)=>arena?0:asphaltHeight(x,z,y)
 const list=()=>people??world.pedestrians
 const occupied=(x,z,y,extra=0)=>{
   const actors=list()
   if(!actors)return false
   for(const m of actors){
     if(m===a||m.alive===false||Math.abs((m.y??y)-y)>1.56)continue
     const r=radius+(m.boss?.406:m.fixed?.348:arena?.319:.258)+extra
     const dx=m.x-x,dz=m.z-z
     if(dx*dx+dz*dz>=r*r)continue
     // A resident can walk up to a shoulder. Preserve the way back out.
     const fromX=m.x-a.x,fromZ=m.z-a.z
     if(dx*dx+dz*dz<=fromX*fromX+fromZ*fromZ+1e-8)return true
   }
   return false
 }
 function inside(x,z,r){
   if(!arena)return true
   const b=arena.bounds
   return x>=b.west+r&&x<=b.east-r&&z>=b.north+r&&z<=b.south-r
 }
 function clearLane(p,d,r=radius,t=0){
   const {x,z}=pathPoint(p,d,t),y=floor(x,z,p.y)
   if(!inside(x,z,r)||Math.abs(y-p.y)>(p.kind==='vault'?.095:.169)||occupied(x,z,y,.05))return false
   if(p.kind!=='vault')return arena?arena.clear(x,z,r):world.clear(x,y,z,r,headroom)
   const away=d-p.near
   const crossing=away>=-r-.002&&away<=p.depth+r+.002
   const high=away>-.88&&away<p.depth+.926
   const roof=high?2.46:headroom
   const feet=crossing?p.top+.022:y
   if(!world.clear(x,feet,z,r,y+roof-feet))return false
   // The only low surface inside the sweep may be this very panel.
   // A second crate, an adjoining rail or stacked trim needs a new plan.
   if(crossing)for(const b of world.near(x,z,r+.37,y+roof).boxes){
      if(b===p.body||!(b.mask&WALK)||b.y>=y+roof||b.y+b.h<=y+.003)continue
      if(penetration(x,z,r,b,y+.76))return false
   }
   return true
 }
 function reach(p,from=0){
   const n=Math.max(1,Math.ceil((p.length-from)/.068))
   let last=from
   for(let i=1;i<=n;i++){
     const d=lerp(from,p.length,i/n)
     if(!clearLane(p,d))break
     last=d
   }
   return last
 }
 function runIn(p){
   const v=p.wind>0?0:p.initial
   const x=a.vx-p.dx*v,z=a.vz-p.dz*v
   const speed=Math.hypot(x,z)
   if(!(speed>.13))return p
   const duration=p.kind==='evade'?clamp(speed/37,.102,.208):Math.min(p.end*.86,.364)
   // Preflight the curved part and the displaced exit. Truncate only
   // the inherited momentum when bracing beside a wall or another body.
   for(const scale of [1,.67,.37,.14]){
      p.inertia={x,z,time:duration*scale}
      const n=Math.ceil(p.end*144)
      let clear=true
      for(let i=1;i<=n;i++){
         const t=i*p.end/n,d=sample(p,t).d
         if(!clearLane(p,d,radius,t)){clear=false;break}
      }
      if(clear)return p
   }
   p.inertia=null
   return p
 }
 function findVault(){
   const q=cover?.held
   if(q&&(!q.low||q.mode!=='post'))return null
   const sx=Math.sin(view.yaw),sz=Math.cos(view.yaw)
   let best=null,score=Infinity
   const boxes=world.near(a.x,a.z,2.92,a.y+2.48).boxes
   for(const b of boxes){
     if(!(b.mask&WALK)||b.section||b.ref?.fuse||b.ref?.active===false)continue
     if(q&&b.ref!==q.box)continue
     if(arena?!(b.ref?.cover&&(b.kind==='low'||b.kind==='crate')):!streetSupport.test(b.id))continue
     const top=b.y+b.h,height=top-a.y
     if(height<.61||height>1.155||b.y>a.y+.14)continue
     for(let i=0;i<2;i++){
       const depth=i?b.w:b.d,half=.5*(i?b.d:b.w)
       if(depth<.122||depth>1.329||half<.448)continue
       let dx=i?b.c:b.s,dz=i?-b.s:b.c
       const x=b.x-a.x,z=b.z-a.z
       if(dx*x+dz*z<0){dx=-dx;dz=-dz}
       const near=dx*x+dz*z-.5*depth,side=dx*z-dz*x
       const facing=dx*sx+dz*sz
       if(near<radius-.002||near>1.265||facing<(q?.56:.728)||half-Math.abs(side)<.415)continue
       if(q&&dx*q.nx+dz*q.nz<.99)continue
       const yaw=Math.atan2(dx,dz)
       if(Math.abs(wrap(yaw-a.yaw))>1.28)continue
       const cost=near+.79*(1-facing)
       if(cost>=score)continue
       score=cost
       best={kind:'vault',x:a.x,y:a.y,z:a.z,dx,dz,yaw,near,depth,top,height,half,side,
         body:b,length:near+depth+.958,initial:Math.max(0,project(a,dx,dz))}
     }
   }
   if(!best||reach(best)<best.length-1e-6)return null
   // From point-blank range the last foot must be able to rock back
   // before toe-off. Keep that short reverse sweep clear too.
   if(best.near<.527)for(let k=1;k<=5;k++){
      if(!clearLane(best,(best.near-.527)*k/5))return null
   }
   const p=best
   p.wind=Math.max(q?.411:lerp(.257+.107*ease(.743,1.23,p.near),.196,sat(p.initial/4)),.106+Math.abs(wrap(p.yaw-a.yaw))*.143,
      .127+Math.max(0,p.near-.746)*.235)
   p.flight=.719+.114*(p.depth-1)+.086*(p.height-1)
   p.apex=.653+.427*(p.height-1.063)
   p.end=p.wind+p.flight
   p.duration=p.end+.232
   return p
 }
 function evade(input){
   const q=cover?.held
   if(q&&q.mode!=='post'&&q.mode!=='release')return null
   const directed=Math.hypot(input.side,input.fwd)>.164
   const yaw=view.yaw-(directed?Math.atan2(input.side,input.fwd):Math.PI)
   const dx=Math.sin(yaw),dz=Math.cos(yaw)
   const initial=Math.max(0,project(a,dx,dz))
   const p={kind:'evade',x:a.x,y:a.y,z:a.z,dx,dz,yaw:view.yaw,length:2.224+.075*initial}
   const room=reach(p)
   if(room<p.length-.0001)p.length=room-.064
   if(p.length<.934)return null
   const k=sat((p.length-.934)/1.32)
   p.wind=q?.238:initial>.41?0:.058
   p.initial=Math.min(initial,p.length*2.9)
   p.push=.119+.017*k;p.coast=.083+.055*k;p.brake=.19+.019*k
   p.drive=p.push+p.coast+p.brake
   p.speed=(p.length-.5*p.initial*p.push)/(.5*(p.push+p.brake)+p.coast)
   p.apex=.041+.055*k
   p.end=p.wind+p.drive;p.duration=p.end+.116
   return runIn(p)
 }
 function slide(input){
   const q=cover?.held,path=cover?.path
   if(q?.mode!=='attach'||!path||path.kind!=='attach'||q.elapsed>.001||!q.anchor)return null
   const x=q.anchor.x-a.x,z=q.anchor.z-a.z,length=Math.hypot(x,z)
   if(length<.762||length>4.16)return null
   const dx=x/length,dz=z/length,initial=project(a,dx,dz)
   if(initial<(input.sprint?2.68:3.21)||initial<.794*a.speed||dx*q.nx+dz*q.nz<.76)return null
   const p={kind:'slide',x:a.x,y:a.y,z:a.z,dx,dz,yaw:q.yaw,length,q,path,initial}
   if(reach(p)<length-.001){
      cover.detach(true);notice('贴靠路线受阻',.84);return null
   }
   p.wind=0;p.push=0;p.speed=initial
   const short=2*length/initial
   p.brake=clamp(short,.393,.428+.031*initial)
   if(short<p.brake)p.friction=p.brake*initial/length-1
   p.coast=Math.max(0,length/initial-.5*p.brake)
   p.drive=p.end=p.coast+p.brake
   p.duration=p.end+.218
   q.carrySprint=!!input.sprint
   p.away=0
   return runIn(p)
 }
 function reset(){
   if(route?.frame===s.traversal)s.traversal=null
   route=pending=cache=null;cooldown=refresh=0
 }
 function request(kind){
   if(route||s.downed||kind!=='vault'&&kind!=='evade')return false
   pending=kind
   return true
 }
 function start(p){
   pending=cache=null
   const fromPost=!!cover?.held&&p.kind!=='slide'
   if(p.kind!=='slide'&&cover?.held)cover.detach()
   route=p
   p.age=p.distance=p.bottom=p.tail=0
   p.frame=s.traversal={kind:p.kind,phase:0,lock:true,duration:p.duration,elapsed:0,fromPost,
         depth:p.depth,height:p.height,side:p.q?.side||1,u:sample(p,0).u,prep:0,recover:0,
         dist:0,remaining:p.length,lift:0,localX:0,localZ:1,drag:0,blend:0,grounded:true,
         offset:p.side,span:p.half,near:p.near,top:p.kind==='vault'?p.top-a.y:0}
   a.coyote=a.buffer=a.land=0
 }
 function stop(p,fast=false){
   if(p.kind==='evade')cooldown=.468
   if(fast){
     a.vx=a.vz=a.speed=a.turn=0
     if(p.kind==='slide'&&cover.held===p.q)cover.detach()
   }
   if(s.traversal===p.frame)s.traversal=null
   route=null
 }
 function emit(name,gain){
   cue(name,a,gain)
 }
 // A newly occupied landing or a vanishing support must not snap the
 // player back to either end. Brake over the last safe station. If already
 // above an intact panel, put the soles down on the actual top surface.
 function interrupt(p){
   if(p.aborted)return
   p.aborted=true;p.cancelTime=p.age;p.cancelY=a.y
   let y=floor(a.x,a.z,p.y)
   if(p.kind==='vault'&&(p.body.mask&WALK)&&p.body.ref?.active!==false&&
      penetration(a.x,a.z,radius,p.body,p.y+.67))y=p.top
   p.surface=y
   p.duration=p.age+Math.max(.178,Math.abs(y-a.y)/3.74+.087)
   p.frame.duration=p.duration
   p.cancelPhase=p.frame.phase
   if(p.kind==='slide'&&cover.held===p.q)cover.detach()
 }
 function abortStep(p){
   if(p.kind==='vault'&&p.surface===p.top&&(!p.body.mask||p.body.ref?.active===false)){
      p.frame.lost=true
      p.surface=floor(a.x,a.z,p.y)
      p.cancelY=a.y;p.cancelTime=p.age;p.cancelPhase=p.frame.phase;p.cancelBlend=p.frame.cancel
      p.duration=p.age+Math.max(.178,Math.abs(p.surface-a.y)/3.74+.087)
      p.frame.duration=p.duration
   }
   const u=sat((p.age-p.cancelTime)/(p.duration-p.cancelTime))
   a.y=lerp(p.cancelY,p.surface,ease(0,1,u));a.grounded=u>=.999||Math.abs(p.cancelY-p.surface)<.002
   p.frame.cancel=lerp(p.cancelBlend||0,1,ease(.02,1,u))
   p.frame.phase=lerp(p.cancelPhase,1,u)
   p.frame.elapsed=p.age
   p.frame.lift=Math.max(0,a.y-p.y)
   if(p.kind==='vault')p.frame.top=p.top-a.y-visual(a.x,a.z,a.y)
   p.frame.lock=u<.86
 }
 // A hit remains effective in flight. Once combat hands the body to the
 // fall solver, finish vertical contact over the last physical support
 // instead of freezing the standing root at the height of the leap.
 function settle(dt){
   if(!arena||!s.downed)return
   const y=arena.bounds.y
   let support=y
   for(const b of arena.space.boxes){
      const top=b.y+b.h
      if(top<=support||top>y+1.165||!(b.mask&WALK))continue
      if(penetration(a.x,a.z,radius-.0001,b,y+.54))support=top
   }
   if(a.y<support)a.y=Math.min(support,a.y+dt*3.3)
   else if(a.y>support){
      a.vy=Math.min(0,a.vy)-17.7*dt
      a.y=Math.max(support,a.y+a.vy*dt)
   }
   a.grounded=Math.abs(a.y-support)<1e-6
   if(a.grounded)a.vy=0
 }
 function advance(p,h,input){
   if(p.kind!=='vault'||p.aborted)h=Math.min(h,p.duration-p.age)
   if(h<=0)return
   p.age+=h
   if(p.aborted){abortStep(p);return}
   const pt=sample(p,p.age)
   const vault=p.kind==='vault',sliding=p.kind==='slide'
   if(sliding){
      if(!input.sprint)p.q.carrySprint=false
      p.away=input.fwd<-.4?p.away+h:0
      if(p.away>.137||!p.q.carrySprint&&input.sprint&&Math.hypot(input.fwd,input.side)>.26||
         Math.abs(wrap(view.yaw-p.yaw))>1.318){
         interrupt(p);return
      }
   }
   if(sliding&&(cover.held!==p.q||!p.q.box.active||p.q.box.fuse)||
      vault&&p.age<p.wind&&(!p.body.mask||p.body.ref?.active===false||p.body.ref?.fuse)){
     interrupt(p);return
   }
   // Once airborne, a destroyed panel no longer supplies a palm reaction.
   if(vault&&(!p.body.mask||p.body.ref?.active===false))p.frame.lost=true
   let d=pt.d
   if(vault&&p.age>p.end){
     const along=input.fwd*Math.cos(view.yaw-p.yaw)+input.side*Math.sin(view.yaw-p.yaw)
     const speed=clamp(along,0,1)*(input.sprint?5.64:3.63)
     const elapsed=Math.min(h,p.age-p.end)
     const before=p.runOut??1.57
     p.runOut=toward(before,speed,elapsed*18)
     const acceleration=Math.abs(before-p.runOut)/18
     p.tail+=p.runOut*elapsed+.5*(before-p.runOut)*acceleration
     d+=p.tail
   }
   const u=pt.u,f=p.frame
   const {x,z}=pathPoint(p,d,p.age)
   const ground=floor(x,z,p.y)
   const bottom=ground+pt.bottom
   const start=floor(a.x,a.z,p.y)+p.bottom
   if(!inside(x,z,radius)||Math.abs(ground-p.y)>(vault?.098:.173)||occupied(x,z,ground,.014)){
     interrupt(p);return
   }
   const body={x:a.x,z:a.z,y:start,grounded:a.grounded,radius}
   const hit=world.move(body,{x:x-body.x,y:bottom-start,z:z-body.z},
     {radius,height:Math.max(.91,headroom+pt.lift-pt.bottom),mask:WALK})
   if(hit.blocked||hit.ceiling||Math.hypot(body.x-x,body.z-z)>.002||Math.abs(body.y-bottom)>.014){
     interrupt(p);return
   }
   p.distance=d;p.bottom=pt.bottom
   a.x=body.x;a.z=body.z;a.y=body.y-pt.bottom+pt.lift
   a.grounded=pt.lift<1e-6
   const yaw=sliding||vault&&p.age<p.end?p.yaw:view.yaw
   a.yaw=turn(a.yaw,yaw,h*(vault&&p.age<p.wind?6.66:5.24))
   const cs=Math.cos(a.yaw),sn=Math.sin(a.yaw)
   Object.assign(f,{phase:sat(p.age/p.duration),elapsed:p.age,u,dist:d,remaining:p.length-d,
     lift:pt.lift,localX:p.dx*cs-p.dz*sn,localZ:p.dx*sn+p.dz*cs,grounded:a.grounded})
   if(vault){
     f.lock=p.age<p.end+.121
     f.prep=sat(p.age/p.wind);f.recover=sat((p.age-p.end)/.232)
     f.near=p.near-d;f.top=p.top-(a.y+visual(a.x,a.z,a.y))
     f.offset=p.side;f.span=p.half
     if(p.age>=p.wind-.024&&!p.caught&&!f.lost){
       emit(p.body.kind==='crate'?'wallTimber':'wallConcrete',.35);p.caught=true
     }
   }else if(sliding){
     const q=p.q
     p.path.elapsed=p.age;p.path.progress=d
     p.path.speed=p.speed*(1-sat((p.age-p.coast)/p.brake))**(p.friction||1)
     q.elapsed=q.age=p.age
     q.weight=ease(p.end-.216,p.duration-.047,p.age)
     q.dist=(q.x-a.x)*q.nx+(q.z-a.z)*q.nz
     q.edge=q.span-Math.abs((q.x-a.x)*q.rx+(q.z-a.z)*q.rz)
     q.state=p.age<p.coast?'approach':'brake'
     f.lock=p.age<p.duration-.071
     f.drag=(p.age-p.coast)/p.brake
     f.blend=q.weight;f.low=q.low;f.clearance=q.dist
     if(f.drag>.134&&!p.caught){emit('wallCloth',.62);p.caught=true}
   }else{
     f.lock=p.age<p.end+.012
     f.prep=p.wind?sat(p.age/p.wind):1
     f.recover=sat((p.age-p.end)/.116)
     f.length=p.length
     if(!p.caught&&u>.051){emit('wallCloth',.414);p.caught=true}
   }
 }
 function update(dt,input=zero){
   if(!(dt>0))return !!route
   cooldown=Math.max(0,cooldown-dt);refresh-=dt
   if(s.downed||a.status&&a.status!=='free'){reset();return false}
   if(!route){
     const op=pending
     pending=null
     if(!a.grounded||s.active&&(s.loading||s.swap>=0||s.reload>=0)||s.inspect)return false
     const automatic=!arena&&input.jump&&input.fwd>.36
     let p
     if(op==='vault'||automatic)p=findVault()
     if(op==='evade'&&!cooldown)p=evade(input)
     if(!p&&op)notice(op==='vault'?'面向矮掩体，确认另一侧有落脚位置':cooldown?'正在收步':'闪避方向受阻',.93)
     if(!p&&arena)p=slide(input)
     if(!p)return false
     start(p)
   }
   const p=route,old={x:a.x,y:a.y,z:a.z,yaw:a.yaw,ground:a.grounded}
   // Release the actual held post through its normal retract curve. Do not
   // retain a stale cover pose or interpolate from a detached stance.
   if(cover?.held?.mode==='release')cover.update(p.frame.fromPost?dt*.703:dt,zero,zero)
   const n=Math.ceil(dt*120-1e-7)
   for(let i=0;i<n;i++)advance(p,dt/n,input)
   a.vx=(a.x-old.x)/dt;a.vz=(a.z-old.z)/dt;a.vy=(a.y-old.y)/dt
   a.turn=wrap(a.yaw-old.yaw)/dt;a.speed=Math.hypot(a.vx,a.vz)
   a.land=!old.ground&&a.grounded?.175:Math.max(0,(a.land||0)-dt)
   if(a.land===.175)emit('sole',p.kind==='vault'?.68:.46)
   if(a.grounded)a.vy=0
   if(p.kind==='slide')p.q.slide=a.vx*p.q.rx+a.vz*p.q.rz
   a.buffer=a.coyote=0
   setMotion(a,!a.grounded?'jump':a.speed<.048?'idle':a.speed<2.31?'walk':a.speed>4.61?'sprint':'run',dt)
   if(p.age>=p.duration-1e-8)stop(p,p.aborted)
   return true
 }
 return {request,update,reset,settle,get active(){return !!route},get cooldown(){return cooldown},
    get available(){
       if(route||s.downed||s.reload>=0||s.swap>=0||s.loading||!a.grounded)return false
       if(!cache||refresh<=0||cache.rev!==arena?.revision||cache.post!==cover?.held){
          cache={yes:!!findVault(),post:cover?.held,rev:arena?.revision};refresh=.092
       }
       return cache.yes
    }}
}
