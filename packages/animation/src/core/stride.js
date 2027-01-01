import {curves,clamp,D,mix,wrap,poses} from './motion.js';
import {padOffset} from './turns.js';

// One right-to-right cycle is twelve frames in the 30 fps study. Phase zero
// is right forefoot contact. Distances are cm, so every planted track has
// slope -strideLength / 12 relative to the moving character.
export const RUN_SPEED=5.78, RUN_SPAN=RUN_SPEED*40;
export const JOG_SPEED=3.36,JOG_SPAN=JOG_SPEED*100*16/30;
const tau=2*Math.PI, loop=t=>t-Math.floor(t), sides=[-1,1];
const sat=x=>clamp(x,0,1),ease=x=>sat(x)**2*(3-2*sat(x));
const periodic=(n,keys)=>{
 const last=keys.at(-1),first=keys[0],second=keys[1];
 const f=curves([[last[0]-n,...last.slice(1)],...keys,[n,...first.slice(1)],[n+second[0],...second.slice(1)]]);
 return t=>f(loop(t/n)*n);
};
// The second reference has a slower sixteen-frame gait, especially at
// 225.9–227.0 and 424.9–425.5. It has a longer load, lower heel recovery,
// more upright chest and compact arm action. Interpolate in contact space
// so changing gait does not restart the phase of either leg.
const jogBody=periodic(8,[
 [0,95,23,1],[1.3,91,25,2],[2.5,89.4,27,1],[4,91,26,.5],
 [5.9,95.2,23,0],[6.9,96.4,21,-1]
]);
const jogHand=periodic(16,[
 [0,16,-19,31,13],[1.6,19,-21,27,17],[3.5,23,-27,13,21],[5,24,-31,-3,22],
 [6.6,23,-33,-15,18],[8,22,-31,-19,14],[9.6,23,-32,-12,14],
 [11,25,-30,2,18],[12.4,24,-26,17,22],[14.2,17,-20,30,19],[15.2,15,-18,32,14]
]);
// Forward ball of foot, clearance and roll. Use identical linear tangents
// on both sides of the ground interval, including across the loop seam.
const jogContact=5.92,jogLead=42.5;
const jogFoot=curves([
 [-1,jogLead+JOG_SPAN/16,3,15],[0,jogLead,0,2.4],[1.4,jogLead-JOG_SPAN*1.4/16,0,.4],
 [3.4,jogLead-JOG_SPAN*3.4/16,0,5],[4.8,jogLead-JOG_SPAN*4.8/16,0,18],
 [jogContact,jogLead-JOG_SPAN*jogContact/16,0,39],[6.64,-35.4,3.4,51],
 [7.6,-55.4,12.6,57],[8.6,-63.6,24,59],[9.6,-57.2,35.5,66],
 [10.58,-44.8,39,69],[11.55,-32,32,59],[12.65,-15,18,46],
 [13.55,9,10.5,30],[14.65,35.7,5.8,17],[15.55,45.5,1.7,7],
 [16,jogLead,0,2.4],[17.4,jogLead-JOG_SPAN*1.4/16,0,.4]
]);
// Body height, spine pitch and chin. The head lags the
// downward impulse. The other leg repeats the lower-body curve half a cycle later.
const body=periodic(6,[
 [0,91.9,44.5,-1],[.9,87.9,46.5,1.5],[1.67,85.8,47.1,2.6],
 [2.53,86.6,46.9,2.3],[3.46,89.8,45.2,.6],[4.44,93.1,43.2,-1.5],[5.08,93.8,42.6,-2.8]
]);
// Open hand leads, then sweeps past the ribs. Opposite arm follows the
// travelling waist attachment except on deflection beats.
const hand=periodic(12,[
 [0,17,-16,33,19],[1.25,20,-21,24,16],[2.45,26,-31,8,13],
 [3.68,28,-35,-13,15],[5.2,26,-28,-35,20],[6.44,25,-24,-39,16],
 [7.52,27,-28,-28,12],[8.74,29,-34,-6,10],[10.1,25,-25,20,14],[11.35,17,-16,34,20]
]);
// The heel folds up behind the thigh, passes close to the body, then
// unfolds only after the leading knee has risen. Two ghost keys make the
// toe pitch and sole clearance C1 across the contact seam.
const shoe=periodic(12,[
 [0,0,5],[.79,0,1.2],[1.48,0,3],[2.39,0,19],[3.45,0,48],
 [4.12,7.2,59],[5.02,22.4,66],[5.96,37.2,71],[6.88,53.3,73],
 [7.6,54.5,71],[8.44,45,65],[9.27,33.5,54],[10.06,23,39],
 [10.84,12,25],[11.39,4.2,15]
]);
// Ankle forward distance with explicit tangent (cm / reference frame).
// At both ends the velocity matches the translating ground and rolling toe.
const arc=[
 [3.45,0,0],[4.18,-51.7,-23],[5.1,-71.6,-15],[5.81,-77.5,0],
 [6.75,-65.8,20],[7.55,-47.1,23],[8.44,-27.4,20],[9.26,-12.4,18],
 [10.1,4.6,23],[10.85,22.8,21],[11.42,28.3,0],[12,0,0]
];
const plant=3.45;
const along=(t,span=RUN_SPAN,pitch=shoe(t)[1])=>span*(.156-t/12)-padOffset(pitch);
function flight(t){
 if(t<=plant)return along(plant);
 if(t>=12)return along(0);
 const i=arc.findIndex(a=>a[0]>=t);
 const [x,a,da]=arc[i-1],[z,b,db]=arc[i],u=(t-x)/(z-x);
 const slope=k=>(along(k+.001)-along(k-.001))*500;
 const p=i===1?along(plant):a,v=i===1?slope(plant):da;
 const q=z===12?along(0):b,w=z===12?slope(0):db;
 return mix(p,q,u*u*(3-2*u))+(z-x)*u*(1-u)*(v*(1-u)-w*u);
}
export function strideSpan(speed){
 // Slow stick input shortens a walking step before it changes cadence.
 const natural=Math.min(RUN_SPAN,Math.max(42,Math.min(85*speed,91+24.26*speed)));
 return mix(natural,JOG_SPAN+(speed-JOG_SPEED)*22,ease(1-Math.abs(speed-JOG_SPEED)/1.18));
}
function foot(t,sign,span,drive,sprint,dx,dz,shift,jog){
 const side=Math.abs(dx),back=Math.max(0,-dz);
 const strafe=ease((side-.09)/.86);
 const duration=mix(mix(6.28,plant-.91*strafe-.36*back,drive),jogContact*.75,jog);
 const u=t<duration?t*plant/duration:plant+(t-duration)*(12-plant)/(12-duration);
 const [air,roll]=shoe(u);
 const contact=t<duration;
 const jf=contact?jogContact*t/duration:jogContact+(t-duration)*(16-jogContact)/(12-duration);
 const [middle,low,rake]=jog>0?jogFoot(jf):[0,0,0];
 const pitch=mix(roll*(.17+.83*drive)*(1-.54*side-.74*back),rake,jog);
 const yaw=sign*(6-3*sprint)+dx*(14+12*dz*dz);
 const knee=sign*(10-7*sprint+10*strafe)+dx*(11+15*dz*dz);
 const ray=padOffset(pitch),sn=Math.sin(yaw*D),cs=Math.cos(yaw*D);
 // The centreline narrows under load. Lateral and backward locomotion keep
 // separate lanes in depth so the knees do not swap sides while strafing.
 const spread=mix(mix(mix(12.8,5.8,sprint),11+span*.082,strafe),8.1,jog);
 const bias=sign*spread+sn*15;
 const push=span*mix((duration*.5+.147)/12,jogLead/JOG_SPAN,jog);
 const pass=contact?0:Math.sin((u-plant)*Math.PI/(12-plant))**2;
 const across=-sign*dx*(12+3*drive);
 let reach=push-span*t/12;
 if(!contact){
    // Warp from a compact walk to full extension. Both curves meet the
    // same moving contact points, with no stop on the seam.
    const v=(t-duration)/(12-duration);
    const ramp=.11;
    const reachSide=v<ramp?v*v/(2*ramp*(1-ramp)):v>1-ramp?1-(1-v)**2/(2*ramp*(1-ramp)):(v-.5*ramp)/(1-ramp);
    const small=reach+span*mix(ease(v),reachSide,strafe);
    const reference=(flight(u)+padOffset(roll))*span/RUN_SPAN;
    const begin=push-span*duration/12-span*(.156-plant/12),end=push-span*.156;
    const stride=reference+mix(begin,end,ease(v));
    const midBegin=push-span*duration/12-span*(jogLead/JOG_SPAN-jogContact/16);
    const midEnd=push-span*jogLead/JOG_SPAN;
    const jogReach=middle*span/JOG_SPAN+mix(midBegin,midEnd,ease(v));
    reach=mix(mix(small,stride,drive*(1-strafe)*(1-.74*back)),jogReach,jog);
 }
 const x=bias+dx*reach-sn*ray+sign*pass*(2+side*3)-shift;
 const z=across+dz*reach+15*(1-Math.max(0,dz)*drive)*(1-jog)-cs*ray;
 const clearance=mix(air*(.115+.885*drive)*(1-.52*side-.54*back),low,jog);
 const value=[x,z,clearance,yaw,pitch,knee];
 return {value,contact,clear:clearance,phase:t,px:x+shift+sn*ray,pz:z+cs*ray,
   label:contact?(u<1.1?'strike':u<2.31?'load':'push'):u<5.8?'follow':u<8.72?'tuck':u<10.82?'swing':'land'};
}

