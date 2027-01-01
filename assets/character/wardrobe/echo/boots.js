import {at,bell,ramp,mix,stretch,line,D,tau,colour as C,
 satin,vinyl,metal,neon,rubber,grape,piping,loop,ring,frame} from './atelier.js';
import {sideName} from './body.js';
const {PI,sin,cos,abs,max,min}=Math;
// Calf, ankle, vamp. The front profile continues over the instep in a
// single uninterrupted seam. Only the tread and welts are rigid to Foot.
const profile=[
 [696,28.5,-47,24.2],[702,29,-49,26.1],[709,30,-51,26.5],
 [726,30.4,-52,26],[743,29.3,-52.5,25],[762,27.4,-51.7,22.1],
 [784,25.6,-50,19.9],[799,23.7,-48.3,17.9],[822,21.2,-46.5,15.1],
 [837,21.4,-45.5,13.8],[847,21.9,-44.6,13.2],[865,22.4,-44.7,14.6],
 [873,23,-46,19],[881,24.1,-47.5,27.5],[890,25,-49,40.2],
 [896,25.8,-51.5,53],[901,26.5,-54,64.4],[905,27.8,-55,72.8],
 [909,28.7,-56,77.2],[914,30.1,-57.2,79.5],[921,30.5,-58,81.4],[936,30.6,-58,81.8]
];
const axis=y=>51.6+2.07*ramp(y,698,813);
function upper(s,a,y,h=0){
 const [w,b,f]=at(profile,y),c=cos(a),u=sin(a),v=ramp(y,876,917);
 const pleat=.97*bell((y-818-15*u)/3)-1.62*bell((y-825-11*u)/4.1)+1.74*bell((y-834+10*u)/4)+
   1.12*bell((y-788-19*u)/3)-.6*bell((y-794-16*u)/5);
 const calf=ramp(y,703,739)*(1-ramp(y,826,868));
 const toe=ramp(y,878,901);
 const front=f-calf*7.5-4.67*toe;
 const rear=b+calf*2.8-4.21*toe;
 const z=(front+rear)*.5+((front-rear)*.5+h+pleat)*stretch(c,.964-.31*v);
 const sole=1-ramp(abs(z-5),17,43);
 const x=s*axis(y)+stretch(u,.91-.26*v)*(w+h+pleat-sole*5.73*v-calf*3.75)+s*(z+14)*.017*v;
 return [x,y,z];
}
const bindBoot=(s,[x,y,z])=>{
 const t=ramp(y,869-abs(z+12)*.29,914-abs(z+12)*.14);
 const n=sideName(s);
 return {[n+'LowerLeg']:1-t,[n+'Foot']:t};
};
const frontMark=([x,y],u)=>[661+27.5+abs(x),y-660,ramp(sin(PI*u),.08,.41)];
const solePath=[
 [-76,2,923,954],[-72,16,920,957],[-65,23.7,919,959],[-54,29.8,918,958.2],[-44,31.7,919,960.3],
 [-29,32.1,923,961.5],[-15,31.3,928,961.5],[-3,29.8,922,961.5],[5,29,917,961.5],
 [11,28.8,915,961.5],[18,30.5,917,961.5],[31,33.9,927,961.5],[46,36.4,930,961.5],
 [63,36.7,928,960.5],[75,34.2,925,957.2],[83,27.2,922,954],[87,19,921,951],[90,4,921,946]
];
const footX=(s,z)=>s*(54.4+(z+14)*.017);
function base(s,a,v,level){
 const z=2.61+82.7*cos(a);
 const [width,top,floor]=at(solePath,z);
 const side=Math.sign(sin(a));
 const edge=smoothstepEnds(a);
 const notch=bell((z-9)/12);
 const lifts=[-5,-1,2.2,3.8,6.2,10.8,17.1,21];
 const insets=[7,5.8,2.8,2.4,2.2,3.7,1.34,.24];
 const rise=level==null?mix(-1,19,v):lifts[level];
 const inset=level==null?2:insets[level];
 const y=min(floor-4,top+rise+notch*2.5);
 return [footX(s,z)+side*max(1,width-inset+1.06)*edge,y,z];
}
const smoothstepEnds=a=>ramp(abs(sin(a)),0,.37);
function platform(b,s){
 const foot=sideName(s)+'Foot';
 const pattern=[
   [0,2,C.strap,rubber],[2,4,C.silver,metal],[4,6,C.berry,grape],[6,7,C.strap,rubber]
 ];
 for(const [from,to,key,mat] of pattern){
   b.patch(60,to-from,(u,v,i,j)=>base(s,u*tau,v,from+j),key,foot,mat,{loop:true,zone:2,
     ao:(p,u,v)=>.12*(1-v)});
 }
 for(const [j,r,key,mat] of [[1,1.21,C.edge,rubber],[3,.78,C.chrome,metal],[6,.96,C.black,satin]]){
   piping(b,60,t=>base(s,t*tau,0,j),foot,r,mat,key);
 }
 b.patch(60,3,(u,v)=>{
   const p=base(s,u*tau,1,7);
   p[0]=mix(p[0],footX(s,p[2]),v);
   p[1]+=2.4*sin(v*PI);return p;
 },C.edge,foot,rubber,{zone:2,loop:true});
 // Split forefoot lugs. The lifted arch does not touch the ground. The
 // contact points are calibrated to the original ankle and floor plane.
 const tread=[[-75,-56],[-52,-33],[-29,-10],[-6,3],[22,36],[40,57],[61,85.3]];
 for(const [z0,z1] of tread)for(const sign of [-1,1]){
   const steps=[[0,.78],[.052,.94],[.14,.985],[.81,1],[.964,.973],[1,.908]];
   const lug=(a,v,scale)=>{
     const z=(z0+z1)*.5+stretch(cos(a),.38)*(z1-z0)*.5*scale;
     const [w,top,floor]=at(solePath,z);
     const width=w+1.92*v;
     const centre=2.26+v*1.33;
     const x=.5*(centre+width)+.5*(width-centre)*stretch(sin(a),.32)*scale;
     const arch=z1===3||z0===22?7.4:0;
     return [footX(s,z)+x*sign,mix(top+9.8,floor-arch,v),z];
   };
   b.patch(16,steps.length-1,(u,v,i,j)=>lug(u*tau,...steps[j]),C.heel,foot,rubber,{zone:2,loop:true,flip:sign<0,
     shade:(p,u,v)=>.88+.14*cos(u*tau)-.18*bell((v-.96)/.07)});
   b.patch(16,1,(u,v)=>lug(u*tau,1,(1-v)*.903),C.edge,foot,rubber,{zone:2,loop:true,flip:sign<0});
 }
 // The metallic heel and toe wrap arcs sit proud of the sole edge and
 // step down into the arch at mid-foot.
 for(const toe of [true,false]){
   const cap=(u,v,h=0)=>{
     const a=(toe?0:PI)+(u-.5)*(toe?2.44:2.53);
     const t=sin(u*PI),y=toe?mix(909.7-1.8*t,924.42+1.97*t,v):
                            mix(901.2-14.8*t,921.5-8.8*t,v);
     return upper(s,a,y,2.95+h+.82*sin(PI*v));
   };
   b.patch(28,6,(u,v)=>cap(u,v),C.silver,foot,metal,{zone:2});
   for(const end of [0,1])piping(b,30,u=>cap(u,end,.36),foot,.97,satin,C.strap);
   if(toe){
     b.patch(18,4,(u,v)=>cap(.259+u*.482,.42+.61*v,1.16),C.strap,foot,vinyl,{zone:2});
   }
 }
}
function band(b,s,y,h,tilt){
 const bind=p=>bindBoot(s,p);
 const wrap=(a,v,d=0)=>upper(s,a,y+tilt*s*sin(a)+(v-.5)*h,4.2+d+.85*sin(PI*v));
 b.patch(44,6,(u,v)=>wrap(tau*u,v),C.strap,bind,vinyl,{zone:2,loop:true,
   shade:(p,u,v)=>.82+.15*sin(u*14)+.1*sin(v*PI)});
 for(const v of [0,1]){
   piping(b,44,t=>wrap(t*tau,v,.1),bind,1.1,rubber,C.black);
   piping(b,44,t=>wrap(t*tau,v,.82),bind,.56,metal,C.gun);
 }
 const a=s*(y<800?.686:.854);
 const base=frame(wrap(a,.5,.8),a/D,.64,tilt*s*.81);
 b.pad(base,[0,.17,.3],[10.05,10.53,1.76],C.black,bind,rubber,.26,2,12);
 loop(b,base,[0,0,2.08],9.18,10.45,1.92,bind,.21);
 b.pad(base,[0,.2,1.73],[6.65,8.1,1.68],C.trim,bind,vinyl,.22,2,10);
 b.pad(base,[3*s,.35,3.8],[3.45,1.12,.65],C.chrome,bind,metal,.28,2,8);
 b.pad(frame(wrap(s*1.595,.5,1),s*90),[0,.1,0],[3.87,h*.53,1.5],C.silver,bind,metal,.27,2,10);
 if(y<800){
   b.pad(frame(wrap(s*2.67,.5,1.12),s*153),[0,.1,0],[2.76,h*.57,1.53],C.citrus,bind,neon,.29,2,9);
 }
}
function boot(b,s){
 const bone=sideName(s)+'LowerLeg',bind=p=>bindBoot(s,p);
 for(const rear of [false,true]){
   const start=rear?PI*.5:-PI*.5;
   b.patch(22,54,(u,v)=>upper(s,start+PI*u,mix(706+2.9*cos(start+PI*u),933,v)),C.vinyl,bind,vinyl,{
     zone:2,chart:(p,u)=>[...frontMark(p,u).slice(0,2),rear?0:1,-ramp(s*sin(start+PI*u),.49,.81)],
     shade:(p,u,v)=>.86+.17*sin(8*u+v*.41),
     ao:([x,y])=>.41*bell((y-737)/12)+.31*bell((y-854)/13)+.25*bell((y-923)/8)});
 }
 // Quilted tongue and two folded returns. An open collar has a real
 // interior bridge, so the boot stays closed when seen from above.
 const opening=(a,v)=>{
   const y=706+2.9*cos(a);
   const p=upper(s,a,y,1.57*sin(PI*v));
   return [mix(p[0],s*51.1,v*.3),y+v*6.4,mix(p[2],-3,v*.38)];
 };
 b.patch(42,5,(u,v)=>opening(u*tau,v),C.strap,bone,satin,{zone:2,loop:true,flip:true});
 piping(b,44,t=>opening(t*tau,0),bone,1.29,vinyl,C.slate);
 const tongue=(u,v,h=0)=>{
   const y=mix(697.6+4.3*abs(u-.5),905,v);
   return upper(s,(u-.5)*(1.13-.27*v),y,.87+h+1.8*sin(PI*u));
 };
 b.patch(12,41,(u,v)=>tongue(u,v),C.strap,bind,vinyl,{zone:2,chart:frontMark});
 for(const edge of [0,1]){
   piping(b,40,t=>tongue(edge,t),bind,1.22,satin,C.black);
   piping(b,40,t=>tongue(edge,t,.62),bind,.54,metal,C.gun);
 }
 piping(b,16,t=>tongue(t,0),bind,1.32,rubber,C.black);
 piping(b,16,t=>tongue(t,.012,.5),bind,.68,metal,C.silver);
 // A pair of bias ribbons sweeps around each calf. Their tips terminate
 // at the rear seam instead of repeating in a parallel striped pattern.
 for(const sign of [-1,1]){
   for(const high of [true,false]){
     const overlay=(u,v,h=0)=>{
       const a=sign*mix(.64,PI-.24,u);
       const y=high?785-74*u+27*v+11*sin(PI*u):736+61*u+(12+11*u)*v;
       return upper(s,a,y,1.52+h+.7*sin(PI*v)+(high?1:0));
     };
     b.patch(21,6,(u,v)=>overlay(u,v),high?C.berry:C.smoke,bind,high?grape:vinyl,{zone:2,flip:sign<0,
       shade:(p,u,v)=>.75+.28*sin(u*4.7)-.19*cos(v*3.1)});
     for(const v of [0,1]){
       piping(b,22,t=>overlay(t,v,.17),bind,.94,rubber,C.black);
       piping(b,22,t=>overlay(t,v,.73),bind,.44,metal,v===0?C.blue:C.orchid);
     }
   }
   const wing=(u,v,h=0)=>{
     const a=sign*mix(.45,1.53,u);
     return upper(s,a,709+6.6*sin(u*PI)+101*v+20*u*v,1.36+h+.73*sin(PI*u));
   };
   b.patch(12,18,(u,v)=>wing(u,v),C.strap,bind,vinyl,{zone:2,flip:sign<0,
    chart:(p,u)=>[...frontMark(p,u).slice(0,2),0,sign===s?-ramp(u,0,.58):0]});
   for(const j of [0,1])piping(b,20,t=>wing(j,t,.67),bind,.74,metal,C.slate);
   piping(b,12,t=>wing(t,0,.44),bind,.89,metal,C.silver);
 }
 const seam=(u,v,h=0)=>upper(s,PI+(u-.5)*.572,mix(700.8,899.6,v),3.31+h+.54*sin(PI*u));
 b.patch(8,37,(u,v)=>seam(u,v),C.strap,bind,vinyl,{zone:2});
 for(const j of [0,1])piping(b,28,t=>seam(j,t,.42),bind,.77,metal,C.slate);
 piping(b,10,t=>seam(t,0,.6),bind,.83,metal,C.chrome);
 // A folded pull tab with a real gap between both sides.
 const tab=frame([s*77.1,701,-39],s*26,8,s*14);
 const loopPath=line(21,t=>tab([5.2*sin(PI*2*t),-13.7*cos(PI*2*t),.8]));
 b.cord(loopPath,2.45,C.citrus,bone,neon,2,6);
 // Staggered crossing order prevents coincident strips at the eyelets.
 const eye=[740,759.2,778,797,815.4,834.3,851.4,868.5,883.5,894.5,902.9];
 const anchor=(y,q,lift=0)=>{
   const a=q*mix(.424,.331,ramp(y,820,904));
   return upper(s,a,y,lift+4.81);
 };
 for(let j=0;j<eye.length;j++)for(const q of [-1,1]){
   const y=eye[j],p=anchor(y,q);
   const bezel=frame(p,16.4*q,42*ramp(y,868,903));
   ring(b,bezel,[0,0,0],2.22,2.23,.94,C.gun,bind,metal,1,9);
   if(j===eye.length-1)continue;
   if(j===6)continue;
   const path=line(6,t=>anchor(mix(y,eye[j+1],t),q*(1-t*2),.17+sin(t*PI)*(q>0?1.91:.83)));
   b.cord(path,1.72,C.acid,bind,neon,2,6);
 }
 band(b,s,735.25,17.38,9.67);
 band(b,s,853.27,16.73,-4.52);
 const heel=(u,v,h=0)=>upper(s,PI+(u-.5)*2.5,856+31*v+14*abs(2*u-1),3.44+h);
 b.patch(22,7,(u,v)=>heel(u,v),C.berry,bind,grape,{zone:2});
 for(const v of [0,1])piping(b,22,t=>heel(t,v,.28),bind,1.19,rubber,C.black);
 platform(b,s);
}
export function boots(b){for(const s of [-1,1])boot(b,s)}
