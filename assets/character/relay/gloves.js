import {Vector3,Quaternion,Euler,Matrix4} from 'three'
import {inverseSkinMatrix} from '@arcforge2/animation'
const v=new Vector3()
const pre=new Matrix4(),rot=new Quaternion(),euler=new Euler()
// A sphere around each padded distal phalanx follows the real glove
// surface. Rotate the thumb at the saddle in the wrist frame and keep
// the wheel / can contact and all phalangeal lengths unchanged.
const rayThumb=new Vector3(),rayIndex=new Vector3(),cross=new Vector3()
function updateThumb(rig,id){
 for(let k=id;k<id+3;k++){
   const parent=k===id?(id===42?8:16):k-1
   const b=rig.skeleton.bones[k]
   b.matrixWorldNeedsUpdate=true
   rig.world[k].multiplyMatrices(rig.world[parent],b.matrix)
   inverseSkinMatrix(rig.inverses[k],rig.world[k])
 }
}
function palmGap(rig,id){
 const inv=rig.inverses[id===42?8:16]
 const b=rig.skeleton.bones[id]
 v.setFromMatrixPosition(b.matrix)
 rayThumb.set(0,-.01443,0).applyMatrix4(rig.world[id+2]).applyMatrix4(inv).sub(v)
 rayIndex.set(0,-.01145,0).applyMatrix4(rig.world[id-13]).applyMatrix4(inv).sub(v)
 const spacing=.0166
 if(rayThumb.distanceToSquared(rayIndex)>=spacing*spacing)return
 cross.crossVectors(rayIndex,rayThumb)
 if(cross.lengthSq()<1e-14)return
 const m=rayThumb.lengthSq(),n=rayIndex.lengthSq()
 const arc=(m+n-spacing*spacing)/(2*Math.sqrt(m*n))
 const angle=Math.min(.212,Math.acos(Math.max(-1,Math.min(1,arc)))-rayThumb.angleTo(rayIndex))
 if(angle>0){
    pre.makeRotationAxis(cross.normalize(),angle)
    b.matrix.premultiply(pre).setPosition(v)
    updateThumb(rig,id)
 }
}

// Lightweight opposition for an empty hand. Leave authored grips, the
// wheel and drink sockets entirely to the hand solver.
// A quiet hand gathers the four fingertips in a shallow arch. Rotate
// at each knuckle in its parent's local frame, leaving wrist reach
// and the authored grip weights unchanged.
const align=[3.02,.95,-1.54,-4.31],bend=[-2.16,-1.28,1.58,3.46]
function setDigit(rig,start,sign,t){
 for(let i=0;i<4;i++){
   const joint=start+4*i+1
   const b=rig.skeleton.bones[joint]
   v.setFromMatrixPosition(b.matrix)
   rot.setFromEuler(euler.set(bend[i]*t*Math.PI/180,0,align[i]*sign*t*Math.PI/180,'ZXY'))
   pre.makeRotationFromQuaternion(rot)
   b.matrix.premultiply(pre).setPosition(v)
   b.matrixWorldNeedsUpdate=true
   for(let k=joint;k<joint+3;k++){
      const bone=rig.skeleton.bones[k]
      rig.world[k].multiplyMatrices(rig.world[k-1],bone.matrix)
      inverseSkinMatrix(rig.inverses[k],rig.world[k])
   }
 }
}
export function restThumb(rig,a){
 const w=a.relay
 const amount=w.stand*.985+.39*w.walk*(1-w.run)*w.free*(1-a.city.wave)*(1-a.city.drink)*(1-a.city.reach)
 if(amount<.0001){palmGap(rig,42);palmGap(rig,62);return}
 for(const i of [42,62]){
   const thumb=rig.skeleton.bones[i],sign=i===42?1:-1
   const t=amount*(.98+.02*w.breath)
   setDigit(rig,i-16,sign,t)
   v.setFromMatrixPosition(thumb.matrix)
   rot.setFromEuler(euler.set(.294*t,-.052*sign*t,.324*sign*t,'ZXY'))
   pre.makeRotationFromQuaternion(rot)
   thumb.matrix.premultiply(pre).setPosition(v)
   thumb.matrixWorldNeedsUpdate=true
   updateThumb(rig,i)
   palmGap(rig,i)
 }
}
