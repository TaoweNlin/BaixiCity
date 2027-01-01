// A separate lower-body search space for camera-relative travel. The
// upper rig remains free to follow the view. All tracks are authored here
// using the pilot's proportions; none require motion capture at runtime.
import {shapeGait} from './gaits.js';
import {clamp,damp,lerp,smooth,TAU,wrap} from '@arcforge2/core';
const resolution=48,channels=20,step=[6,13,24],degrees=180/Math.PI;
const cycle=t=>t-Math.floor(t),rate=(a,b,t)=>smooth((t-a)/(b-a));
const catalog=[];
const velocities=[[.52,1.02,1.56,1.78,2.02,2.45,2.94,3.53,4.15,5.35,6.56],[.48,.69,.84,1.03,1.37,1.73]];
const rows=(i)=>((i+resolution)%resolution)*channels;
const freeArc=(u,h)=>clamp((u-h)/(1-h),0,1);
const stance=(v,x,z,period,low)=>{
 // A side step has less usable reach than a forward one. Move up the
 // release event, not the position of a loaded shoe.
 const lateral=rate(.24,.83,Math.abs(x)/Math.max(v,.08));
 const time=Math.min((low?.59:lerp(.58,.50,rate(.55,1.99,v)))*period,
   lerp(.145,.447,lateral)/Math.max(.01,Math.abs(x)),lerp(.602,.531,rate(1.85,3.5,v))/Math.max(.01,Math.abs(z)));
 return clamp(time/period,.114,lerp(.59,.483,lateral));
};
const cycleTime=(v,low,side=0)=>{
 const normal=low?clamp(.72/Math.max(.18,v),.585,1.06):
   clamp(.51+.409/Math.max(.32,v)-.046*rate(1.36,1.84,v)-.135*rate(1.84,3.82,v),.406,1.15);
 return lerp(normal,clamp(.358+.445/Math.max(.32,v),.494,1.12),rate(.24,.83,side));
};
// The foot moves opposite the body in stance. In swing its world position
// advances between two footprints with a zero velocity at either end.
// The two shoes pass on different fore/aft tracks. Their screen projections
// can overlap without their actual soles occupying the same space.
function footTravel(u,duty,swing,period){
 return period*(duty*.5-u+smooth(swing));
}
function author(speed,angle,low){
 const heading=angle/degrees,dx=Math.sin(heading),dz=Math.cos(heading);
 const vx=dx*speed,vz=dz*speed,period=cycleTime(speed,low,Math.abs(dx));
 const duty=stance(speed,vx,vz,period,low);
 const data=new Float32Array(resolution*channels);
 const ground=clamp(speed/2.84,0,1),side=Math.abs(dx),back=Math.max(0,-dz);
 const run=rate(1.95,3.95,speed),lateral=rate(.24,.83,side);
 const reach=low?2.97:3.25+ground*.86+run*5.35;
 const bias=dx*(low?3.6:3.1);
 for(let n=0;n<resolution;n++){
  const i=n*channels,t=n/resolution,a=TAU*t,s=Math.cos(a+.28);
  // Height, pelvis turn, counter-twist, pitch, bank, lateral transfer,
  // hip roll and two complete shoe records in cm and degrees.
  const stepLoad=.5-.5*Math.cos((a-.17)*2.);
  data[i]=low?96.72+1.46*stepLoad:96.54+2.17*stepLoad-.27*ground-run*2.65+lateral*(2.03-stepLoad);
  data[i+1]=s*(low?4.18:6.32)-bias*1.21;
  data[i+2]=-6.8*s;data[i+3]=4.8+4*ground+1.1*back;
  data[i+4]=-bias*.18+Math.sin(a+.51)*1.88;
  data[i+5]=-Math.sin(a+.18)*(low?2.08:2.29)*(1.-lateral*.46);
  data[i+6]=-2.8*Math.sin(a-.34);data[i+7]=0;
  for(let j=0;j<2;j++){
   const sign=j?1:-1,k=i+8+6*j,u=cycle(t+.5*j),w=freeArc(u,duty);
   const bell=Math.sin(Math.PI*w),load=clamp(u/duty,0,1);
   const travel=footTravel(u,duty,w,period);
   const lift=reach*Math.pow(bell,1.56+.31*lateral)*(1.-.36*side-.19*back)*(.98+.34*(1.-1.76*back)*Math.sin(w*TAU));
   const push=Math.sin(w*TAU)*bell;
   data[k]=vx*travel*100;data[k+1]=vz*travel*100;
   data[k+2]=lift;
   data[k+3]=sign*(low?7.35:4.55)+dx*(4.2+2.15*run);
   const pushOff=low?5.8:lerp(17.1-12.4*side,-6.3,back);
   const touch=low?-2.11:lerp(-6.7+3.9*side,9.3,back);
   data[k+4]=u<duty?touch*(1.-rate(0,.276,load))+pushOff*rate(.68,1.,load):
    lerp(pushOff,touch,rate(.105,.786,w))+(low?3.3:7.71)*push*(1.-.54*side-1.86*back);
   data[k+5]=sign*(low?8.65:8.68)+dx*3.2+side*sign*bell*1.52;
   if(u<duty)data[i+7]+=1<<j;
  }
 }
 const velocity=new Float32Array(6*resolution);
 for(let i=0;i<resolution;i++)for(let j=0;j<2;j++)for(let q=0;q<3;q++){
   const k=8+j*6+q;
   velocity[i*6+j*3+q]=(data[rows(i+1)+k]-data[rows(i-1)+k])*.5*resolution/period;
 }
 return {id:catalog.length,name:(low?'low ':'aim ')+speed+' / '+angle,speed,angle,vx,vz,period,duty,low,data,velocity,
  path:step.flatMap(t=>[vx*t/60,vz*t/60])};
}
function init(){
 if(catalog.length)return;
 for(const [k,set] of velocities.entries())for(const speed of set)for(let a=-180;a<180;a+=15)
  catalog.push(author(speed,a,!!k));
}
export function aimMotionStats(){
 init();return {clips:catalog.length,frames:catalog.length*resolution,steps:[...step]};
}
function query(a,vx,vz){
 const heading=wrap((a.footIntent?.heading??a.yaw)-a.yaw);
 const speed=Math.min(a.strideProfile?.fast??6.56,a.footIntent?.speed??a.moveSpeed);
 const tx=Math.sin(heading)*speed,tz=Math.cos(heading)*speed;
 const q=[];
 for(const d of step){
   const t=d/60,k=(1-Math.exp(-22*t))/22;
   q.push(tx*t+(vx-tx)*k,tz*t+(vz-tz)*k);
 }
 return q;
}
function choose(a,previous,t,dx,dz){
 const path=query(a,dx,dz);
 const mid=Math.round(cycle(t)*resolution);
 const prior=previous&&catalog[previous.id],speed=Math.hypot(dx,dz);
 const n=prior?Math.round(cycle(previous.phase)*resolution)%resolution:0;
 const last=n*channels;
 let pick=null,best=Infinity,frame=0;
 for(const c of catalog){
   if(c.low!==!!a.low)continue;
   let energy=(c.speed-speed)**2*.09+((c.vx-dx)**2+(c.vz-dz)**2)*.26;
   if(c!==prior&&prior)energy+=.035;
   if(energy>=best)continue;
   for(let j=0;j<6;j++)energy+=(path[j]-c.path[j])**2*(j<2?2.9:1.78);
   if(energy>=best)continue;
   for(let k=-1;k<=1;k++){
     const sample=(mid+k+resolution)%resolution;
     const base=sample*channels;
     let score=energy+k*k*.02;
     if(prior){
       const mask=c.data[base+7],prev=prior.data[last+7];
       if(mask&&prev&&!(mask&prev))score+=.33;
       score+=.00065*(c.data[base+1]-prior.data[last+1])**2+.001*(c.data[base]-prior.data[last])**2;
       for(let j=0;j<6;j++){
         const field=8+Math.floor(j/3)*6+j%3;
         const v=prior.velocity[n*6+j];
         const dist=c.data[base+field]-(prior.data[last+field]+v/60);
         const dv=c.velocity[sample*6+j]-v;
         score+=dist*dist*(j%3===2?.00082:.00037)+.00000097*dv*dv;
       }
     }
     if(score<best){best=score;pick=c;frame=sample}
   }
 }
 return {clip:pick,score:best,frame};
}
export function matchAim(a,old,phase,dt){
 const prior=old?.match;
 if(!a.grounded||a.roll||a.burst>0||!a.footIntent||!a.footIntent.moving&&(!prior||prior.run>.45)||a.moveSpeed<.06&&(!prior||!a.footIntent.moving))return null;
 init();
 const s=Math.sin(a.yaw),c=Math.cos(a.yaw);
 const vx=a.vx*c-a.vz*s,vz=a.vx*s+a.vz*c;
 const {clip,score,frame}=choose(a,prior,phase,vx,vz);
 const style=a.strideProfile??{normal:4.15,fast:6.56,jogStep:1.25,runStep:1.76};
 const intensity=smooth((a.moveSpeed-style.normal)/Math.max(.1,style.fast-style.normal));
 const power=lerp(prior?.power??0,intensity,damp(23,dt));
 const rateRun=lerp(style.normal/style.jogStep,style.fast/style.runStep,power);
 const relative=Math.abs(wrap(a.footIntent.heading-a.yaw));
 const intention=a.fast&&a.footIntent.moving?1-rate(.24,1.28,relative):0;
 const forward=lerp(prior?.forward??0,intention,damp(intention>(prior?.forward??0)?12.4:8.7,dt));
 const run=smooth((forward-.033)/.942);
 const desired=clamp(200*a.moveSpeed/rateRun,59,style.runStep*210);
 // Preserve the shape of a stride that already left the floor. Reducing
 // both its reach and its weight at once folds the heel onto the hip.
 const spanRun=lerp(prior?.spanRun??desired,desired,damp(desired<(prior?.spanRun??0)?10:24,dt));
 const period=lerp(lerp(prior?.period??clip.period,clip.period,damp(18,dt)),2/rateRun,run);
 const speed=Math.min(style.fast,a.footIntent.speed);
 const heading=a.footIntent.heading-a.yaw;
 const forecast=stance(speed,speed*Math.sin(heading),speed*Math.cos(heading),cycleTime(speed,a.low,Math.abs(Math.sin(heading))),a.low);
 const span=Math.min(forecast,stance(a.moveSpeed,vx,vz,period,a.low));
 // Choose the next load length on approach. Releasing a button or
 // reversing direction cannot turn an airborne toe into a planted one.
 const pos=cycle(phase*2)*.5;
 const oldDuty=prior?.duty??span;
 const underLoad=pos<oldDuty&&prior&&Math.floor(2*prior.phase)===Math.floor(2*phase);
 const duty=underLoad?oldDuty:lerp(oldDuty,span,damp(24,dt));
 // The side target follows the motor's horizontal response.
 const qx=lerp(prior?.vx??vx,vx,damp(34,dt));
 const qz=lerp(prior?.vz??vz,vz,damp(25,dt));
 // In a reversal the capsule passes through zero speed for one tick.
 // Keep following the step already in flight; the weight of the gait
 // must not collapse to an idle pose and pop back on the next tick.
 const along=Math.hypot(qx,qz);
 const across=lerp(Math.abs(Math.sin(heading)),Math.abs(qx)/Math.max(.01,along),rate(.16,.86,along));
 const side=lerp(prior?.side??across,across,damp(29,dt));
 const switching=prior&&Math.sin(heading)*prior.vx<-.37?1:0;
 const redirect=lerp(prior?.redirect??0,switching,damp(switching?25:8,dt));
 const counter=lerp(prior?.counter??0,redirect,damp(redirect>(prior?.counter??0)?17:5.7,dt));
 const cross=lerp(prior?.cross??0,rate(.58,.98,side),damp(23,dt));
 const front=prior&&prior.cross>.04?prior.front:(a.footIntent.side<0?-1:1);
 const moving=prior?.length>6&&a.footIntent.moving;
 const carry=moving?Math.max(a.moveSpeed,Math.min(speed,1.34)):a.moveSpeed;
 const effort=lerp(prior?.effort??a.moveSpeed,carry,damp(19,dt));
 const difference=cycle(frame/resolution-phase+.5)-.5;
 const offset=lerp(prior?.offset??0,difference*.28*(1-run)*(1-cross),damp(21,dt));
 // A neighbour can be selected without changing its support phase.
 // Keep recent clips in phase during the short change of style, so
 // direction, height and toe roll never swap on a single render.
 const weights=blendWeights(prior?.weights,[[clip.id,1]],damp(22,dt));
 // Match the input sample at a fractional time. Never reset the gait to
 // frame zero when a better directional neighbour takes over.
 return {id:clip.id,weights,score,frame,period,duty,phase,offset,power,forward,run,spanRun,cross,side,effort,front,redirect,vx:qx,vz:qz,low:clip.low,
   counter,length:(prior?.length??0)+1,age:prior?.id===clip.id?prior.age+1:0};
}
function blendWeights(a,b,t){
 if(!a||t>=1)return b;
 if(t<=0)return a;
 if(a.length===1&&b.length===1&&a[0][0]===b[0][0])return b;
 const values=new Map();
 for(const [id,w] of a)values.set(id,(1-t)*w);
 for(const [id,w] of b)values.set(id,(values.get(id)??0)+t*w);
 const keep=Array.from(values).filter(r=>r[1]>.006);
 const total=keep.reduce((s,r)=>s+r[1],0);
 return keep.map(([id,v])=>[id,v/total]);
}
export function blendAim(a,b,t){
 if(t>=1)return b;
 if(!a||!b)return a;
 const p={...b,weights:blendWeights(a.weights,b.weights,t)};
 for(const k of ['vx','vz','period','duty','phase','offset','power','forward','run','spanRun','cross','side','effort','redirect','counter'])p[k]=lerp(a[k],b[k],t);
 return p;
}

