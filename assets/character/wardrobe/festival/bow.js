import {at,line,tau,bodyWeight,bell,mix,offset,ramp} from '../tide/pattern.js';
import {ink,garnet,red,ruby,ivory,flax,gold,bronze,satin,gilt,sash,velvet,eye} from './silk.js';
import {sides,knot,braid,jewel,rail,fringe} from './trim.js';
import {hip} from './legs.js';
const {sin,cos,PI}=Math;
const pelvis='Hips';

// Crossed sash and embroidered belt. The ties are carried on the hips while
// the top edge shares the last few degrees of the spine's forward flexion.
function waist(b){
 const top=a=>339+7.7*cos(a)-9.7*sin(a)-10*bell((sin(a)-.52)/.41)*Math.max(0,cos(a));
 const foundation=(a,v,h=0)=>hip(a,mix(top(a),377,v),2.37+h+.86*bell((v-.2)/.48));
 b.patch(58,12,(u,v)=>foundation(u*tau,v),ink,bodyWeight,velvet,{loop:true});
 b.cord(line(59,t=>foundation(t*tau,0,.7)),1.82,gold,bodyWeight,gilt);
 const sashPoint=(a,v,h=0)=>{
   const y=351+5.9*sin(a+.12)+5.6*cos(2*a-.4)+28*v+4.16*v*cos(2*a);
   const puff=2.51*sin(v*PI)+1.23*sin(PI*v*3.7+a*1.2);
   return hip(a,y,6.8+puff+h);
 };
 b.patch(58,16,(u,v)=>sashPoint((u-.5)*tau,v),red,bodyWeight,sash,{tile:3,
   shade:(p,u,v)=>.97-.24*bell((v-.23)/.13)-.18*bell((v-.83)/.08)-.18*bell((u-.642)/.059)});
 for(const edge of [0,1]){
   b.cord(line(65,t=>sashPoint(t*tau,edge,.38)),2.04,garnet,bodyWeight,sash);
   b.cord(line(65,t=>sashPoint(t*tau,edge,1.42)),1.27,gold,bodyWeight,gilt);
 }
 b.cord(line(18,t=>foundation(mix(-.22,1.46,t),.67*(1-t),2.31)),1.29,gold,bodyWeight,gilt);
 // Two tiers of hand-braided silk cords ride over the front fold.
 for(const row of [0,1]){
   const track=line(57,t=>{
     const a=mix(-.83,.76,t);
     const y=mix(381,371,t)+(20+19*row)*sin(PI*t);
     return hip(a,y,10.51+2.4*row+1.1*sin(t*PI));
   });
   braid(b,track,4.24,pelvis,4.1);
 }
 const loop=hip(-.83,381,14.07),k=[42,366,76];
 b.cord(rail([[0,-42,369,57],[1,-51,376,66],[2,...loop],[3,-54,387,74]],14),2.16,gold,pelvis,gilt);
 b.hang(loop,.72,.55,()=>{
   const p=offset(loop,[7,21,16]);
   b.cord(rail([[0,...loop],[1,-54.8,387,73],[2,...p]],9),2.21,gold,pelvis,gilt);
   jewel(b,offset(p,[0,-11,-2]),3.3,flax,pelvis,gilt,8);
   jewel(b,p,9.4,gold,pelvis,gilt,15);
   jewel(b,offset(p,[3,2,8.87]),2.69,ink,pelvis,eye,8);
   b.cord([offset(p,[3,2,8.97]),offset(p,[1,8,5.07])],1,ink,pelvis,eye,3,5);
   b.cord([offset(p,[0,7,0]),offset(p,[0,24,0])],1.7,ruby,pelvis,sash,3);
   jewel(b,offset(p,[0,15,0]),3.5,gold,pelvis,gilt,8);
   fringe(b,offset(p,[0,23,0]),pelvis,42,8.57,gold);
 });
 const map=([x,y,z])=>[k[0]+x*.91+z*.31,k[1]+y,k[2]-.4*x+z*.91];
 knot(b,map,pelvis,1.34);
 b.hang(k,.93,.6,()=>fringe(b,map([4,19,1]),pelvis,46,10.19,red,1));
}
function sideFold(b){
 const bind=p=>{
   const bend=ramp(p[1],405,527)*.92;
   return {Hips:1-bend,RightUpperLeg:bend};
 };
 // Offset the red overfold to expose the lined ivory underpanel. The longer
 // outer edge curls underneath and the arcing front edge finishes at the thigh.
 for(const front of [true,false]){
   const map=(u,v,h=0)=>{
     const a=front?-.72-u*1.32:-1.09-u*1.37;
     const y0=377+5.8*sin(a*2);
     const end=front?493+22*u+73*u**2+9.5*sin(PI*u*2):418+59*u+43*u*u-8*sin(2*PI*u);
     const y=mix(y0,end,v),t=ramp(y,386,471);
     const curl=sin(v*PI*2.52-1.89*u),ang=(front?.17+1.92*u:.69+1.64*u)+.11*curl;
     const pleat=7.5*curl+6*sin(u*PI*3.1+v*4);
     const r=58+h+pleat+v*(front?10:25);
     const dx=-45.1-r*sin(ang)-9*v+v*v*(front?8.9:5.5)*sin(u*14.7);
     const dz=8+(r+4.9)*cos(ang);
     const start=hip(a,y,7.7+v*11+h+(front?0:5));
     return [mix(start[0],dx,t),y,mix(start[2],dz,t)];
   };
   b.panel(26,28,front?{maxDistance:.184}:{maxDistance:.15,material:'satin',follow:1.66,inertia:.76,resolution:[6,5]},()=>{
     b.patch(25,27,(u,v)=>map(u,v),front?ivory:red,bind,front?satin:sash,{tile:front?4:11,flip:true,
       shade:(p,u,v)=>.95-.28*bell((u-.65+.06*sin(PI*v))/.091)-.16*bell((u-.87)/.06)-.29*bell((v-.12)/.17)});
     for(const j of [0,1]){
       b.cord(line(24,v=>map(j,v,.07)),1.64,gold,bind,gilt);
       b.cord(line(23,u=>map(u,1-j*.041,.28)),j===0?2.26:.73,gold,bind,gilt);
     }
     b.patch(25,3,(u,v)=>map(u,1-v*.04,-.71),front?0xe7ac68:garnet,bind,satin);
   });
 }

}

