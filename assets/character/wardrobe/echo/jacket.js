import {at,bodyWeight,ramp,mix,line,D,tau,bell,offset,blend,colour as C,
 satin,vinyl,metal,rubber,darkMetal,grape,piping,loop,ring,frame} from './atelier.js';
import {torso,neckline,hem,armWeight} from './body.js';

const {PI,sin,cos,max,min}=Math;
const bodyLine=([x,y])=>[x+90,y-180];
export function croptop(b){
 const cami=(a,v,h=0)=>{
   const start=neckline(a),end=hem(a);
   const y=mix(start,end,v);
   const fold=1.4*bell((y-287+8*sin(a))/3.6)+.67*bell((y-298-7*cos(a))/4.1)+
     .9*bell((y-318+8*sin(a))/4.1)+.66*bell((y-332+12*sin(a))/3.8);
   return torso(y,a,h+2.4+fold+.35*cos(a*11+y*.15));
 };
 for(const back of [false,true]){
   const a=back?PI*.5:-PI*.5;
   b.patch(50,30,(u,v)=>cami(a+PI*u,v),C.vinyl,bodyWeight,vinyl,{
     chart:back?null:bodyLine,shade:([x,y],u,v)=>.85+.23*sin(PI*u)+.075*cos(21*u+9*v),
     ao:(p,u,v)=>.34*bell((v-.006)/.046)+.23*bell((v-.98)/.043)+.2*bell((p[1]-296)/5)
   });
 }
 for(const v of [0,1]){
   piping(b,88,t=>cami(t*tau,v,.16),bodyWeight,1.54,satin,C.edge);
   piping(b,88,t=>cami(t*tau,v,.84),bodyWeight,.76,vinyl,C.trim);
 }
 // Separate under-bust fold, stitched on the bias into the vinyl front.
 const panel=(u,v,h=0)=>{
   const a=mix(-.91,1.31,u),y=298.2-9.5*sin(a)+12.5*sin(a)**2;
   const f=mix((y-neckline(a))/(hem(a)-neckline(a)),.971,v);
   return cami(a,f,h+1.63+.93*bell((u-.23+.09*v)/.08));
 };
 b.patch(34,11,(u,v)=>panel(u,v),C.vinyl,bodyWeight,vinyl,{chart:bodyLine});
 piping(b,32,t=>panel(t,0,.41),bodyWeight,t=>.59+.55*ramp(t,0,.15),rubber,C.edge);
 piping(b,32,t=>panel(t,0,.89),bodyWeight,t=>.27+.27*ramp(t,0,.13),vinyl,C.trim);
 // The shoulder seam runs across the deltoid, closing the two angled hems.
 const band=(u,v)=>{
   const angle=mix(28,55,u)*D;
   const p=cami(angle,0),q=cami(PI-angle,0);
   q[1]=mix(203,207,u);q[0]=mix(27,41,u);
   const point=blend(p,q,v);
   point[1]-=3*sin(v*PI);
   return point;
 };
 b.patch(9,10,band,C.black,'Chest',vinyl);
 for(const side of [0,1])piping(b,12,t=>band(side,t),'Chest',1.05,vinyl,C.trim);
}

