import {curves,D,wrap} from './motion.js';
import {padOffset} from './turns.js';
import {smooth,lerp} from '@arcforge2/core';

// Keep the start of each impact and all of its hit frames on the original
// clock. Gradually spend the extra recovery time on the load after impact,
// then recover the original playback rate. Neither endpoint is a frozen frame.
const lead={a1:1,a2:1,a3:2,a4:4,bolt:30,ex:5,link:7,ult:8,counter:5,pursue:6,dash:3,riposte:5,special:2};
export function releaseClock(m,age){
 if(!m.extra)return age;
 return age-m.extra*smooth((age-(lead[m.id]||0))/(m.extra+16));
}

// Combat exits are separate from the motion studies. If another command is
// already buffered, the original attack blend cuts directly into it. Otherwise
// the body follows through on the same pair of contacts before stepping back.
// Times below are 60 Hz action ticks. Heading of the stroke is WORLD-relative
// in these curves so turning the chest cannot reverse the arm a second time.
// Body rows: tick, X/Z balance, height, hips, chest, lean, roll, gaze, nod,
// pelvic tilt. Arm rows: tick, R xyz, heading, elevation, elbow, L xyz,
// elbow, carry. Foot rows: tick, pad x/z, clearance, yaw, pitch, knee.
const sweep={
 start:13,approach:11.5,rate:.5,pivotEnd:13,finish:133,
 body:[
 [14,-5.2,84,70,41,46,71,8,-23,20,-4],
 [16,-6,86,68,49,60,64,7,-34,16,-6],
 [19,-6.6,86.7,66,54,69,53,6,-47,11,-6],
 [23,-7.2,86.8,66.6,55.5,71.5,48,5,-52,9,-5],
 [31,-7,86,68.5,54,69,45,4,-51,8,-4],
 [44,-6.3,85,70,51,65,42.5,3,-50,8,-3],
 [50,-6.6,85,70.2,50,63,41,2,-48,8,-3],
 [56,-7.6,86.6,69,46,54,40,0,-43,8,-4],
 [64,-10.5,92,76,31,29,30,-4,-27,5,-6],
 [71,-9,96,87,19,11,17,-4,-13,3,-4],
 [80,-3,95,93,9,-4,6,-1,2,3,-1],
 [89,1,89,95,3,-14,1,1,9,4,2],
 [98,1.5,83.5,95.5,-3,-18,-3,3,13,6,2],
 [108,.2,82,96,-6,-13,-2,3,11,5,1],
 [121,0,82,98.5,-4,-8,-1,2,6,3,.5],
 [137,0,82,98,-3,-8,0,2,5,3,.4]],
 arms:[
 [14,-24,-19,27,140,-5,25,37,5,-42,32,0],
 [16,-21,-21,29,158,-6,23,34,0,-43,27,0],
 [19,-18,-25,32,168,-9,19,29,-6,-42,23,0],
 [23,-17,-27,33,170,-11,17,26,-10,-40,21,0],
 [31,-16,-29,32,169,-13,15,25,-15,-37,19,0],
 [44,-17,-31,30,167,-15,14,25,-19,-34,16,0],
 [50,-17,-31,29,165,-16,14,24,-20,-32,15,0],
 [57,-16,-32,32,151,-24,18,24,-23,-25,15,0],
 [65,-17,-35,40,125,-46,22,26,-29,-14,13,0],
 [73,-22,-39,33,67,-62,19,28,-37,2,11,0],
 [80,-30,-42,25,-8,-60,13,29,-44,10,7,0],
 [89,-34,-43,14,-48,-41,12,29,-48,11,5,.04],
 [96,-35,-42,3,-21,-29,13,27,-46,10,4,.26],
 [103,-35,-41,-5,32,-16,12,27,-43,8,3,.76],
 [109,-32,-42,-8,76,-8,7,27,-44,7,2,1],
 [124,-31,-45,-12,86,-4,0,28,-51,4,0,1],
 [137,-31,-45,-12,86,-4,0,28,-51,4,0,1]],
 r:[
 [16,-12,125,0,21,3,23],[20,-12,125,0,27,5,28],[29,-12,125,0,27,2,29],
 [48,-12,125,0,23,1,26],[58,-12,125,0,14,0,17],[67,-12,125,0,3,0,6],
 [78,-12,125,0,-9,0,-9],[81,-12,125,0,-11,5,-12],
 [86,-18,112,5.6,-14,12,-14],[91,-26.45,98.3,0,-13,0,-13],[137,-26.45,98.3,0,-13,0,-13]],
 l:[
 [16,10,31,0,53,40,57],[20,10,31,0,59,39,62],[27,10,31,0,58,33,61],
 [46,10,31,0,54,30,57],[56,10,31,0,48,36,51],[60,10,31,0,39,47,43],
 [64,13,39,5,31,49,34],[70,22,70,9,21,29,23],[76,26.8,96.25,0,14,0,14],
 [137,26.8,96.25,0,14,0,14]],
 support:[[[13,81,0],[91,137,1]],[[13,60,0],[76,137,1]]]
};

