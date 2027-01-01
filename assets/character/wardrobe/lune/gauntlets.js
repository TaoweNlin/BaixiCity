import {armhole} from './bodice.js';
import {blend,profile,ring,fade,mix,skin,night,pearl,silver,platinum,bez,upper as torso} from './pattern.js';
const {sin,cos,PI,abs}=Math;
const arm=profile([
 [-22,.7,1,-2],[-20,8,9,-2],[-14,16,17,-1],[-6,18,20,0],
 [4,19,22,0],[21,18.4,21.2,.1],[35,17.4,20.8,.25],[50,16.9,19,.4],[58,16.35,18,.6],
 [65,16.9,18.3,.7],[83,16.96,18,.7],[97,15.7,16.7,.42],[109,14.4,15,.4],
 [114,14.9,15.44,.15],[117,14,15.1,0],[122,14.7,15.85,-.2],[126,16.1,17,-.6],
 [131,15.98,16.85,-.5],[137,15.6,16.7,-.23],[145,17,17.65,.25],[159,18,18.8,.47],
 [173,17.7,18.06,.32],[190,16.03,17.44,0],[211,13.5,15.7,0],[228,11.92,14,0],
 [239,11.87,13,0],[250,12.4,13.6,0],[262,13.2,14.1,0]
]);
export function gauntlets(b,s){
 const side=s<0?'Right':'Left',upper=side+'UpperArm',fore=side+'LowerArm';
 const turns=[fore,side+'ForearmRollA',side+'ForearmRollB',side+'Radius'];
 const len=128;
 function weight(t,x){
   if(t<78){
     const k=.55*fade((36-t)/55)*fade((91-abs(x))/41);
     return {[upper]:1-k,Chest:k};
   }
   const f=3*fade((t-len-19.4)/59.2),i=Math.min(2,Math.floor(f)),r=f-i;
   const high=fade((len+46.4-t)/92.8),elbow=.699*sin(PI*high)**1.36;
   const low=(1-high)*(1-elbow);
   return {[upper]:high*(1-elbow),[side+'ElbowVolume']:elbow,[turns[i]]:low*(1-r),[turns[i+1]]:low*r};
 }
 function at(t,a,relief=0){
   const [rx,rz,centre]=arm(t);
   const x=s*(rx+relief)*sin(a),z=(rz+relief)*cos(a)+centre;
   const high=b.local(upper,x,-t,z),low=b.local(fore,x,len-t,z);
   return blend(high,low,fade((t-len+29)/58));
 }
 const border=a=>56.2+4.55*sin(a)+2*cos(a);
 const cut=(lo,hi,n,mat,gap=0)=>{
   const t=(u,v)=>mix(lo(ring(u)),hi(ring(u)),v);
   b.weave(32,n,(u,v)=>at(t(u,v),ring(u),gap),mat,(q,u,v)=>weight(t(u,v),q[0]),s<0);
 };
 // One continuous strip from the halter opening over the deltoid into
 // the upper arm. In raised poses the shoulder takes Chest weight while
 // the lower rings follow the humerus, keeping the skin envelope closed.
 const end=27;
 b.weave(32,14,(u,t)=>{
   const a=ring(u),apex=sin(a),front=cos(a);
   const A=armhole(a,s),B=at(end,a);
   const q=at(-5,a),k=fade((apex+.07)/1.06);
   const C=[A[0]+s*mix(7,37,k),A[1]+mix(-3,13,k),A[2]-front*10];
   const E=[q[0]+s*mix(2,2,k),q[1]+mix(10,-6,k),q[2]];
   return bez(A,C,E,B,t);
 },skin,(p,u,t)=>{
   const a=armhole(ring(u),s),source=torso(a);
   const ratio=fade((t-.086)/.914)*weight(end,at(end,ring(u))[0])[upper];
   return {[upper]:ratio,Chest:source.Chest*(1-ratio),Spine:source.Spine*(1-ratio)};
 },s<0);
 cut(()=>end,a=>border(a)+.6,7,skin);
 cut(a=>border(a)-.5,a=>border(a)+6,3,silver,1.36);
 cut(a=>border(a)+4,()=>263,53,night,.24);
 const forearm=side+'Radius';
 const cuff=(u,v,depth)=>{
   const a=mix(-.96,2.39,u),length=227+27*v-8*sin(u*PI)*(1-v);
   return at(length,a,depth+1.3+3*(1-v));
 };
 // Fluted scallop and five seed pearls, all on the rotating radius.
 for(let i=0;i<5;i++){
   b.weave(6,10,(u,v)=>cuff((i+u)/5,v,sin(PI*u)*2),
     (u,v)=>[1,0xd6d3e3,1,.52+sin(u*PI)*.53],forearm,s<0,'inlay');
   b.tube(10,t=>cuff(i/5,t,.3),.72,silver,forearm);
   b.bead(cuff((i+.5)/5,0,1.7),i===2?5.9:4.2,pearl,forearm,'inlay',12);
 }
 for(const [k,r] of [[0,1.2],[1,1.5]])b.tube(16,t=>cuff(t,k,1.4),r,silver,forearm);
 b.weave(28,4,(u,v)=>at(250+5*v,ring(u),2.2),silver,forearm,s<0);
 // Two independent curved silk fins extending beyond the wrist.
 for(let i=0;i<2;i++){
   const fin=(u,v)=>{
     const a=mix(219+i*12,259+i*30,v);
     const f=13+(18+i*3)*v+sin(v*PI)*(u-.5)*16;
     return b.local(fore,s*f,len-a,6-6*i+7*sin(v*PI)+sin(u*PI)*2);
   };
   b.weave(5,14,fin,(u,v)=>[2,i?0x73dddf:0xa5eeed,1,.54+.54*u+.1*v],forearm,s<0,'inlay');
   for(const j of [0,1])b.tube(13,t=>fin(j,t),.56,platinum,forearm);
 }
}
