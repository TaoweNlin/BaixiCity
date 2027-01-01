import {Matrix4,Vector3} from 'three'

// Read both live rigs in metres. The street pose can be newer than
// bone.matrixWorld, particularly for a pedestrian behind the camera.
const point=new Vector3(),poseMatrix=new Matrix4()
function worldJoint(rig,index){
 const pose=rig.bxStreetPose
 return pose?.pending?poseMatrix.multiplyMatrices(pose.parent,pose.data[index].matrix):rig.bones[index].matrixWorld
}
function body(rig){
 const bones=new Map(rig.bones.map((b,i)=>[b.name,i]))
 const resident=bones.has('hip'),joint=(a,b)=>bones.get(resident?b:a)
 const hip=joint('Hips','hip'),head=bones.get('Head')??bones.get('head'),chest=joint('Chest','chest')
 if(hip==null||head==null||chest==null)return null
 const links=[]
 const link=(a,b,r,s=r,y=0,z=0,h=0,k=0)=>{
   if(a!=null&&b!=null)links.push({a,b,r,s,y,z,h,k})
 }
 link(hip,chest,.154,.141)
 link(chest,head,.148,.072)
 // The resident head joint is below the eyes, the lead's is centred.
 link(head,head,.117,.126,resident?.054:-.027,.008,resident?.106:.033,.003)
 if(!resident){
   const strand=(a,b,r,s)=>link(bones.get(a),bones.get(b),r,s)
   strand('HairTie','HairTip',.049,.054)
   strand('HairTip','HairMainD',.054,.068)
   strand('HairMainD','HairMainF',.068,.056)
   strand('HairMainF','HairMainG',.056,.038)
   strand('HairRightB','HairRightD',.041,.039)
   strand('HairRightD','HairRightE',.039,.026)
   strand('HairLeftB','HairLeftD',.041,.042)
   strand('HairLeftD','HairLeftF',.042,.027)
   strand('HairRibbonB','HairRibbonD',.022,.019)
   strand('HairRibbonD','HairRibbonE',.019,.016)
   // Endpoints past the last joint follow the last segment's inertia.
   for(const [name,y,z,r] of [['HairMainG',-.060,-.049,.038],['HairRightE',-.077,-.061,.026],
     ['HairLeftF',-.049,-.074,.027],['HairRibbonE',-.029,-.082,.016]]){
     link(bones.get(name),bones.get(name),r,.009,0,0,y,z)
   }
 }
 for(const side of [-1,1]){
   const arm=side===1?'Left':'Right'
   const upper=joint(arm+'UpperArm','arm'+side)??bones.get('upper'+side)
   const elbow=joint(arm+'LowerArm','elbow'+side)
   const hand=joint(arm+'Hand','hand'+side)
   const thigh=joint(arm+'UpperLeg','thigh'+side)
   const knee=joint(arm+'LowerLeg','knee'+side)
   const ankle=joint(arm+'Foot','foot'+side)
   link(chest,upper,.117,.072)
   link(upper,elbow,.071,.047)
   link(elbow,hand,.049,.036)
   link(hand,hand,.041,.037,0,0,-.088,0)
   link(thigh,knee,.092,.064)
   link(knee,ankle,.066,.044)
   if(resident)link(ankle,ankle,.047,.052,-.031,-.023,-.036,.137)
   else{
     // Split sole and toe at the shoe's roll point. The toe lifts as
     // the ankle rotates, while the heel stays under the trouser leg.
     link(ankle,ankle,.052,.047,-.026,-.019,-.034,.094)
     link(ankle,ankle,.048,.039,-.035,.096,-.033,.163)
   }
 }
 const shape=new Float32Array(16*links.length)
 return {rig,hip,links,lead:bones.has('HairMainG'),center:new Vector3(),shape,joints:jointPlan(links,shape)}
}
// Multiple capsules share a joint, and several share the same endpoint.
// Group their destination slots once. Keep the original per-link offsets
// and radii, including both toe rolls, the skull and every hair strand.
function jointPlan(links,shape){
 const joints=[],byIndex=[]
 function add(i,at,y,z,r){
   let entry=byIndex[i]
   if(!entry){entry=byIndex[i]={i,ends:[]};joints.push(entry)}
   const list=entry.ends,prior=list[list.length-1]
   list.push({at,y,z,r,move:!prior||prior.y!==y||prior.z!==z})
 }
 for(let j=0;j<links.length;j++){
   const link=links[j],at=j*16
   add(link.a,at,link.y,link.z,link.r)
   add(link.b,at+4,link.h,link.k,link.s)
   shape[at+13]=1
 }
 return joints
}
export function articulate(b){
 const {rig,shape}=b
 const joints=b.joints??=jointPlan(b.links,shape)
 const pose=rig.bxStreetPose,pending=pose?.pending
 // No temporal cache. Fetch the current full precision pose even when the
 // skinned colour pass is culled or an animation update is still pending.
 for(let k=0;k<joints.length;k++){
   const {i,ends}=joints[k]
   const m=pending?poseMatrix.multiplyMatrices(pose.parent,pose.data[i].matrix):rig.bones[i].matrixWorld
   const scale=m.getMaxScaleOnAxis()
   for(let j=0;j<ends.length;j++){
     const e=ends[j],at=e.at
     if(e.move)point.set(0,e.y,e.z).applyMatrix4(m)
     shape[at]=point.x;shape[at+1]=point.y;shape[at+2]=point.z;shape[at+3]=e.r*scale
   }
 }
 b.ready=true
 return shape
}