function loop(b,s,upper){
 // Ribbon travels out from the fastening, over its rounded lip and back
 // through the shaded lining. Both broad faces have a visible rolled edge.
 const fold=(u,v,h=0)=>{
   const a=u*PI,arc=sin(a),w=v*2-1;
   const lip=sin(2*a),twist=sin(PI*arc*.92);
   const span=upper?66:98;
   const width=upper?22+11*arc:17+18*arc;
   const d=upper?-32:27;
   const tx=upper?.31:-.19;
   const ty=upper?.76:.94;
   const radius=6+span*arc;
   const x=s*(radius+width*w*(tx-.15*lip)-17.1*w*w*arc);
   const y=379+d*arc+width*w*ty+6.2*twist*w+8*lip*arc+(upper?-1:1)*5.1*sin(3*a)*w*w;
   const z=-64-26*lip+18*arc**2+(upper?2:-4)-
     (4.85*cos(w*PI)+6.1*sin(w*PI*1.72+.88*arc)*twist+h)*sin(PI*(u+.5));
   return [x,y,z];
 };
 b.hang([0,374,-57],(upper?.42:.51)*s,upper?.34:-.41,()=>{
   for(const j of [0,1]){
     const face=j===0;
     b.patch(24,15,(u,v)=>fold((j+u)*.5,v),face?red:garnet,pelvis,sash,{
       tile:upper?5:6,zone:3,flip:s>0,
       shade:(p,u,v)=>(face?1.05:.72)-.29*bell(u/.15)-.28*bell((v-.2-.1*sin(PI*u))/.1)
         -.16*bell((v-.78)/.12)+.21*bell((u-.68)/.14)
     });
   }
   for(const j of [0,1]){
     b.cord(line(47,u=>fold(u,j)),1.98,bronze,pelvis,gilt,3);
     b.cord(line(47,u=>fold(u,j,1.18)),1.42,gold,pelvis,gilt,3);
     b.cord(line(24,u=>fold(u*.5,j?.935:.065,.7)),.58,flax,pelvis,gilt,3);
   }
 },'loop');
}
function train(b,s){
 const cloth=(u,v,h=0)=>{
   const left=2*u-1,width=14+13*v;
   const x=s*(29+53*v+left*width-9*v*v);
   const y=379+94*v-14.8*left*v+3.8*v*sin(2*PI*u);
   return [x,y,-65-7.8*sin(PI*v)+4.6*cos(left*PI*1.5-.48*v)+8.31*v*left-h];
 };
 b.panel(19,21,{maxDistance:.149,material:'satin',follow:1.41,resolution:[5,6],pin:.095},()=>{
   b.patch(18,20,(u,v)=>cloth(u,v),red,pelvis,sash,{tile:14,flip:s>0,zone:3,
     shade:(p,u,v)=>.87-.28*bell((v-.21)/.24)-.22*bell((u-.58)/.1)+.14*bell((u-.31)/.14)});
   for(const j of [0,1])b.cord(line(21,v=>cloth(j,v,.72)),1.82,gold,pelvis,gilt,3);
   b.patch(18,3,(u,v)=>cloth(u,.924+v*.076,.92),gold,pelvis,gilt,{flip:s>0,zone:3});
 });
}
function fastening(b){
 // An actual sphere with raised cap, lip, drilled keyhole and embossed rim.
 const c=[0,378,-107];
 const map=([x,y,z])=>[x,c[1]+y,c[2]-z];
 jewel(b,c,[22.6,21.7,20.8],gold,pelvis,gilt,26);
 jewel(b,map([0,-20,0]),[6,5,6],gold,pelvis,gilt,11);
 b.cord(line(36,t=>map([22.1*sin(t*tau),-6,20.1*cos(t*tau)])),2.25,bronze,pelvis,gilt,3,8);
 b.cord(line(36,t=>map([22.3*sin(t*tau),-7.1,20.52*cos(t*tau)])),1.54,flax,pelvis,gilt,3);
 jewel(b,map([0,4,20.6]),[3.4,3.5,1.09],ink,pelvis,eye,10);
 b.cord(line(12,u=>map([0,21.3*sin(.21+1.3*u),21*cos(.21+1.3*u)])),1.44,ink,pelvis,eye,3,5);
 for(const s of sides){
   const tie=rail([[0,8*s,375,-99],[1,32*s,361,-104],[2,51*s,358,-101],[3,61*s,367,-98],[4,59*s,382,-99],
      [5,47*s,387,-103],[6,23*s,380,-109],[7,16*s,381,-110]],86);
   b.hang([s*15,374,-103],.19*s,-.22,()=>braid(b,tie,5.21,pelvis,6.4),'cord');
   const anchor=[s*21,383,-108];
   b.hang(anchor,.85,-.69,()=>{
     braid(b,rail([[0,...anchor],[1,s*27,399,-107],[2,s*34,421,-98],[3,s*37,444,-95]],41),4.3,pelvis,3.28);
     fringe(b,[s*37,444,-95],pelvis,40,8.75,red,s*2,2);
   });
 }
 b.hang(map([0,18,3]),1.01,-.91,()=>{
   b.cord([map([0,18,2]),map([0,61,2])],1.71,ruby,pelvis,sash,3);
   knot(b,([x,y,z])=>map([x,42+y,z+2]),pelvis,1.13);
   jewel(b,map([0,64,2]),7,gold,pelvis,gilt,11);
   fringe(b,map([0,77,2]),pelvis,69,12.2,red,0,2);
 });
}
export function bow(b){
 waist(b);sideFold(b);
 for(const s of sides){train(b,s);loop(b,s,true);loop(b,s,false)}
 fastening(b);
}
