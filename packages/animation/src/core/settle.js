import {curves,wrap,clamp} from './motion.js';
import {padOffset} from './turns.js';

const ease=x=>{x=clamp(x,0,1);return x*x*(3-2*x)};
// P01 16.54–17.33 and the reverse angle at 153.35–154.20. A single
// sweep completes its weight transfer instead of lifting the spare foot
// for a follow-up. Frame, lateral/forward position, hips, shoulders, gaze.
const settle=curves([
 [10,-4,75,70,26,28,72,9,-15,18,2],
 [11,-4,80,72,31,38,75,10,-19,18,1],
 [12,-3,79,75,24,30,77,10,-18,17,0],
 [14,-2,72,82,14,18,87,8,-12,11,-2],
 [17,-1,67,85,11,14,91,7,-10,11,-3],
 [20,-1,66,85,10,13,92,6,-8,10,-3],
 [22,-2,68,81,9,11,89,5,-9,11,-2],
 [23.6,-5,78,69,9,12,81,4,-10,11,-4],
 [25,-8,84,63,11,15,71,1,-9,10,-6],
 [26.4,-10,90,69,15,21,48,-6,-12,11,-6],
 [28,-8,96,85,10,21,22,-11,-14,4,-6],
 [29.6,-4,99,94,5,17,6,-9,-13,0,-3],
 [31,0,99,97,4,15,-1,-6,-12,0,0],
 [33,0,99,98,4,15,-2,-6,-12,0,0]
]);
const palms=curves([
 [11,-24,-16,33,58,-6,29,39,10,-39,39],
 [12.2,-31,-24,12,114,-6,25,34,1,-40,29],
 [14,-30,-25,-22,152,-3,15,22,-21,-2,20],
 [17,-25,-14,-39,164,0,15,17,-33,9,30],
 [21,-24,-13,-40,166,-3,15,16,-36,11,32],
 [24,-29,-15,-35,161,-12,16,17,-29,7,26],
 [25.6,-35,-23,-21,150,-23,9,19,-20,-3,21],
 [27,-40,-34,7,92,-51,4,23,-15,-7,16],
 [28.8,-49,-34,16,6,-54,1,28,-19,3,14],
 [30,-48,-29,23,-51,-41,4,29,-24,7,10],
 [32,-45,-28,25,-75,-36,7,29,-30,8,11]
]);
// Forefoot world coordinates. Only the rear foot gathers; the front pad
// does not move until the character has risen over it.
const front=curves([[10,-12,125,0,3,0,2],[12,-12,125,0,9,0,9],
 [17,-12,125,0,3,0,3],[22,-12,125,0,2,0,2],[25,-12,125,0,1,1,2],
 [28,-12,125,0,-6,0,-5],[31,-12,125,0,-11,0,-10],[33,-12,125,0,-12,0,-12]]);
const rear=curves([[10,10,31,0,36,38,39],[12,10,31,0,39,37,37],
 [17,10,31,0,27,29,26],[21,10,31,0,24,29,23],[24,10,31,0,20,42,18],
 [25.3,10,31,0,19,52,17],[26,10,33,1.2,18,54,18],[27.4,12,51,8.5,14,43,17],
 [28.9,17,84,6.3,9,19,13],[30.4,21,108,0,11,0,11],[33,21,108,0,11,0,11]]);
export function sweepFinish(f,q){
 const weight=ease((f-10.3)/1.7)*(1-ease((f-31)/4));
 if(!weight)return q;
 const [x,z,h,hy,y,bend,bank,gaze,nod,roll]=settle(f);
 const feet=[front(f),rear(f)].map(([px,pz,clear,yaw,tilt,knee],i)=>{
   const r=padOffset(tilt);
   const contact=!i||f<=25.3||f>=30.4;
   return {value:[px-x-Math.sin(yaw*Math.PI/180)*r,pz-z-Math.cos(yaw*Math.PI/180)*r,clear,yaw,tilt,knee],
      px,pz,clear,contact,index:i?(f<=25.3?0:f>=30.4?1:-1):0};
 });
 const aim=palms(f);
 const p=[h,hy,y,bend,bank,gaze,nod, ...feet[0].value, ...feet[1].value,...aim,z,x];
 for(let i=0;i<p.length;i++){
   const a=i>=19&&i<=28?weight*(1-ease((f-29.5)/2.5)):weight;
   const d=i===1||i===2||i===10||i===12||i===16||i===18||i===22?wrap(p[i]-q[i]):p[i]-q[i];
   q[i]+=a*d;
 }
 // The earlier frames still use the common sweep approach and its anchors.
 if(f>=11.97)q.turn={id:'sweep',t:f,x,z,weight,feet,roll,fold:ease((f-12)/4)*(1-ease((f-22)/6))};
 return q;
}
