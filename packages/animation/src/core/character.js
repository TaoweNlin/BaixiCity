import {shapeGait} from './gaits.js';
import {FootPlan} from './footplan.js';
import {InertialPose} from './inertia.js';
import {solve,poses,PILOT} from './motion.js';
import {applyMotion} from './motion-match.js';
import {locomotion} from './stride.js';
import {RunContact,plantAim,brakeFeet} from './contact.js';
import {clamp,damp,lerp,smooth} from '@arcforge2/core';

// A procedural base layer, an optional channel edit, world-space contacts,
// then a single IK solve. The caller owns travel simulation and the skin.
export class HumanoidAnimator{
 constructor({profile=PILOT,idle=poses.stand,layer}={}){
   this.profile=profile;this.idle=idle;this.layer=layer;this.reset();
 }
 reset(){this.inertia=new InertialPose();this.plan=new FootPlan();this.contacts=new RunContact();this.pose=null;this.grade=null;this.channels=null;this.air=0}
 sample(a,dt=1/60,context={}){
   const idle=[...this.idle,0];
   const p=applyMotion(a,locomotion(a,idle));
   shapeGait(a,p);
   const air=this.air=lerp(this.air,a.y>.012||a.grounded===false?1:0,damp(22,dt));
   if(air>.001){
     const u=clamp((a.vy||0)/7,-1,1);
     for(const [k,v] of [[0,90],[1,-14],[2,14],[3,13],[7,-14],[8,26],[9,24+7*u],[10,-4],[11,15],[12,-16],
      [13,14],[14,-32],[15,17-6*u],[16,14],[17,57],[18,12],[19,-38],[20,-16],[21,28],[25,32],[26,-21],[27,-32]]){
       p[k]=lerp(p[k],v,air);
     }
   }
   const land=Math.sin(Math.PI*clamp((a.land||0)/.21,0,1));
   p[0]-=land*12;p[3]+=land*12;
   this.layer?.(p,a,dt,context);
   // Short inertial blend on channel discontinuities. Contacts solve last.
   if(this.channels&&dt>0){
     const k=damp(58,dt);
     const lateral=p.stride?.cross??0;
     for(let i=0;i<29;i++){
       const delta=Math.abs(p[i]-this.channels[i]);
       const strength=i>=7&&i<19?1-lateral:1;
       const w=smooth((delta-2.4)/3.2);
       p[i]=lerp(p[i],this.channels[i],(1-k)*w*strength);
     }
   }
   this.channels=p.slice(0,29);
   let x=p.stride?.x||0,z=p.stride?.z||0;
   if(a.footIntent&&dt>0&&this.pose?.displace&&a.grounded&&!a.roll&&!a.dash){
     // The stride and braking tracks use different pelvis offsets. Move
     // the pelvis continuously across the join without moving the feet.
     const from=this.pose.displace;
     const dx=x-from.x*100,dz=z-from.z*100,d=Math.hypot(dx,dz);
     if(d>0){
       const mix=Math.max(0,1-dt*92/d);
       x-=dx*mix;z-=dz*mix;
       for(const k of [7,13]){p[k]+=dx*mix;p[k+1]+=dz*mix}
     }
   }
   // The low-pass filter on the swing must release before the first
   // loaded frame. Otherwise the visible sole reaches the ground one
   // tick earlier than its world-space pin.
   if(this.profile?.soleMM&&p.stride?.sprint>.68&&!p.stride.precision&&!p.stride.brake&&!p.stride.redirect&&a.grounded){
     for(let j=0;j<2;j++){
       const foot=p.stride.feet[j],k=j?15:9;
       if(foot.contact&&foot.phase<1.6&&p[k]<3.8)p[k]=0;
       else if(foot.phase>9.55&&foot.clear>=0&&p[k]>foot.clear)
         p[k]=lerp(p[k],foot.clear,.67*smooth((foot.phase-9.55)/1.48));
     }
   }
   const precision=p.stride?.directed;
   if(!precision||p.stride.gaitWeight>.88){
     if(!precision)this.contacts.release.fill(null);
     this.contacts.fix(a,p,dt,x,z);
   }
   this.inertia.apply(p,a,dt,x,z);
   this.plan.apply(p,a,dt,x,z);
   if(this.plan.track&&!this.plan.track.start){
     this.contacts.pins.fill(null);
     this.contacts.release.fill(null);
     if(this.plan.track.aim)brakeFeet(p,a,dt,x,z,this.pose,this.plan.pose,this.plan.track);
   }else if(precision){
     if(!(p.stride.gaitWeight>.88))this.contacts.pins.fill(null);
     plantAim(p,a,dt,x,z,this.pose,this.plan.pose,this.profile?.soleMM,!!this.plan.track,this.contacts.release);
   }
   // Optional authored override for actions with their own support times.
   this.layer?.afterContacts?.(p,a,dt,x,z,context);
   const j=[...p.slice(0,29),z,x,a.freeHands?0:clamp(p[29]??0,0,1)];
   j.stride=p.stride;j.turn=p.turn;j.balance=p.balance;
   j.settling=!!this.plan.track&&!this.plan.track.start&&!a.dash&&!a.roll;
   this.pose=solve(j,this.pose,dt,true,this.profile);
   this.plan.capture(a,this.pose,dt);
   return this.pose;
 }
}
