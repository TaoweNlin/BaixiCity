import {Vector3} from 'three'
import {capsule} from './capsule.js'

// Public targets keep their stable indices for targeting, damage feedback
// and the rig inspector. Segments are bound once, then follow solved bones.
export function playerVolumes(hero){
 const hitZones=[.156,.169,.16,.151,.137,.094,.094,.094,.094,.096,.096,
   .078,.078,.084,.084,.063,.063,.062,.062].map(radius=>Object.assign(new Vector3(),{radius}))
 const V=()=>new Vector3(),center=V()
 const volumes=[]
 const part=(i,a,b=a,r=hitZones[i].radius)=>volumes.push({index:i,a,b,size:r})
 const [head,chest,waist,pelvis,neck]=hitZones
 part(0,head)
 part(1,chest,neck,.146)
 part(1,chest,chest)
 part(2,waist,chest,.15)
 part(3,pelvis,waist,.145)
 const limbs=[0,1].map(i=>{
   const shoulder=V(),elbow=hitZones[5+i],wrist=hitZones[15+i],palm=hitZones[17+i]
   const hip=V(),knee=hitZones[7+i],ankle=V(),shoe=V()
   part(13+i,shoulder,elbow)
   part(5+i,elbow,wrist,.071)
   part(15+i,wrist,palm)
   part(9+i,hip,knee)
   part(11+i,knee,ankle)
   part(11+i,ankle,shoe,.064)
   return {hip,knee,ankle,shoe,shoulder,elbow,wrist,palm}
 })
 const root=hero.root
 const world=(out,v)=>out.copy(v).applyMatrix4(root.matrixWorld)
 function body(){
   const p=hero.pose
   root.updateWorldMatrix(true,false)
   world(head,p.head);world(chest,p.chest);world(waist,p.waist);world(pelvis,p.base)
   neck.lerpVectors(head,chest,.5)
   for(let i=0;i<2;i++){
     const leg=i?p.left:p.right,arm=i?p.o:p.a,contact=p.contacts?.[i]
     const f=limbs[i]
     world(f.hip,leg.hip);world(f.knee,leg.knee);world(f.ankle,leg.ankle)
     f.shoe.set(0,-.028,.109).applyQuaternion(leg.q).add(leg.ankle).applyMatrix4(root.matrixWorld)
     world(f.shoulder,arm.sh);world(f.elbow,contact?.elbow??arm.elbow)
     world(f.wrist,contact?.wrist??arm.hand);world(f.palm,contact?.centre??arm.hand)
     hitZones[9+i].lerpVectors(f.hip,f.knee,.48)
     hitZones[11+i].lerpVectors(f.knee,f.ankle,.45)
     hitZones[13+i].lerpVectors(f.elbow,f.shoulder,.52)
   }
   return center.lerpVectors(chest,neck,.14)
 }
 function ray(p,dir,max){
   if(center.distanceToSquared(p)>(max+2.05)**2)return null
   let index=-1,distance=max
   for(const hull of volumes){
     const t=capsule(p,dir,hull)
     if(t<distance){index=hull.index;distance=t}
   }
   return index<0?null:{index,distance}
 }
 // Re-read here for timer-driven explosions that can occur before this
 // tick's volley update. Do not infer exposure from a crouch flag.
 function exposure(falloff){
   body()
   return .18*falloff(head)+.46*falloff(chest)+.23*falloff(waist)+.13*falloff(pelvis)
 }
 return {hitZones,volumes,body,ray,center,exposure}
}