const lift={
 start:15,approach:22,rate:.8,pivotEnd:22,finish:129,
 body:[
 [17,.4,115.6,94,101,127,7,5,-39,5,-6],
 [21,0,115.5,93.5,101,125,7,4,-47,6,-5],
 [31,0,115,94.5,99,119,4,2,-52,6,-4],
 [43,1.5,114,94,95,113,4,1,-54,6,-2],
 [49,2,114,93,92,105,6,1,-54,7,-1],
 [56,4,114,92,83,89,9,-1,-48,8,1],
 [65,5,112,92.6,57,58,11,-4,-37,6,4],
 [74,.5,111,94,26,25,7,-3,-20,5,1],
 [83,-1,114,95,9,-2,3,0,1,4,-1],
 [95,0,115,96,-2,-15,-1,3,12,6,1],
 [105,0,115,96.5,-6,-14,-2,3,11,5,1],
 [119,0,115,98.3,-4,-8,-1,2,6,3,.5],
 [133,0,115,98,-3,-8,0,2,5,3,.4]],
 arms:[
 [17,-3,12,31,103,83,46,30,-32,-5,12,0],
 [21,-1,12,33,111,82,42,30,-30,-6,16,0],
 [32,0,9,33,118,76,40,30,-32,-5,15,0],
 [43,1,5,32,120,70,39,29,-34,-5,13,0],
 [50,0,1,32,119,65,37,28,-34,-4,13,0],
 [58,-5,-10,34,113,41,34,26,-32,-2,12,0],
 [66,-16,-21,34,83,3,32,23,-32,7,12,0],
 [75,-26,-33,31,27,-36,22,24,-37,11,10,0],
 [84,-33,-41,23,-31,-54,13,28,-45,12,7,0],
 [92,-35,-42,10,-45,-39,11,29,-48,10,5,.09],
 [98,-35,-42,0,0,-24,13,27,-46,9,3,.41],
 [104,-34,-41,-6,57,-9,10,27,-45,7,2,.91],
 [110,-32,-43,-9,79,-6,6,27,-46,6,1,1],
 [124,-31,-45,-12,86,-4,0,28,-51,4,0,1],
 [133,-31,-45,-12,86,-4,0,28,-51,4,0,1]],
 r:[
 [18,-8,134,0,112,22,114],[32,-8,134,0,106,15,107],
 [47,-8,134,0,101,14,102],[54,-8,134,0,90,19,94],
 [60,-16,135,7,51,16,54],[66,-24,134,3,5,3,9],
 [69,-26.53,131.3,0,-12,0,-11],[80,-26.53,131.3,0,-13,0,-13],[133,-26.53,131.3,0,-13,0,-13]],
 l:[
 [18,23,100,0,111,1,113],[32,23,100,0,105,0,106],
 [47,23,100,0,100,0,99],[56,23,100,0,96,0,95],
 [64,23,100,0,84,1,85],[71,23,100,0,62,16,64],
 [76,26,112,5,43,13,46],[82,26.8,129.25,0,14,0,14],
 [133,26.8,129.25,0,14,0,14]],
 support:[[[15,54,2],[69,133,3]],[[15,71,3],[82,133,4]]]
};

