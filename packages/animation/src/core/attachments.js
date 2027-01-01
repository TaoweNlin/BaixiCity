import {Quaternion,Matrix4,Vector3} from 'three';
import {orientRig,joint} from './motion.js';
import {clamp,smooth} from '@arcforge2/core';

const V=(x,y,z)=>new Vector3(x,y,z),X=V(1,0,0),Y=V(0,1,0),Z=V(0,0,1);
const rotate=(a,b)=>new Quaternion().setFromUnitVectors(a,b);
const along=(v,q)=>v.clone().applyQuaternion(q);
const reject=(v,n)=>v.clone().addScaledVector(n,-v.dot(n));
const between=(a,b)=>a.clone().sub(b).normalize();
function frame(x,y){
 const z=x.clone().cross(y).normalize();
 return new Quaternion().setFromRotationMatrix(new Matrix4().makeBasis(x,y,z)).normalize();
}

// Transport the palm's transverse axis with the forearm, then roll toward
// the current attachment. This avoids a 180 degree flip near a singularity.
function palmBasis(axis,fore,prior,dt,reference){
 const transverse=reject(axis,fore),len=transverse.length();
 let x;
 if(prior){
   x=along(X,prior.palm).applyQuaternion(rotate(prior.fore,fore));
   x=reject(x,fore).normalize();
   if(len>.0001){
     const up=transverse.normalize();
     const angle=Math.atan2(x.clone().cross(up).dot(fore),x.dot(up));
     const limit=Math.max(0,dt)*13.6*smooth(len/.4);
     x.applyAxisAngle(fore,clamp(angle,-limit,limit));
   }
 }else{
   x=len>.001?transverse.normalize():reject(reference,fore).normalize();
   if(x.lengthSq()<1e-6)x=reject(Math.abs(fore.x)<.7?X:Z,fore).normalize();
 }
 // Share the remaining tilt between the hand and the finger contacts.
 const tilt=clamp(Math.asin(clamp(axis.dot(fore),-1,1))*.65,-.435,.435);
 const c=Math.cos(tilt),s=Math.sin(tilt);
 return frame(x.clone().multiplyScalar(c).addScaledVector(fore,s),
              fore.clone().multiplyScalar(c).addScaledVector(x,-s));
}

// Carry the elbow pole on the wrist sphere. Linear hand trajectories can
// pass through the shoulder on an overhead reach; the previous arc and
// bend-plane normal keep the elbow on one branch of the two-link solution.
function articulate(root,point,pole,side,upper,lower,prior,dt){
 const offset=point.clone().sub(root);
 const goal=offset.clone().normalize(),prev=prior?.motion;
 const a=prev?.axis.clone()??goal.clone();
 if(a.lengthSq()<1e-7)a.set(side,0,0);
 const align=clamp(goal.dot(a),-1,1);
 // Keep the arc on the outside of the torso, including a complete reversal.
 const dest=align<-.618?new Vector3(.61*side,.08,.93).normalize():goal;
 const turn=new Quaternion().rotateTowards(rotate(a,dest),dt*8.68);
 const axis=along(a,turn);
 const wanted=reject(pole,axis),reliable=clamp(wanted.length()/.34,0,1);
 if(wanted.lengthSq()<1e-6)wanted.copy(reject(V(.78*side,-.5,-.64),axis));
 wanted.normalize();
 const bend=prev?along(prev.bend,turn):wanted.clone();
 if(prev&&reliable>.001){
   const twist=Math.atan2(bend.clone().cross(wanted).dot(axis),bend.dot(wanted));
   const step=dt*7.68*reliable;
   bend.applyAxisAngle(axis,clamp(twist,-step,step));
 }
 const distance=clamp(offset.length(),.200,upper+lower-.0035);
 const open=Math.acos(clamp((distance*distance-upper*upper-lower*lower)/(2*upper*lower),-1,1));
 const flex=prev?prev.flex+clamp(open-prev.flex,-dt*7.12,dt*7.12):open;
 const reach=Math.sqrt(upper*upper+lower*lower+2*upper*lower*Math.cos(flex));
 const height=(upper*upper-lower*lower+reach*reach)/(2*reach);
 const elbow=root.clone().addScaledVector(axis,height).addScaledVector(bend,Math.sqrt(Math.max(0,upper*upper-height*height)));
 const wrist=root.clone().addScaledVector(axis,reach);
 const humerus=between(elbow,root),ulna=between(wrist,elbow);
 let actual=flex;
 if(prev){
    // Limit speed on each link, not just on its end effector. A flexing
    // elbow can have a large angle even when the wrist barely moved.
    const diff=Math.max(humerus.angleTo(prev.humerus),ulna.angleTo(prev.ulna));
    const f=Math.min(1,dt*11.36/Math.max(diff,.00001));
    if(f<1){
       humerus.copy(along(prev.humerus,new Quaternion().slerp(rotate(prev.humerus,humerus),f)));
       ulna.copy(along(prev.ulna,new Quaternion().slerp(rotate(prev.ulna,ulna),f)));
       elbow.copy(root).addScaledVector(humerus,upper);
       wrist.copy(elbow).addScaledVector(ulna,lower);
       axis.copy(between(wrist,root));bend.copy(reject(humerus,axis).normalize());
       actual=humerus.angleTo(ulna);
    }
 }
 return {elbow,wrist,motion:{axis,bend,flex:actual,humerus,ulna}};
}

