import {curves,wrap,mix,clamp,D} from './motion.js';

// Plan the turns in a common travel frame. The hips move around each ball-of-foot
// contact, not the other way around. Angles in these tables are deliberately unwrapped.
// frame, centre X/Z, pelvis height, pelvis / ribcage yaw, lean / bank, gaze / nod,
// pelvic bank. Positive Z is the line of advance.
const mass=curves([
 [8,    0, 29,61,-54,-76,53,-11,33,16, 1],
 [9,   -2, 46,65,-20,-42,69,-11,21,24, 6],
 [10,  -3, 64,68, 16, 11,71,  2,-8,22, 4],
 [11,  -4, 78,70, 31, 34,72, 11,-17,17,0],
 [12,  -5, 85,71, 40, 44,73,  7,-21,22,-5],
 [13,  -7, 89,70, 54, 69,70,  8,  8,21,-8],
 [14, -12, 92,68, 90,119,61, 13, 18,17,-9],
 [15, -16, 95,69,146,179,53, 11, 22,12,-5],
 [16, -14, 99,66,215,251,51, -9, 26,15, 5],
 [17,  -6,104,70,289,321,37,  8, 19,11, 9],
 [17.55,-2,107,80,331,358,22,  4, 8, 4, 7],
 [18,   1,110,90,354,389, 4,-10,-9, 0, 4],
 [19,   4,113,97,410,443,-7,-11,-28,-4, 0],
 [20,   4,114,98,443,464,-5, -4,-42,-1,-3],
 [21,   3,114,98,450,471,-2,  0,-44, 1,-4],
 [22,   1,115,96,458,484, 5,  4,-35, 4,-7],
 [23,  -2,118,83,474,508,29, 10,-21, 9,-8],
 [24,  -3,122,67,485,518,47, 13, -9,14,-6],
 [25,  -2,126,60,489,515,52, 11,-12,19,-4],
 [26,   1,130,61,472,486,49,  8,-28,19,-1],
 [27,   6,135,67,431,445,52,  6,-37,16, 5],
 [28,  10,142,69,371,400,58,  9,-25,18, 9],
 [29,  11,151,65,331,355,65,  7, -5,17, 6],
 [30,   8,161,62,292,303,62,  1, -7,19, 2],
 [31,   3,169,60,253,262,58, -4, -2,17,-7],
 [32,  -6,175,55,207,219,51, -5,  7,13,-9],
 [33, -12,180,55,161,170,45,  1,  5, 8,-6],
 [34, -13,184,55,121,119,37,  9,-12, 9, 1],
 [35,  -9,189,54, 72, 62,40,  7,-21,12, 9],
 [36,  -3,195,50, 34, 11,44, -1,-14,12, 6],
 [37,   3,201,49,  7,-21,39, -7,  9, 9, 2],
 [38,   5,205,47, -4,-38,34,-10, 27, 7,-4],
 [39,   4,207,46, -9,-45,31, -8, 34, 5,-6],
 [40,   2,208,47, -6,-41,31, -6, 33, 4,-5],
 [43,   0,209,46, -6,-42,40, -6, 33, 7,-4]
]);

