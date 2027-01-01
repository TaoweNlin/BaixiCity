import {applyAim,matchAim,blendAim} from './aim-match.js';
import {clamp,damp,lerp,smooth,TAU,wrap,mixAngle} from '@arcforge2/core';

// Simulation-side foot phases. Pelvis direction and camera facing are
// independent. A supporting foot does not inherit instantaneous view yaw.
export function stepStance(a,dt){
 const old=a.stance;
 const speed=a.moveSpeed;
 const gait=smooth((speed-.055)/.97);
 const pace=lerp(.694,.404,smooth((speed-.48)/2.55));
 const period=old?.match?.period??lerp(old?.period??pace,pace,damp(17,dt));
 const launch=a.footIntent?.moving&&!old?.moving;
 const across=launch?Math.abs(Math.sin(a.footIntent.heading-a.yaw)):0;
 const early=a.aligned&&launch&&Math.cos(a.footIntent.heading-a.yaw)>.87?.084:0;
 const prior=launch&&(!old||old.quiet)?.5*(a.footIntent.support||0)+early+(a.aligned?.112*smooth((across-.26)/.56):0):
  old?.phase??.06;
 const sustain=old?.match&&a.footIntent?.moving&&old?.moving?
   Math.min(a.footIntent.speed,old.match.effort):0;
 const phase=prior+dt/period*clamp(Math.max(sustain,speed)/.63,0,1);
 const active=a.aligned||a.low;
 const target=active?1:0;
 const weight=lerp(old?.weight??target,target,damp(active?29:14,dt));
 const match=matchAim(a,old,phase,dt);
 const state={phase,period,weight,gait,match,moving:a.footIntent?.moving,feet:[0,1].map(()=>({yaw:a.yaw,h:0})),step:null};
 const quiet=a.grounded&&speed<.29;
 if(quiet&&old?.quiet){
   // The next ankle changes support on an arc around the planted foot.
   // Limit lag at high turn rates, rather than twisting a straight leg.
   let step=old.step;
   const gaps=old.feet.map(f=>wrap(a.yaw-f.yaw));
   if(!step&&Math.max(...gaps.map(Math.abs))>.121){
     const k=Math.abs(gaps[0]-gaps[1])<.01?(gaps[0]>0?1:0):Number(Math.abs(gaps[1])>Math.abs(gaps[0]));
     step={k,t:0,origin:old.feet[k].yaw,length:clamp(.216-Math.abs(a.turnRate)*.015,.11,.224)};
   }
   for(let i=0;i<2;i++){
     state.feet[i].yaw=a.yaw-clamp(gaps[i],-.79,.79);
     if(step?.k===i){
       const u=Math.min(1,step.t+dt/step.length),gap=wrap(a.yaw-step.origin);
       const heading=step.origin+gap*smooth(u);
       state.feet[i].yaw=a.yaw+clamp(wrap(heading-a.yaw),-.79,.79);
       state.feet[i].h=Math.sin(u*Math.PI)*clamp(Math.abs(gap)*9+1,2.4,6.4);
       if(u<1)state.step={...step,t:u};
     }
   }
 }
 state.quiet=quiet;
 a.stance=state;
}
export function sampleStance(x,y,t){
 if(!x||!y)return y;
 return {...y,match:blendAim(x.match,y.match,t),phase:lerp(x.phase,y.phase,t),weight:lerp(x.weight,y.weight,t),gait:lerp(x.gait,y.gait,t),
   feet:y.feet.map((v,i)=>({yaw:mixAngle(x.feet[i].yaw,v.yaw,t),h:lerp(x.feet[i].h,v.h,t)}))};
}
export function plantTurn(p,a,idle){
 if(!a.stance?.quiet||idle<=.001)return;
 for(let i=0;i<2;i++){
   const b=a.stance.feet[i],k=i?13:7;
   const delta=wrap(b.yaw-a.yaw)*idle,c=Math.cos(delta),sn=Math.sin(delta),x=p[k],z=p[k+1];
   p[k]=x*c+z*sn;p[k+1]=z*c-x*sn;
   p[k+2]+=b.h*idle;p[k+3]+=delta*180/Math.PI;p[k+4]+=b.h*1.67;
   p[k+5]+=delta*10;
   p[4]+=(i?1:-1)*b.h*.35;
 }
}

// The search owns all directional walk channels. Once it fades out,
// keep the same alternating contacts in the free sprint.
export function precisionStride(a,p){
 return applyAim(a,p);
}
