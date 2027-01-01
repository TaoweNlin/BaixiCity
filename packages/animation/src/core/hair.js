import {Euler,Quaternion,Vector3} from 'three';
import {LooseHair} from './strands.js';
import {clamp,lerp,smooth} from '@arcforge2/core';

export function createHairRig(groom){

const v=(x=0,y=0,z=0)=>new Vector3(x,y,z),quat=()=>new Quaternion(),Y=v(0,1,0);
const toLocal=p=>v(...p).multiplyScalar(.001);
const deltaAngle=new Euler(),deltaFrame=quat();
const adjust=(x,y,z)=>deltaFrame.setFromEuler(deltaAngle.set(x,y,z,'YXZ'));
const id=quat();
function chain([label,{names,points,flex,follow,fall=0}]){
 const bind=points.map(toLocal),length=[],axis=[];
 for(let i=0;i<names.length;i++){
   const a=bind[i+1].clone().sub(bind[i]);length.push(a.length());axis.push(a.normalize());
 }
 return {label,bind,axis,length,names,flex,follow,fall,coefficients:[],
   p:bind.map(()=>v()),vel:bind.map(()=>v()),start:bind.map(()=>v()),
   goal:bind.map(()=>v()),reference:axis.map(()=>v()),lag:axis.map(()=>quat())};
}
const fringes=Object.entries(groom.front).map(([name,pivot],i)=>({
   name,pivot:toLocal(pivot),phase:i*1.92,
   temple:name.startsWith('Temple'),nape:name.startsWith('Nape'),curl:name==='CrownTip'
}));
const t0=v(),t1=v(),t2=v(),t3=v(),t4=v(),swing=quat(),axis=quat(),dq=quat(),recover=quat(),drop=quat();
// Bend cones, taper and spring rates only change with the rig or the actual
// substep duration. Keep the exact coefficients used by the solver.
function factors(strand,i,h){
 const {flex,follow,names,coefficients:table}=strand;
 if(h===strand.h&&flex===strand.flexAt&&follow===strand.followAt&&i===strand.indexAt)return table;
 strand.h=h;strand.flexAt=flex;strand.followAt=follow;strand.indexAt=i;
 for(let j=1;j<=names.length;j++){
    const t=j/names.length,row=table[j]??={};
    row.t=t;row.weight=.32+.68*t;row.bend=(.54-.41*t)*follow;
    row.response=1-Math.exp(-h*(92.-42.*t)*follow);
    row.limit=(40.-19.*t)/flex*h;
    row.recover=smooth((t-.14)/.69);
    const freq=(32-20*t)/Math.sqrt(flex);
    row.decay=Math.exp(-h*(1.17-.28*t)*freq);
    row.pull=h*freq*freq;
    row.size=(i===3?.009:i?.031:.052)*(1-.75*smooth((t-.6)/.4));
    const turn=.35+.24*t*flex,tilt=(.136+.95*t)*flex;
    row.turnCos=Math.cos(turn);row.turnSin=Math.sin(turn);
    row.tiltCos=Math.cos(tilt);row.tiltSin=Math.sin(tilt);
 }
 return table;
}
// A cone around the bent guide limits the root and keeps bends distributed
// instead of allowing the end of a chain to fold back on itself.
function cone(vector,rest,cos,sin){
 const dot=vector.dot(rest);
 if(dot>cos)return;
 t4.copy(vector).addScaledVector(rest,-dot);
 if(t4.lengthSq()<1e-9){vector.copy(rest);return}
 vector.copy(rest).multiplyScalar(cos).addScaledVector(t4.normalize(),sin);
}
function collision(point,start,line,sq,r){
 const f=clamp(t2.subVectors(point,start).dot(line)/sq,0,1);
 t2.addScaledVector(line,-f);
 const dist=t2.lengthSq();
 if(dist>1e-12&&dist<r*r)point.addScaledVector(t2,r/Math.sqrt(dist)-1);
}
return class HairRig {
 constructor(){
   this.loose=groom.loose?new LooseHair(groom):null;
   this.gravity=groom.gravity??1;this.breeze=1;
   this.locks=Object.entries(groom.chains).map(chain);
   this.short=fringes.map(()=>({angle:v(),vel:v()}));
   this.rot=quat();this.velocity=v();this.accel=v();
   this.basis={yaw:quat(),unturn:quat(),current:quat(),now:quat(),head:v(),neck:v(),shoulder:v(),spine:v(),span:v()};
   this.head=v();this.angular=v();this.warm=false;this.reset();
 }
 reset(){
   this.loose?.reset();
   this.warm=false;this.velocity.set(0,0,0);this.accel.set(0,0,0);
   this.angular.set(0,0,0);this.lastT=null;this.lastStudy='';this.phase=0;
   for(const a of this.short){a.angle.set(0,0,0);a.vel.set(0,0,0)}
 }
 animate(s,a,time,dt,menu,set){
   const ref=a.study;
   if(ref&&this.lastT!==null){
      const diff=(ref.t-this.lastT)/30;
      if(diff<-.00001||diff>.099||this.lastStudy!==ref.id)this.reset();
      else dt=Math.max(0,diff);
   }
   if(!ref&&a.freeze&&!menu)dt=0;
   const invScale=1/(a.size||1);
   const {yaw,unturn,current,now,head,neck,shoulder,spine,span}=this.basis;
   yaw.setFromAxisAngle(Y,a.yaw||0);unturn.copy(yaw).invert();
   current.copy(yaw).multiply(s.headQ);
   head.copy(s.head).applyQuaternion(yaw).add(t4.set(a.x||0,a.y||0,a.z||0).multiplyScalar(invScale));
   if(this.warm&&head.distanceTo(this.head)>1.63)this.reset();
   dt=clamp(dt,0,.082);
   this.lastStudy=ref?.id||'';this.lastT=ref?.t??null;
   const init=!this.warm;
   if(init){
      this.head.copy(head);this.rot.copy(current);this.phase=time;
   }
   const delta=t0.subVectors(head,this.head);
   if(dt>1e-6){
      const vel=delta.multiplyScalar(1/dt).clampLength(0,13);
      const last=t1.copy(this.velocity),blend=1-Math.exp(-dt*19);
      this.velocity.lerp(vel,blend);
      this.accel.subVectors(this.velocity,last).multiplyScalar(1/dt).clampLength(0,72);
      const relative=dq.copy(this.rot).invert().multiply(current);
      const sign=relative.w<0?-1:1;
      this.angular.lerp(t2.set(relative.x,relative.y,relative.z).multiplyScalar(2*sign/dt).clampLength(0,16),blend);
   }
   const speed=Math.min(1,Math.max((a.moveSpeed||0)/5.78,Math.hypot(this.velocity.x,this.velocity.z)/7.2));
   shoulder.subVectors(s.a.sh,s.head).applyQuaternion(yaw);
   span.subVectors(s.o.sh,s.head).applyQuaternion(yaw).sub(shoulder);
   neck.subVectors(s.neck,s.head).applyQuaternion(yaw);
   spine.subVectors(s.base,s.head).applyQuaternion(yaw).sub(neck);
   const ss=Math.max(1e-8,span.lengthSq()),ns=Math.max(1e-8,spine.lengthSq());
   const floor=.027+invScale*-(a.y||0)-s.head.y;
   const gravity=clamp(this.gravity,0,2),wind=clamp(this.breeze,0,2.4);
   this.loose?.input(dt,this.angular);
   const count=init?1:Math.ceil(dt*120-1e-8);
   const h=dt/Math.max(1,count);
   for(let sub=1;sub<=count;sub++){
      this.phase+=h;
      now.copy(this.rot).slerp(current,sub/count);
      for(let i=0;i<this.locks.length;i++){
         const strand=this.locks[i],{bind,flex,goal,reference,length,p,vel,start}=strand;
         const coefficients=factors(strand,i,h);
         const phase=this.phase*2.92-.63*i;
         const os=wind*Math.sin(phase),change=wind*Math.sin(phase*.74+1.6);
         goal[0].copy(bind[0]).applyQuaternion(now);p[0].copy(goal[0]);
         for(let j=1;j<p.length;j++){
            const row=coefficients[j],t=row.t;
            // Adjacent bundles have different drag, tip stiffness and phase.
            const flutter=(.024*wind+.075*speed)*t*Math.sin(phase*1.76-3.2*t);
            // Propagate a change of facing from root to tip. Each joint follows
            // the preceding guide in world space, not the unfiltered head.
            // A sharp turn therefore reaches the tips several updates later.
            const driver=strand.lag[j-1];
            const upstream=j===1?now:strand.lag[j-2];
            if(init)driver.copy(now);
            dq.copy(driver).invert();
            const angle=driver.angleTo(upstream);
            if(angle!==0)driver.slerp(upstream,Math.min(1,Math.min(row.limit,row.response*angle)/angle));
            dq.premultiply(driver);
            const spin=axis.copy(driver).multiply(adjust((.039*os+.37*speed+(menu?.093:0))*row.weight,
             (.078*change*flex+(menu?-.19:0))*row.weight,.044*os*row.weight));
            spin.multiply(adjust(flutter*flex,.59*flutter,flutter*.37));
            // Tilting the head only tilts the anchored portion. The free
            // length recovers towards the gravity axis without undoing yaw.
            if(strand.fall){
              const lean=t4.copy(Y).applyQuaternion(driver);
              recover.setFromUnitVectors(lean,Y);
              const wet=clamp(gravity*strand.fall*(1.-.56*speed)*row.recover,0,.945);
              drop.copy(id).slerp(recover,wet);
              spin.premultiply(drop);
            }
            const dir=reference[j-1].copy(strand.axis[j-1]).applyQuaternion(spin);
            goal[j].copy(goal[j-1]).addScaledVector(dir,length[j-1]);
            if(init){p[j].copy(goal[j]);vel[j].set(0,0,0);continue}
            // Integrate the guide points relative to the head but in inertial
            // axes, so turns create lag, and starts / stops produce swing.
            swing.copy(id).slerp(dq,row.bend);
            p[j].applyQuaternion(swing);vel[j].applyQuaternion(swing);
            start[j].copy(p[j]);
            vel[j].multiplyScalar(row.decay);
            vel[j].addScaledVector(t0.subVectors(goal[j],p[j]),row.pull);
            vel[j].addScaledVector(this.accel,-h*(.26+.51*t)*flex);
            vel[j].addScaledVector(this.velocity,-h*(.33+.6*t));
            vel[j].y-=h*gravity*(1.5+2.31*t+(this.loose?2.21*t*t:0.));
            vel[j].clampLength(0,5.2);
            p[j].addScaledVector(vel[j],h);
         }
         // Repeated length, body contact and bend projections. The zero-th
         // pivot remains fixed to the hair tie and only the tips are free.
         for(let pass=0;pass<4;pass++){
            swing.identity();
            for(let j=1;j<p.length;j++){
               const row=coefficients[j],src=reference[j-1],L=length[j-1];
               const pt=p[j],parent=p[j-1];
               const size=row.size;
               if(j>1){
                  if(pt.lengthSq()<(.154+size)**2)pt.setLength(.154+size);
                  collision(pt,neck,spine,ns,.142+size);
                  collision(pt,shoulder,span,ss,.104+size);
               }
               pt.y=Math.max(floor+size,pt.y);
               const dir=t0.subVectors(pt,parent).normalize();
               if(dir.lengthSq()<.1)dir.copy(src);
               if(j>1)cone(dir,t3.copy(src).applyQuaternion(swing),row.turnCos,row.turnSin);
               cone(dir,src,row.tiltCos,row.tiltSin);
               // During a roll the inertia cone can point down through
               // the ground again. Project onto the circle at contact
               // after the bend limit, preserving each guide length.
               if(s.roll&&L>1e-7){
                 const cap=(floor+size+(i===3?.013:.021)-parent.y)/L;
                 if(dir.y<cap){
                   const y=clamp(cap,-1,1),horiz=Math.hypot(dir.x,dir.z);
                   if(horiz<1e-6)dir.set(1,0,0);
                   const scale=Math.sqrt(Math.max(0,1-y*y))/Math.max(1e-6,Math.hypot(dir.x,dir.z));
                   dir.set(dir.x*scale,y,dir.z*scale);
                 }
               }
               pt.copy(parent).addScaledVector(dir,L);
               swing.setFromUnitVectors(src,dir);
            }
         }
         if(!init&&h>1e-6)for(let j=1;j<p.length;j++){
            vel[j].subVectors(p[j],start[j]).multiplyScalar(1/h).multiplyScalar(.959).clampLength(0,5.2);
         }
      }
      if(this.loose)this.loose.step(h,now,this.phase,this,speed,gravity,wind,init);
      else this.bangs(h,now,speed);
   }
   this.rot.copy(current);this.head.copy(head);this.warm=true;
   for(const lock of this.locks){
     for(let i=0;i<lock.names.length;i++){
       const point=t0.copy(lock.p[i]).applyQuaternion(unturn).add(s.head);
       const ideal=t1.copy(lock.axis[i]).applyQuaternion(s.headQ);
       const actual=t2.subVectors(lock.p[i+1],lock.p[i]).normalize().applyQuaternion(unturn);
       set(lock.names[i],point,swing.setFromUnitVectors(ideal,actual).multiply(s.headQ));
     }
   }
   if(this.loose){this.loose.apply(s,set);return}
   fringes.forEach(({name,pivot},i)=>{
     const {x,y,z}=this.short[i].angle;
     set(name,t0.copy(pivot).applyQuaternion(s.headQ).add(s.head),axis.copy(s.headQ).multiply(adjust(x,y,z)));
   });
 }
 bangs(h,rot,speed){
   const inv=rot.clone().invert(),wind=t2.copy(this.accel).applyQuaternion(inv);
   for(let i=0;i<fringes.length;i++){
     const {phase,temple,nape,curl}=fringes[i],{vel,angle}=this.short[i];
     const long=temple||nape,scale=curl?1.35:long?1:.41;
     const cap=curl?.28:long?.21:.088;
     const frequency=curl?16:long?23:32;
     const wobble=Math.sin(this.phase*(4.8+i*.19)+phase);
     const x=(.018*wobble+.083*speed-.022*this.angular.x+.0031*wind.z)*scale;
     const z=(-.0037*wind.x-.021*this.angular.z+.024*wobble)*scale;
     const y=(-.024*this.angular.y+.019*wobble)*scale;
     t0.set(x,y,z).clampLength(0,cap);
     vel.multiplyScalar(Math.exp(-h*frequency*1.14)).addScaledVector(t0.sub(angle),frequency*frequency*h);
     angle.addScaledVector(vel,h).clampLength(0,cap);
   }
 }
}
}