// The sleeve flexes around the elbow before any axial roll. Transport
// the upper arm along that bend, then remove the palm's bind rotation.
// Twisting relative to an arbitrary forward vector can rotate two rings
// in opposite directions, collapsing a linearly blended cross-section.
function dressForearm(arm,contact,neutral,prior,dt){
 const swing=rotate(along(Y,arm),contact.fore).multiply(arm);
 const local=swing.clone().invert().multiply(contact.palm)
    .multiply(new Quaternion().setFromAxisAngle(Y,-neutral));
 // The (w,y) component encodes twist only. Palm flexion never tips
 // the rigid cuff away from the anatomical elbow-to-wrist line.
 const sign=local.w<0?-1:1;
 const wanted=clamp(2*Math.atan2(local.y*sign,local.w*sign),-1.36,1.36);
 const last=prior?.roll??wanted;
 const bound=Math.max(0,dt)*10;
 const roll=contact.roll=last+clamp(wanted-last,-bound,bound);
 contact.radial=swing.clone().multiply(new Quaternion().setFromAxisAngle(Y,roll*.94));
 return swing.multiply(new Quaternion().setFromAxisAngle(Y,roll*.36));
}

export class TwoHandSolver{
 constructor({upper=.282,lower=.275,socket=[0,-.054,.038],palmBindDegrees=null}={}){
   this.palmBind=palmBindDegrees==null?null:palmBindDegrees*Math.PI/180;
   this.upper=upper;this.lower=lower;this.socket=V(...socket);
   this.reset();
 }
 reset(){this.prev=[];this.frames=null}
 solve(s,controls,dt=1/60){
   const result=[];
   const arms=[s.a,s.o];
   let error=0;
   for(let i=0;i<2;i++){
     const sign=i?1:-1,arm=arms[i],ctrl=controls[i],prior=this.prev[i],sh=arm.sh;
     const pole=ctrl.pole.clone(),axis=ctrl.axis.clone().normalize(),goal=ctrl.point.clone();
     const socket=this.socket.clone().lerp(V(0,-.049,.006),1-ctrl.close);
     if(ctrl.socketShiftX)socket.x+=ctrl.socketShiftX;
     const cross=axis.clone().multiplyScalar(sign);
     const initial=prior?.elbow||sh.clone().addScaledVector(pole,.21);
     let palm=prior?.palm.clone()??palmBasis(cross,between(initial,goal),null,dt,Z);
     let elbow,wrist,fore;
     // A body-driven wrist is already the endpoint of an anatomical
     // chain. Do not solve a second, contradictory handle orientation.
     const motor=ctrl.anatomy;
     if(motor){
       const arc=articulate(sh,motor.wrist,pole,sign,this.upper,this.lower,prior,dt);
       wrist=arc.wrist;elbow=arc.elbow;
       fore=between(elbow,wrist);
       arm.elbow=elbow;arm.hand=wrist;
       result.push({fore,wrist,elbow,goal:wrist.clone(),gap:0,socket,close:ctrl.close,motor,motion:arc.motion});
       continue;
     }
     let memory=prior?.elbow;
     if(ctrl.carryPlane&&prior?.shoulder){
       const body=s.bodyQ.clone().multiply(prior.body.clone().invert());
       const escort=memory.clone().sub(prior.shoulder).applyQuaternion(body).add(sh);
       memory=memory.clone().lerp(escort,ctrl.carryPlane);
     }
     for(let pass=0;pass<7;pass++){
       wrist=goal.clone().sub(along(socket,palm));
       if(ctrl.innerReach>0){
         // Round off the folded end of the two-link range before the
         // elbow pole becomes singular. The grip follows the solved palm.
         const d=wrist.distanceTo(sh),span=.018,excess=ctrl.innerReach-d
         if(excess>-span&&d>1e-7){
           const extend=excess>=span?excess:(excess+span)**2/(4*span)
           wrist.sub(sh).multiplyScalar(1+extend/d).add(sh)
         }
       }
       if(ctrl.reachSoftness>0){
         // Asymptotic two-link reach. Keep a finite flexion and avoid the
         // singularity where a centimetre of travel snaps the elbow open.
         const soft=ctrl.reachSoftness;
         const onset=this.upper+this.lower-1.28*soft;
         const d=wrist.distanceTo(sh);
         if(d>onset)wrist.sub(sh).multiplyScalar((onset+soft*(1-Math.exp((onset-d)/soft)))/d).add(sh);
       }
       if(pass===1&&ctrl.steerElbow)ctrl.steerElbow(s,sh,wrist,pole,this.upper,this.lower,dt);
       elbow=joint(sh,wrist,pole.clone(),this.upper,this.lower,0,memory,dt*(1-(ctrl.away||0)*.68),.110,ctrl.bendRate);
       fore=between(elbow,wrist);
       if(pass<6){
          palm=palmBasis(cross,fore,prior,dt,Z);
          if(ctrl.palmFrame){
            const wanted=ctrl.palmFrame.clone();
            const deviation=along(Y,wanted).angleTo(fore);
            const limit=ctrl.palmLimit||.89;
            if(deviation>limit)wanted.premultiply(new Quaternion().slerp(rotate(along(Y,wanted),fore),1-limit/deviation));
            palm.slerp(wanted,ctrl.palmLock);
          }
       }
     }
     if(ctrl.releaseArc&&prior){
       const priorUpper=this.frames?.[i?'armL':'armR'];
       if(priorUpper&&ctrl.releaseArc(sh,elbow,wrist,priorUpper,prior.fore,this.upper,this.lower,dt)){
         const final=between(elbow,wrist);
         palm.premultiply(rotate(fore,final));
         fore=final;
         if(ctrl.plant){
            const lock=ctrl.palmFrame.clone(),v=along(Y,lock),a=v.angleTo(fore);
            if(a>ctrl.palmLimit)lock.premultiply(new Quaternion().slerp(rotate(v,fore),1-ctrl.palmLimit/a));
            palm.slerp(lock,ctrl.plant);
         }
       }
     }
     if(ctrl.away>.05){
       const lifted=along(Y,palm),incline=lifted.angleTo(fore);
       if(incline>.4)palm.premultiply(new Quaternion().slerp(rotate(lifted,fore),1-.4/incline));
     }
     const centre=wrist.clone().add(along(socket,palm));
     const gap=centre.distanceTo(goal);
     if(ctrl.close>.995)error=Math.max(error,gap);
     arm.hand=centre;arm.elbow=elbow;
     const solved={axis,fore,palm,wrist,elbow,centre,goal,gap,socket,close:ctrl.close};
     if(ctrl.carryPlane){solved.shoulder=sh.clone();solved.body=s.bodyQ.clone()}
     result.push(solved);
   }
   const [r,l]=result;
   const next=orientRig({...s,a:{...s.a,hand:r.wrist},o:{...s.o,hand:l.wrist}},this.frames,dt);
   for(let i=0;i<2;i++){
     const c=result[i],m=c.motor;
     if(!m)continue;
     const side=i?1:-1,tag=i?'L':'R',prior=this.prev[i],arm=next['arm'+tag];
     const old=this.frames?.['arm'+tag];
     if(old){
       const transported=rotate(along(Y,old),along(Y,arm)).multiply(old);
       arm.copy(transported.rotateTowards(arm,dt*6.96));
     }
     const swing=rotate(along(Y,arm),c.fore).multiply(arm);
     const bind=-side*(this.palmBind??1.28);
     const aim=clamp(m.pronation,-1.09,1.09);
     let roll=clamp(aim,(prior?.roll??aim)-dt*7.7,(prior?.roll??aim)+dt*7.7);
     if(prior?.motion){
       const oldX=reject(along(X,prior.palm).applyQuaternion(rotate(prior.fore,c.fore)),c.fore).normalize();
       const newX=along(X,swing).applyAxisAngle(c.fore,bind+roll);
       const demand=Math.atan2(oldX.clone().cross(newX).dot(c.fore),oldX.dot(newX));
       // Rotate the palm only by the twist remaining after parallel
       // transport. Wrist extension and radial deviation stay independent.
       const allowed=dt*6.62;
       roll=clamp(roll-demand+clamp(demand,-allowed,allowed),-1.117,1.117);
     }
     const palm=swing.multiply(new Quaternion().setFromAxisAngle(Y,bind+roll))
         .multiply(new Quaternion().setFromAxisAngle(Z,clamp(m.deviation,-.157,.157)))
         .multiply(new Quaternion().setFromAxisAngle(X,clamp(m.flex,-.217,.217)));
     c.palm=palm;c.axis=along(X,palm).multiplyScalar(side);
     c.centre=c.wrist.clone().add(along(c.socket,palm));
     c.gap=m.wrist.distanceTo(c.wrist);
     c.goal=c.centre.clone();c.fingerPose=m.fingerPose;
     arms[i].hand=c.centre;
     if(m.locked)error=Math.max(error,c.gap);
   }
   for(const tag of ['R','L']){
     s.frames['arm'+tag]=next['arm'+tag];s.frames['fore'+tag]=next['fore'+tag];
     s.frames['hand'+tag]=result[tag==='R'?0:1].palm;
   }
   for(let i=0;i<2;i++){
     const q=result[i],tag=i?'L':'R';
     const ctrl=controls[i];
     if(ctrl.armFrame&&!q.motor)ctrl.armFrame(s,q,next['arm'+tag],this.frames?.['arm'+tag],dt,ctrl.orientationWeight);
     if(this.palmBind!=null){
       const neutral=i?-this.palmBind:this.palmBind;
       const cuff=dressForearm(next['arm'+tag],q,neutral,this.prev[i],dt);
       if(ctrl.transportCuff)ctrl.transportCuff(cuff,q,this.prev[i],dt,ctrl.orientationWeight);
       s.frames['fore'+tag]=cuff;
     }else{
       const aligned=rotate(along(Y,q.palm),q.fore).multiply(q.palm);
       q.radial=next['fore'+tag].clone().slerp(aligned,.88);
     }
   }
   s.contacts=result;
   this.error=error;this.frames=next;this.prev=result;
   return result;
 }
}
