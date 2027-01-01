import {restThumb} from './gloves.js'
import {alignPortrait} from './posture.js'
import {Matrix4,Vector3,Quaternion} from 'three'

// Align the rig for the model sheet with rotations about the real joints.
// Same vertices, skin weights and accessories used in gameplay.
export function sheetPose(rig){
 const {skeleton:s}=rig
 const rest=s.boneInverses.map(m=>m.clone().invert()),bones=s.bones
 const world=rest.map(m=>m.clone())
 const axis=new Vector3(0,0,1)
 const pivot=(i,angle,about=axis)=>{
   const v=new Vector3().setFromMatrixPosition(rest[i])
   return new Matrix4().makeTranslation(v.x,v.y,v.z)
     .multiply(new Matrix4().makeRotationFromQuaternion(new Quaternion().setFromAxisAngle(about,angle)))
     .multiply(new Matrix4().makeTranslation(-v.x,-v.y,-v.z))
 }
 const id=key=>bones.findIndex(b=>b.name===key)
 for(const dir of ['Right','Left']){
   const sign=dir==='Right'?-1:1
   const upper=id(dir+'UpperArm'),thigh=id(dir+'UpperLeg'),foot=id(dir+'Foot')
   const bend=new Vector3(1,0,0),knee=id(dir+'LowerLeg')
   const arm=pivot(upper,-sign*.21)
   const sleeve=arm.clone().multiply(pivot(id(dir+'LowerArm'),sign*.074))
   const hand=sleeve.clone().multiply(pivot(id(dir+'Hand'),-sign*.052))
   const start=sign>0?.033:-.013,fold=sign>0?.211:.005
   const leg=pivot(thigh,-sign*.034).multiply(pivot(thigh,start,bend))
   const shin=leg.clone().multiply(pivot(knee,fold,bend))
   const volume=leg.clone().multiply(pivot(knee,.5*fold,bend))
   const sole=shin.clone().multiply(pivot(foot,(sign>0?.1531:0)-start-fold,bend)).multiply(pivot(foot,sign*.034))
   for(const [i,b] of bones.entries()){
     const k=b.name
     if(!k.startsWith(dir))continue
     if(i===foot)world[i].premultiply(sole)
     else if(i===thigh)world[i].premultiply(leg)
     else if(i===knee)world[i].premultiply(shin)
     else if(k.includes('Knee'))world[i].premultiply(volume)
     else if(i===upper)world[i].premultiply(arm)
     else if(k.includes('LowerArm')||k.includes('Elbow')||k.includes('Forearm'))world[i].premultiply(sleeve)
     else world[i].premultiply(hand)
   }
 }
 // Allow the rear heel to roll up until its metatarsal pad is planted.
 // The reference image uses the same pose for the full turn.
 for(const matrix of world)matrix.elements[13]+=.00097
 alignPortrait(bones,world)
 for(let i=0;i<bones.length;i++){
   const b=bones[i],parent=bones.indexOf(b.parent)
   b.matrix.copy(world[i])
   if(parent>=0)b.matrix.premultiply(world[parent].clone().invert())
   b.matrixWorldNeedsUpdate=true
   rig.world[i].copy(world[i]);rig.inverses[i].copy(world[i]).invert()
 }
 restThumb(rig,{relay:{stand:0,walk:0,run:0,free:1,breath:0},city:{wave:0,drink:0,reach:0}})
 rig.root.updateMatrixWorld(true)
 s.update()
}
