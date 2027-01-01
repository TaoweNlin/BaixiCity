import {BufferGeometry,Vector3} from 'three'

// The portrait has two independent lip marks: a signed-distance stroke on
// the face and a fine ink strip attached to the original eye/lip surface.
// Match the ink corners to the neutral combat expression. Do not alter a
// single shared wardrobe buffer, eyelid key or face-space control point.
export function settleInk(citizen){
 const trim=citizen.group.draws.find(o=>o.userData.part==='trim'&&o.morphTargetInfluences?.length===6)
 if(!trim)return
 const {rig,person}=citizen
 const head=rig.map.head
 const template=trim.geometry,p=template.attributes.position
 const inverse=rig.skeleton.boneInverses[head.id]
 const local=new Vector3(),marks=[]
 let span=0
 for(let i=0;i<p.count;i++){
    local.fromBufferAttribute(p,i).applyMatrix4(trim.bindMatrix).applyMatrix4(inverse)
    if(local.y>.003||local.y<-.052||local.z<.069||Math.abs(local.x)>.038)continue
    const x=Math.abs(local.x)
    span=Math.max(span,x)
    marks.push([i,x])
 }
 if(marks.length<3||span<.009)return
 const g=new BufferGeometry()
 g.name=template.name
 for(const [key,a] of Object.entries(template.attributes))g.setAttribute(key,a)
 g.setIndex(template.index);g.boundingSphere=template.boundingSphere
 g.morphTargetsRelative=template.morphTargetsRelative
 g.morphAttributes=template.morphAttributes
 const pose=p.clone(),dy=(person.F?.0051:.0058)/(trim.bindMatrix.elements[5]*inverse.elements[5])
 for(const [i,x] of marks){
   const u=x/span
   pose.setY(i,p.getY(i)-dy*(.196*u+.804*Math.pow(u,2.23)))
 }
 g.setAttribute('position',pose)
 trim.geometry=g
 return ()=>g.dispose()
}
