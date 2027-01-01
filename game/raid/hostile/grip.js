import {Matrix4} from 'three'
import {V,Q,Y,X} from './forms.js'

const matrix=new Matrix4(),ray=V(),bend=V(),hinge=V(),aim=V(),inverse=Q()
const basis=(a,b)=>{
 const x=a.clone().normalize(),z=x.clone().cross(b).normalize(),y=z.clone().cross(x)
 return Q().setFromRotationMatrix(matrix.makeBasis(x,y,z))
}
export function segment(rest,from,to,pref){
 const q=pref.clone()
 ray.copy(rest).normalize().applyQuaternion(pref)
 aim.subVectors(to,from).normalize()
 return q.premultiply(inverse.setFromUnitVectors(ray,aim))
}
export function joint(start,end,pole,upper,lower){
 const a=upper.length(),b=lower.length()
 ray.subVectors(end,start)
 const d0=Math.max(.00001,ray.length())
 ray.multiplyScalar(1/d0)
 bend.copy(pole).addScaledVector(ray,-ray.dot(pole))
 if(bend.lengthSq()<.000001)bend.crossVectors(ray,X)
 bend.normalize()
 const d=Math.min(a+b-.0004,Math.max(d0,Math.abs(a-b)+.0004))
 const x=(a*a-b*b+d*d)/(2*d),y=Math.sqrt(Math.max(.00001,a*a-x*x))
 return hinge.copy(start).addScaledVector(ray,x).addScaledVector(bend,y).clone()
}

// A loaded knee is free to rotate around the hip-to-ankle axis. Move it
// around that circle to preserve both link lengths and the fixed toe when
// the seated pelvis breathes or leans over a magazine.
export function clearKnee(start,end,knee,low){
 if(knee.y>=low)return
 ray.subVectors(end,start).normalize()
 aim.subVectors(knee,start)
 hinge.copy(start).addScaledVector(ray,aim.dot(ray))
 aim.subVectors(knee,hinge)
 const radius=aim.length()
 bend.copy(Y).addScaledVector(ray,-ray.y).normalize()
 if(radius<.0001||bend.y<.001)return
 const height=Math.min(1,Math.max(-1,(low-hinge.y)/(radius*bend.y)))
 const outward=ray.cross(bend)
 const sign=outward.x>0?-1:1
 knee.copy(hinge).addScaledVector(bend,radius*height)
      .addScaledVector(outward,sign*radius*Math.sqrt(Math.max(0,1-height*height)))
}
// Calibrate the grasp using this citizen's own four MCPs and wrist,
// including the lateral spread of the two mirrored palm templates.
export function calibrate(body){
 const m=body.map
 return [-1,1].map(s=>{
  const p=m['hand'+s].rest
  const kn=Array.from({length:4},(_,i)=>m['kn'+s+'_'+i].rest)
  const palm=kn[1].clone().lerp(kn[2],.5).sub(p)
  const axis=basis(palm,kn[0].clone().sub(kn[3])).invert()
  const frame=basis(V(-s*.12,-.12,1),Y).multiply(axis)
  const fingers=Array.from({length:4},(_,i)=>['meta','kn','ph','dip'].map(name=>name+s+'_'+i))
  return {palm,frame,s,fingers,max:m['elbow'+s].offset.length()+m['hand'+s].offset.length()-.004}
 })
}

export function targets(hands,origin,weapon,spec,reload,clip,clipRot,handle=null){
 return hands.map((hand,j)=>{
    const point=V(...(j?spec.gripL:spec.gripR)).multiplyScalar(spec.gunScale).applyQuaternion(weapon).add(origin)
    const mount=weapon.clone()
    if(j&&reload){
      point.lerp((handle??V(.034,.018,.013)).applyQuaternion(clipRot).add(clip),reload)
      mount.slerp(clipRot,reload)
    }
    const wrist=mount.clone().multiply(hand.frame)
    const p=point.sub(hand.palm.clone().applyQuaternion(wrist))
    return {p,mount,wrist,hand}
 })
}
export function grip(body,target,linkPole,swap,grip=1){
 const {map:m,link,set}=body,{p,wrist,hand,mount}=target,{s,fingers}=hand
 const sh=m['arm'+s].offset.clone().applyQuaternion(m.chest.q).add(m.chest.pos)
 const up=m['elbow'+s].offset,fore=m['hand'+s].offset
 const reach=p.distanceTo(sh)
 if(reach>hand.max)p.lerp(sh,1-hand.max/reach)
 const el=joint(sh,p,linkPole,up,fore)
 const uq=segment(up,sh,el,m.chest.q)
 const fq=segment(fore,el,p,uq)
 // Spread half of forearm rotation into the cuff. Keep the silhouette
 // of the rolled sleeve when the palm winds around a vertical handle.
 const rel=fq.clone().invert().multiply(wrist)
 const ax=fore.clone().normalize(),roll=2*Math.atan2(ax.x*rel.x+ax.y*rel.y+ax.z*rel.z,rel.w)
 const twist=Math.atan2(Math.sin(roll),Math.cos(roll))
 const last=hand.roll??twist
 hand.roll=twist+Math.PI*2*Math.round((last-twist)/(Math.PI*2))
 if(Math.abs(hand.roll)>4.5)hand.roll-=Math.sign(hand.roll)*Math.PI*2
 fq.multiply(Q().setFromAxisAngle(ax,hand.roll*.276))
 const cuff=fq.clone().slerp(wrist,.49)
 set('arm'+s,sh,uq)
 set('elbow'+s,el,fq)
 set('joint'+s,el,uq.clone().slerp(fq,.54))
 set('hand'+s,p,wrist)
 set('cuff'+s,p,cuff)
 const wrap=V(0,1,0).applyQuaternion(mount)
 for(let i=0;i<4;i++){
   const keys=fingers[i],factor=(i===0&&s<0?.54:.96+i*.069)*grip
   const digit=wrist.clone()
   link(keys[0],digit)
   for(let j=1;j<4;j++){
     const curl=-s*factor*[0,.642,.977,.40][j]
     digit.premultiply(inverse.setFromAxisAngle(wrap,curl))
     link(keys[j],digit)
   }
 }
 const thumb=wrist.clone().premultiply(inverse.setFromAxisAngle(wrap,-s*.463*grip))
 link('thenar'+s,thumb)
 thumb.premultiply(inverse.setFromAxisAngle(wrap,-s*.748*grip))
 link('thumb'+s,thumb)
 thumb.premultiply(inverse.setFromAxisAngle(wrap,-s*.676*grip))
 link('thumbTip'+s,thumb)
}