// Reuse the existing swept-section hull, including the hinged driver's
// door. Its world transform follows suspension, steering and roll. The
// lamp owner is excluded only from its own forward and rear projections.
function vehicles(cache,sockets,eye){
 if(!sockets||cache.seen.has(sockets))return
 cache.seen.add(sockets)
 const group=(sockets.left??sockets.right)?.parent?.parent
 if(!group?.visible||group.parent?.visible===false)return
 let bodies=cache.fleet.get(sockets)
 if(!bodies){
   bodies=[]
   for(const o of group.children){
     if(o.userData?.shadowOnly&&o.geometry?.boundingSphere){
       bodies.push(o)
       for(const p of o.children)if(p.userData?.shadowOnly&&p.geometry?.boundingSphere)bodies.push(p)
     }
   }
   cache.fleet.set(sockets,bodies)
 }
 for(const mesh of bodies){
   if(!mesh.visible||!mesh.parent?.visible)continue
   const sphere=mesh.geometry.boundingSphere
   point.copy(sphere.center).applyMatrix4(mesh.matrixWorld)
   const radius=sphere.radius*mesh.matrixWorld.getMaxScaleOnAxis()
   if(point.distanceToSquared(eye)>(39+radius)**2)continue
   let item=cache.hulls.get(mesh)
   if(!item){
     item={center:new Vector3(),mesh,sockets}
     cache.hulls.set(mesh,item)
   }
   item.center.copy(point);item.radius=radius
   cache.cars.push(item)
 }
}

export class LocalCasters{
 constructor(){
   this.seen=new Set()
   this.rigs=new WeakMap();this.fleet=new WeakMap();this.hulls=new WeakMap()
   this.people=[];this.cars=[];this.fixed=[]
   this.origin=new Vector3(Infinity,0,0)
 }
 collect(frame,city,pairs,living,world){
   const {eye}=frame
   this.seen.clear()
   this.people.length=this.cars.length=0
   // Adjacent garments reuse the same skeleton. Only remember a rig after
   // a visible caster has been accepted; the first garment can be hidden.
   let prior=null
   for(const m of living){
     const rig=m.skeleton
     if(!rig||rig===prior||m.visible===false||m.material?.visible===false||m.userData?.bxNoShadow)continue
     prior=rig
     if(this.seen.has(rig))continue
     this.seen.add(rig)
     let b=this.rigs.get(rig)
     if(b===undefined){b=body(rig);this.rigs.set(rig,b)}
     if(!b)continue
     const hip=worldJoint(rig,b.hip)
     b.center.setFromMatrixPosition(hip)
     b.distance=b.center.distanceToSquared(eye)
     if(b.distance>39*39)continue
     b.radius=1.23*hip.getMaxScaleOnAxis()
     b.ready=false
     this.people.push(b)
   }
   this.people.sort(nearFirst)
   for(const sockets of pairs)vehicles(this,sockets,eye)
   // Daytime and parked player vehicles may have both lamps off.
   for(const p of frame.scene?.children??[])vehicles(this,p.userData?.headlights,eye)
   for(const c of city.traffic?.cars??[]){
     if(c.root?.visible)vehicles(this,c.root.userData?.headlights,eye)
   }
   this.seen.clear()
   // Reuse the GI survey and its spatial index. Inset opaque boxes so
   // that the receiver surface is outside its own conservative proxy.
   if(world!==this.world||this.origin.distanceToSquared(eye)>36){
     this.world=world
     this.origin.copy(eye)
     this.fixed.length=0
     const sample=world?.local?.(eye.x,eye.y,eye.z,43,1024)
     for(const b of sample?.picks??[]){
       if(b.tilt||b.hh<.113||b.hw<.027||b.hd<.027||b.lamp[0]+b.lamp[1]+b.lamp[2]>.025)continue
       const x=b.hw*.985-.013,y=b.hh*.985-.013,z=b.hd*.985-.013
       const shape=new Float32Array([
         x*b.c,0,z*b.s,b.x,0,y,0,b.y,-x*b.s,0,z*b.c,b.z,0,0,0,0
       ])
       this.fixed.push({center:new Vector3(b.x,b.y,b.z),radius:Math.hypot(x,y,z),shape,b})
     }
   }
 }
}
const nearFirst=(a,b)=>Number(b.lead)-Number(a.lead)||a.distance-b.distance

export function holdsLight(b,v){
 const x=v[0]-b.x,z=v[2]-b.z
 return Math.abs(x*b.c-z*b.s)<b.hw+.119&&Math.abs(x*b.s+z*b.c)<b.hd+.119&&Math.abs(v[1]-b.y)<b.hh+.119
}

// Canonical tapered capsules. The signed Z coordinate encodes the end
// and the local rounded cap offset. Both caps meet at the same tangent.
export function capsuleShape(){
 const p=[],index=[],n=10
 const rings=[[-1.5,0],[-1.2071,.7071],[-.5,1],[.5,1],[1.2071,.7071],[1.5,0]]
 for(let i=0;i<rings.length;i++){
   const [z,r]=rings[i]
   for(let k=0;k<n;k++){
     const a=k*Math.PI*2/n
     p.push(Math.cos(a)*r,Math.sin(a)*r,z)
     const v=i*n+k,w=i*n+(k+1)%n
     if(i>1)index.push(v-n,w-n,v)
     if(i>0&&i<rings.length-1)index.push(v,w-n,w)
   }
 }
 return {vertices:new Float32Array(p),indices:new Uint16Array(index)}
}