// A 2-D velocity blend in character space. The pitch and shoulder swing
// depend on forward speed, while foot timing depends on distance travelled.
export function stridePose(cycle,speed=RUN_SPEED,dx=0,dz=1,bank=0,launch=0){
 const f=loop(cycle)*12,theta=f*tau/12,side=Math.abs(dx);
 const drive=ease((speed-1.18)/3.39),run=ease((speed-1.68)/3.99);
 const sprint=run*ease((dz+.05)/1.05);
 const span=strideSpan(speed);
 const jog=ease((speed-1.9)/(JOG_SPEED-1.9))*(1-ease((speed-JOG_SPEED)/1.7))*ease((dz-.27)/.70);
 const jf=f/12*16,[jh,jp,jn]=jog>0?jogBody(jf):[0,0,0];
 const [height,pitch,nod]=body(f);
 const roll=Math.cos(theta-.86),lead=Math.cos(theta+.43);
 const shift=-roll*mix(3.65,1.9,drive)*(1-.46*side);
 const hy=lead*(7+7*drive)*dz+dx*21;
 const chest=-Math.cos(theta+.18)*(8+3.2*sprint)*dz+dx*9;
 const h=mix(mix(94.1,height,drive),jh,jog)-side*(4.4+2.4*drive)-3*Math.max(0,-dz)-launch*(5+3*sprint);
 const bend=mix(mix(6+6*drive+5*dz,pitch,sprint),jp,jog)+launch*(6+5*sprint);
 const feet=sides.map((s,i)=>foot((f+i*6)%12,s,span,drive,sprint,dx,dz,shift,jog));
 const open=hand(f);
 const p=[h,hy,chest,bend,roll*(1.1+1.7*drive)-dx*6-bank,-chest*.84-bank*.2,mix(nod*drive,jn,jog),
   ...feet[0].value,...feet[1].value,
   -32,-32,-12,96,-5,10,
   mix(25-3*lead,open[0],sprint),mix(-44+7*drive+3*lead,open[1],sprint),
   mix(7+25*lead*dz,open[2],sprint),open[3],1];
 if(jog>0){
    const wrist=jogHand(jf);
    for(let i=0;i<4;i++)p[25+i]=mix(p[25+i],wrist[i],jog);
 }
 p.stride={weight:1,x:shift,z:0,roll:-3.4*roll*drive-dx*3,cycle,feet,sprint:mix(sprint,.55,jog),bank,jog};
 return p;
}

