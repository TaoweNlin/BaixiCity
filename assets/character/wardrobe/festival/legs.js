import {at,ramp,bell,bodyWeight,line,tau,stretch,mix} from '../tide/pattern.js';
import {ink,night,red,ruby,gold,bronze,skin,nude,gilt,sash,velvet,stocking,lacquer} from './silk.js';
import {sides,side,bowKnot,fringe,jewel,knot} from './trim.js';
const {sin,cos,PI,abs,max}=Math;
const legShape=[
 [448,42,31,-34,42],[463,42.7,38,-43,54],[485,43,41.4,-43,58],[507,44.8,42.2,-42,60],
 [526,45.2,41.1,-39.8,59.1],[542,45.2,39,-36.8,56.1],[566,44.8,35.5,-32,52],
 [591,44.7,31.4,-28.6,46.8],[622,45.8,27.1,-25.7,40],[640,46,25.7,-25.3,34],
 [652,46,25.2,-25.8,33.8],[664,46,24.6,-27.8,32.7],[677,46.8,24.8,-30,29],
 [692,48,26.6,-36.8,25.8],[711,50.9,29.3,-43.3,23.2],[732,53.6,30.6,-47.6,21.9],
 [747,54.4,30,-47.8,20.3],[765,54.8,28.7,-45.5,19.1],[800,55.4,22.7,-40,13.5],
 [831,55.9,17.7,-35,7.1],[855,56,15.3,-34.5,4.8],[893,55.9,16.2,-34,4.7],[920,55.8,17,-33,5]
];
export function leg(s,a,y,r=0){
 const [x,w,z,f]=at(legShape,y);
 return [s*(x+(w+r)*sin(a)),y,(f+z)*.5+((f-z)*.5+r)*cos(a)+2.37*bell((y-649)/13)*max(cos(a),0)**7];
}
export function legWeight(s,p){
 const n=side(s),y=p[1];
 if(y<482){
   const j=ramp(y,421,485);
   return {Hips:1-j,[n+'UpperLeg']:j};
 }
 if(y<605)return n+'UpperLeg';
 const k=655.9;
 const knee=n+'KneeVolume';
 const v=ramp(y,k-45,k+2),l=ramp(y,k-3,k+43);
 if(y<k)return {[n+'UpperLeg']:1-v,[knee]:v};
 if(y<710)return {[n+'LowerLeg']:l,[knee]:1-l};
 return n+'LowerLeg';
}
const hipProfile=[
 [341,47,-33,71],[362,52.7,-36.7,73.9],[385,64.4,-42,73],[405,73.9,-46.7,68.8],
 [436,83.1,-51.6,64.2],[452,87.6,-53.4,64],[468,89.5,-53.2,63.2],[482,90.5,-52.4,64.1],
 [491,92,-52,64.3],[501,94.5,-53.6,65.4],[515,96,-54,66.5]
];
export function hip(a,y,h=0){
 const [r,z,f]=at(hipProfile,y);
 return [(r+h)*stretch(sin(a),.93),y,(z+f)*.5+((f-z)*.5+h)*stretch(cos(a),.93)];
}
function shorts(b,s){
 const flip=s<0;
 const fit=(a,y,h=0)=>{
   const partial=sin(a),outer=max(partial,0);
   const transition=ramp(y,400,476);
   const [r,z,f]=at(hipProfile,y),seam=cos(a);
   const open=ramp(y,479,496);
   const shift=mix(r*.5-4.6,r*.5+.34,open);
   const x=mix(r*stretch(outer,.93),shift+(r-shift)*partial,transition*mix(1,open,Math.max(-partial,0)));
   const edge=bell((y-478+11*partial)/3);
   const fold=1.59*bell((y-455+partial*23)/5.8)*bell((a-.18)/.83)+.91*edge;
   const middle=(z+f)*.5+1.66*transition;
   const depth=(f-z)*.5;
   const dart=1.43*bell((a-.13)/.037)+2*bell((a-PI/2)/.041);
   const crease=fold-dart;
   return [s*(x+partial*(crease+h)),y,middle+(depth+h+crease)*stretch(seam,.93)];
 };
 const hem=a=>493-10.9*sin(a)-11.8*bell((a-.79)/.61)-5.4*bell((a-1.54)/.54)+2.9*max(0,sin(a-1.5));
 const weight=p=>{
   if(p[1]<398)return bodyWeight(p);
   const bend=ramp(p[1],421,486)*ramp(abs(p[0])+Math.max(0,p[1]-462),0,25);
   return {Hips:1-bend,[side(s)+'UpperLeg']:bend};
 };
 const angle=u=>(u*2-.5)*PI;
 b.patch(48,36,(u,v)=>{
   const a=angle(u);return fit(a,mix(342,hem(a)+1.8,v));
 },night,weight,velvet,{loop:true,flip,shade:(p,u,v)=>{
   const a=angle(u),y=p[1],k=sin(a);
   return .938+.18*bell((k-.17)/.56)-.34*bell((y-457+k*25)/5.2)*bell((a-.18)/1.16)
       -.36*bell((y-391)/17)-.29*bell((hem(a)-y-5)/4.5)-.19*bell((a-.11)/.042);
 }});
 b.patch(42,6,(u,v)=>{
   const a=angle(u);return fit(a,hem(a)-4+9*v,.85+.92*sin(v*PI));
 },ink,weight,velvet,{loop:true,flip});
 for(const [h,g,r,col] of [[1,2.48,2.25,bronze],[0,3.68,1.75,gold],[2.8,2.06,.95,ink]])
   b.cord(line(53,u=>{const a=angle(u);return fit(a,hem(a)+h,g)}),r,col,weight,gilt);
 b.patch(22,15,(u,v)=>{
   const a=.02+1.4*u;return fit(a,hem(a)-42+39*v,1.8);
 },night,weight,velvet,{tile:7,flip,shade:()=>.91});
 b.cord(line(16,t=>fit(1.63,mix(393,hem(1.63)-18,t),.65)),.85,ink,weight,velvet);
}