function compile(id,data,sample){
 const {start,approach,rate,pivotEnd,body,arms,r,l,support,finish}=data;
 const mass=[],hand=[],feet=[[],[]];
 // Import both the pose and the incoming velocity. The two sets of Euler
 // channels share one unwrapped arc through the contact, including the 360°
 // turn coming into the uppercut.
 for(const dt of [-1,0]){
   const p=sample('combo',approach+dt*rate),w=p.turn,t=start+dt;
   mass.push([t,w.x,w.z,p[0],wrap(p[1]),wrap(p[2]),...p.slice(3,7),w.roll]);
   hand.push([t,...p.slice(19,22),wrap(p[2]+p[22]),...p.slice(23)]);
   w.feet.forEach((v,i)=>feet[i].push([t,v.px,v.pz,v.clear,wrap(v.value[3]),v.value[4],wrap(v.value[5])]));
 }
 const trunk=curves(mass.concat(body)),wrists=curves(hand.concat(arms));
 const legs=[curves(feet[0].concat(r)),curves(feet[1].concat(l))];
 return (t,idle)=>{
    const [x,z,h,hy,y,pitch,bank,look,nod,roll]=trunk(t);
    const pads=legs.map((fn,i)=>{
       const [px,pz,clear,yaw,tilt,knee]=fn(t),d=padOffset(tilt);
       const contact=support[i].find(([a,b])=>t>=a&&t<=b);
       return {value:[px-x-d*Math.sin(yaw*D),pz-z-d*Math.cos(yaw*D),clear,yaw,tilt,knee],
          px,pz,clear,contact:!!contact,index:contact?.[2]??-1};
    });
    const arms=wrists(t);arms[3]-=y;
    const p=[h,hy,y,pitch,bank,look,nod,...pads[0].value,...pads[1].value,...arms];
    const settle=smooth((t-finish+17)/17);
    if(settle)for(let i=0;i<p.length;i++)p[i]=lerp(p[i],idle[i],settle);
    const weight=1-smooth((t-95)/15);
    // The contact phase remains at the outgoing pivot while the player
    // waits. A late link must reuse the same planted pad as a fast link.
    if(weight>0)p.turn={id,t:Math.min(pivotEnd,approach+(t-start)*rate),x,z,roll,weight,feet:pads};
    return p;
 };
}
export const makeExits=sample=>({a1:compile('a1',sweep,sample),a2:compile('a2',lift,sample)});