// Transfer only the upper-body gesture on a flash. A guard beat must never
// restart the supporting leg or drive the body across the ground.
export function gesture(p,upper,seat){
 const a=1-clamp(seat,0,1);
 if(a<=0)return;
 for(const k of [2,3,4,5,6,19,20,21,22,23,24,25,26,27,28]){
   const amount=k===3?.42:k<7?.91:1;
   p[k]+=((k<7||k===22||k===23)?wrap(upper[k]-p[k]):upper[k]-p[k])*a*amount;
 }
 p[29]=seat;
}
// Reconstruct the two running passages on the decoded video frame grid.
// In the clean side shot the right foot lands near 113.87 s. Subsequent
// contacts alternate at six-frame intervals. Keep the opening dodge intact.
export function strideStudy(id,f,q){
 if(id!=='run'&&id!=='evade')return q;
 const dash=id==='evade',from=dash?25:0;
 if(f<from)return q;
 const weight=dash?ease((f-from)/6):1;
 if(!dash&&f>brakeFrame)return finishRun(q,f-brakeFrame);
 const phase=(f-(dash?105.45:113.28))/12;
 const p=stridePose(phase);
 gesture(p,q,q[31]);
 for(let i=0;i<29;i++)q[i]+=weight*((i===1||i===2||i===10||i===12||i===16||i===18||i===22)?wrap(p[i]-q[i]):p[i]-q[i]);
 const forward=(dash?227:0)+(f-(dash?29:0))*RUN_SPAN/12;
 q[29]=mix(q[29],forward,weight);q[30]=mix(q[30],p.stride.x,weight);
 q[31]=mix(q[31],p[29],weight);
 q.stride={...p.stride,weight};
 return q;
}

