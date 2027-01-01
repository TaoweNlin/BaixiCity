import {Quaternion,Vector3} from 'three';
import {clamp} from '@arcforge2/core';

// Short angular springs for locks in front of the ears and around the face.
// Directions are expressed in the head frame. Gravity and translation use
// world axes, while the rotational impulse acts around each guide's pivot.
const point=coords=>new Vector3(...coords).multiplyScalar(.001);
function makeChain(groom,key,spec,index){
 const joints=[groom.front[key],...spec.ends].map(point);
 const parts=joints.slice(0,-1).map((p,i)=>{
  const rest=new Vector3().subVectors(joints[i+1],p);
  const t=(i+.59)/(joints.length-1);
  return {name:i?key+'_Fall'+i:key,mid:p.clone().addScaledVector(rest,.55),rest,t,freedom:.092+.908*t**1.41,
    axis:rest.clone().normalize(),angle:new Vector3(),rate:new Vector3(),frame:new Quaternion()};
 });
 return {...spec,key,index,parts,pivot:joints[0],tip:joints.at(-1).clone(),base:joints.at(-1),phase:1.7213*index};
}
export class LooseHair {
 constructor(groom){
   this.chains=Object.entries(groom.loose).map(([k,q],i)=>makeChain(groom,k,q,i));
   this.previous=new Vector3();this.accel=new Vector3();this.inv=new Quaternion();
   this.down=new Vector3();this.flow=new Vector3();this.force=new Vector3();
   this.spin=new Vector3();this.target=new Vector3();this.p=new Vector3();
   this.world=new Quaternion();this.d=new Vector3();
 }
 reset(){
   this.previous.set(0,0,0);this.accel.set(0,0,0);
   for(const chain of this.chains){
     chain.tip.copy(chain.base);
     for(const part of chain.parts){part.angle.set(0,0,0);part.rate.set(0,0,0);part.frame.identity()}
   }
 }
 input(dt,omega){
   if(dt>1e-6){
    this.d.subVectors(omega,this.previous).multiplyScalar(1/dt).clampLength(0,155);
    this.accel.lerp(this.d,1-Math.exp(-dt*18));
   }
   this.previous.copy(omega);
 }
 step(h,now,phase,driver,speed,gravity,wind,init){
   this.inv.copy(now).invert();
   this.down.set(0,-9.81*gravity,0).applyQuaternion(this.inv);
   this.flow.copy(driver.accel).multiplyScalar(-.39).addScaledVector(driver.velocity,-.81).applyQuaternion(this.inv);
   for(const chain of this.chains){
    const {parts,flex,drag,cone,kind}=chain;
    const front=kind==='fore',crest=kind==='crest';
    const clock=phase*(1.63+chain.index*.046)+chain.phase;
    const flutter=(.38+.86*speed)*wind;
    let parent=null;
    for(let j=0;j<parts.length;j++){
      const part=parts[j],{angle,rate,mid,axis,t,freedom}=part;
      this.force.copy(this.down).add(this.flow);
      // Tangential and centripetal acceleration of the following head.
      this.spin.crossVectors(this.accel,mid);this.force.addScaledVector(this.spin,-.97);
      this.spin.crossVectors(driver.angular,mid);
      this.d.crossVectors(driver.angular,this.spin);
      this.force.addScaledVector(this.d,-.52).addScaledVector(this.spin,-7.1);
      this.force.x+=flutter*(1.17*Math.sin(clock-1.64*t)+.57*Math.sin(1.77*clock-2.09*t));
      this.force.z+=flutter*(.51*Math.sin(clock*1.32-t)-3.02*speed);
      const drive=flex*freedom*(front?.009:crest?.022:kind==='temple'?.034:.027);
      const target=this.target.crossVectors(axis,this.force).multiplyScalar(drive);
      target.addScaledVector(driver.angular,-.013*freedom*flex);
      if(parent)target.addScaledVector(parent.angle,.55);
      // Keep the outer face locks outside the eye aperture. Twisting is
      // limited separately so the section cannot rotate through the cheek.
      target.y=clamp(target.y,-cone*.41,cone*.41);
      const limit=cone*(.125+t*.985);
      target.clampLength(0,limit);
      if(init){angle.copy(target);rate.set(0,0,0)}
      else if(h>1e-7){
        const freq=(front?42-18*t:29-16*t)/Math.sqrt(flex);
        const damping=2*drag*freq;
        // Implicit spring update is stable under a missed frame. The result
        // is an angle, never a length or a screen-space vertex displacement.
        rate.addScaledVector(target.sub(angle),h*freq*freq).multiplyScalar(1/(1+h*damping+h*h*freq*freq));
        rate.clampLength(0,3.2+2*t);
        angle.addScaledVector(rate,h);
        if(angle.length()>limit){
          angle.setLength(limit);
          rate.addScaledVector(angle,-Math.max(0,rate.dot(angle))/(limit*limit));
        }
      }
      const size=angle.length();
      if(size>1e-7)part.frame.setFromAxisAngle(this.d.copy(angle).multiplyScalar(1/size),size);
      else part.frame.identity();
      parent=part;
    }
   }
 }
 apply(pose,set){
   for(const chain of this.chains){
     chain.tip.copy(chain.pivot);
     for(const part of chain.parts){
       this.p.copy(chain.tip).applyQuaternion(pose.headQ).add(pose.head);
       this.world.copy(pose.headQ).multiply(part.frame);
       set(part.name,this.p,this.world);
       chain.tip.add(this.d.copy(part.rest).applyQuaternion(part.frame));
     }
   }
 }
}
