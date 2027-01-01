import {Quaternion,Vector3} from 'three';
import {clamp,smooth,lerp} from '@arcforge2/core';
import {soleFloor} from './ankle.js';

const v=(...a)=>new Vector3(...a),up=v(0,1,0);
const align=(x,z)=>new Quaternion().setFromUnitVectors(x.normalize(),z.normalize());
const delta=(end,start)=>end.clone().sub(start);

// Adapt an already animated, flat-space pose to a continuous height field.
// Keep the contact history and movement capsule in their original space.
// The result is a visual copy; the next physics tick never sees the slope IK.
export function groundPose(source,actor,{ground,worldY=actor.y,halfSole=.046,previous=null,dt=1/60}={}){
 const hull=source.profile?.soleMM;
 if(!ground||!hull||!source.frames||!actor.grounded||actor.roll)return source;
 const c=Math.cos(actor.yaw),s=Math.sin(actor.yaw);
 const at=(x,z)=>ground(actor.x+x*c+z*s,actor.z+z*c-x*s)-worldY;
 const root=at(0,0);
 // A separate platform under the root, or a ledge above a drop, is not a ramp.
 if(!Number.isFinite(root)||Math.abs(root)>.186)return source;
 if(Math.abs(root)<.00001&&[[-1,0],[1,0],[0,-1],[0,1]].every(([x,z])=>Math.abs(at(x,z))<.00001))return source;
 const sample=(x,z)=>root+clamp(at(x,z)-root,-.22,.22);
 const A=source.profile.thigh,B=source.profile.shin;
 // Project the hip centre toward the ground normal ahead of a ramp.
 // This takes up the extra reach of the downhill leg without making
 // the pelvis follow each alternating ankle up and down.
 const r=.448;
 const pace=Math.max(0,(actor.moveSpeed??0)-.08);
 const motion=.58*smooth(pace/1.48)+.42*smooth(pace/2.89);
 // Centre the grade sample slightly behind the capsule, where the
 // pushing leg reaches farthest. At a crest that leg is still on grade.
 const back=.317*motion/Math.max(.01,actor.moveSpeed||0);
 const vx=actor.vx??0,vz=actor.vz??0;
 const x0=-(vx*c-vz*s)*back,z0=-(vx*s+vz*c)*back;
 const dx=(sample(x0+r,z0)-sample(x0-r,z0))/(2*r),dz=(sample(x0,z0+r)-sample(x0,z0-r))/(2*r);
 const reach=.837*motion;
 let bx=-dx*reach,bz=-dz*reach;
 // The capsule decelerates faster than a stance foot can gather. Ease
 // out the grade correction over the last transfer, in world space so
 // that a turn does not rotate the previous displacement about the hip.
 const last=previous&&dt>0&&dt<.1&&Math.hypot(actor.x-previous.x,actor.z-previous.z)<.72?previous:null;
 if(last){
   const ex=bx-(last.dx*c-last.dz*s),ez=bz-(last.dx*s+last.dz*c);
   const take=Math.min(1,dt*1.23/Math.max(.00001,Math.hypot(ex,ez)));
   bx-=ex*(1-take);bz-=ez*(1-take);
 }
 // A lateral crossing step projects beyond the pelvis at the downhill
 // catch. Reserve flexion before the receiving foot reaches the floor.
 const side=source.stride?.pass??0;
 let offset=root-motion*(.555*(dx*dx+dz*dz)+side*.296*dx*dx);
 if(last)offset=last.dy+clamp(offset-last.dy,-.46*dt,.32*dt);
 const legs=[];
 for(const [name,tag] of [['left','L'],['right','R']]){
   const leg=source[name];
   const {x,z}=leg.ankle;
   const gap=Math.max(0,leg.ankle.y-soleFloor(hull,leg.pitch));
   const load=1-smooth((gap-.004)/.145);
   // The midsole spans a grade change before its ankle passes the seam.
   const d=.135,centerX=x+.05*Math.sin(leg.yaw*Math.PI/180),centerZ=z+.05*Math.cos(leg.yaw*Math.PI/180);
   const gradientX=(sample(centerX+d,centerZ)-sample(centerX-d,centerZ))/(2*d);
   const gradientZ=(sample(centerX,centerZ+d)-sample(centerX,centerZ-d))/(2*d);
   const normal=v(-gradientX,1,-gradientZ).normalize();
   const tilt=new Quaternion().setFromUnitVectors(up,normal);
   const q=leg.q.clone().premultiply(new Quaternion().slerp(tilt,load));
   const ankle=leg.ankle.clone();
   // Rotate about the contact patch, not about the ankle above it.
   const pad=v(0,-.082,.157),lever=pad.clone().applyQuaternion(leg.q).sub(pad.applyQuaternion(q));
   ankle.x+=lever.x*load;ankle.z+=lever.z*load;
   let height=-Infinity;
   const point=v();
   for(const [length,depth] of hull)for(const side of [-1,0,1]){
     point.set(side*halfSole,-depth*.001,length*.001).applyQuaternion(q);
     height=Math.max(height,sample(ankle.x+point.x,ankle.z+point.z)-point.y);
   }
   const floor=height+.00092;
   ankle.y=Math.max(floor,lerp(leg.ankle.y+root,floor+gap,load));
   const flat=(ankle.x-leg.hip.x-bx)**2+(ankle.z-leg.hip.z-bz)**2;
   // As the heel clears the surface it can share the correction with
   // the knee. Maintaining a free leg's old flexion avoids a false drop
   // in the pelvis when the two shoes are on different gradients.
   const yAtFlexion=leg.hip.y+offset-Math.sqrt(Math.max(0,(A+B-.022)**2-flat));
   const free=smooth((gap-.0025)/.024);
   ankle.y+=clamp(yAtFlexion-ankle.y,0,.104)*free;
   const ceiling=ankle.y+Math.sqrt(Math.max(0,(A+B-.0021)**2-flat))-leg.hip.y;
   // Ease into the extension limit before the leg straightens.
   const soft=.008,diff=offset-ceiling;
   offset-=diff<=-soft?0:diff>=soft?diff:(diff+soft)**2/(4*soft);
   legs.push({name,tag,leg,q,ankle});
 }
 const frames={...source.frames},pose={...source,frames};
 pose.grade={x:actor.x,z:actor.z,dx:bx*c+bz*s,dz:bz*c-bx*s,dy:offset};
 const raise=p=>v(p.x+bx,p.y+offset,p.z+bz);
 for(const k of ['base','waist','chest','neck','head','mount','grip','tip','end'])pose[k]=raise(source[k]);
 for(const k of ['a','o']){
   const arm=source[k];
   pose[k]={...arm,sh:raise(arm.sh),elbow:raise(arm.elbow),hand:raise(arm.hand)};
 }
 for(const {name,tag,leg,q,ankle} of legs){
   const hip=raise(leg.hip);
   const axis=delta(ankle,hip),d=clamp(axis.length(),Math.abs(A-B)+.001,A+B-.0001);
   axis.normalize();ankle.copy(hip).addScaledVector(axis,d);
   const old=delta(leg.ankle,leg.hip).normalize();
   const bend=delta(leg.knee,leg.hip).applyQuaternion(align(old,axis));
   bend.addScaledVector(axis,-bend.dot(axis)).normalize();
   const length=(A*A-B*B+d*d)/(2*d);
   const knee=hip.clone().addScaledVector(axis,length).addScaledVector(bend,Math.sqrt(Math.max(0,A*A-length*length)));
   const turn=(key,was,now)=>frames[key+tag]=source.frames[key+tag].clone().premultiply(align(was,now));
   turn('thigh',delta(leg.knee,leg.hip),delta(knee,hip));
   turn('shin',delta(leg.ankle,leg.knee),delta(ankle,knee));
   pose[name]={...leg,hip,knee,ankle,q};
 }
 return pose;
}