// The deceleration in the clip has three reads: sit behind a leading heel,
// let it come down, then gather the feet and rise. The response affects the
// rig only. Any new movement or action can interrupt it on its first tick.
const stop=curves([
 // fraction, pelvis, lean, lead z, lift, toe up, rear z, hip shift, hand y,z
 [0,85,27,26,9,3,-19,-1,-26,23],
 [.15,80,12,41,10,-15,-14,-7,-21,28],
 [.32,81,3,43,6,-16,-12,-9,-22,21],
 [.48,83,-4,41,1,-8,-10,-7,-30,14],
 [.59,86,-5,40,0,0,-10,-6,-36,11],
 [.74,92,-2,27,4,7,-6,-3,-43,9],
 [.91,97,1,7,0,1,-3,-1,-49,7],
 [1,99,1,1,0,0,0,0,-52,6]
]);
export function locomotion(a,idle,guard=false){
 const state=a.travel;
 if(!state)return idle;
 const delta=state.yaw-a.yaw;
 const dx=Math.sin(delta),dz=Math.cos(delta);
 if(state.mode==='brake'){
   const p=idle.slice(),s=state.side,t=state.age/state.end;
   const [h,bend,lead,lift,toe,rear,z,handY,handZ]=stop(t);
   const weight=(.27+.73*state.strength)*(1-ease((t-.72)/.28));
   const turn=-s*14;
   p[0]=mix(p[0],h,weight);p[1]=mix(p[1],turn,weight);
   p[2]=mix(p[2],-turn*.67,weight);p[3]=mix(p[3],bend,weight);
   p[4]-=weight*(s*6+state.bank);p[5]=-p[2]*.74;p[6]+=weight*5;
   if(!guard){p[25]+=weight*4;p[26]=mix(p[26],handY,weight);p[27]=mix(p[27],handZ,weight)}
   const feet=[];
   for(let i=0;i<2;i++){
     const sign=sides[i],front=s===sign,k=7+i*6;
     const advance=front?lead:rear;
     p[k]=mix(p[k],sign*(14+7*Math.abs(dx))+dx*advance*.68,weight);
     p[k+1]=mix(p[k+1],dz*advance-sign*dx*14,weight);
     // On braking, catch the moving body first. Let the rear foot take
     // a short gathering step before returning to the stationary stance.
     const recover=front?0:6*(Math.sin(Math.PI*sat(t/.21))**2+Math.sin(Math.PI*sat((t-.53)/.36))**2);
     p[k+2]=(front?lift*1.1:recover)*weight;
     p[k+3]=mix(p[k+3],sign*(front?10:24)+dx*21,weight);
     p[k+4]=(front?toe:0)*weight;p[k+5]=p[k+3];
     const contact=!front?t>=.196&&t<.54:t>.92;
     feet.push({contact,phase:0,label:contact?'stance':'gather'});
   }
   p.stride={cycle:state.cycle,weight:1,roll:-s*weight*4,x:-s*weight*3,z:z*weight,
     feet,sprint:state.strength*(1-ease(t/.52)),brake:true,bank:0};
   return p;
 }
 const p=stridePose(state.cycle,state.speed,dx,dz,state.bank,(1-ease(state.age/10))*ease(state.speed/3));
 if(state.redirect)pivotStride(p,state,a.yaw);
 if(guard){
   for(let i=19;i<=29;i++)p[i]=idle[i];
   for(const i of [2,3,4,5,6])p[i]=mix(p[i],idle[i],.87);
   p.stride.sprint*=.1;
 }
 return p;
}

