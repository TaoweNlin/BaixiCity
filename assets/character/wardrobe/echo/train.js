import {at,blend,bell,colour as C,grape,lining,metal,neon,piping,D,mix,ramp,satin,rubber} from './atelier.js';
import {waist} from './shorts.js';
const {PI,sin,cos}=Math;

// u runs from the front fly, over her right hip, to the back seam. A train
// cut on the bias is intentionally longer at the second and fifth folds.
const trainHem=[
 [0,-7.6,533,58],[.036,-19,533.2,67.9],[.101,-37,543,79.7],[.182,-54,561,72.4],
 [.253,-67,589,55.6],[.312,-77.2,603.2,31.1],[.393,-98.6,620,15.3],
 [.448,-111,643,2.3],[.512,-143.8,694,-80],[.557,-141.6,649.8,-88.6],
 [.625,-161.1,624,-99.4],[.684,-135.8,644,-102.4],[.759,-127.7,686.4,-98],
 [.818,-104.2,619.1,-87],[.882,-82.1,593.2,-76.4],[.951,-51.1,548,-69.3],
 [1,-34,524,-56]
];
function flag(u,v,h=0){
 const a=(-14.4-150*u)*D;
 const start=waist(398+17*sin(a),a,5.4);
 const end=at(trainHem,u);
 const p=blend(start,end,v);
 const sweep=sin(v*PI);
 const lip=ramp(v,0,.37)*(1-.43*v);
 const wave=sin(PI*u*13+sin(v*3.6)*.56);
 const fold=.52*sin(PI*u*21-.71*v)+.83*wave;
 const ridge=bell((u-.312+.022*v)/.061);
 const width=h+lip*(6*fold+7*ridge);
 p[0]+=sin(a)*width+sweep*(2.56*sin(a)-2.1);
 p[2]+=cos(a)*width+sweep*(12*cos(a)+4.7);
 p[1]+=.86*wave*sweep;
 // Slightly bowed fronts keep the printing plate outside the high thigh
 // when it pivots. The waist edge itself remains a fully pinned curve.
 p[2]+=sweep*18*bell((u-.437)/.193);
 p[0]+=ramp(-p[0],72,98)*(9.6*bell((p[1]-436)/54)+4.7*bell((p[1]-554)/76));
 return p;
}
const flagBinding=([x,y,z])=>{
 // The fly follows the thigh near its anchor. The trailing corner is
 // mostly hip-led, so it can pass the calf during an abrupt stop.
 const bias=mix(.995,.58-.23*ramp(-z,29,89),ramp(-x,65,121));
 const v=bias*ramp(y,405,479)*(1-.21*ramp(y,536,707));
 return {Hips:1-v,RightUpperLeg:v};
};
export function train(b){
 const cols=49,rows=34,start=b.count;
 b.patch(cols-1,rows-1,(u,v)=>flag(u,v),C.berry,flagBinding,lining,{
   flip:true,zone:3,chart:([x,y],u)=>[618.5+x,y-380,1-ramp(u,.552,.689)],
   shade:(p,u,v)=>.872+.18*cos(40*u+2.7*v)+.121*sin(27*u+v)-.12*bell((u-.74)/.078),
   ao:(p,u,v)=>.37*bell((v-.06)/.16)+.12*bell((v-.96)/.052)
 });
 // Store the parent pattern point for every seam and lining vertex.
 // Nearest-point binding is ambiguous where the flag doubles back.
 const coreEnd=b.count,links=[];
 const register=(n,m,point,cord=false)=>{
   const nx=cord?6:n+1;
   for(let j=0;j<=m;j++)for(let i=0;i<nx;i++){
     const [u,v]=point(i/n,j/m);
     links.push(u*(cols-1),v*(rows-1));
   }
 };
 const sew=(n,path,r,mat,key,point)=>{
   piping(b,n,path,flagBinding,r,mat,key);
   register(6,n,(u,v)=>point(v),true);
 };
 const underFacing=(u,v)=>{
   const a=mix(.104,.517,u),p=flag(a,mix(.62,1,v),-4);
   const fall=11.1+28.4*bell((a-.157)/.042)+35.7*bell((a-.36)/.044)+34.1*bell((a-.499)/.029);
   p[2]-=5.4+1.73*sin(u*10);
   p[1]+=fall*v**2;
   p[0]+=(4.3+2.18*sin(u*PI*5.3)-7.64*bell((a-.448)/.039))*v;
   return p;
 };
 b.patch(27,7,underFacing,C.citrus,flagBinding,neon,{zone:3,flip:true,shade:(p,u,v)=>.77+.15*sin(19*u)+.11*v});
 const facingUV=(u,v)=>[mix(.104,.517,u),mix(.62,1,v)];
 register(27,7,facingUV);
 for(const t of [0,1])sew(8,v=>underFacing(t,v),.68,satin,C.moss,v=>facingUV(t,v));
 sew(28,u=>underFacing(u,1),.79,satin,C.black,u=>facingUV(u,1));
 // Overlapping, darted shoulder of the train, cut to show a turned edge
 // between the high waist and the first visible grooves of the record.
 const flap=(u,v,lift=0)=>{
   const top=flag(.079+.91*u,.026,1.2+lift);
   const lower=at([
    [0,-39,420,78],[.18,-62,449,79],[.32,-99,466,50],
    [.46,-129.2,488,7],[.519,-122.4,513.5,-20],
    [.614,-123.8,493.7,-68],[.82,-69.1,435,-75],[1,-31,403,-59]
   ],u);
   const a=-(20+139*u)*D;
   const p=blend(top,lower,v);
   const fold=(7.3+2.7*sin(u*31+v*.32))*sin(PI*v);
   p[0]+=sin(a)*(fold+lift)+6.7*bell((p[1]-431)/29)*ramp(-p[0],75,106);
   p[2]+=cos(a)*(fold+lift+6.71*v);
   return p;
 };
 b.patch(34,11,(u,v)=>flap(u,v),C.berry,flagBinding,grape,{flip:true,zone:3,
   shade:(p,u,v)=>.9+.42*sin(34*u-.87*v)+.15*sin(11*u)-.13*bell((v-.1)/.14)});
 const flapUV=(u,v)=>{
   const a=.079+.91*u,y0=flag(a,0)[1],end=at(trainHem,a)[1];
   return [a,Math.max(.026,Math.min(.58,(flap(u,v)[1]-y0)/(end-y0)))];
 };
 register(34,11,flapUV);
 sew(44,u=>flap(u,1),1.11,rubber,C.edge,u=>flapUV(u,1));
 sew(44,u=>flap(u,.988,.5),.62,grape,C.orchid,u=>flapUV(u,.988));
 for(const a of [.183,.311,.717,.837]){
   b.patch(3,11,(u,v)=>flap(a+.038*u*sin(PI*v),v,.91),a<.6?C.orchid:C.dusk,flagBinding,grape,{flip:true,zone:3});
   register(3,11,(u,v)=>flapUV(a+.038*u*sin(PI*v),v));
   sew(14,v=>flap(a,v,1.2),.52,metal,C.blue,v=>flapUV(a,v));
 }
 for(const u of [0,1])sew(rows-1,v=>flag(u,v),1.33,rubber,C.black,v=>[u,v]);
 sew(cols-1,u=>flag(u,1),1.11,rubber,C.black,u=>[u,1]);
 sew(cols-1,u=>flag(u,.995,.58),.68,grape,C.orchid,u=>[u,.995]);
 for(const a of [.739,.895]){
   b.patch(3,27,(u,v)=>flag(a+.044*u*sin(PI*v),v,.82),C.dusk,flagBinding,grape,{flip:true,zone:3});
   register(3,27,(u,v)=>[a+.044*u*sin(PI*v),v]);
   sew(27,v=>flag(a,v,.89),.69,metal,C.orchid,v=>[a,v]);
 }
 if(links.length!==2*(b.count-coreEnd))throw Error('Echo train seam mismatch');
 const chart=Float32Array.from(links);
 const uv=k=>[chart[2*(k-coreEnd)],chart[2*(k-coreEnd)+1]];
 return {start,cols,rows,from:start,coreEnd,to:b.count,uv};
}