// Recoil is absorbed by the supporting knee, followed by the chest and hand.
// Apply it over the held beats of the authored study, leaving airborne
// approaches, branches and all active contact bands at their original speed.
// Each envelope below uses the clip's own frame positions, including retiming.
const pulse=(x,a,b,c,d)=>smooth((x-a)/(b-a))*(1-smooth((x-c)/(d-c)));
const wheelStart={dash:55,counter:82,pursue:63,riposte:98};
// Small wrist roll to the waist after a running or reactive attack. The full
// demonstration's extended side flourish remains available in the viewer.
const returnArm=curves([
 [0,-45,-28,25,-75,-36,0,29,-30,8,0,0],
 [4,-40,-34,24,-62,-50,9,27,-35,8,3,0],
 [9,-36,-39,18,-44,-58,11,27,-41,9,4,0],
 [13,-35,-42,9,-25,-44,12,27,-46,9,4,.04],
 [16,-35,-42,1,0,-28,12,27,-47,8,3,.21],
 [19,-34,-41,-5,41,-17,10,27,-45,7,2,.68],
 [23,-31,-42,-9,90,-6,7,27,-44,7,1,1],
 [29,-31,-45,-12,94,-4,0,28,-51,4,0,1]
]);
// The last impact lands in a long, low stance. First let the heel settle,
// then transfer weight to the bent leg. Draw the stretched foot in on two
// distinct steps, leaving the opposite toe fixed until it is unloaded.
// Keys are simulation ticks. Pad coordinates are relative to the resting root.
const finishBody=curves([
 [43,0,43,-93,-116,43,-9,38,7,-3],
 [50,-.6,44,-95,-119,47,-7,39,10,-4],
 [58,-1.5,45,-94,-117,44,-8,39,8,-5],
 [69,-1.9,47,-91,-111,40,-8,40,6,-5],
 [75,-1.4,48,-87,-104,39,-9,40,7,-4],
 [83,.8,54,-76,-88,34,-10,36,10,-2],
 [92,4,64,-56,-64,29,-7,31,9,2],
 [99,3.6,69,-41,-46,25,-4,24,6,3],
 [110,5,82,-24,-26,14,-3,14,5,2],
 [117,5.8,86,-16,-17,11,-2,10,4,1],
 [124,3.5,93,-8,-10,5,0,6,4,0],
 [132,-1.5,96,-3,-12,1,3,8,5,-1],
 [140,-2.4,97,-1,-15,-2,4,10,6,-1],
 [150,.3,97.5,-5,-11,-1,2,7,4,1],
 [163,0,98,-3,-8,0,2,5,3,0],
 [181,0,98,-3,-8,0,2,5,3,0]
]);
const finishFeet=[curves([
 [43,-43,-104,0,-147,-13,-142],[50,-43,-103,0,-147,-11,-142],
 [60,-42,-93,0,-142,-1,-138],[68,-42,-93,0,-133,4,-129],
 [74,-42,-93,0,-125,12,-122],[81,-37,-67,8,-102,23,-99],
 [89,-29,-33,5,-72,24,-69],[94,-26,-24,0,-55,18,-53],
 [106,-26,-24,0,-27,12,-25],[115,-26,-24,0,-19,13,-17],
 [122,-27,-6,6,-15,18,-14],[129,-26.45,16.3,0,-13,0,-13],
 [181,-26.45,16.3,0,-13,0,-13]
]),curves([
 [43,23,25,0,-77,42,-86],[53,23,25,0,-79,45,-80],
 [69,23,25,0,-68,41,-71],[82,23,25,0,-44,33,-46],
 [95,23,25,0,-21,19,-25],[107,23,25,0,-4,6,-8],
 [117,23,25,0,6,0,5],[132,23,25,0,11,6,11],
 [139,25,19,3.7,15,9,14],[145,26.8,14.25,0,14,0,14],
 [181,26.8,14.25,0,14,0,14]
])];
function finishSteps(p,t){
 const [x,...v]=finishBody(t),roll=v.pop();
 const fade=smooth((t-43)/6)*(1-smooth((t-160)/15));
 const weight=smooth((t-43)/16)*(1-smooth((t-146)/14));
 const pads=finishFeet.map((fn,i)=>{
   const [px,pz,clear,yaw,tilt,knee]=fn(t),d=padOffset(tilt);
   const index=i?(t<=132?0:t>=145?1:-1):(t<=74?0:t>=94&&t<=115?1:t>=129?2:-1);
   const value=[px-x-d*Math.sin(yaw*D),pz-d*Math.cos(yaw*D),clear,yaw,tilt,knee];
   v.push(...value);
   return {px,pz,clear,contact:index>=0,index,value}
 });
 for(let i=0;i<v.length;i++)p[i]=lerp(p[i],v[i],fade);
 if(weight>0)p.turn={id:'a4',t:t*.5,x,z:0,roll,weight,feet:pads};
 const relax=pulse(t,70,118,160,175);
 p[25]=lerp(p[25],28,relax);p[26]=lerp(p[26],-47,relax);p[27]=lerp(p[27],7,relax);
}

