import {Vector3,Matrix3,Quaternion,Euler,DynamicDrawUsage} from 'three';
import {rest,ramp,mix,sat,K,ground} from './pattern.js';
import {clamp} from '@arcforge2/core';

// Small critically damped, closed-form secondary channels. The buckle
// follows the belt, the hem follows the thigh and trails on release.
function follower(hz){
 let x=0,v=0;
 return (goal,dt,cold)=>{
   if(cold){x=goal;v=0;return x}
   const k=hz*2*Math.PI,t=Math.min(.06,dt),decay=Math.exp(-k*t);
   const d=x-goal,a=v+k*d;
   v=(v-k*a*t)*decay;x=goal+(d+a*t)*decay;
   return x;
 };
}
export function rideBelt(mesh,split,bagPoint,drapePoint){
 const g=mesh.geometry,position=g.attributes.position,normal=g.attributes.normal;
 position.setUsage(DynamicDrawUsage);normal.setUsage(DynamicDrawUsage);
 const p=position.array.slice(),n=normal.array.slice(),count=position.count;
 const pivot=[rest(bagPoint),rest(drapePoint)];
 const links=[0,1].map(i=>({
   angle:follower(i?4.7:7.2),sway:follower(i?4.2:6.3),up:follower(5.1),path:new Vector3(),
   
   rings:Array.from({length:i?40:1},()=>new Matrix3())
 }));
 const step=new Uint8Array(count);
 for(let k=split;k<count;k++)step[k]=Math.round(39*ramp(ground-p[3*k+1]/K,424,585));
 const inv=new Quaternion(),q=new Quaternion(),euler=new Euler(),m=new Vector3();
 const rotate=(mat,x,y,z)=>{
   // Form a basis directly with three columns.
   q.setFromEuler(euler.set(x,y,z,'ZXY'));
   mat.set(1,0,0,0,1,0,0,0,1);
   const data=mat.elements;
   for(let j=0;j<3;j++)m.fromArray(data,j*3).applyQuaternion(q).toArray(data,j*3);
 };
 let ready=false;
 function reset(){
   if(ready){
     normal.array.set(n);position.array.set(p);position.needsUpdate=normal.needsUpdate=true;
   }
   ready=false;
 }
 function update(pose,actor,dt,clock){
   inv.copy(pose.hipsQ).invert();
   const cold=!ready||dt>.11;
   const speed=sat((actor.moveSpeed??0)/5.8);
   for(let j=0;j<2;j++){
     const leg=j?pose.left:pose.right,sign=j?1:-1;
     const state=links[j],axis=state.path.subVectors(leg.knee,leg.hip).applyQuaternion(inv);
     const length=Math.max(.08,axis.length());
     axis.multiplyScalar(1/length);
     const lift=clamp(Math.atan2(axis.z,-axis.y)+.061,-1.06,1.89);
     const side=Math.asin(clamp(axis.x*sign,-.99,.99))-.028;
     const pitch=state.angle(lift,dt,cold),roll=state.sway(side,dt,cold);
     const fly=state.up(.113*speed+.045*Math.sin(3.9*clock)*speed,dt,cold);
     if(!j){
       // The pouch tips away from the leg but cannot swing inside it.
       rotate(state.rings[0],-Math.max(.02,lift*.84,pitch*.78),.02*roll,-Math.max(.012,side*.69,roll*.75));
     }else for(let k=0;k<40;k++){
       const w=k/39;
       const follow=.63+.25*w;
       const raise=mix(lift,pitch,.53*w);
       const swing=Math.max(.59*side,roll*follow)+fly*w;
       const a=clamp(raise*follow-fly*.31,-.99,1.52);
       rotate(state.rings[k],-a*(.38+.62*w),.076*w*Math.sin(3.5*clock)*speed,swing*(.48+.52*w));
     }
   }
   const out=position.array,dir=normal.array;
   for(let k=0;k<count;k++){
     const j=k<split?0:1,state=links[j],centre=pivot[j];
     const i=k*3,r=state.rings[step[k]];
     m.fromArray(p,i).sub(centre).applyMatrix3(r).add(centre);
     m.toArray(out,i);m.fromArray(n,i).applyMatrix3(r).toArray(dir,i);
   }
   position.needsUpdate=normal.needsUpdate=true;ready=true;
 }
 return {reset,update};
}