// Reverse step, in ticks at 60 Hz. An independently planted forefoot buys
// time for the pelvis to turn. The gaze and ribcage lead on the next support.
const redirectBody=curves([
 // age, h, pelvis lag, shoulder lead, bend, bank, look
 [0,88,-7,8,39,4,15],[2,81,-15,16,26,8,17],[4,79,-17,19,21,11,19],
 [6,80,-9,14,24,10,15],[8,84,-3,10,33,7,9],[12,89,0,4,42,0,3]
]);
const pivotStep=curves([
 // age, loaded-foot x/z, lift, pitch, free-foot x/z, lift, pitch
 [0,10,17,0,5,14,-55,31,63],[2,18,9,0,11,20,-32,26,57],
 [3.9,28,-3,0,31,24,-5,12,34],[4.7,31,-11,3,47,24,4,6,18],
 [6,31,-19,13,58,25,11,0,5],[8,25,-39,26,62,18,3,0,5],
 [11,17,-36,41,65,12,-18,0,25]
]);
function pivotStride(p,state,yaw){
 const {age,first,dir}=state.redirect;
 if(age>=12)return p;
 const front=Number.isInteger(first)?-1:1,inside=dir===front;
 const [h,lag,lead,bend,bank,gaze]=redirectBody(age);
 const [supportX,supportZ,supportLift,supportPitch,freeX,freeZ,freeLift,freePitch]=pivotStep(age);
 const blend=1-ease((age-7.1)/4.9);
 for(const [i,value] of [h,lag*dir,lead*dir,bend,-bank*dir,gaze*dir,2].entries())p[i]=mix(p[i],value,blend);
 const mark=p.stride;
 mark.roll=mix(mark.roll,-3*dir,blend);mark.sprint=mix(mark.sprint,.46,blend);
 mark.x=mix(mark.x,front*(3-6*ease((age-2)/5)),blend);
 mark.redirect=true;
 for(let i=0;i<2;i++){
    const k=7+i*6,sign=sides[i],firstFoot=sign===front;
    const q=firstFoot?[front*supportX,supportZ,supportLift,-dir*12,supportPitch,front*12-dir*11]
                     :[sign*freeX,freeZ,freeLift,dir*21+sign*6,freePitch,sign*12+dir*13];
    if(firstFoot&&inside){
       // The inside foot unloads earlier. Roll off it before the returning
       // knee passes its lane, leaving clearance for the shoe.
       q[2]+=7*ease((age-2.42)/2.1)*(1-ease((age-4.5)/2.3));
       q[3]-=dir*6;
       q[4]+=18*ease((age-2.4)/1.6)*(1-ease((age-4)/2));
    }
    if(!firstFoot){
       // For an oblique cut, put the next foot in the outgoing direction
       // even while the torso is still turning toward that bearing.
       const d=wrap((state.wish-yaw)/D)*D;
       const aim=ease((age-2.2)/3.8);
       q[0]=mix(q[0],sign*Math.max(3,14*Math.cos(d)+sign*26*Math.sin(d)),aim);
       q[1]=mix(q[1],26*Math.cos(d)-sign*14*Math.sin(d),aim);
    }
    for(let j=0;j<6;j++)p[k+j]=mix(p[k+j],q[j],blend);
    const foot=mark.feet[i];
    foot.contact=firstFoot?age<=(inside?2.43:3.9):age>=6;
    if(firstFoot&&age<6)foot.anchor='redirect';
 }
 return p;
}