const cut=[
 // around body, top, base, shoulder height, hem depth
 [94,273,329,1,2.1],[103,278,336,1.5,2.8],[121,274,343,2.1,4.1],[149,265,345,2.55,6.1],
 [178,246,346,3.6,8.3],[202,226,349,5.3,14.2],[216,218,352,8.7,22.6],[232,208,355,15,29.2],
 [250,191,356,17.7,39.6],[268,191,357,15.3,39],[284,202,355,15.3,34],[300,217,351,13,23.8],
 [310,237,347,10.5,16.1]
];
function coat(angle,v,h=0){
 const [top,base,crown,flare]=at(cut,angle);
 const y=mix(top,base,v),a=angle*D;
 const wave=sin(22*a+v*1.3)*1.18+cos(17*a+v*.83)*1.25;
 const sweep=bell((angle-262)/53);
 const width=3.2+h+mix(crown,flare,v)+wave*(.18+v)*sweep;
 const p=torso(max(216,y),a,width);
 p[1]=y;
 p[0]-=sweep*2.3*bell((y-281)/20);
 p[2]-=4*sweep*(1-v);
 if(angle>278){
   // Taper the visible zipper opening toward the ribcage.
   const turn=ramp(angle,275,310);
   p[0]=mix(p[0],-58.8+v*4.1-h*.61,turn);
   p[2]=mix(p[2],53.6+14.9*bell((v-.4)/.26)+h*.92,turn);
 }
 return p;
}
function boltBack([x,y],u){
 return [284-x,y-180,ramp(u,.004,.041)*(1-ramp(u,.713,.771))];
}
function zip(b,path,bone,w=2.2,n=24,baseAngle=0,normal=[0,0,1]){
 const p=(t,h=0)=>offset(path(t),normal,h);
 const strip=line(n*2,t=>p(t));
 b.cord(strip,w+1.5,C.edge,bone,rubber,1,7);
 b.cord(line(n*2,t=>p(t,w*.81)),w*.72,C.gun,bone,darkMetal,1,7);
 for(let j=0;j<n;j++){
   const u=(j+.5)/n,anchor=p(u,w*1.31);
   const tangent=path(min(1,u+.018)),prev=path(max(0,u-.018));
   const roll=Math.atan2(prev[0]-tangent[0],tangent[1]-prev[1])/D;
   const r=frame(anchor,baseAngle,0,roll);
   b.pad(r,[(j%2?1:-1)*.48,0,0],[w,.69,.86],C.chrome,bone,metal,.32,1,6);
 }
 const end=frame(p(1,w*1.59),baseAngle);
 b.pad(end,[0,0,1.31],[3.17,5.4,2.2],C.gun,bone,metal,.36,1,8);
 loop(b,end,[.14,9,1.83],3.24,7.5,1.55,bone,.24);
 b.pad(end,[0,14,2],[4.6,3.65,1.6],C.silver,bone,metal,.23,1,9);
}
export function bolero(b){
 b.patch(68,30,(u,v)=>coat(94+216*u,v),C.berry,bodyWeight,grape,{
   chart:boltBack,ao:(p,u,v)=>.34*bell((v-.1)/.1)+.32*bell((u-.68)/.145),
   shade:(p,u,v)=>.9+.16*cos(u*41+.25)+.18*sin(4.5*v+u*12)
 });
 for(const v of [0,1]){
   piping(b,67,u=>coat(94+216*u,v,.51),bodyWeight,1.32,rubber,C.edge);
   piping(b,67,u=>coat(94+216*u,v,1.1),bodyWeight,.67,vinyl,C.orchid);
 }
 piping(b,32,v=>coat(310,v,.3),bodyWeight,1.81,rubber);
 piping(b,32,v=>coat(310,v,1.14),bodyWeight,.87,grape,C.orchid);
 // Stand collar with a wide tipped fold and press stud on each face.
 const lapel=(u,v,lift=0)=>{
   const a=mix(174,310,u);
   const tip=coat(a,0);
   const base=coat(a,.157);
   const flare=5.21+5.76*sin(PI*u)**2;
   const p=blend(tip,base,v);
   p[0]+=sin(a*D)*(5+flare*v+lift);p[2]+=cos(a*D)*(6+flare*v+lift);
   p[1]-=sin(PI*u)*2.6+1.83*(1-v)*sin(PI*u);
   return p;
 };
 b.patch(48,8,(u,v)=>lapel(u,v),C.berry,'Chest',grape,{shade:([x,y],u,v)=>.89+.12*v+.11*cos(u*22)});
 for(const v of [0,1]){
   piping(b,45,t=>lapel(t,v,.44),'Chest',1.32,rubber,C.edge);
   piping(b,45,t=>lapel(t,v,1.22),'Chest',.66,metal,C.gun);
 }
 for(const u of [0,1])piping(b,10,t=>lapel(u,t,.37),'Chest',1.17,vinyl,C.black);
 for(const u of [.275,.974]){
   const a=mix(174,310,u),base=u>.9?frame([-75.5,226.8,51.2],-34):frame(lapel(u,.61,1.6),a);
   ring(b,base,[0,0,0],5,5.2,1.29,C.chrome,'Chest',metal);
   b.pad(base,[0,.24,.28],[4.8,4.8,2.32],C.gun,'Chest',darkMetal,.93,3,12);
 }
 const clasp=frame(coat(310,.006,4),-17,3,15);
 loop(b,clasp,[3,0,0],9.8,10.5,1.97,'Chest',.98);
 b.pad(clasp,[3,-10.2,1],[2.91,3.79,2.3],C.silver,'Chest',metal,.28,3,10);
 zip(b,t=>coat(297,.104+.69*t,3.53),bodyWeight,2.61,31,-26,[-.48,0,.88]);
 // Join the dropped sleeve to the front zipper with a recessed gusset.
 // A separate arm weight at the far end absorbs the raising motion.
 const vent=(u,v)=>{
   const p=coat(288,.35+.51*v),q=sleeve(PI*.46,250+47*v);
   const a=blend(p,q,u);
   a[2]-=5.8*sin(u*PI);
   return a;
 };
 b.patch(9,18,vent,C.night,(p,u,v)=>{
   const w=ramp(u,.07,.94),chest=bodyWeight(p).Chest;
   return {Chest:(1-w)*chest,Spine:(1-w)*(1-chest),RightUpperArm:w};
 },satin,{flip:true,zone:1,shade:(p,u)=>.76-.27*sin(PI*u)});
}
// Sections of the statement sleeve are cut along the actual canister
// folds. Left and right silhouette points, front radius and rear radius,
// then a signed lift through the middle of the fold.
const sleeveProfile=[
 [206,218,209,247,220,22,-19,0],[218,208,221,253,229,31,-35,0],
 [231,202,237,253,252,32,-41,-3],[246,196,254,245,268,33,-43,-9],
 [257,184,264,235,279,34,-47,-8],[268,171,279,226,294,39,-57,-6],
 [278,172,292,224,312,32,-50,-12],[289,158,300,221,319,41,-62,-3],
 [298,159,316,218,331,35,-56,-6],[307,155,320,217,344,32,-50,-7],
 [315,135,325,218,350,37,-62,-12],[324,132,342,218,362,44,-67,-4],
 [332,119,350,219,374,48,-67,2],[344,115,365,223,383,36,-62,-5],
 [354,103,380,223,390,45,-79,-7],[360,100,388,214,398,52,-85,3],
 [370,104,402,198,411,36,-72,-3],[382,110,408,195,427,43,-65,-2],
 [394,113,411,187,435,45,-63,-1],[405,114,413,166,441,37,-49,2],
 [413,113,414,159,440,30,-36,1],[422,112,416,155,440,32,-23,0]
];
function sleeve(a,y,h=0){
 const [left,top,right,bottom,front,back,breakY]=at(sleeveProfile,y);
 const u=sin(a),c=cos(a),t=.5+.5*u;
 const shape=2.1*sin(4*a+.046*y)+1.34*sin(3*a-.067*y)+2.74*sin(7*a+.029*y)*ramp(y,372,413);
 const centreX=mix(left,right,t)-309.5;
 return [centreX+u*(shape+h),mix(top,bottom,t)+breakY*c*c+h*u*.38,
    .5*(back+front)+(.5*(front-back)+shape+h)*c];
}
function sleeveInfluence(p,u,v){
 const y=206+216*v;
 return armWeight(-1,y,p);
}
export function statementSleeve(b){
 const sections=[];
 for(const rear of [false,true]){
   const start=rear?PI*.5:-PI*.5;
   const [first,to]=b.patch(28,58,(u,v)=>sleeve(start+PI*u,206+216*v),C.berry,sleeveInfluence,grape,{zone:1,
     shade:(p,u,v)=>.94+.12*sin(u*17+v*6)+.11*cos(u*25-v*20)-.19*bell((v-.98)/.041),
     ao:(p,u,v)=>.33*bell((v-.131)/.087)+.19*bell((v-.187)/.092)+.25*bell((v-.99)/.04),
     chart:([x,y],u)=>rear?[190.5-x,y+20,1,ramp(u,.682,.826)]:[255.5+x,y+20,1,1-ramp(u,.081,.251)]
   });
   sections.push({start:first,from:first,to,cols:29,rows:59});
 }
 // A crisp stitched overhang gives the shoulder and gathered sleeve
 // separate silhouettes without opening up during a raised-arm pose.
 const edge=(a,v,h=0)=>sleeve(a,223+38*v-4*sin(a+1)*v,h+2.67+3.81*v);
 const upper=(p,u,v)=>armWeight(-1,225+43*v,p);
 b.patch(46,11,(u,v)=>edge(tau*u,v),C.berry,upper,grape,{zone:1,loop:true,shade:(p,u,v)=>.94+.14*cos(18*u)-.17*v});
 for(const [v,key,h] of [[0,C.plum,0],[1,C.edge,.3],[.97,C.orchid,.8]]){
   piping(b,48,t=>edge(t*tau,v,h),p=>armWeight(-1,225+43*v,p),v===1?1.58:.85,vinyl,key);
 }
 const cuff=(a,v,h=0)=>{
   const r=23.7+.88*sin(18*a)+1.65*sin(v*PI)+h;
   return [-174.2-9.4*v+.856*sin(a)*r,420.6+17.8*v+.517*sin(a)*r,8.8+v+r*cos(a)];
 };
 b.patch(72,7,(u,v)=>cuff(tau*u,v),C.berry,'RightRadius',grape,{loop:true,zone:1,
   shade:(p,u,v)=>.921+.22*cos(u*tau*18)-.21*bell(v/.19)});
 for(const v of [0,1])piping(b,64,t=>cuff(t*tau,v,.37),'RightRadius',1.85,rubber,C.black);
 b.patch(46,4,(u,v)=>blend(cuff(u*tau,1),[-183.6,438.4,10.66],v*.72),C.black,'RightRadius',rubber,{loop:true,zone:1});
 const zipPath=t=>sleeve(PI*1.06+.011*t,310+58*t,1.88);
 const zipStart=b.count;
 zip(b,zipPath,p=>armWeight(-1,p[1]+11,p),2.73,23,183,[-.41,0,-.95]);
 sections[1].zipper={from:zipStart,to:b.count};
 return sections;
}
