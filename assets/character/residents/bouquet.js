// Full palm contact on the lower binding, with an independent upper
// supporting hand. Shoulder, elbow, wrist and fingers use the actor's IK.
import * as T from 'three'
import {V,Q,up,ramp,ease,material} from './tailor.js'
import {palm} from './choreography.js'
import {gripFit} from './cylindrical.js'
import {cutBouquet,bouquetBones} from './florist.js'
import {queueShape} from './thread/bakery.js'
const allowed=new Set(['idle','walk','run','sprint','jog'])
export function bouquetKind(state){
 const n=state.bouquet
 if(!(n===1||n===2||n===3))return 0
 if(state.umbrella>0||state.prop||state.holdCup||state.gesture||state.transfer||state.baseMode==='sit')return 0
 return allowed.has(state.mode||'idle')?n:0
}
const stock=new Map(),identity=new T.Matrix4()
let leases=0
const keyFor=(kind,lod)=>'bouquet:'+kind+'/'+lod
function receive(id,lod,parts){
 const g=parts[0].mesh
 if(!leases||stock.has(id)){g.dispose();return}
 stock.set(id,g)
}
function shape(kind,lod,stream){
 const id=keyFor(kind,lod)
 if(stock.has(id))return stock.get(id)
 if(stream&&lod<2&&queueShape(id,{bouquetKind:kind},{},lod,-27+lod,receive)){
    return stock.get(keyFor(kind,1))||shape(kind,2,false)
 }
 const g=cutBouquet(kind,lod)
 stock.set(id,g)
 return g
}
export function bouquetStats(){
 let bytes=0,triangles=0
 for(const g of stock.values()){
   for(const attr of Object.values(g.attributes))bytes+=attr.array.byteLength
   bytes+=g.index.array.byteLength;triangles+=g.index.count/3
 }
 return {leases,geometries:stock.size,bytes,triangles}
}
const rot=new T.Euler(),at=V(),fp=V(0,.072,0),bow=V(0,.123,.087)
function spin(chain,n,pivot,x,z,y=0){
 const b=chain[n]
 b.matrix.makeRotationFromEuler(rot.set(x,y,z,'YXZ'))
 at.copy(pivot).applyMatrix4(b.matrix).sub(pivot).negate()
 b.matrix.setPosition(at);b.matrixWorldNeedsUpdate=true
}
class Arrangement{
 constructor(parent,kind,lod,stream){
   const group=this.root=new T.Group()
   this.stream=stream
   this.kind=kind;this.lod=lod
   this.chain=bouquetBones.map(name=>{
      const b=new T.Bone();b.name='bouquet.'+name
      b.matrixAutoUpdate=false;group.add(b);return b
   })
   this.skeleton=new T.Skeleton(this.chain,this.chain.map(()=>identity.clone()))
   this.night={value:0}
   const cloth=material('details',false,this.night)
   this.mesh=new T.SkinnedMesh(shape(kind,lod,stream),cloth)
   this.pending=!stock.has(keyFor(kind,lod))
   this.mesh.name='Flower studio / '+kind;group.name='Baixi / bouquet'
   this.mesh.frustumCulled=false;this.mesh.receiveShadow=true
   this.mesh.bind(this.skeleton,identity)
   group.add(this.mesh);parent.add(group)
   this.rx=this.rz=this.vx=this.vz=0
   leases++
 }
 animate(dt,t,pitch,roll,speed,turn,stride,lift){
    if(this.lod===2)return
    const drive=.017*Math.sin(3.21*t)+.021*speed*stride-.121*lift
    const rock=.074*turn+.027*speed*Math.sin(2.37*t)
    const steps=Math.max(1,Math.ceil(dt/.016)),h=dt/steps
    for(let i=0;i<steps;i++){
      this.vx+=h*(127*(drive-this.rx)-10.31*this.vx)
      this.vz+=h*(141*(rock-this.rz)-11.94*this.vz)
      this.rx+=this.vx*h;this.rz+=this.vz*h
    }
    const x=this.rx,z=this.rz
    for(let i=0;i<4;i++){
       const phase=1.511*i+3.857*t
       spin(this.chain,1+i,fp,x*(.547+.11*i)+.012*Math.sin(phase),
           z*(.403+.096*i)+.011*Math.cos(phase),.017*Math.sin(phase+.11))
    }
    // Ribbon tails remain weighted down as the flowers tilt outward.
    for(const i of [0,1]){
       const f=1+i*.34
       spin(this.chain,5+i,bow,-.512*pitch+f*x-.087+.154*speed,
         -.685*roll+.716*z*f+.071*Math.sin(3.76*t+.871*i))
    }
 }
 mount(point,rotation,scale,lod,night,shadow,primary=false){
    if(lod!==this.lod||this.pending){
       this.lod=lod
       // A photographer or deterministic replay can advance many poses
       // in the same task. A worker result cannot arrive during that task.
       // Resolve the final shape before the first visible player frame.
       const blocking=primary&&scale>.00001
       this.mesh.geometry=shape(this.kind,lod,this.stream&&!blocking)
       this.pending=!stock.has(keyFor(this.kind,lod))
    }
    this.root.visible=scale>.00001
    this.root.position.copy(point);this.root.quaternion.copy(rotation)
    this.root.scale.setScalar(Math.max(.0001,scale))
    this.mesh.userData.residentTier=lod
    this.mesh.castShadow=!!shadow&&lod<2
    this.night.value=night||0
 }
 dispose(){
    this.root.removeFromParent();this.skeleton.dispose();this.mesh.material.dispose()
    if(!--leases){
       for(const g of stock.values())g.dispose()
       stock.clear()
    }
 }
}
const limit=(v,k)=>Math.max(-k,Math.min(k,v))
const weight=(dt,r)=>1-Math.exp(-dt*r)
const spring=(dt,prev,next,r)=>ease(prev,next,weight(dt,r))
const digits=[[.963,.967,1.014,1.039,1.068],[.944,.941,.98,1.022,1.049]]
const target=V()
export class Bouquet{
 constructor(parent,kind,profile=null,lod=0,stream=true){
   this.profile=profile
   this.kind=kind
   this.flowers=new Arrangement(parent,kind,lod,stream)
   this.side=profile?.commuter?1:-1
   this.solo=!!profile?.commuter
   this.lower=this.side>0?1:0
   this.pin=V();this.center=V();this.q=Q();this.axis=V()
   this.time=0;this.turn=0;this.speed=0;this.ready=false
   this.wrist=Q();this.euler=new T.Euler()
   this.beat=0;this.separate=0;this.sleep=false;this.released=false
   this.hands=[-1,1].map(s=>({
      s,primary:s===this.side,centre:V(),axis:V(),anchor:V(),
      pole:V(.711*s,-1.148,-.375),...gripFit(profile,s)
   }))
 }
 sample(head,dt,clock,state){
   dt=Math.min(.115,Math.max(.000001,dt))
   this.time+=dt
   const v=state.speed??Math.hypot(state.side||0,state.forward||0)
   const turn=this.turn=spring(dt,this.turn,limit(state.turn||0,4.9),12.64)
   const speed=this.speed=spring(dt,this.speed,v,13.68)
   const running=ramp(1.631,4.911,speed)
   // Hysteresis makes every sustained speed a stable, fully held pose.
   // Shoulder transfer and finger opening have separate windows.
   if(speed>4.774)this.released=true
   if(speed<4.277)this.released=false
   if(!this.ready&&v>4.774){this.released=true;this.separate=1}
   this.separate+=limit((this.released?1:0)-this.separate,dt/.427)
   const single=this.solo?1:ramp(.0,1.,this.separate)
   const move=ramp(.31,1.436,speed)*(1.-single)
   const side=this.side,seed=this.profile?.seed||0
   const t=this.time,carry=ramp(.174,.716,t)
   const gather=ramp(.003,.241,t)
   const phase=clock*1.781+seed*.317
   this.beat+=dt*(1.37+5.62*ramp(.0,1.41,speed)+2.42*running)
   const stride=Math.sin(this.beat+seed*.11)
   const pitch=.371+.123*(1.-carry)+.108*running+.011*Math.sin(phase)+.013*stride
   const roll=-side*(.337+.103*move+.196*single+.033*Math.sin(phase*.839))-.022*turn
   const yaw=-side*.09+.033*Math.sin(phase*.667)
   const x=side*(.085+.02*move+.083*single+.009*Math.sin(phase))+.509*head.x
   const dy=limit(head.y-1.608,.178)
   const y=1.094+.038*running+.054*(1.-carry)+.638*dy+.009*Math.sin(phase)
   const z=.337+.046*(1.-carry)+.819*head.z+.021*running+.006*stride
   const speedUp=this.ready?weight(dt,18.87):1
   this.center.lerp(target.set(x,y,z),speedUp)
   this.q.slerp(this.wrist.setFromEuler(this.euler.set(pitch,yaw,roll,'YXZ')),speedUp)
   this.axis.copy(up).applyQuaternion(this.q)
   this.scale=ramp(.079,.267,t)
   for(const h of this.hands){
      h.grip=h.primary?gather:(this.solo?0:1.-this.separate)*Math.max(0,Math.min(1,(t-.086)/.464))
      h.weight=h.primary?gather:ramp(.0,.82,h.grip)
      h.curl=h.primary?1.:ramp(.759,1.,h.grip)
      h.close=h.primary?.989:.967
      const off=h.primary?ease(-.055,-.002,single):.041
      h.anchor.set(h.primary||this.profile?0:.0018*h.s,off,.0).applyQuaternion(this.q)
      h.centre.copy(this.center).add(h.anchor)
      h.axis.copy(this.axis)
   }
   this.flowers.animate(dt,clock,pitch,roll,running,turn,stride,gather*(1.-carry))
   this.ready=true;this.sleep=false
 }
 replace(kind){
   if(this.kind===kind)return
   this.kind=this.flowers.kind=kind
   this.flowers.mesh.name='Flower studio / '+kind
   this.flowers.pending=true
 }
 advance(dt,state){
   this.dt=dt;this.state=state;this.sleep=true
 }
 goal(actor,s,clock){
    if(this.sleep){
       const head=actor.rig.bones.head
       const eye=at.set(.0,.146,.008).applyQuaternion(head.q).add(head.pos)
       this.sample(eye,this.dt,this.state.clock??clock,this.state)
    }
    const hand=this.hands[s>0?1:0]
    if(hand.weight<.00001)return null
    const q=this.wrist.setFromEuler(this.euler.set(-1.605,-s*.594,0,'YXZ')).premultiply(this.q)
    const digits=hand.curl===1?hand.fingers:hand.fingers.map(n=>ease(.137,n,hand.curl))
    const g=palm(s,hand.centre,q,1,hand.close,{offset:hand.offset,pole:hand.pole,axis:hand.axis,
       spread:.004,thumb:.506,fingers:digits})
    g.thenar=hand.curl===1?hand.thumb:hand.thumb.map((x,i)=>ease([-.134,.31,1.289,.226][i],x,hand.curl))
    if(!hand.primary&&hand.weight<1){
       const side=1.-Math.exp(-12.*(1.-hand.weight))
       // The clerk's waiting pose has crossed hands. Route the supporting
       // wrist around the paper before bringing the fingertips together.
       const distance=this.profile.clerk?.164:.062
       g.wrist.addScaledVector(target.set(s*distance,0,.035).applyQuaternion(this.q),side)
    }
    g.flower=true
    return {grip:g,weight:hand.weight}
 }
 follow(bones,lod,night,shadow){
    const arm=bones['hand'+this.side],h=this.hands[this.lower]
    this.pin.copy(h.offset).applyQuaternion(arm.q).add(arm.pos).sub(h.anchor)
    this.flowers.mount(this.pin,this.q,this.scale,lod,night,shadow)
 }
 hero(actor,state){
    let oldY,oldZ
    const beforeGrip=(pose,targets,dt)=>{
       state.beforeGrip?.(pose,targets,dt)
       this.sample(pose.head,dt,state.clock??actor.driver.clock,state)
       const socket=actor.grip.socket
       oldY=socket.y;oldZ=socket.z
       const active=this.hands[0].weight
       socket.y=ease(oldY,-.0635,active)
       socket.z=ease(oldZ,.04,active)
       for(let i=0;i<2;i++){
          const h=this.hands[i],station=targets[i],f=h.weight
          if(f<.00001)continue
          station.point.lerp(h.centre,f)
          if(!h.primary&&f<1){
             // Move the wrist outward before the support fingers let go,
             // clear of both the stems and the folded edge of the paper.
             const open=(1.-Math.exp(-13.27*(1.-f)))*ramp(.0,.716,f)
             station.point.addScaledVector(target.set(.061,.026,.058).applyQuaternion(this.q),open)
          }
          station.axis.lerp(h.axis,f)
          if(station.axis.lengthSq()<.0001)station.axis.copy(h.axis)
          station.axis.normalize()
          station.pole.lerp(h.pole,f)
          station.away*=1.-f
          station.close=ease(station.close,h.close,f)
       }
    }
    const afterGrip=(pose,dt)=>{
       actor.grip.socket.y=oldY;actor.grip.socket.z=oldZ
       state.afterGrip?.(pose,dt)
       for(let i=0;i<2;i++){
          const h=this.hands[i],hand=pose.contacts[i],t=h.weight
          if(t<.0001)continue
          hand.fingerPose={curl:digits[i].map((value,n)=>ease(hand.close,ease(n===0?.724:.143,value,h.curl),t)),spread:.008*t,thumb:.093*t}
       }
       this.pin.copy(pose.contacts[this.lower].centre).sub(this.hands[this.lower].anchor)
       this.flowers.mount(this.pin,this.q,this.scale,0,state.night,true,true)
    }
    return {...state,beforeGrip,afterGrip}
 }
 dispose(){this.flowers.dispose()}
}
// An explicit stow event removes the object immediately. Hands return
// to the moving free-walk targets without a one-frame wrist jump.
export function stowBouquet(actor,bunch){
 const prev=actor.pose?.contacts
 if(!prev||bunch.time<.051)return null
 const points=prev.map((c,i)=>{
    const arm=i?actor.pose.o:actor.pose.a
    return {centre:c.centre.clone(),axis:c.axis.clone(),pole:c.elbow.clone().sub(arm.sh).normalize(),
       close:c.close,occupied:bunch.hands[i].weight>.011}
 })
 let age=0
 return (state,dt)=>{
    if(!allowed.has(state.mode||'idle')||state.transfer||state.holdCup||state.prop||state.gesture)return null
    age+=Math.max(.0001,Math.min(.108,dt))
    if(age>=.294)return null
    const beforeGrip=(p,targets,h)=>{
       state.beforeGrip?.(p,targets,h)
       for(let i=0;i<2;i++){
          const src=points[i],g=targets[i]
          if(!src.occupied)continue
          const w=1.-ramp(.015*i,.278+.016*i,age)
          g.point.lerp(src.centre,w)
          g.axis.lerp(src.axis,w)
          if(g.axis.lengthSq()<.0001)g.axis.copy(src.axis)
          g.axis.normalize()
          g.pole.lerp(src.pole,w)
          g.away*=1.-w
          g.close=ease(g.close,src.close,w)
       }
    }
    return {...state,beforeGrip}
 }
}
