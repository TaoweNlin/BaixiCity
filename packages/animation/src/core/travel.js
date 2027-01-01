import {clamp,lerp,wrap,TAU} from '@arcforge2/core';
import {selectMotion,mixMotion} from './motion-match.js';
import {sampleGait} from './gaits.js';
import {strideSpan} from './stride.js';

// For a straight reversal both routes are equally short. Turn away from the
// loaded foot so the free knee has an open path to make the next step.
export function groundYaw(a,wanted,stationary){
 const angle=wrap(wanted-a.yaw),old=a.travel;
 if(!stationary&&Math.abs(angle)>Math.PI-.062&&old?.mode==='move'&&old.speed>2.8&&!old.redirect){
    return a.yaw+(Math.round((old.cycle-.06)*2)%2===0?.28:-.28);
 }
 return a.yaw+clamp(angle,-.28,.28);
}
// One animation sample per physics tick, AFTER wall and unit separation.
// This state only consumes motion. It never writes collision positions,
// attack timers, guard costs or the direction accepted by input.
export function travelStep(a,input,previous,exit){
 const old=a.travel;
 a.travel=null;a.lastTravel=null;
 const moving=a.act==='idle'||a.act==='guard'||a.act==='parry'&&a.flow;
 if(!moving||a.y>.02||a.act==='idle'&&a.releasedAt)return;
 const x=a.x-previous.x,z=a.z-previous.z;
 const dist=Math.hypot(x,z);
 const desired=Math.hypot(input.x,input.z)>.09;
 const motion=Math.min(dist,a.moveSpeed/60)/a.size;
 const actual=motion*60;
 const walking=desired&&actual>.07&&dist<.28;
 if(!walking){
   if(!old)return;
   if(old.mode==='brake'){
     if(old.age+1>=old.end)return;
     a.travel={...old,age:old.age+1,bank:old.bank*.86};
   }else{
     const strength=clamp((old.speed-.8)/4.8,0,1)*clamp(old.age/7,0,1);
     const side=Math.cos((old.cycle+.04)*TAU)>0?-1:1;
     a.travel={...old,mode:'brake',side,strength,age:0,end:Math.round(12+strength*22)};
   }
 }else{
   const heading=Math.atan2(z*a.vx-x*a.vz,x*a.vx+z*a.vz);
   // Project the intent onto the wall tangent where motion is constrained.
   const target=Math.atan2(a.vx,a.vz)-clamp(heading,-1.32,1.32);
   const resume=old?.mode==='move',fresh=!resume;
   const yawRate=wrap(a.yaw-previous.yaw);
   const speed=resume?lerp(old.speed,actual,actual>=old.speed?.62:.41):actual;
   const yaw=resume?old.yaw+clamp(wrap(target-old.yaw),-.47,.47):target;
   const bank=lerp(old?.bank||0,clamp(yawRate*64,-12,12),.29);
   // Push off the foot opposite the direction of departure. Preserve cycle
   // phase through a speed change, guard, direction change, or quick restart.
   const fromDash=(a.oldAction==='dodge'||a.oldAction==='back')&&a.t<2;
   const lead=a.footIntent?.support!=null?a.footIntent.support*.5:fromDash?.5:Math.sin(yaw-a.yaw)<-.12?.5:0;
   const stick=clamp(Math.hypot(input.x,input.z),0,1);
   const start=lead+(fromDash?.03:.023+.167*(1-stick));
   const baseSpan=strideSpan(speed);
   const gaitStyle=sampleGait(a,old?.gaitStyle,speed,yaw,baseSpan);
   let cycle=(old&&(!fresh||old.age<8)?old.cycle:start)+100*motion/(gaitStyle?.span??baseSpan);
   const wish=Math.atan2(input.x,input.z);
   const change=resume?wrap(wish-old.wish):0;
   let redirect=old?.redirect;
   if(resume&&!redirect&&Math.abs(change)>1.93&&old.speed>2.8){
      // Pivot on the outgoing support and gather the trailing foot underneath
      // the pelvis. Its next load starts a new cycle in the arrival direction.
      const first=Math.round((old.cycle-.06)*2)/2;
      redirect={age:0,first,dir:Math.sign(yawRate||change)};
   }else if(redirect){
      redirect=redirect.age<13?{...redirect,age:redirect.age+1}:null;
   }
   if(redirect&&redirect.age<=6)cycle=redirect.first+.5-(6-redirect.age)/24;
   if(a.stance&&a.strideProfile){
     // A directional cycle and a free run own one phase. A change of
     // input can alter the length of the next step but not swap feet.
     if(a.stance.match){
        cycle=a.stance.match.phase;
        redirect=null;
     }else{
        if(redirect)cycle=(old?.cycle??start)+100*motion/(gaitStyle?.span??baseSpan);
        redirect=null;
        a.stance.phase=cycle;
     }
   }
   a.travel={mode:'move',age:fresh?0:old.age+1,speed,cycle,yaw,bank,wish,redirect,gaitStyle};
 }
 if(previous.act===a.act&&previous.seq===a.seq)
   a.lastTravel={...previous,state:old};
 selectMotion(a,old,input,exit);
 a.gait=a.travel.cycle%1;
}

export function mixTravel(first,last,t){
 if(!first||!last||first.mode!==last.mode)return t<1?first:last;
 const out={...last};
 out.match=mixMotion(first.match,last.match,t);
 if(first.gaitStyle&&last.gaitStyle){
   out.gaitStyle={};
   for(const k of ['mix','span','power'])out.gaitStyle[k]=lerp(first.gaitStyle[k],last.gaitStyle[k],t);
 }
 for(const k of ['age','speed','cycle','bank'])out[k]=lerp(first[k],last[k],t);
 out.yaw=first.yaw+wrap(last.yaw-first.yaw)*t;
 if(last.redirect&&first.redirect)out.redirect={...last.redirect,age:lerp(first.redirect.age,last.redirect.age,t)};
 else if(last.redirect&&!first.redirect&&t<1){out.redirect=null;out.cycle=first.cycle+(1/36)*t}
 return out;
}
// Interpolate the capsule and its synchronized feet with the SAME fraction.
// Using a smoothed phase with a stepped transform creates visible sliding at
// refresh rates above 60 Hz.
export function displayTravel(a,t){
 const b=a.lastTravel;
 if(!a.travel||!b||a.freeze||a.seq!==b.seq||a.act!==b.act||t>=1||a.study)return a;
 return {...a,x:lerp(b.x,a.x,t),z:lerp(b.z,a.z,t),yaw:b.yaw+wrap(a.yaw-b.yaw)*t,
   t:Math.max(0,a.t-1+t),travel:mixTravel(b.state,a.travel,t)};
}
