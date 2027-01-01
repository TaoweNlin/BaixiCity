import {Quaternion,Vector3} from 'three'
import {clamp,smoothstep as ease} from '@arcforge2/core'

const guideMap=new WeakMap()
const v=(x=0,y=0,z=0)=>new Vector3(x,y,z)
const fan=[.36,-.23,.97,-.67],arch=[.136,.151,.152,.106]
function guides(rig){
 const {bones}=rig.skeleton
 const index=new Map(bones.map((b,i)=>[b.name,i]))
 const locks=rig.hairRig.locks.map(lock=>({
    ids:lock.names.map(n=>index.get(n)),
    parent:index.get(bones[index.get(lock.names[0])].parent.name),
    length:lock.length,axis:lock.axis
 }))
 guideMap.set(rig,locks)
 return locks
}

// HairRig keeps the guide curves above the ground. Azure's thick, asymmetric
// ponytail extends well outside those curves. Fan the four bundles on impact
// and project their outer volume onto the floor without stretching the links.
export function groundHair(rig,p){
 const weight=1-ease(.307,.654,p.head.y)
 if(weight<=0||!rig.hairRig?.locks?.length)return
 const {world,inverses}=rig,{bones}=rig.skeleton
 const locks=guideMap.get(rig)||guides(rig)
 const q=new Quaternion(),rot=new Quaternion()
 const point=v(),n=v(),forward=v()
 for(let i=0;i<locks.length;i++){
    const {ids,length,axis,parent}=locks[i]
    if(ids[0]==null)continue
    point.setFromMatrixPosition(world[ids[0]])
    for(let j=0;j<ids.length;j++){
       const id=ids[j],k=(j+1)/ids.length,L=length[j]
       const tilt=(fan[i]??0)+.68*(k-.55)
       const limit=(arch[i]??.13)-.042*ease(.62,1,k)+.026*ease(.191,.34,p.head.y)
       const y=clamp((limit-point.y)/L,-.77,.87)
       const level=Math.sqrt(1-y*y)
       forward.set(Math.sin(tilt)*level,y,-Math.cos(tilt)*level)
       q.setFromRotationMatrix(world[id])
       n.copy(axis[j]).applyQuaternion(q)
       const target=forward.lerp(n,.056*weight).normalize()
       target.lerp(n,1-weight).normalize()
       rot.setFromUnitVectors(n,target).multiply(q)
       world[id].makeRotationFromQuaternion(rot).setPosition(point)
       inverses[id].copy(world[id]).invert()
       bones[id].matrix.multiplyMatrices(inverses[j?ids[j-1]:parent],world[id])
       point.addScaledVector(target,L)
    }
 }
}