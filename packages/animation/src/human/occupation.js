import {Vector3,Quaternion} from 'three'
import {clamp,lerp,smoothstep} from '@arcforge2/core'

// A task can occupy the trunk, either palm, or both. The driver supplies
// poses of the sockets, never joint rotations for the final skeleton.
// Sharing a reference point lets a two-handed object move with the lead
// hand without transmitting an impossible offset into the other wrist.
export function createOccupation(k){
 const V=()=>new Vector3()
 const orient=(body)=>({body,rotation:new Quaternion(),orient:0})
 const chest={...orient('chest'),position:V(),weight:0}
 const head=orient('head')
 const pelvis={...orient('pelvis'),position:V(),weight:0,scale:[1,.57,1],angular:[1,1,1.37]}
 const arms=['R','L'].map(id=>({
    socket:{...orient('hand'+id),local:V(),position:V(),weight:0},
    pad:{...orient('hand'+id),from:k.byName['clavicle'+id].first,local:V(),
       position:V(),scale:[1,0,0],basis:[V()],weight:0,capture:.73},
    bend:{body:'fore'+id,position:V(),weight:0,from:k.byName['clavicle'+id].first}
 }))
 const link={body:'handL',local:V(),relativeTo:'handR',relativeLocal:V(),position:V(),weight:0}
 const knees=['shinR','shinL'].map(body=>({body,position:V(),scale:[0,1,0],weight:0,
    plane:{normal:new Vector3(0,1,0),cloud:[V()],height:k.profile.kneeRadius,strength:0,unilateral:true}}))
 // The lumbar and thoracic joints share a rotation budget when the
 // trunk is bearing a load. A compliant stop leaves a few degrees for
 // settling, without hard-clamping the spine after hand IK.
 const reach=42*Math.PI/180
 const back={...orient('chest'),relativeTo:'pelvis',
   cone:{radians:reach,cosHalf:Math.cos(.5*reach),weight:0}}
 const contacts=[pelvis,chest,head,back,...knees,arms[0].bend,arms[1].bend,arms[0].socket,arms[1].socket,link,arms[0].pad,arms[1].pad]
 const load=[0,0]
 function fit(p,driven,rest){
    const cue=p.humanTask
    const active=clamp(cue?.trunk??0,0,1)
    const brace=clamp(cue?.brace??0,0,1)
    const gain=active*active
    pelvis.position.copy(p.base);pelvis.rotation.copy(p.hipsQ)
    pelvis.weight=270*gain+651*brace;pelvis.orient=4.4*gain+8.9*brace
    chest.position.copy(p.chest);chest.rotation.copy(p.bodyQ)
    chest.weight=158*gain+257*brace;chest.orient=8.1*gain
    head.rotation.copy(p.headQ);head.orient=2.12*gain
    back.rotation.copy(p.hipsQ).invert().multiply(p.bodyQ)
    back.orient=5.4*gain;back.cone.weight=180*gain
    for(const [j,g] of knees.entries()){
        g.position.copy((j?p.left:p.right).knee)
        g.plane.strength=16000*gain
        const t=p.traversal
        g.plane.height=k.profile.kneeRadius
        if(t?.kind==='vault'&&!t.lost&&!t.cancel&&t.u>.055){
           // Reserve the forward arc of the whole femur. Its seed can
           // be far behind the realised kneecap at the hip twist stop.
           const hip=(j?p.left:p.right).hip
           const along=hip.x*t.localX+hip.z*t.localZ
           const gap=Math.max(t.near-along-k.profile.thigh,along-t.near-t.depth)
           const reach=smoothstep(.031,.194,t.u)*(1-smoothstep(.079,.155,gap))
           g.plane.height=lerp(g.plane.height,t.top+.081,reach)
        }
        g.weight=1850*clamp((.114-g.position.y)/.054,0,1)*brace
        if(p.travelShape?.feet[j].rear)g.weight+=3740*(p.travelShape.pressure||0)
        g.position.y=Math.max(k.profile.kneeRadius,g.position.y)
    }
    for(let j=0;j<2;j++){
       const c=p.contacts[j],{socket:g,bend:b,pad}=arms[j]
       pad.plane=null;pad.orient=pad.weight=0
       pad.scale[1]=pad.scale[2]=0
       // A hand waiting to receive a tool is still following the torso.
       // Its transported resting pose is already present in the source
       // solve. A gait-space side target can pull it across a turned chest.
       const reach=clamp(cue?.hands?.[j]??0,0,1)
       const w=load[j]=Math.max(reach,active,brace)
       rest[2+j].weight*=1-w
       if(!w){b.weight=b.tension=g.weight=g.orient=0;continue}
       g.local.copy(c.socket)
       g.position.copy(c.centre)
       if(c.goal)g.position.lerp(c.goal,Math.min(1,.025*reach/Math.max(.00001,c.gap||0)))
       g.rotation.copy(c.palm)
       const lock=cue.lock?.[j]??reach
       // A detached object can be fully supported by one palm. Its
       // position has contact priority while the wrist retains freedom
       // to roll around the grip, independent of the two-hand link.
       const held=clamp(cue.attachment?.[j]??0,0,1)
       g.weight=lerp(lerp(j?94:175,j?225:1970,lock),16300,held*held)*w*w
       g.orient=(j?.42:1.07)*(1-.62*held)*w*w
       // A palm on a surface does not carry the other hand's tool.
       // Distribute the normal reaction over its own arm and collar.
       // Keep the existing elbow, grip and joint speed constraints.
       const surface=cue.surfaces?.[j]
       if(surface){
          const {pressure:r,frame,plane}=surface
          pad.plane=plane
          pad.rotation.copy(frame)
          // With a flat palm the wall takes the normal load. The two
          // tangential axes remain free to slide as anatomy requires.
          pad.orient=1.8*r*r+4.7*surface.load
          pad.local.copy(surface.anchor)
          pad.basis[0].copy(plane.normal)
          pad.position.copy(plane.normal).multiplyScalar(plane.height)
          pad.weight=2750*surface.load
          // A vault bears weight at a fixed patch, unlike the guide
          // hand that can move along the face of a wall.
          if(surface.pin){
             pad.position.copy(surface.pin)
             pad.basis[1]=surface.tangents[0];pad.basis[2]=surface.tangents[1]
             pad.scale[1]=pad.scale[2]=.72*surface.load
             pad.weight=6100*surface.load
          }
          if(c.goal)g.position.lerp(c.goal,r)
          g.weight=lerp(g.weight,193,r)
       }
       b.position.copy(c.elbow);b.weight=4.38*w
       b.tension=65*lock*w;b.slack=.393*k.profile.upper
    }
    link.local.copy(arms[1].socket.local);link.relativeLocal.copy(arms[0].socket.local)
    link.position.subVectors(arms[1].socket.position,arms[0].socket.position)
    const coupled=cue?.lock?cue.lock[0]*cue.lock[1]:load[0]*load[1]
    link.weight=1830*coupled
    return active
 }
 return {contacts,fit,load}
}
