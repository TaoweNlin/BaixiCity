import {at,bodyWeight,ramp,mix,stretch,D,tau,offset,rest,sheet,K,bell,
 colour as C,flesh,satin,vinyl,metal,neon,rubber,darkMetal,piping,loop,ring,frame,locate} from './atelier.js';

const {sin,cos,abs,PI}=Math;
export const sideName=s=>s<0?'Right':'Left';
const bust=[
 [191,20,-14,31],[198,23,-16,32],[203,30,-18,34],[206,43,-21,36],
 [210,59,-24,40],[218,64,-27,44],[226,62,-30,48],[241,59,-31,58],
 [253,58.2,-30,73],[267,58.1,-28,84],[276,57.8,-27,87.4],
 [284,56.8,-26,85.2],[294,54,-25.8,78],[303,49.6,-25.6,73.3],
 [315,46,-25.9,71.5],[327,44.1,-27.5,70.3],[336,44,-28,70.2],
 [350,46,-30,70.8],[365,51.1,-33.9,72],[381,58.5,-37,72.3],
 [398,66.3,-41,71],[412,72,-44,67],[423,75,-46,67]
];
export function torso(y,a,r=0){
 const [width,rear,front]=at(bust,y),s=sin(a),c=cos(a);
 const x=(width+r)*stretch(s,.92);
 const curve=bell((y-273)/23)*Math.max(0,c)*(3.6*bell((abs(x)-26)/14)-2*bell(x/9));
 return [x,y,(rear+front)*.5+((front-rear)*.5+r)*stretch(c,.94)+curve];
}
export function neckWeight(p){
 const lean=1-ramp(p[1],194,218);
 return lean?{Neck:lean,Chest:1-lean}:bodyWeight(p);
}
// The upper lip follows a low back on the jacket side. Front and back
// meet over the collarbone of the bare left arm.
const topCut=[
 [-180,242],[-125,235],[-90,244],[-65,247],[-46,244],[-24,235],[0,223],
 [15,212],[30,204],[45,203],[54,213],[66,241],[81,263],[90,274],[99,278],
 [117,277],[138,265],[158,251],[180,242]
];
export const neckline=a=>at(topCut,Math.atan2(sin(a),cos(a))/D)[0];
export const hem=a=>342-11*sin(a)-2*cos(a)+4*cos(a*2+.13);
export function coreBody(b){
 // A thin overlap under the shoulder and abdominal openings, so a head
 // turn cannot pull the actor's neck free of the neckline.
 b.patch(64,50,(u,v)=>torso(mix(192,404,v),u*tau-PI),C.peach,neckWeight,flesh,{loop:true,
   chart:([x,y],u)=>[671+111.5+x,371+y-178,ramp(cos(tau*u-PI),.04,.32)],
   ao:([x,y],u)=>{
     const a=u*tau-PI;
     return .44*bell((y-hem(a)+1)/6)+.42*bell((y-neckline(a)-1)/4)+.28*bell((y-385+9*sin(a))/5)+.24*bell((y-203)/6);
   },
   shade:([x,y])=>1-.09*bell((y-201)/6)-.042*bell((abs(x)-38)/8)
 });
 // A rolled leather collar and central captive ring.
 const collar=(a,y,h=0)=>{
   const w=21.95+(y-184)*.39+h;
   return [w*sin(a),y+.82*cos(a),8+(w+3.53)*cos(a)];
 };
 b.patch(42,5,(u,v)=>collar(u*tau,183.6+10.8*v),C.strap,'Neck',vinyl,{loop:true,zone:3});
 for(const y of [183.6,194.4])piping(b,44,u=>collar(u*tau,y,.13),'Neck',.82);
 for(const a of [-1.68,-.79,.79,1.68])b.pad(frame(collar(a,189,.45),a/D),[0,0,0],[1.5,1.6,1.1],C.silver,'Neck',metal,.76,3,8);
 b.pad(frame(collar(0,192,.59)),[0,0,0],[4.4,4.25,1.95],C.chrome,'Neck',metal,.31,3,12);
 loop(b,frame([0,201.5,39.3]),[0,0,0],6.42,6.74,1.24,'Neck',.92);
}
const armProfile=[
 [206,61,1,1.1,1],[210,61,12.3,12.8,1],[218,62,19.3,19.7,1],[231,63,23.2,23.6,1.5],
 [245,68,22.4,22.3,1.7],[266,77.7,20.3,20.5,2],[280,84.4,19.7,20.4,2],
 [310,99.8,17.5,17.6,2.9],[328,108.4,15.1,16.3,3.44],[345,116.6,14.6,15.2,3.7],
 [358,124.8,15.9,16.3,4.5],[373,134.2,16.4,16.9,5.4],[389,144.5,15.4,15.8,6.7],
 [408,156.7,13.76,14,8.4],[432,172.5,11.7,12.8,10.3],[452,185.1,11.3,12.5,12.1],[462,190,10.9,11.9,12.8]
];
export function arm(s,y,a,offset=0){
 const [x,w,d,z]=at(armProfile,y),angle=.452+.12*ramp(y,315,369);
 const radial=(w+offset)*sin(a);
 const k=ramp(y,207,243);
 return [s*x+cos(angle*k)*radial,y-s*sin(angle*k)*radial,z+(d+offset)*cos(a)];
}
export function armWeight(s,y,p){
 const name=sideName(s);
 if(y<302){
   const h=(1-ramp(y,211,253))*(1-ramp(abs(p[0]),44,71))*.87;
   return {Chest:h,[name+'UpperArm']:1-h};
 }
 if(y<370){
   const top=1-ramp(y,314,350),low=ramp(y,344,371);
   return {[name+'UpperArm']:top,[name+'ElbowVolume']:1-top-low,[name+'LowerArm']:low};
 }
 const rollA=ramp(y,370,383),rollB=ramp(y,380,404),palm=ramp(y,401,431),hand=ramp(y,442,462);
 return {[name+'LowerArm']:1-rollA,[name+'ForearmRollA']:rollA-rollB,[name+'ForearmRollB']:rollB-palm,
   [name+'Radius']:palm-hand,[name+'Hand']:hand};
}
function limbs(b,s){
 const name=sideName(s);
 // The covered upper arm is omitted within the jacket. Inside the cuffs
 // the skin continues far enough to meet the moving palm on either hand.
 const start=s<0?412:206;
 b.patch(32,s<0?11:54,(u,v)=>arm(s,mix(start,462,v),u*tau),C.peach,
   (p,u,v)=>armWeight(s,mix(start,462,v),p),flesh,{loop:true,zone:1,
    ao:([x,y,z],u,v)=>{
      const cy=mix(start,462,v);
      return .41*bell((cy-439)/8)+(s<0?.36*bell((cy-430)/19):
        .45*bell((cy-273)/11)+.16*bell((cy-345)/9)*Math.max(cos(u*tau),0)+.34*bell((cy-247)/24)*ramp(x,61,42));
    }
   });
 function strap(y,w,bone){
   const path=(t,v,h=0)=>arm(s,y+w*(v-.5),t*tau,2.56+h);
   b.patch(32,4,(u,v)=>path(u,v),C.strap,bone,vinyl,{zone:1,loop:true});
   for(const v of [0,1])piping(b,34,t=>path(t,v),bone,.91,satin);
   const angle=54*s*D,anchor=arm(s,y,angle,3.3);
   const clasp=frame(anchor,0,0,-s*(y<320?23:32));
   const face=locate(clasp,[0,0,0],54*s);
   loop(b,face,[0,0,0],4,w*.55,1.47,bone,.25);
   b.pad(face,[0,.1,.7],[2.25,w*.36,1.52],C.strap,bone,vinyl,.29,3,10);
   if(y<320){
     const rivet=arm(s,y,-.23,3.66);
     ring(b,frame(rivet,-13,0,-24),[0,0,0],2.82,2.72,1.15,C.chrome,bone);
     b.pad(frame(rivet),[0,0,0],[1.53,1.32,.8],C.gun,bone,metal,.7,3,9);
     loop(b,clasp,[1,13,2],6.3,7.8,1.28,bone,.94);
   }
 }
 if(s>0){
   strap(273,13.2,name+'UpperArm');
   strap(438,13.5,name+'Radius');
 }
 gloves(b,s);
}

