// Travel drives one continuous alternating contact clock. Different gaits
// have independent flight arcs, support durations and whole-body effort.
// No clip change can reset the supporting leg. Linear units in the authored
// curves are centimetres; stride lengths exposed to the motor are metres.
import {clamp,smooth,lerp,wrap,TAU} from '@arcforge2/core';
import {curves} from './motion.js';
import {padOffset} from './turns.js';

const D=Math.PI/180;
const ramp=(v,a,b)=>smooth((v-a)/(b-a));
export function sampleGait(a,old,speed,yaw,baseSpan){
 const style=a.strideProfile;
 if(!style)return null;
 const quality=ramp(Math.cos(yaw-a.yaw),.58,.946);
 const freedom=a.aligned||a.low||a.burst>0?0:quality;
 const want=freedom*ramp(speed,1.18,style.normal*.76);
 const prior=old?.mix??0;
 const mix=lerp(prior,want,want>prior?.38:.44);
 const desired=ramp(speed,style.normal,style.fast);
 const power=lerp(old?.power??desired,desired,.33);
 const near=lerp(3.12,style.normal/style.jogStep,ramp(speed,1.85,style.normal));
 const rate=lerp(near,style.fast/style.runStep,power);
 const adapted=200*speed/rate;
 const span=lerp(baseSpan,clamp(adapted,44,style.runStep*208),mix);
 return {mix,power,span};
}

const ease=(u)=>u*u*(3.-2.*u);
const loop=u=>u-Math.floor(u);
const jogSwing=curves([
 // Phase of free swing, ankle Z, sole clearance, pitch
 [0,-45,0,30],[.085,-50.2,2.6,38],[.148,-51.5,7.2,46],
 [.236,-47.6,13.6,53],[.33,-38.2,18.66,56],[.426,-26,18.9,52],
 [.528,-12,15.7,41],[.647,4.5,10.3,25],[.761,17.3,6.3,10.3],
 [.865,24.5,3.8,3.2],[.92,24.68,2.1,1.3],[1,19.,0,1.6]
]);
const runSwing=curves([
 [0,-34.,0,43.5],[.073,-46.9,5.8,55.6],[.167,-66.3,21.2,64.2],
 [.255,-77.3,36.5,70.4],[.33,-76.4,47.5,73.5],[.414,-64.4,54.1,72.8],
 [.493,-49.2,53.3,69],[.594,-30.2,43.8,60.6],[.724,-4.4,25.6,43.6],
 [.806,16.46,15.6,30.3],[.891,32.4,7.6,16.1],[.934,34.8,3.4,11.1],[1,25.3,0,4.3]
]);
const jogStance=curves([[0,1.6],[.21,.52],[.43,2.42],[.68,12.77],[.85,20.13],[1,30.]]);
const runStance=curves([[0,4.3],[.21,1.21],[.43,3.9],[.68,17.43],[.85,31.7],[1,43.5]]);
const normalLoad=curves([[0,94.18],[.13,92.38],[.32,90.38],[.51,90.96],[.77,93.8],[.9,94.9],[1,94.18]]);
const powerLoad=curves([[0,92.22],[.16,88.8],[.309,87.05],[.49,88.57],[.69,92.52],[.866,94.28],[1,92.22]]);
function sampleShoe(phase,power,cm,low){
 // Longer steps add time in the air. Preserve a reachable landing and
 // a bounded toe-off behind the hips, including during a speed blend.
 const nominal=lerp(178,262,power);
 const ratio=clamp(nominal/cm,.68,1.03);
 const support=lerp(.396,.264,power)*ratio**.61;
 const contact=phase<support;
 const strike=lerp(.193,.16,power)*cm*ratio**.8;
 const stance=u=>lerp(jogStance(u)[0],runStance(u)[0],power);
 let z,lift,angle;
 if(contact){
  angle=stance(phase/support);
  lift=0;z=strike-cm*phase-padOffset(angle);
 }else{
  const u=(phase-support)/(1.-support);
  const jog=jogSwing(u),run=runSwing(u);
  angle=lerp(jog[2],run[2],power);
  lift=lerp(jog[1]*(1.-.43*low),run[1],power);
  // Match the endpoint of each moving support. Widen the airborne
  // portion of the sprint even when the two phases are normalized.
  const last=strike-cm*support-padOffset(stance(1));
  const first=strike-padOffset(stance(0));
  const factor=lerp(cm/178.,cm/262.,power)*ratio;
  const curve=lerp(jog[0],run[0],power);
  const start=lerp(-45,-34,power),end=lerp(19.,25.3,power);
  z=curve*factor+lerp(last-start*factor,first-end*factor,ease(u));
 }
 return {z,lift,angle,contact};
}