function row(clip,time){
 const f=cycle(time)*resolution,i=Math.floor(f),t=f-i;
 const u=rows(i),v=rows(i+1),x=clip.data;
 return k=>lerp(x[u+k],x[v+k],t);
}
function soften(d,limit,room){
 if(Math.abs(d)<=limit)return d;
 return Math.sign(d)*(limit+room*Math.tanh((Math.abs(d)-limit)/room));
}
export function applyAim(a,p){
 const st=a.stance,m=st?.match;
 if(!m)return false;
 const c=catalog[m.id],t=m.phase+m.offset;
 const blend=(time)=>{
   if(m.weights.length===1)return row(catalog[m.weights[0][0]],time(catalog[m.weights[0][0]]));
   const rows=m.weights.map(([id,w])=>[row(catalog[id],time(catalog[id])),w]);
   return k=>rows.reduce((s,[get,w])=>s+get(k)*w,0);
 };
 const f=blend(()=>t);
 const effort=clamp(m.effort/1.32,.36,1);
 const amount=1;
 const mix=(i,x)=>p[i]=lerp(p[i],x,amount);
 const side=m.side;
 const cross=m.cross;
 const strideLoad=Math.cos(TAU*(t-.5*m.duty)),beat=cycle(t*2);
 const push=1-Math.cos(TAU*(beat-(m.duty*.55+.49)));
 const shift=lerp(f(5)*effort,-2.18*strideLoad,cross);
 for(let n=0;n<5;n++)mix(n,f(n));
 const sprint=rate(1.44,2.94,m.effort);
 const width=rate(1.19,2.02,m.effort)*cross;
 const pass=rate(.34,.95,cross)*rate(.36,1.06,m.effort);
 const front=m.front;
 p[0]=lerp(p[0],(m.low?95.6:94.9)+push*(m.low?1.13:1.66+sprint*.69)-0.99*m.counter,cross);
 p[1]=lerp(p[1],strideLoad*6.3-m.vx*1.65-(15.4+6.6*m.counter)*front*pass,cross);
 p[4]+=cross*strideLoad*2.61;
 const feet=[];
 for(let i=0;i<2;i++){
   const sign=i?1:-1,k=i?13:7,phi=cycle(t+i*.5);
   const h=m.duty;
   const held=phi<h;
   const swing=freeArc(phi,h);
   const foot=blend(q=>(held?q.duty*phi/h:q.duty+(1-q.duty)*swing)-i*.5),b=8+6*i;
   // Warp the selected shoe path by the motor's *actual* displacement.
   // Make room for a full plant before the soft end of the airborne arc.
   const unit=footTravel(phi,h,swing,m.period);
   const x=100*m.vx*unit;
   const z=100*m.vz*unit;
   const lateral=rate(.24,.83,side);
   const lane=lerp(8.6,11.12,rate(.08,.52,side))+(m.low?.42:0)-pass*.57;
   // The first step opens out of a neutral stance. It cannot begin
   // at the crossed end of a stride the actor has not taken.
   const launch=rate(2,9,m.length);
   const sideReach=lerp(soften(x,5.54,.495),x*launch,lateral);
   // The stepping shoe clears the other on a shallow forward arc.
   // Its partner pushes, bends back and gathers under the opposite hip.
   const lead=.5+.5*clamp(sign*m.vx/.85,-1,1);
   const peak=lead*.09+.429;
   const crest=rate(0,peak,swing)*rate(0,1-peak,1-swing);
   const pushBack=Math.sin(TAU*swing)*Math.sin(Math.PI*swing);
   const arc=sign*front;
   const slide=arc*(10.35+crest*(arc>0?-2.15:2.88))-.98*pushBack-3.04;
   const forward=soften(z,24.9,4.76)-1.08+sign*lateral*6.65*front+pass*slide;
   // A loaded sidestep rolls off its inside edge. Lift the moving
   // shoe early enough to clear the other ankle, and place it only
   // after the swing has reached the new footprint.
   const edge=rate(0,.126,swing)*rate(0,.126,1-swing);
   const bell=rate(.007,peak,swing)*rate(.012,1-peak,1-swing);
   const bounce=lerp(.86+.74*foot(b+2),(m.low?1.84:2.13)+bell*(m.low?1.81:3.54+lead*.57+1.23*sprint),cross);
   const lateralLift=bounce*edge;
   const height=held?0:lerp(foot(b+2),lateralLift,lateral)*Math.max(.76,effort);
   const soleGap=Math.min(height*lerp(.0076,.0096,lateral),.031)*rate(0,5,m.length);
   mix(k,sign*lane+sideReach-shift);
   mix(k+1,forward+sign*(m.low?1.84:1.07));
   const loading=clamp(phi/h,0,1);
   const heel=lerp(10.5,6.3,lead),touch=lerp(-2.6,-3.6,lead);
   const pitch=held?touch*(1-rate(0,.38,loading))+heel*rate(.56,1,loading):
     lerp(heel,touch,rate(.09,.84,swing))+pushBack*3.6;
   const toe=sign*4.2+m.vx*2.02+crest*sign*2.4;
   // Continue the rolling support point into the first part of swing.
   const recover=1-rate(0,.28,swing);
   const radius=q=>.157-.082*Math.sin(q/degrees)-(q<0?-.064:.192)*(1-Math.cos(q/degrees));
   const pad=cross*recover*100*(radius(touch)-radius(held?pitch:heel));
   p[k]+=Math.sin(toe/degrees)*pad;p[k+1]+=Math.cos(toe/degrees)*pad;
   mix(k+2,height);mix(k+3,lerp(foot(b+3),toe,cross));
   mix(k+4,lerp(foot(b+4),pitch,cross));mix(k+5,foot(b+5));
   feet.push({anchor:'aim'+Math.floor(t+i*.5),phase:phi*12,contact:held,clear:height,soleGap,label:held?'stance':'swing',swing});
 }
 p.stride={weight:1,x:shift,z:0,cycle:t,roll:lerp(f(6),-strideLoad*3.08,cross),feet,sprint:0,precision:true,bank:0,
   precisionWeight:amount,lateral:side,cross,width,pass,front,counter:m.counter,match:{family:'aim',clip:c.name,frame:m.frame,score:m.score}};
 // All moving poses share the same support clock. Change the relative
 // amplitude and travel of each limb instead of switching foot tracks.
 if(m.run>.0001){
   const heading=clamp(Math.atan2(m.vx,m.vz),-.165,.165)*rate(.4,.96,m.run);
   const locomotor={...a,travel:{mode:'move',age:18,yaw:a.yaw+heading,cycle:t,speed:a.moveSpeed,
     gaitStyle:{mix:m.run,power:m.power,span:m.spanRun}}};
   shapeGait(locomotor,p);
   for(const foot of p.stride.feet){
     foot.soleGap=Math.min(.028,foot.clear*.01*(1-m.run)*.76);
     if(foot.contact&&foot.clear>.32)foot.contact=false;
   }
   if(m.run>.5)p.stride.precision=false;
 }
 p.stride.directed=true;
 return true;
}