function gloves(b,s){
 const name=sideName(s),hand=name+'Hand';
 const rows=[[-11,11.6,10.9,0],[-8,13.3,11.4,0],[-3,13.1,11.8,.1],
    [5,14,11.6,.7],[16,17,11,.8],[28,19.6,9.4,.5],[35,19.9,8,.6],[41,18.5,6.4,1],[44,13.9,1.5,1]];
 const palm=(a,y,r=0)=>{
   const [w,d,mid]=at(rows,y);
   return b.local(hand,[(w+r)*stretch(sin(a),.76),-y,mid+(d+r)*stretch(cos(a),.8)]);
 };
 b.patch(28,15,(u,v)=>palm(u*tau,mix(-11,44,v)),C.strap,hand,satin,{loop:true,zone:1,
   shade:(p,u,v)=>.99-.22*bell((v-.18)/.056)-.13*bell((v-.71)/.084)});
 for(const y of [-10,-4,37])piping(b,30,u=>palm(u*tau,y,.17),hand,y===-10?1.45:.77,y===-4?metal:rubber,y===-4?C.gun:C.black);
 for(const [w,h,y,r,key,mat] of [[.69,9,7,.8,C.black,rubber],[.52,4.3,9,1.46,C.acid,neon]]){
   b.patch(12,3,(u,v)=>palm(PI+(u-.5)*w*2,y+v*h,r),key,hand,mat,{zone:1});
 }
 for(let k=-1;k<2;k++)piping(b,10,t=>palm(PI+.55*k*(.5+.5*t),20+16*t,.15),hand,.45,vinyl,C.smoke);
 for(const [key,w,len] of [['Index',4.93,10.5],['Middle',5.08,10.2],['Ring',4.72,10.2],['Little',4.32,8.8],['Thumb',5.46,13]]){
   const thumb=key==='Thumb',prefix=name+key;
   const joints=thumb?['Metacarpal','Proximal','Distal']:['Proximal','Intermediate','Distal'];
   const names=joints.map(j=>prefix+j);
   const route=names.map(n=>rest(b.local(n,[0,0,0])));
   route.push(rest(b.local(names[2],[0,-len,0])));
   const axes=names.map(n=>rest(b.local(n,[1,0,0])).sub(rest(b.local(n,[0,0,0]))).normalize());
   const rail=(a,t,r)=>{
     const k=Math.max(0,Math.min(2,Math.floor(t)));
     const centre=route[k].clone().lerp(route[k+1],t-k);
     const tan=route[k+1].clone().sub(route[k]).normalize();
     const axis=axes[k].clone().lerp(axes[Math.min(2,k+1)],ramp(t-k,.43,1)).normalize();
     const normal=tan.clone().cross(axis).normalize();
     return sheet(centre.addScaledVector(axis,K*r*sin(a)).addScaledVector(normal,K*r*cos(a)*.932));
   };
   const weights=t=>{
     const base=thumb?hand:prefix+'Metacarpal';
     const a=ramp(t,-.38,.3),z=ramp(t,.72,1.24),tip=ramp(t,1.73,2.28);
     return {[base]:1-a,[names[0]]:a-z,[names[1]]:z-tip,[names[2]]:tip};
   };
   const edge=thumb?1.12:.44;
   b.patch(12,6,(u,v)=>rail(u*tau,mix(-.43,edge,v),w*(1.15-.13*v)),C.strap,
    (p,u,v)=>weights(mix(-.43,edge,v)),satin,{zone:1,loop:true});
   piping(b,12,u=>rail(u*tau,edge,w*.97),weights(edge),.79,rubber,C.black);
   const tipR=[[edge-.13,.96],[edge+.04,.961],[1.4,.895],[1.99,.91],[2.39,.87],[2.68,.78],[2.91,.49],[3,0]];
   b.patch(12,13,(u,v)=>{
     const t=mix(edge-.13,3,v);
     return rail(u*tau,t,w*at(tipR,t)[0]);
   },C.peach,(p,u,v)=>weights(mix(edge-.13,3,v)),flesh,{loop:true,zone:1,
     ao:(p,u,v)=>.39*bell((v-.04)/.094)+.17*bell((v-(thumb?.51:.39))/.052),
     shade:(p,u,v)=>1-.046*bell((v-.46)/.06)-.064*ramp(v,.83,1)});
   const nail=(u,v)=>{
     const t=2.17+.619*v,spread=.626*Math.sqrt(Math.max(0,1-(v*2-1)**4));
     return rail(PI+(2*u-1)*spread,t,w*at(tipR,t)[0]+.172);
   };
   b.patch(6,5,nail,0xffcbbc,(p,u,v)=>weights(2.17+.619*v),flesh,{zone:1,
     shade:(p,u,v)=>.98+.22*bell((u-.68)/.14)*bell((v-.38)/.28)+.14*ramp(v,.81,.93)});
 }
}
export function arms(b){
 for(const s of [-1,1])limbs(b,s);
}