// In the separate, uninterrupted end of the run the right forefoot stays
// fixed through the whole stop. Use the same braking pose as gameplay,
// timed to the longer take, and a world-space track for the advancing heel.
const brakeFrame=161.28;
const stopPose=stridePose(0);
const lastContact=stopPose.stride.feet[0];
const heelTrack=curves([
 // frames after final right strike, lateral, forward, clearance, yaw, pitch, knee
 [0,...stopPose.slice(13,19)],[.9,11,-63,52,4,71,6],[1.96,14,-40,49,6,65,9],
 [3.2,16,-13,29,9,48,13],[4.31,18,9,17,10,24,14],[5.55,19,31,11,9,-8,13],
 [7.7,19,44,8,10,-15,14],[10.5,18,46,6,12,-15,14],[13.5,18,44,4,13,-9,14],
 [16.8,18,38,5,14,-2,14],[19.2,18,23,6,14,8,14],[22,19,5,1.5,14,3,14],[23.5,19,-2,0,14,0,14]
]);
function finishRun(q,time){
 const u=sat((time-1.8)/22),stance=[...poses.stand,1];
 const pose=locomotion({yaw:0,travel:{mode:'brake',bank:0,cycle:0,age:u,end:1,yaw:0,side:1,strength:1}},stance);
 const p=stopPose.map((n,i)=>mix(n,pose[i],ease(time/4.65)));
 const stride=stopPose.stride;
 const peak=3.35,pre=sat(time/peak),rest=ease((time-12)/11.5);
 const advance=RUN_SPAN/12*peak*(pre-.5*pre*pre);
 const xEnd=lastContact.px-stance[7]-Math.sin(stance[10]*D)*padOffset(stance[11]);
 const zEnd=lastContact.pz-stance[8]-Math.cos(stance[10]*D)*padOffset(stance[11]);
 const x=mix(mix(stride.x,2,ease(time/7)),xEnd,rest);
 const z=mix(advance,zEnd,rest);
 const yaw=mix(stopPose[10],stance[10],ease(time/18));
 const tilt=stopPose[11]*(1-ease(time/1.45)),d=padOffset(tilt);
 p.splice(7,6,lastContact.px-x-Math.sin(yaw*D)*d,lastContact.pz-z-Math.cos(yaw*D)*d,0,yaw,tilt,mix(stopPose[12],stance[12],ease(time/8)));
 p.splice(13,6,...heelTrack(time));
 const feet=sides.map((s,i)=>{
   const k=7+i*6,value=p.slice(k,k+6),ray=padOffset(value[4]);
   const px=x+value[0]+Math.sin(value[3]*D)*ray,pz=z+value[1]+Math.cos(value[3]*D)*ray;
   return {value,px,pz,clear:value[2],contact:!i||time>=23.5,
     label:!i?(time<3?'brake':'load'):time<5?'swing':time<14?'reach':time<23.5?'gather':'strike'};
 });
 for(let i=0;i<29;i++)q[i]=p[i];
 q[29]=brakeFrame*RUN_SPAN/12+z;q[30]=x;q[31]=1;
 q.stride={feet,weight:1,brake:true,roll:mix(stride.roll,pose.stride.roll,ease(time/6)),sprint:1-ease(time/9),x,z,cycle:0};
 return q;
}
