import {Vector3} from 'three'

// The incoming round and the player's shot use the same analytic volume.
// Direction must be unit length. The first contact is a distance in metres.
// The caller clamps it to the first solid hit before applying any damage.
const limb=new Vector3(),u=new Vector3()
function sphere(origin,direction,p,r){
 u.subVectors(origin,p)
 const a=u.dot(direction),b=u.lengthSq()-r*r
 if(b<0)return 0
 const d=a*a-b
 if(a>=0||d<0)return Infinity
 return -a-Math.sqrt(d)
}
export function capsule(o,d,v){
 const {a,b,size:r}=v
 limb.subVectors(b,a);u.subVectors(o,a)
 const len=limb.lengthSq()
 if(len<1e-10)return sphere(o,d,a,r)
 const ad=limb.dot(d),ao=limb.dot(u)
 const x=len-ad*ad,y=len*u.dot(d)-ao*ad,z=len*(u.lengthSq()-r*r)-ao*ao
 if(z<0&&ao>=0&&ao<=len)return 0
 const h=y*y-x*z
 if(h>=0&&Math.abs(x)>1e-10){
   const dist=(-y-Math.sqrt(h))/x,t=ao+dist*ad
   if(dist>=0&&t>=0&&t<=len)return dist
 }
 return Math.min(sphere(o,d,a,r),sphere(o,d,b,r))
}