export function shapeGait(a,p){
 const tr=a.travel,mark=p.stride,g=tr?.gaitStyle;
 if(!g||!mark||tr.mode!=='move'||mark.redirect||tr.match?.family==='cut'||g.mix<.005)return;
 const {power,span}=g;
 const k=g.mix*ramp(tr.age,2,15);
 if(k<.001)return;
 const cycle=loop(mark.cycle),beat=loop(cycle*2);
 const low=1.-ramp(tr.speed,1.84,3.41);
 const lean=lerp(17.2,41.6,power);
 const pelvis=lerp(normalLoad(beat)[0],powerLoad(beat)[0],power);
 const sway=Math.cos(cycle*TAU+.46);
 const shift=lerp(2.12,1.86,power)*-Math.cos(cycle*TAU-.86);
 const set=(i,v)=>p[i]=lerp(p[i],v,k);
 const heading=wrap(tr.yaw-a.yaw),sn=Math.sin(heading),cs=Math.cos(heading);
 set(0,pelvis+low*1.22);set(1,sway*lerp(8.2,14.1,power));
 set(2,-sway*lerp(6.1,11.,power));set(3,lean-6.4*low+Math.sin(beat*TAU)*lerp(.93,2.6,power));
 mark.x=lerp(mark.x,shift,k);
 mark.roll=lerp(mark.roll,-sway*lerp(2.14,3.62,power),k);
 mark.sprint=lerp(mark.sprint,.12+.88*power,k);
 mark.gaitDrive=power;mark.gaitWeight=k;mark.length=span*.01;
 for(let i=0;i<2;i++){
  const off=7+i*6,sign=i?1:-1,phase=loop(cycle+i*.5);
  const shoe=sampleShoe(phase,power,span,low);
  // The relaxed arms counterbalance the opposite leg. The attachment
  // layer supersedes these channels when both hands are occupied.
  if(a.freeHands){
   const reach=-Math.cos(phase*TAU+.38);
   const under=1.-reach*reach;
   const x=sign*(20.6+2.36*power-4.76*reach);
   const y=-24.6+reach*lerp(6.9,10.3,power)-under*lerp(6.2,8.1,power)+1.95*power;
   const z=lerp(7.45,1.78,power)+reach*lerp(23.2,34.8,power);
   const w0=i?25:19;
   set(w0,x);set(w0+1,y);set(w0+2,z);set(i?28:24,lerp(-10.,-2.,power)-reach*5.);
  }
  const lane=sign*lerp(8.56,6.48,power);
  const headingDeg=heading/D;
  const bow=Math.sin(Math.PI*clamp((phase-.36)/.64,0,1))**2;
  set(off,(lane+sign*bow*1.7)*cs+shoe.z*sn-shift);
  set(off+1,shoe.z*cs-lane*sn);set(off+2,shoe.lift);
  set(off+3,headingDeg+sign*lerp(5.4,3.,power));
  set(off+4,shoe.angle);
  set(off+5,headingDeg+sign*lerp(6.92,3.53,power));
  const foot=mark.feet[i];
  if(k>.52)foot.contact=shoe.contact;
  foot.clear=p[off+2];foot.phase=phase*12;
  foot.value=p.slice(off,off+6);
 }
}