// frame, position of the supporting pad (cm), toe clearance, yaw, heel lift angle,
// patella direction. Flat rows in X and Z are true contact intervals.
const right=curves([
 [8,  -23,-24, 0,-28,17,-30],
 [9,  -23, 42,16,-17,47,-23],
 [9.6,-16,102, 7, -6,18, -9],
 [10, -12,125, 0,  0, 1, -2],
 [11, -12,125, 0,  4, 0,  4],
 [12, -12,125, 0, 14, 2, 15],
 [13, -12,125, 0, 29, 8, 35],
 [14, -12,125, 0, 68,22, 77],
 [14.72,-12,125,0,104,33,114],
 [15,  -2,117, 8,141,46,147],
 [15.6, 9, 91,15,187,51,191],
 [16,  -5, 64, 3,231,40,227],
 [16.22,-13,60,0,263,33,260],
 [17, -13,60,0,310,26,302],
 [17.35,-13,60,0,327,33,316],
 [17.62,-16,73,5,341,49,329],
 [18,-20,104,11,357,58,344],
 [18.4,-18,127,9,382,48,374],
 [18.9,-8,134,0,404,29,397],
 [19.6,-8,134,0,436,24,427],
 [21, -8,134,0,456,19,456],
 [22, -8,134,0,469,22,472],
 [22.6,-1,139,6,481,20,484],
 [23.15,10,158,7,495,26,499],
 [23.93,17,175,0,494,38,493],
 [25,17,175,0,483,46,485],
 [25.8,14,169,8,463,57,477],
 [26.7, 1,135,23,433,61,446],
 [27.5,-8,112,15,380,44,391],
 [28.35,-8,100,0,339,32,341],
 [29.35,-8,100,0,317,39,318],
 [30,-7,110,7,293,45,292],
 [30.8, 4,134,14,269,51,260],
 [31.35,12,157,0,231,43,227],
 [32,12,157,0,208,45,204],
 [33.08,12,157,0,158,48,166],
 [33.53,15,185,11,131,45,136],
 [34, 12,215,15,93,33,111],
 [34.7,1,240,13,60,12,64],
 [35.3,-11,255,9,27, 2,28],
 [36, -22,281,5, -3,-9,-4],
 [36.6,-33,290,0,-18,-13,-17],
 [37.65,-38,298,0,-23,-15,-22],
 [38.6,-39,300,0,-24,-17,-24],
 [40, -39,300,0,-24,-14,-25],
 [43, -39,300,0,-24,-14,-25]
]);
const left=curves([
 [8,22,107,0,10,-6,15],
 [9,12,77,14,26,32,28],
 [9.6,9,46,9,35,47,32],
 [10.4,10,31,0,35,39,37],
 [12.2,10,31,0,52,36,54],
 [13,  5,39, 8,72,51,80],
 [13.7,-12,56,19,102,54,104],
 [14.4,-37,71,15,143,37,146],
 [14.86,-48,85,0,191,11,191],
 [15.1,-48,85,0,205,9,200],
 [15.87,-48,85,0,240,23,237],
 [16,-44,92,3,253,29,253],
 [16.6,-6,143,13,307,9,311],
 [17.1,20,152,0,342,0,347],
 [17.65,20,152,0,358,1,364],
 [18.25,20,152,0,386,13,395],
 [18.7,28,137,5,414,23,416],
 [19.2,24,109,2,436,12,442],
 [19.45,23,100,0,447,3,451],
 [21,23,100,0,458,0,458],
 [22,23,100,0,468,0,471],
 [23.36,23,100,0,488,5,488],
 [23.87,7,79,6,504,16,510],
 [24.25,-4,67,0,503,2,504],
 [25.2,-4,67,0,491,6,491],
 [26,-4,67,0,465,20,469],
 [26.35,-4,67,0,447,32,453],
 [27,28,97,16,435,43,446],
 [27.65,45,148,15,399,21,409],
 [28.3,36,204,0,373,1,371],
 [29,36,204,0,347,2,351],
 [30,36,204,0,310,12,311],
 [30.65,36,204,0,280,26,286],
 [31.3,21,207,7,255,43,259],
 [32,-24,203,14,211,45,215],
 [32.8,-45,166,12,169,28,164],
 [33.32,-40,143,5,153,17,152],
 [33.69,-30,123,0,139,18,136],
 [34,-30,123,0,127,21,129],
 [35.06,-30,123,0,75,33,87],
 [35.55,-15,140,9,54,42,61],
 [36, 9,168,9,37,46,35],
 [36.75,17,193,0,18,52,16],
 [37.5,17,193,0, 9,58,13],
 [39,17,193,0, 6,62,11],
 [40,17,193,0, 8,64,10],
 [43,17,193,0, 8,65,10]
]);

const ease=t=>{t=clamp(t,0,1);return t*t*(3-2*t)};
const curveBetween=knots=>f=>{
  const i=knots.findIndex(([x])=>x>=f);
  if(i<=0)return knots[i<0?knots.length-1:0][1];
  const [a,y]=knots[i-1],[b,z]=knots[i];return mix(y,z,(f-a)/(b-a))
};
const route=curveBetween([[0,0],[2,4],[7,10],[12,13],[18,18],[21,22],[30,29],[42,36],[47,40]]);
const lift=curveBetween([[0,12.6],[2,14],[3,15],[4,16],[5,17],[5.54,17.42],[6.2,18],[7.6,19],[10.5,21],[16,21.5]]);
const pass={
 combo:f=>[f,1-ease((f-43)/2)],
 sweep:f=>[Math.min(13,f+ease((f-5)/3)*.73*(1-ease((f-10)/3))),1-ease((f-21)/7)],
 lift:f=>[lift(f),1-ease((f-15)/8)],
 spin:f=>[Math.min(f+22,40),1-ease((f-31)/9)],
 last:f=>[f+39,1-ease((f-4)/2)],
 thunder:f=>[Math.min(f,40),1-ease((f-48)/2.5)],
 routeX:f=>[route(f),1-ease((f-47)/2)],
 routeS:f=>[route(f),1-ease((f-47)/2)]
};
const stance=[
 [[10,14.72],[16.22,17.35],[18.9,22],[23.93,25],[28.35,29.35],[31.35,33.08],[38.6,43]],
 [[10.4,12.2],[14.86,15.87],[17.1,18.25],[19.45,23.36],[24.25,26.35],[28.3,30.65],[33.69,35.06],[36.75,43]]
];
export function padOffset(pitch){
 return 15.7*Math.cos(pitch*D)-8.2*Math.sin(pitch*D)
}
function foot(x,z,t,i){
 const [px,pz,clear,yaw,tilt,bend]=(i?left:right)(t);
 const offset=padOffset(tilt),dx=px-Math.sin(yaw*D)*offset,dz=pz-Math.cos(yaw*D)*offset;
 const index=stance[i].findIndex(([a,b])=>t>=a&&t<=b);
 const lock=stance[i][index];
 return {value:[dx-x,dz-z,clear,yaw,tilt,bend],px,pz,clear,index,
  from:lock?.[0],to:lock?.[1],contact:!!lock};
}
export function turning(id,f){
 if(!pass[id])return;
 const [t,release]=pass[id](f),weight=ease((t-8)/2)*release;
 if(weight<=0)return;
 const [x,z,h,hy,y,bend,bank,gaze,nod,roll]=mass(t);
 return {id,t,x,z,h,hy,y,bend,bank,gaze,nod,roll,weight,feet:[foot(x,z,t,0),foot(x,z,t,1)]}
}
const cyclic=new Set([1,2,3,4,10,12,16,18,22]);
export function applyFootwork(id,f,q){
 const w=turning(id,f);if(!w)return q;
 const v=[w.h,w.hy,w.y,w.bend,w.bank,w.gaze,w.nod,...w.feet[0].value,...w.feet[1].value];
 const oldYaw=q[2];
 for(let i=0;i<v.length;i++)q[i]+=w.weight*(cyclic.has(i)?wrap(v[i]-q[i]):v[i]-q[i]);
 q[22]+=wrap(oldYaw-q[2])*.51;
 // Keep the authored forward travel in each edit. The sideways change of support
 // is small but essential: the mass passes over the stance foot before release.
 q[30]+=w.weight*w.x;
 if(id==='combo'||id==='thunder')q[29]=mix(q[29],w.z,w.weight);
 if(id==='lift')q[29]=mix(q[29],w.z-89,w.weight);
 if(id==='spin')q[29]=mix(q[29],w.z-114,w.weight);
 if(id==='sweep')q[29]=mix(q[29],w.z,w.weight);
 if(id==='routeS'||id==='routeX')q[29]=mix(q[29],w.z,w.weight);
 q.turn=w;
 return q;
}

