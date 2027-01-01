import {at,ramp,bell,line,tau,stretch,mix} from '../tide/pattern.js';
import {ink,night,red,ruby,flax,gold,bronze,gilt,sash,velvet,lacquer} from './silk.js';
import {sides,side,bowKnot,fleece,jewel,rail} from './trim.js';
const {sin,cos,PI}=Math;
const last=[
 [831,17,-31,9],[840,20,-35,12],[853,21,-38,13],[862,20,-37,13],[876,19.4,-36,15.2],
 [891,19.7,-36.8,19.7],[899,20.8,-38.6,26.5],[907,21.7,-40.8,38.1],[913,22.3,-42,53.2],
 [918,23.1,-43.1,77.7],[921,24,-44,84.4],[926,25.3,-46.3,87.6],[933,26.9,-47.4,89.2],
 [940,27.6,-47.6,88.4],[953,27.5,-47.3,87.8],[961,27.3,-47.1,87.5]
];
const sole=[
 [-53,960],[-47.2,960],[-42,960.86],[-24,960.93],[-10,960.7],[-4,957],[0,952],[4,948],[11,947],
 [18,950],[22,954],[30,961],[51,961],[68,960.65],[78,957.8],[87,949.5],[92,944]
];
function boot(b,s){
 const bone=side(s)+'Foot',shin=side(s)+'LowerLeg',X=s*55.5;
 const bind=p=>{
   const f=ramp(p[1],861,914);
   return {[bone]:f,[shin]:1-f};
 };
 function top(a,y,h=0){
   const [r,z,f]=at(last,y),c=cos(a),d=sin(a);
   const w=(r+h)*(1-ramp(y,915,930)*(.14*bell((c+.52)/.4)+.1*bell((c+.92)/.17)));
   return [X+w*stretch(d,.74)+s*1.6*(1-c)*ramp(y,898,921),y,(f+z)*.5+(.5*(f-z)+h)*stretch(c,.73)];
 }
 const band=a=>837+9.3*bell((cos(a)-1)/.12)-3.3*bell((cos(a)+1)/.23);
 const ankleEnd=a=>{
   const c=cos(a),z=21+68*stretch(c,.73);
   return 926-2*bell((z+21)/21)+15.2*bell((z-53)/28)-3.3*bell(z/17)+
     13.2*bell((z-84)/12)+3.8*bell((c-.85)/.08);
 };
 b.patch(46,34,(u,v)=>{
   const a=u*tau;
   return top(a,mix(band(a)-5,ankleEnd(a)+4,v));
 },ink,bind,lacquer,{loop:true,zone:2,shade:(p,u,v)=>1-.37*bell((p[1]-865)/8)+.24*bell((p[1]-915)/7)+.22*bell(sin(u*tau)/.31)});
 // Continuous welt and separately shaped heel. Heights follow the player's
 // contact curve, including the curved toe and the heel's shallow waist.
 const rim=(a,v,h=0)=>{
   const p=top(a,937);
   const target=at(sole,p[2])[0];
   const q=top(a,937,1.08+h+1.27*sin(v*PI)-1.69*ramp(v,.8,1));
   q[1]=mix(ankleEnd(a)-.75,target,v);return q;
 };
 b.patch(56,11,(u,v)=>rim(tau*u,v),ink,bone,velvet,{loop:true,zone:2});
 b.patch(56,8,(u,v)=>{
   const p=rim(tau*u,1);
   const z=mix(p[2],22,v);
   return [mix(p[0],X,v),at(sole,z)[0]-.33*v,z];
 },0x211b22,bone,velvet,{loop:true,zone:2});
 for(const [v,h,color,r] of [[0,0,bronze,4.3],[.015,1.52,gold,3.41],[.07,2.17,flax,1.15],[.153,1.3,bronze,1.42]])
   b.cord(line(56,t=>rim(t*tau,v,h)),r,color,bone,gilt,2,7);
 for(const j of sides){
   const surface=(y,z,depth=1.7)=>{
     const a=j*Math.acos(stretch((z-20.4)/(67.3+depth),1/.73));
     const p=top(a,937,depth);
     return [p[0],y,z];
   };
   const curl=rail([[0,930,24],[1,922,3],[2,925,-12],[3,934,-16],
     [4,940,-10],[5,938,-3],[6,933,-5],[7,934,-8]],29);
   b.cord(curl.map(([y,z])=>surface(y,z,2.6)),t=>(.3+.7*ramp(t,0,.19))*(4.07-1.9*t),gold,bone,gilt,2,8);
   jewel(b,surface(...curl.at(-1),2.6),2.11,gold,bone,gilt,8);
   const bottom=rail([[0,923,-14],[1,927,-26],[2,939,-26],[3,948,-18],[4,951,-7],[5,948,-3]],19);
   b.cord(bottom.map(([y,z])=>surface(y,z,2.27)),t=>3.51-1.71*t,gold,bone,gilt,2,7);
   jewel(b,surface(...bottom.at(-1),2.27),1.8,gold,bone,gilt,8);
   const rear=rail([[0,X+j*8,925,-47.9],[1,X+j*17,925,-46.8],[2,X+j*22,932,-42],
     [3,X+j*19.2,941,-45.7],[4,X+j*12.1,939,-48.26],[5,X+j*14.83,934,-48.4]],22);
   b.cord(rear,t=>3.61-1.67*t,gold,bone,gilt,2,7);
   jewel(b,rear.at(-1),2.01,gold,bone,gilt,8);
 }
 // Lacquer heel insert, scalloped edge strip and two rising side vines.
 const heel=(u,v,h=0)=>{
   const a=PI+(u-.5)*1.79;
   return top(a,mix(899+16*(2*u-1)**2,ankleEnd(a)-4,v),1.55+h);
 };
 b.patch(18,9,(u,v)=>heel(u,v),ruby,bind,sash,{tile:9,zone:2});
 b.cord(line(22,u=>heel(u,0,.56)),1.31,gold,bind,gilt,2);
 for(const j of sides){
   b.cord(line(18,t=>top(PI+j*(.48+.2*cos(PI*t)),mix(852,908,t),1.3)),1.59,gold,bind,gilt,2);
   b.cord(line(23,t=>top(j*(.59+1.66*t),mix(888,916,t)+4.2*sin(t*2*PI),1.76)),1.4,gold,bind,gilt,2);
   b.cord(line(25,t=>top(j*(.57+.98*t),mix(913,927,t)+3.76*sin(t*PI),1.28)),1.21,gold,bind,gilt,2);
   jewel(b,top(j*1.16,879,1.72),[3.13,4.2,4.3],gold,bind,gilt,9);
 }
 const tongue=(u,v,h=0)=>{
   const a=(u-.5)*(1.43-.67*ramp(v,.55,.99));
   return top(a,mix(827+5*(u-.5)**2,915,v),2.55+h);
 };
 b.patch(14,19,(u,v)=>tongue(u,v),night,bind,lacquer,{zone:2});
 b.cord(line(16,t=>tongue(t,0,.6)),2.33,gold,bind,gilt,2);
 for(const i of [0,1])b.cord(line(24,t=>tongue(i,t,.6)),1.21,gold,bind,gilt,2);
 for(const v of [.6,.714,.82]){
   for(const e of [0,1]){
     jewel(b,tongue(e,v,1.14),2.72,gold,bind,gilt,7);
     b.cord(line(11,t=>tongue(mix(e,1-e,t),mix(v,v+.103,t),2.28+e*.83)),1.35,red,bind,sash,2);
   }
 }

 for(const e of [0,1])jewel(b,tongue(e,.924,2.76),2.42,gold,bind,gilt,8);
 const crest=(u,v,h=0)=>{
   const a=(u-.5)*1.19;
   return top(a,917.2+17.5*v+1.03*sin(a)**2,1.67+h);
 };
 b.patch(20,12,(u,v)=>crest(u,v),ink,bone,lacquer,{tile:8,zone:2});
 const diamond=line(24,t=>{
   const k=2*PI*t;
   return crest(.5+.192*stretch(sin(k),1.93),.51+.421*stretch(cos(k),1.93),.97);
 });
 b.cord(diamond,.93,gold,bone,gilt,2,5);
 const furrow=line(88,t=>{
   const a=.27+t*(tau-.54),p=top(a,847+12.2*bell((cos(a)-1)/.15)+1.38*sin(4*a),3.38);
   return p;
 });
 fleece(b,furrow,t=>5.31+5.82*Math.pow(sin(t*PI),.59),bind,16);
 const c=tongue(.5,.39,4.55);
 bowKnot(b,([x,y,z])=>[c[0]+x,c[1]+y,c[2]+z-.02*x*x+.16*y],bind,.85);
 for(const e of [-1,1]){
   b.cord(line(12,t=>tongue(.5+.19*t*e,mix(.386,.74,t),4.73)),1.23,red,bind,sash,2);
   jewel(b,tongue(.5+.19*e,.74,4.62),2.02,gold,bind,gilt,7);
 }
}
export function boots(b){for(const s of sides)boot(b,s)}