function tights(b,s){
 const bone=side(s)+'UpperLeg',flip=s<0;
 const bind=p=>legWeight(s,p);
 const top=a=>542-5.8*cos(a)+1.9*sin(a)+4.2*bell((sin(a)-.43)/.29);
 const poseY=(u,v)=>mix(469,top(tau*u)+9,v);
 const band=a=>top(a)+20.1+5.8*bell((sin(a)-.47)/.46);
 b.patch(40,18,(u,v)=>leg(s,tau*u,poseY(u,v),-8*(1-ramp(poseY(u,v),469,506))),skin,bind,nude,{
   loop:true,flip,zone:3,shade:(p,u,v)=>1-.25*bell((p[1]-483)/15)-.14*bell((v-.91)/.081)-.09*bell((sin(u*tau)+.91)/.28)});
 b.patch(40,58,(u,v)=>leg(s,tau*u,mix(top(tau*u)+7,899,v)),0x433338,bind,stocking,{
   loop:true,flip,zone:2,shade:(p,u,v)=>{
     const y=p[1],a=tau*u;
     return .85+.15*cos(a*2)-.25*bell((y-564)/9)-.27*bell((y-671)/11)+.31*bell((y-651)/16)
       +.1*bell((y-739)/55)-.22*bell((y-837)/12)-.13*bell((cos(a)+.99)/.21);
   }});
 const guard=(a,v,r=0)=>leg(s,a,mix(top(a),band(a),v),1.9+r+.41*sin(v*PI));
 b.patch(42,9,(u,v)=>guard(tau*u,v),ink,bone,lacquer,{loop:true,flip,zone:3});
 for(const e of [0,1]){
   b.cord(line(48,u=>guard(tau*u,e,.16)),1.79,bronze,bone,gilt,3);
   b.cord(line(48,u=>guard(tau*u,e,1.25)),1.19,gold,bone,gilt,3);
 }
 for(const a of [-.39,2.3]){
   b.patch(18,8,(u,v)=>guard(a+u*.95,v,.86),ink,bone,lacquer,{tile:10,flip,zone:3});
 }
 const q=guard(.84,.54,3.52);
 const map=([x,y,z])=>[q[0]+x*.829+z*.62*s,q[1]+y,q[2]+z*.83-s*.68*x];
 bowKnot(b,map,bone,1.07);
 // The small red court knot is attached to the garter, independently of
 // the free hem above it. It stays seated even when the silk flips outward.
 if(s<0){
   const clasp=leg(s,.84,523,8.72);
   const cord=line(9,t=>leg(s,.84,mix(523,q[1],t),7.5));
   b.cord(cord,1.49,gold,bone,gilt,3);
   const pin=([x,y,z])=>[clasp[0]+.88*x-.57*z,clasp[1]+y,clasp[2]+.65*x+.79*z];
   knot(b,pin,bone,.85);
   jewel(b,cord[5],3.66,gold,bone,gilt,9);
 }
 for(const j of sides){
   const root=map([j*2.53,2,1.3]);
   b.hang(root,.79,.66,()=>{
     const bead=map([j*5.9,26.9+2*j,3.03]);
     b.cord([root,bead],1.86,ruby,bone,sash,3);
     fringe(b,bead,bone,33,6.12,red,j*.97);
   });
 }
}
// This inset seat closes the bridge between the two leg tubes. Give its
// lowest row equal hip and thigh weights where the seams meet.
function seat(b){
 const bridge=(p,u,v)=>{
   const k=ramp(v,.07,.92);
   return {Hips:1-k,RightUpperLeg:k*(1-u),LeftUpperLeg:k*u};
 };
 b.patch(18,16,(u,v)=>{
   const a=(v-.5)*PI;
   return [(u-.5)*47,435+55.3*cos(a),6.6-49.1*sin(a)];
 },0x30232a,bridge,velvet,{zone:3});
}
export function legs(b){
 seat(b);
 for(const s of sides){shorts(b,s);tights(b,s)}
}