// Runtime contact correction. The movement controller can shorten a step on contact
// with another actor. Shift the pelvis over the foot before changing the ankle goal.
export class Stepper{
 constructor(){this.pins=[null,null];this.x=0;this.z=0;this.last=-1;this.w=null}
 fix(a,p,dt){
  const w=p.turn,scale=a.size*.01,s=Math.sin(a.yaw),c=Math.cos(a.yaw);
  if(!w||!a.player||a.y>.08){
     this.w=null;this.pins=[null,null];
     const d=Math.exp(-dt*30);this.x*=d;this.z*=d;
     if(Math.abs(this.x)+Math.abs(this.z)<.01)this.x=this.z=0;
     return;
  }
  const snap=!this.w||Math.abs(w.t-this.last)>3.5;
  if(snap)this.pins=[null,null];
  const pin=Array(2);let shiftX=0,shiftZ=0,carry=0;
  const side=w.x*w.weight;
  for(let i=0;i<2;i++){
    const m=w.feet[i],k=i?13:7,rad=p[k+3]*D,r=padOffset(p[k+4]);
    const x=p[k]+Math.sin(rad)*r,z=p[k+1]+Math.cos(rad)*r;
    const match=m.contact&&w.weight>.91&&p[k+2]<2;
    let record=this.pins[i];
    if(!match||record?.index!==m.index){
       if(!match&&record){
          record.lift=(record.lift||0)+dt;
          if(record.lift<.042){
             const f=1-ease(record.lift/.042);
             p[k]+=record.ox*f;p[k+1]+=record.oz*f;continue
          }
       }
       this.pins[i]=null;
    }
    if(!match)continue;
    if(!this.pins[i]){
       this.pins[i]={index:m.index,wx:a.x+scale*((x+side)*c+(z+this.z)*s),
          wz:a.z+scale*((z+this.z)*c-(x+side)*s),ox:0,oz:0,lift:0}
    }
    record=this.pins[i];record.lift=0;
    const dx=(record.wx-a.x)/scale,dz=(record.wz-a.z)/scale;
    const tx=dx*c-dz*s-x,tz=dx*s+dz*c-z;
    pin[i]=[tx,tz];
    shiftX+=tx-side;shiftZ+=tz;carry++;
  }
  const prior=this.x-(this.w?this.w.x*this.w.weight:0);
  // Permit the pelvis to move under acceleration instead of dragging the planted toe.
  const targetX=carry?clamp(shiftX/carry,-9,9):0;
  const targetZ=carry?clamp(shiftZ/carry,-18,18):0;
  const rate=1-Math.exp(-dt*(carry?65:33));
  this.x=side+(snap?0:mix(prior,targetX,rate));
  this.z=mix(this.z,targetZ,rate);
  for(let i=0;i<2;i++)if(pin[i]){
    const k=i?13:7,rec=this.pins[i];
    const x=pin[i][0]-this.x,z=pin[i][1]-this.z;
    const factor=Math.min(1,17/Math.max(.0001,Math.hypot(x,z)));
    rec.ox=x*factor;rec.oz=z*factor;p[k]+=rec.ox;p[k+1]+=rec.oz;
  }
  this.w=w;this.last=w.t;
 }
}
