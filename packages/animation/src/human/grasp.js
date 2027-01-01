import {Vector3,Quaternion} from 'three'
import {clamp,smoothstep} from '@arcforge2/core'
const V=()=>new Vector3(),Q=()=>new Quaternion()

// Geometry is expressed in the tool and palm frames. The lead palm
// carries a rigid load. The other hand may approach, latch, overload
// or release. A position constraint does not lock the supporting wrist.
export function createGrasp(spec){
 const {primary:a,secondary:b,center,mass,inertia}=spec
 const lead='hand'+a.side,off='hand'+b.side
 if(lead===off)throw Error('The two grasps need distinct anchors')
 const frame=a.rotation.clone().invert()
 const inside=pt=>pt.clone().sub(a.point).applyQuaternion(frame).add(a.local)
 const origin=inside(V()),at=inside(b.point)
 const mount={position:V(),rotation:Q()},desired={position:V(),rotation:Q()}
 const forward=V(),palm=V(),other=V()
 const load={body:lead,frame,inertia,at:inside(center),mass:0}
 const link={body:off,local:b.local,other:lead,at,maxForce:0,stiffness:spec.stiffness??68000,damping:spec.damping??237}
 const scene={floor:0,friction:.89,load,links:[link]}
 const status={gap:0,weight:0,closure:0,active:false,attached:false,overload:false,force:0}
 let blend=0,pressure=0,grip=0,age=0
 function read(rig){
    const A=rig.byName[lead],B=rig.byName[off]
    rig.point(A,origin,mount.position)
    mount.rotation.copy(A.q).multiply(frame)
    rig.point(A,at,palm)
    rig.point(B,b.local,other)
    status.gap=palm.distanceTo(other)
    return mount
 }
 function advance(body,dt,enabled=true,support=true){
    read(body.rig)
    const target=enabled?1:0
    blend+=clamp(target-blend,-dt/.594,dt/.651)
    const on=blend>.00001
    status.active=on
    const w=status.weight=smoothstep(.001,.999,blend)
    load.mass=mass*smoothstep(.55,.968,blend)
    // A newly fitted or forming prop must not appear at full collision
    // depth halfway through an existing forearm. Lead with clearance
    // planning, then continuously bring the real surface into contact.
    load.clearance=smoothstep(.14,.718,blend)
    load.contact=smoothstep(.398,.908,blend)
    const force=body.sim.links[0]
    status.force=force?.force.length()||0
    if(!enabled||!support||status.gap>.078){pressure=0;status.attached=false}
    if(force?.limited)age+=dt
    else age=Math.max(0,age-dt*2)
    if(age>.058){status.overload=true;status.attached=false;pressure=0}
    if(!enabled||!support)status.overload=false
    if(!status.overload&&support&&enabled&&w>.885&&status.gap<.041)status.attached=true
    pressure=clamp(pressure+(status.attached?1:-1)*dt/.104,0,1)
    link.maxForce=(spec.maxForce??139)*smoothstep(0,1,pressure)
    grip+=clamp((support?w:0)-grip,-dt/.34,dt/.36)
    status.closure=grip
    return scene
 }
 function manipulate(k,cmd,goals){
    spec.place(k,cmd,desired,goals)
    const hands={}
    for(const [socket,amount] of [[a,status.weight],[b,grip]]){
       if(amount<.00001)continue
       const x=socket.side,main=socket===a
       const position=socket.point.clone().applyQuaternion(desired.rotation).add(desired.position)
       const rotation=desired.rotation.clone().multiply(socket.rotation)
       const home=k.point(k.byName['hand'+x],socket.local)
       const arc=Math.sin(Math.PI*amount)
       forward.set(0,0,.133*arc).applyQuaternion(k.byName.chest.q)
       position.lerp(home,1-amount).add(forward)
       hands[x]={local:socket.local,position,rotation,weight:amount,
         stiffness:socket.stiffness??(main?40:14),orient:socket.orient??(main?2.7:.081)}
    }
    if(grip>.56){
       goals.push({body:off,local:b.local,relativeTo:lead,position:at,weight:(spec.coupling??92)*smoothstep(.56,1,grip)})
    }
    return hands
 }
 function reset(){
    blend=pressure=grip=age=0
    load.mass=load.clearance=load.contact=link.maxForce=0
    status.weight=status.closure=status.force=status.gap=0
    status.active=status.attached=status.overload=false
 }
 return {advance,manipulate,reset,read,inside,scene,link,load,desired,mount,status}
}