const legRows=[
 [435,42.5,28,-29,39],[452,43,36.5,-35.4,54],[464,43.3,38.8,-37.9,58],
 [475,43.8,39.1,-38.6,58.6],[488,44,38.7,-40,59],[506,44.9,37.6,-39.5,58.7],
 [525,45.6,36.5,-38,56],[546,45.9,35.2,-35,54],[570,46.4,32.2,-32,51],
 [599,47.1,28.1,-29,45],[624,47.1,25,-26,39],[644,47.5,24.1,-23.5,34],
 [653,47.5,23.9,-23.6,34],[663,47.7,23.45,-24,31.8],[677,48.3,22.5,-26.1,27.4],
 [690,49.1,24.25,-28.9,23.5],[702,50.5,25.5,-31,21.8],[716,52,25.4,-33.4,19],[729,53,24.5,-33,17]
];
export function leg(s,y,a,h=0){
 const [cx,r,back,front]=at(legRows,y),c=cos(a),q=sin(a);
 const patella=bell((y-654)/12)*bell(q/.56)*Math.max(c,0)*1.16;
 const calf=bell((y-686)/20)*q*s*1.1;
 const lean=(s<0?5.71:2.1)*bell((y-627)/63);
 const taper=3.33*bell((y-667)/31)*Math.max(0,c);
 return [s*(cx-lean)+q*(r+h+calf),y,(front+back)/2+c*((front-back)/2+h)+patella-taper];
}
export function legWeight(s,p){
 const name=sideName(s),y=p[1];
 const hip=1-ramp(y,418,480),thigh=1-ramp(y,610,657),shin=ramp(y,653,700);
 return {Hips:hip,[name+'UpperLeg']:thigh-hip,[name+'KneeVolume']:1-thigh-shin,[name+'LowerLeg']:shin};
}
export function legs(b){
 for(const s of [-1,1]){
   const name=sideName(s);
   b.patch(38,52,(u,v)=>leg(s,mix(435,728,v),u*tau),C.peach,p=>legWeight(s,p),flesh,{loop:true,zone:3,
     chart:([x,y],u)=>[466+32.5+abs(x),480+y-429,ramp(cos(tau*u),0,.38)],
     ao:([x,y],u,v)=>{
       const strap=s>0?.42*bell((y-530)/10):.12*bell((y-511)/47);
       return .39*bell((y-477)/10)+.4*bell((y-705)/8)+strap+.32*bell(x/24)*bell((y-480)/86)+.12*bell((y-659)/19);
     },
     shade:([x,y],u)=>1-.042*bell((y-657)/30)-.047*ramp(-cos(tau*u),.24,.89)
   });
   if(s>0){
     const strap=(a,v,h=0)=>leg(1,521.5+13.4*v+2.07*sin(a),a,1.96+h);
     const bone=name+'UpperLeg';
     b.patch(48,4,(u,v)=>strap(tau*u,v),C.strap,bone,vinyl,{loop:true,zone:3});
     for(const v of [0,1])piping(b,42,t=>strap(tau*t,v,.24),bone,.8,rubber);
     loop(b,frame(strap(.13,.5,1.73),7,0,3),[0,0,0],8.48,10.3,1.77,bone,.73);
     for(const a of [-.22,.46,1.67,3.73]){
       b.pad(frame(strap(a,.5,.23),a/D),[0,0,0],[2.36,7.4,1.59],C.smoke,bone,darkMetal,.32,3,10);
     }
   }
 }
}
