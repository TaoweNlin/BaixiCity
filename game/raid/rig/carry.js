import {Vector3,Quaternion,Euler} from 'three'
import {smoothstep} from '@arcforge2/core'

// Rigid carry positions around the active grip. Each sample has six
// receiver offsets (metres / radians), a palm slide and two elbow poles.
// The same contacts feed sliding, either shoulder and both aim transitions.
export const carryKeys={
  lowLeft:[0.038,-0.005,0.026,0.117,-0.077,0.199,0.084,0.121,-0.16,0.275,0.052,0.002,0],
  lowRight:[-0.004,-0.032,-0.017,0,0.022,-0.043,0.034,0.02,0.041,0.052,-0.042,0,0.035],
  highLeft:[-0.021,0.011,0.024,0.015,-0.019,0.052,0.022,0,0.047,-0.135,0,0,0],
  highRight:[-0.004,-0.009,0.063,-0.185,-0.023,-0.035,0.018,0,0.048,0.041,-0.096,0.211,-0.43],
  walkLeft:[-0.011,-0.051,-0.026,-0.014,0.108,0.158,-0.057,0.082,0.023,0,0.145,0.093,0.101],
  walkRight:[0.048,0.006,-0.052,0.156,-0.043,-0.011,0.017,-0.024,-0.042,-0.011,-0.039,0.107,0.201]
}
export function fitCarry(m,c,place,q){
 if(m.f.short)return
 const l=c.side<0
 const base=c.lower?l?carryKeys.lowLeft:carryKeys.lowRight:l?carryKeys.highLeft:carryKeys.highRight
 const weight=c.lower?c.bearing.moving:0
 const gait=l?carryKeys.walkLeft:carryKeys.walkRight
 const key=weight>0?base.map((x,i)=>x+weight*gait[i]):base
 const w=smoothstep(.073,.964,Math.abs(c.side))*(1-smoothstep(.11,.885,c.out))
 if(!w)return
 const reach=new Vector3().fromArray(key)
 place.addScaledVector(reach,w)
 q.premultiply(new Quaternion().setFromEuler(new Euler(w*key[4],w*key[3],w*key[5],'YXZ')))
 // Clear the upper arm with the stock before the muzzle comes down.
 // The extra travel is in weapon space so it follows the barrel on turns.
 if(!l&&weight>0){
   const swing=4*weight*(1-weight)
   const v=new Vector3(.161*weight+.027*swing,-.017*weight-.012*swing,.108*weight+.057*swing)
   place.addScaledVector(v.applyQuaternion(q),w)
 }
 m.insideHand=Math.max(0,Math.min(1,(m.insideHand||0)+key[6]*w*c.w))
 m.carry={w:c.w*w,key}
}
export function fitCarryElbows(m,left,right){
 if(!m.carry)return
 const {w,key}=m.carry
 left.addScaledVector(new Vector3().fromArray(key,7),w)
 right.addScaledVector(new Vector3().fromArray(key,10),w)
}