import {Matrix4,Quaternion,Vector3,Vector4} from 'three';
import {ramp} from '../tide/pattern.js';

const limit=(x,m)=>Math.max(-m,Math.min(m,x));
const up=new Vector3(0,1,0);
export const angles=()=>Array.from({length:24},()=>new Vector4());

// Each pendant has two damped modes. The lower fringe trails the cap,
// while a folded loop twists at its lip and stays sewn into the belt.
export function pendants(rig,groups,swing){
 const links=groups.slice(1).map(({pivot,joint,phase,k,depth,length,mode})=>{
   const cord=mode==='cord',loop=mode==='loop',root=new Vector3().fromArray(pivot);
   const w=loop?10.5+.69*Math.cos(phase):Math.sqrt(9.81/Math.max(.027,.64*length))*(1.09+.09*Math.cos(phase));
   return {joint,phase,k,depth,w,root,loop,cord,vel:new Vector3(),last:new Vector3(),velocity:new Vector4()};
 });
 const m=new Matrix4(),orient=new Quaternion(),q=new Quaternion();
 const point=new Vector3(),speed=new Vector3(),accel=new Vector3(),gravity=new Vector3();
 let ready=false;
 function reset(){
   ready=false;
   for(const link of links){link.velocity.set(0,0,0,0);link.vel.set(0,0,0)}
   for(const a of swing)a.set(0,0,0,0);
 }
 function step(actor,dt,time){
   if(!(dt>0))return;
   if(dt>.1){reset();dt=1/60}
   const ticks=Math.ceil(120*dt),h=dt/ticks,blend=1-Math.exp(-dt*22);
   if(actor.yaw==null)orient.copy(rig.root.quaternion);
   else orient.setFromAxisAngle(up,actor.yaw);
   for(let i=0;i<links.length;i++){
     const {joint,phase,k,depth,w,root,loop,cord,vel,last,velocity:v}=links[i];
     m.multiplyMatrices(rig.world[joint],rig.skeleton.boneInverses[joint]);
     q.setFromRotationMatrix(m).premultiply(orient).invert();
     point.copy(root).applyMatrix4(m).applyQuaternion(orient);
     point.x+=actor.x??rig.root.position.x;
     point.y+=actor.y??rig.root.position.y;
     point.z+=actor.z??rig.root.position.z;
     speed.subVectors(point,last).multiplyScalar(1/dt);
     if(!ready||speed.lengthSq()>676){
       speed.set(actor.vx||0,actor.vy||0,actor.vz||0);
       vel.copy(speed);
     }
     last.copy(point);
     accel.subVectors(speed,vel).multiplyScalar(blend/dt).applyQuaternion(q);
     vel.lerp(speed,blend);
     speed.copy(vel).applyQuaternion(q);
     gravity.set(0,-1,0).applyQuaternion(q);
     const speedFactor=Math.min(1,vel.length()*.21),sign=Math.sign(depth);
     const wind=.042*Math.sin(3.27*time+phase)+.022*Math.cos(5.43*time+.34*phase);
     const driftX=wind+.42*gravity.x-.062*speed.x-.022*accel.x;
     const driftZ=.037*Math.cos(4.61*time+phase)+.43*gravity.z-.069*speed.z-.021*accel.z;
     const lift=.19*gravity.y+.19-.081*speed.y-.016*accel.y;
     let tx,tz;
     if(loop){
       tx=k*limit(.27*driftX+lift+.29*speedFactor+wind*2.5,.72);
       tz=depth*limit(.52*driftZ+lift+.23*speedFactor,.72);
     }else{
       tx=k*limit(driftX+wind*speedFactor+sign*.21*lift,.69);
       const outward=sign*driftZ+.09+.16*speedFactor;
       tz=depth*limit(outward>0?outward:outward*.21,.84);
     }
     const p=swing[i+1],soft=loop?.33:cord?.41:.29;
     for(let k=0;k<ticks;k++){
       v.x+=h*(w*w*(tx-p.x)-2*w*soft*v.x);
       v.y+=h*(w*w*(tz-p.y)-2*w*soft*v.y);
       p.x=limit(p.x+h*v.x,.87);p.y=limit(p.y+h*v.y,.87);
       const w2=w*1.38;
       v.z+=h*(w2*w2*(p.x-p.z)-.84*w2*v.z);
       v.w+=h*(w2*w2*(p.y-p.w)-.84*w2*v.w);
       p.z=limit(p.z+h*v.z,.97);p.w=limit(p.w+h*v.w,.97);
     }
   }
   ready=true;
 }
 return {step,reset};
}

export function weightDrop(b,first,index){
 const spec=b.drops[index],[x,y,z]=spec.pivot;
 const lengths=[];
 let length=.001;
 for(let i=first;i<b.count;i++){
   const d=Math.hypot(b.points[3*i]-x,b.points[3*i+1]-y,b.points[3*i+2]-z);
   lengths.push(d);length=Math.max(length,d);
 }
 spec.joint=b.bones[4*first];spec.length=length;
 const loop=spec.mode==='loop'||spec.mode==='cord';
 for(let i=first;i<b.count;i++){
   const t=lengths[i-first]/length;
   b.pins[4*i+3]=(loop?32:0)+index+.92*ramp(t,loop?.33:.18,.99);
 }
}
