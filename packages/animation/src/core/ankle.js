// Pitch is relative to the ground at plant, and to the tibia during
// recovery. Distances are in metres, angles in degrees, hull stations in mm.
import {clamp,smooth,lerp} from '@arcforge2/core';
const D=Math.PI/180;
const ramp=(v,a,b)=>smooth((v-a)/(b-a));
const positive=x=>x<=-2?0:x>=2?x:(x+2)*(x+2)*.125;
export function soleFloor(hull,pitch){
 const sn=Math.sin(pitch*D),cs=Math.cos(pitch*D);
 let h=.0825;
 for(const [length,depth] of hull)h=Math.max(h,(length*sn+depth*cs)*.001+.00092);
 return h;
}
export function rollDistance(p){
 return .082*Math.sin(p*D)+(p<0?-.064:.192)*(1.-Math.cos(p*D));
}
export function footTrack(stride,side,pitch,clearance,previous,dt,yaw){
 const event=stride?.feet?.[side<0?0:1];
 const phase=event?.phase??0;
 const moving=!!stride&&!(stride.precision||stride.brake||stride.redirect);
 const drive=moving?ramp(stride.sprint??0,.04,.87):0;
 const load=moving?ramp(phase,.46,1.76)*(1.-ramp(phase,2.41,4.58))*drive:0;
 // The heel rises while the contact patch rolls towards the toe. Keep
 // the original world-space point, changing the ankle's lever arm only.
 const unroll=moving?ramp(phase,9.64,11.67)*drive:0;
 const touch=moving?(1.-ramp(phase,.1,.66))*drive:0;
 let roll=lerp(pitch,3.6,touch)+load*12.6-unroll*Math.max(0,pitch*.78);
 const prev=previous?.pitch??roll,heading=previous?.yaw??yaw;
 const turning=dt>0?dt*952:180;
 // Carry the incoming heel rotation across the whole braking sweep.
 // Switching the limiter on only at the last 28 mm moves the support
 // plane under the ankle by several centimetres in one frame.
 if(clearance<2.8||event?.sweepClearance>0)roll=clamp(roll,prev-turning,prev+turning);
 // A raised heel has no ground pivot during a gathering step.
 const approach=(1.-ramp(clearance,0.,7.2))*(1-ramp(event?.sweepClearance??0,.001,.012));
 const travel=approach*(rollDistance(roll)-.082*Math.sin(pitch*D)-.157*(1.-Math.cos(pitch*D)));
 const contact=!!event?.contact&&clearance<1.2;
 const settle=moving&&event?.contact&&phase<1.6&&clearance<3.8&&drive>.71;
 const target=moving?lerp(13.4,-5.6,ramp(phase,5.49,8.22))*(.49+.51*drive):2.;
 const cue=moving?target:lerp(previous?.cue??target,target,1.-Math.exp(-dt*21));
 const gap=event?.sweepClearance||0;
 return {roll,travel,drive,moving,phase,prev,turning,heading,contact,settle,cue,gap,soleGap:event?.soleGap??0};
}
export function followTibia(track,ankle,knee,yaw,side){
 const {roll,phase,drive,prev,turning,moving,contact,settle,heading}=track;
 const sn=Math.sin(yaw*D),cs=Math.cos(yaw*D);
 const x=knee.x-ankle.x,y=knee.y-ankle.y,z=knee.z-ankle.z;
 const shin=Math.atan2(x*sn+z*cs,y)/D;
 // The airborne instep relaxes behind the knee and unfolds as the knee
 // comes forward. At ground contact the sole takes over again.
 const height=ankle.y+track.gap;
 const air=(contact||settle)?0:ramp(height,.157,.337);
 const weight=air*ramp(shin,22.,64.);
 const airborne=clamp(shin+track.cue,-14,123);
 let goal=lerp(roll,airborne,weight);
 if(moving&&phase>7.3&&phase<11.95){
   const unfold=ramp(phase,7.3,9.44)*(1.-ramp(phase,10.35,11.88));
   goal=lerp(goal,Math.max(2,shin-3),unfold*drive*.71);
 }
 // The last gathering step can drag a raised heel through the old ground
 // pose. Bounds vary with load and are continuous at the edge of the clamp.
 const flexLimit=lerp(28.8,14.2,ramp(height,.097,.278))-track.gap*91.;
 goal+=positive(shin-flexLimit-goal);
 goal-=positive(goal-shin-28.);
 const pitch=clamp(goal,prev-turning,prev+turning);
 const toeYaw=yaw-side*weight*drive*1.64;
 return {pitch,yaw:clamp(toeYaw,heading-turning*.46,heading+turning*.46),
  bank:side*weight*(.63+1.46*drive)};
}
