// Shared reduced coordinates -> the existing skinned animation contract.
// A radius and its cuff follow different fractions of forearm rotation.
// Neither is allowed to move the wrist off the end of the ulna.
import {Quaternion,Vector3,Euler,Matrix4} from 'three'
const vec=(x=0,y=0,z=0)=>new Vector3(x,y,z)
const up=vec(0,1),turn=a=>new Quaternion().setFromAxisAngle(up,a)
const deg=180/Math.PI
export function projectHuman(k,q,pose,grips={}){
 const B=k.byName
 pose.base=B.pelvis.pos.clone()
 pose.hipsQ=B.pelvis.q.clone()
 pose.waist=B.lumbar.pos.clone()
 pose.spineQ=B.lumbar.q.clone()
 pose.chest=B.chest.pos.clone()
 pose.bodyQ=B.chest.q.clone()
 pose.neck=B.neck.pos.clone()
 pose.neckQ=B.neck.q.clone()
 pose.head=B.head.pos.clone()
 pose.headQ=B.head.q.clone()
 pose.contacts=[]
 const frames=pose.frames={...pose.frames}
 for(const tag of ['R','L']){
   const right=tag==='R'
   const [hip,knee,foot,upper,fore,hand]=['thigh','shin','foot','arm','fore','hand'].map(n=>B[n+tag])
   const ankleQ=foot.q.clone(),r=new Euler().setFromQuaternion(ankleQ,'YXZ')
   const sh=upper.pos.clone(),elbow=fore.pos.clone(),wrist=hand.pos.clone()
   const palm=hand.q.clone(),roll=q[fore.first+1]*(right?-1:1)
   const ctrl=grips[tag]
   const socket=ctrl?.socket?.clone()||vec(0,-.05,.01)
   const centre=socket.clone().applyQuaternion(palm).add(wrist)
   const goal=ctrl?.goal?.clone()||centre.clone()
   const axis=ctrl?.axis?.clone()||vec(right?-1:1).applyQuaternion(palm)
   const close=ctrl?.close??.195
   const cuff=fore.q.clone().multiply(turn(-roll*.64))
   const radial=fore.q.clone().multiply(turn(-roll*.06))
   const contact={wrist,elbow,palm,fore:elbow.clone().sub(wrist).normalize(),axis,close,roll,
     cuff,radial,socket,centre,goal,gap:goal.distanceTo(centre),fingerPose:ctrl?.fingerPose||{curl:[.91,.45,.71,.98,1.05],spread:.025,thumb:-.13}}
   if(ctrl?.pad)contact.pad=ctrl.pad
   pose.contacts.push(contact)
   pose[right?'a':'o']={...pose[right?'a':'o'],sh,elbow,hand:centre}
   pose[right?'right':'left']={...pose[right?'right':'left'],hip:hip.pos.clone(),knee:knee.pos.clone(),ankle:foot.pos.clone(),q:ankleQ,pitch:deg*r.x,yaw:deg*r.y}
   frames['thigh'+tag]=hip.q.clone();frames['shin'+tag]=knee.q.clone()
   frames['arm'+tag]=upper.q.clone();frames['fore'+tag]=cuff;frames['hand'+tag]=palm
 }
 pose.articulated=true
 return pose
}


// The inverse map is used for seeding, retargeting and measuring existing
// poses. It does not write to the source animator or infer angles from a
// camera view. An almost straight joint keeps the previous bend plane.
const z=vec(0,0,1),x=vec(1)
const angle=t=>Math.atan2(Math.sin(t),Math.cos(t))
function setYXZ(q,b,local){
 const a=new Euler().setFromQuaternion(local,'YXZ'),i=b.first
 q[i]=a.y*b.axes[0].sign;q[i+1]=a.x*b.axes[1].sign;q[i+2]=a.z*b.axes[2].sign
}
export function decodeSwing(q,b,relative){
 const a=relative.clone()
 const twist=angle(2*Math.atan2(a.y,a.w))
 a.multiply(turn(-twist))
 if(a.w<0)a.set(-a.x,-a.y,-a.z,-a.w)
 const w=Math.hypot(a.x,a.z),s=w<.0000001?2:2*Math.atan2(w,a.w)/w,i=b.first
 q[i]=-a.x*s;q[i+1]=a.z*s*b.axisSign
 q[i+2]=twist*b.axisSign
}
export function readHuman(k,p,q=k.zeros()){
 const B=k.byName,local=(a,b)=>a.clone().invert().multiply(b)
 p.base.toArray(q,0)
 const hips=new Euler().setFromQuaternion(p.hipsQ,'YXZ')
 q[3]=hips.y;q[4]=hips.x;q[5]=hips.z
 setYXZ(q,B.lumbar,local(p.hipsQ,p.spineQ))
 setYXZ(q,B.chest,local(p.spineQ,p.bodyQ))
 setYXZ(q,B.neck,local(p.bodyQ,p.neckQ||p.headQ))
 setYXZ(q,B.head,local(p.neckQ||p.headQ,p.headQ))
 for(const tag of ['R','L']){
   const right=tag==='R',sign=right?-1:1
   const l=right?p.right:p.left,a=right?p.a:p.o,hand=p.contacts?.[right?0:1]
   const thigh=p.frames['thigh'+tag],shin=p.frames['shin'+tag]
   decodeSwing(q,B['thigh'+tag],local(p.hipsQ,thigh))
   q[B['shin'+tag].first]=thigh.angleTo(shin)
   setYXZ(q,B['foot'+tag],local(shin,l.q))
   const arm=B['arm'+tag],f=B['fore'+tag],c=B['clavicle'+tag],w=B['hand'+tag]
   const sc=a.sh.clone().sub(p.chest).applyQuaternion(p.bodyQ.clone().invert()).sub(c.offset)
   const collar=arm.offset
   q[c.first+1]=Math.asin(Math.max(-1,Math.min(1,sc.y/Math.abs(collar.x))))
   const horizontal=collar.x*sign*Math.cos(q[c.first+1])
   q[c.first]=angle(Math.atan2(sc.z,sc.x*sign)-Math.atan2(collar.z,horizontal))
   const clav=p.bodyQ.clone().multiply(turn(-sign*q[c.first])).multiply(new Quaternion().setFromAxisAngle(z,sign*q[c.first+1]))
   const upper=a.sh.clone().sub(a.elbow).normalize()
   const distal=hand?.fore||a.elbow.clone().sub(a.hand).normalize()
   const elbowAngle=upper.angleTo(distal),front=distal.clone().addScaledVector(upper,-upper.dot(distal)).negate()
   const guess=z.clone().applyQuaternion(p.frames['arm'+tag])
   if(front.lengthSq()<1e-5)front.copy(guess)
   const lateral=upper.clone().cross(front).normalize()
   const rot=new Quaternion().setFromRotationMatrix(new Matrix4().makeBasis(lateral,upper,lateral.clone().cross(upper)))
   decodeSwing(q,arm,local(clav,rot))
   q[f.first]=elbowAngle
   const fore=rot.clone().multiply(new Quaternion().setFromAxisAngle(x,-elbowAngle))
   if(hand){
      const wrist=new Euler().setFromQuaternion(local(fore,hand.palm),'YZX')
      q[f.first+1]=sign*angle(wrist.y+sign*k.profile.palm)
      q[w.first]=sign*wrist.z
      q[w.first+1]=wrist.x
   }
 }
 return q
}