export function followThrough(p,{move,f,tick}){
 const start=wheelStart[move];
 if(start!==undefined&&f>=start){
   const time=f-start,arm=returnArm(time),k=pulse(time,0,3,23,29);
   for(let i=0;i<11;i++){
      const j=19+i;
      p[j]+=k*((j===22||j===23)?wrap(arm[i]-p[j]):arm[i]-p[j]);
   }
   const relax=pulse(time,0,7,17,27);
   p[2]+=relax*wrap(-9-p[2]);p[4]=lerp(p[4],1,relax);p[5]=lerp(p[5],6,relax);
   return p;
 }
 switch(move){
   case 'a3':{
     const load=pulse(f,18,20,20,24.5),lift=pulse(f,20,27,32,39);
     p[0]+=-1.4*load+3.4*lift;p[3]+=4*load-6*lift;
     p[2]+=5*lift;p[5]-=3*lift;p[6]+=3*load-4*lift;
     p[25]+=4*load-4*lift;p[26]+=5*lift;p[27]-=6*lift;
     break;
   }
   case 'a4':{
     const settle=pulse(f,68,73,77,86);
     p[21]-=5*settle;p[22]-=9*settle;p[23]-=7*settle;
     p[27]+=5*settle;
     finishSteps(p,tick);
     break;
   }
   case 'dash':{
     const load=pulse(f,25,28,29,34),ease=pulse(f,25,34,46,49.9);
     p[0]+=8*ease-2*load;p[3]+=3*load-37*ease;p[4]-=9*ease;p[6]-=18*ease;
     p[2]+=10*ease;p[5]-=9*ease;p[19]-=3*ease;p[20]-=23*ease;
     p[21]+=6*ease;p[22]+=7*load-13*ease;p[23]-=10*ease;
     p[25]-=12*ease;p[26]-=23*ease;p[27]+=19*ease;
     break;
   }
   case 'pursue':
   case 'counter':{
     const t=f-(move==='counter'?19:0);
     const press=pulse(t,17,21,22,27),ease=pulse(t,20,35,41,48);
     p[0]+=5*ease;p[3]+=4*press-8*ease;p[4]-=3*ease;p[6]-=6*ease;
     p[19]-=5*press;p[22]+=12*press-4*ease;p[23]-=6*press;
     p[25]-=7*ease;p[26]+=5*ease;p[27]+=7*ease;
     break;
   }
   case 'special':{
     const high=pulse(f,18,21,21.5,27),ease=pulse(f,20,27,29,35);
     p[0]-=2*ease;p[3]-=3*high;p[5]+=4*ease;p[6]+=3*ease;
     p[19]-=2*high;p[20]+=4*high-7*ease;p[21]+=3*ease;
     p[22]+=5*high;p[23]+=5*high-10*ease;p[26]+=4*ease;
     break;
   }
   case 'ex':
   case 'link':{
     const x=move==='ex'?40:46,stop=move==='ex'?60:55;
     const hit=pulse(f,x-1,x+1.5,x+2,x+4),rise=pulse(f,x,x+8,stop,stop+6);
     p[3]+=5*hit-16*rise;p[6]-=11*rise;p[0]+=5*rise;
     p[25]+=4*rise;p[26]+=9*rise;p[27]+=4*hit;
     break;
   }
   case 'bolt':{
     const recover=pulse(f,63,73,75,86);
     p[3]-=10*recover;p[9]-=12*recover;p[11]-=8*recover;
     p[26]+=4*recover;p[27]-=6*recover;
     break;
   }
   case 'riposte':{
     const catchWeight=pulse(f,56,59,61,65),lift=pulse(f,58,71,78,86);
     p[0]+=5*lift-2*catchWeight;p[3]+=3*catchWeight-7*lift;p[6]-=5*lift;
     p[20]-=4*lift;p[21]-=7*lift;p[22]+=10*catchWeight-4*lift;
     p[23]+=4*catchWeight;p[26]-=8*lift;
     break;
   }
   case 'ult':{
     const press=pulse(f,138,144,145,151),rise=pulse(f,143,158,164,177);
     p[0]+=4*rise;p[3]+=3*press-6*rise;p[5]+=4*rise;p[6]-=6*rise;
     p[19]-=6*rise;p[21]+=4*press;p[22]+=9*press;p[23]-=9*rise;
     p[26]-=6*rise;p[27]+=5*rise;
     break;
   }
 }
 return p;
}
