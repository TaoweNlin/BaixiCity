import {at,ramp,bell,bodyWeight,line,D,tau,stretch,mix} from '../tide/pattern.js';
import {ink,night,red,ivory,flax,gold,bronze,skin,nude,gilt,satin,sash,velvet,lacquer} from './silk.js';
import {sides,side,knot,frog,jewel} from './trim.js';
const {sin,cos,abs,asin,PI}=Math;

// Transverse profiles are [height, half width, back, front]. Shoulder and
// waist are continuous under the separate piped silk panels.
const form=[
 [179,18,-12,32],[193,20,-18.9,35],[202,25,-22.8,37],[207,40,-24,38],
 [215,58,-27,42],[228,65,-29,48],[242,62,-30,58],[259,60,-29,78],
 [271,59,-28,84],[279,58,-27,84],[291,54,-26,80],[302,49,-25,72],
 [318,45,-26,68],[332,43,-28,68],[348,45,-31,69],[366,51,-34,71],
 [386,60,-39,69],[406,67,-41,64]
];
export function ribs(y,angle,raise=0){
 const [w,z,f]=at(form,y),a=angle*D,c=cos(a),s=sin(a);
 const x=(w+raise)*stretch(s,.946);
 const fold=bell((y-272)/21)*Math.max(0,c)*(5.2*bell((abs(x)-28)/16)-4*bell(x/9));
 const dip=1.5*bell(x/8)*bell((y-311)/22);
 return [x,y,(z+f)*.5+(.5*(f-z)+raise)*stretch(c,.923)+fold+(c>0?dip:0)];
}
const front=(x,y,h)=>ribs(y,asin(Math.max(-.998,Math.min(.998,stretch(x/(at(form,y)[0]+h),1/.946))))/D,h);
const neck=p=>{
 const n=.91*(1-ramp(p[1],190,212));
 return n>0?{Neck:n,Chest:1-n}:bodyWeight(p);
};
function bolero(b){
 // Bare waist and shoulder caps. The skin does not continue under the bust.
 for(const [top,bottom] of [[203,270],[301,371]]){
   b.patch(52,18,(u,v)=>ribs(mix(top,bottom,v),u*360),skin,neck,nude,{loop:true,zone:0,
     shade:(p,u)=>1-.31*bell((p[1]-317)/7)-.17*bell((p[1]-352)/9)-.054*bell((p[1]-341)/4)*bell(sin(tau*u)/.13)});
 }
 const sleeve=y=>at([[198,90],[207,80],[216,53],[230,46],[245,51],[257,63],[266,82],[270,90],[330,90]],y)[0];
 const bottom=a=>317+4.2*sin(a*D)**2;
 for(const back of [false,true]){
   const cut=(u,v,h=0)=>{
     const y0=mix(198,317,v);
     const a=(2*u-1)*sleeve(y0)+(back?180:0);
     const y=mix(198,bottom(a),v);
     const seam=.48*sin(a*.31+v*11)*bell((y-307)/12);
     return ribs(y,a,2.5+h+seam-2.64*(1-ramp(y,198,206)));
   };
   b.patch(48,36,(u,v)=>cut(u,v),ivory,neck,satin,{tile:back?1:0,zone:0,
     shade:(p,u,v)=>1-.238*bell((p[1]-297+5*cos(u*12))/5.7)-.104*bell((p[1]-311)/2.4)
       -.21*bell((p[1]-208)/9)-.16*bell((u-.03)/.073)-.16*bell((u-.97)/.073),
     ao:p=>.73*bell((p[0]+55)/30)*bell((p[1]-248)/39)+.18*bell((p[1]-303)/10)});
   for(const e of [0,1]){
     b.cord(line(27,t=>cut(e,t*.61,.42)),t=>1.64-.75*ramp(t,.71,1),bronze,neck,gilt);
     b.cord(line(27,t=>cut(e,t*.61,1.44)),t=>1.12-.54*ramp(t,.71,1),gold,neck,gilt);
   }
 }
 for(const [dy,size,h,col] of [[1,2,1.8,bronze],[0,1.42,3.51,gold],[-2,.65,3.1,flax]])
   b.cord(line(54,t=>ribs(bottom(t*360)+dy,t*360,h)),size,col,bodyWeight,gilt);
 // Raised split stand collar.
 const collar=(u,v,h=0)=>{
   const a=tau*u;
   const top=180.1+12.5*bell((u-.5)/.067);
   const y=mix(top,205+2.7*bell((u-.5)/.11),v);
   const flare=ramp(v,.64,1),d=y-180.1;
   return [-(21.5+.241*d+7.2*flare+h)*sin(a),y,9-(24.1+.274*d+4.9*flare+h)*cos(a)];
 };
 const stand=p=>{
   const chest=ramp(p[1],198,215);
   return {Chest:chest,Neck:1-chest};
 };
 for(const j of [0,1])b.patch(24,9,(u,v)=>collar(u*.5+j*.5,v),j?red:ivory,stand,satin);
 for(const v of [0,1]){
   b.cord(line(49,t=>collar(t,v,.33)),2.1,bronze,stand,gilt);
   b.cord(line(49,t=>collar(t,v,1.46)),1.34,gold,stand,gilt);
 }
 b.cord(line(13,v=>collar(.5,v,1.62)),1.3,gold,stand,gilt);
 const bias=[
   [202,-1,20],[209,-1,31],[220,-4,38],[230,-21,35],[243,-43,8],
   [252,-52,-7],[264,-56,-22],[274,-54,-31],[284,-51,-35],
   [295,-43,-32],[305,-36,-31],[310,-31,-29.8]
 ];
 const panel=(u,v,h=0)=>{
   const y=mix(202,310,v),[l,r]=at(bias,y);
   const x=mix(l,r,u),fade=1-ramp(y,204,222);
   const p=front(x,y,4.29+.95*sin(u*PI)+h);
   p[2]+=fade*(2.5+1.27*sin(PI*u));return p;
 };
 b.patch(18,42,(u,v)=>panel(u,v),red,neck,sash,{tile:2,shade:(p,u,v)=>.994-.22*bell(u/.13)-.11*bell((1-u)/.17)-.15*bell((v-.67)/.11)});
 for(const e of [0,1]){
   b.cord(line(42,v=>panel(e,v,.25)),2.67,bronze,neck,gilt);
   b.cord(line(42,v=>panel(e,v,1.88)),1.68,gold,neck,gilt);
   b.cord(line(42,v=>panel(e?.91:.09,v,1.15)),.52,flax,neck,gilt);
 }
 frog(b,(x,y,z)=>[x,205+y,48+z],neck,.89);
 frog(b,(x,y,z)=>front(-4+x,220+y,7.14+z),neck,.99,-.29);
 for(const y of [304,316])frog(b,(a,c,d)=>front(-30+a,y+c,6.23+d),bodyWeight,.93,-.09);
}

const proportions=[
 [-23,1.5,1.6],[-21,8,9],[-17,13,14],[-9,18.8,19],[3,20,20.4],[16,20.8,20.1],
 [39,19,18.2],[66,18.8,18.3],[82,18,18.3],[110,15.4,15.5],[127,15.1,15.2],
 [139,16.1,16.3],[159,16.9,17.3],[175,15.2,16.1],[200,13.6,14.7],[226,12.2,13.2],
 [249,11.8,12.2],[260,11.7,12.1]
];
function armPoint(s,a,d,h=0){
 const f=ramp(d,113,141),[w,r]=at(proportions,d);
 const dx=mix(.439,.538,f),dy=mix(.898,.841,f);
 const x=s*(mix(62+d*.439,118.2+(d-128)*.538,f)+sin(a)*(w+h)*dy);
 const y=mix(232.9+d*.898,348+(d-128)*.841,f)-sin(a)*(w+h)*dx;
 const z=mix(1.5+d*.018,3.8+(d-128)*.066,f)+cos(a)*(r+h);
 return [x,y,z];
}
function arm(s,d,p){
 const key=side(s),bone=name=>key+name;
 if(d<47){
   const joint=ramp(d+(.77*(abs(p[0])-62)),-19,36);
   return {Chest:1-joint,[bone('UpperArm')]:joint};
 }
 if(d<=128){
   const k=ramp(d,98,131);
   return {[bone('UpperArm')]:1-k,[bone('ElbowVolume')]:k};
 }
 if(d<148){
   const k=ramp(d,128,151);
   return {[bone('ElbowVolume')]:1-k,[bone('LowerArm')]:k};
 }
 const joints=['LowerArm','ForearmRollA','ForearmRollB','Radius','Hand'];
 const segment=at([[148,0],[166,1],[187,2],[224,3],[240,3.1],[256,4]],d)[0];
 const i=Math.min(3,Math.floor(segment)),k=segment-i;
 return {[bone(joints[i])]:1-k,[bone(joints[i+1])]:k};
}
function sleeve(b,s){
 const flip=s<0;
 b.patch(30,44,(u,v)=>armPoint(s,u*tau,mix(-25,221,v)),skin,
   (p,u,v)=>arm(s,mix(-25,221,v),p),nude,{loop:true,flip,zone:1,shade:(p,u,v)=>1-.23*bell((v-.94)/.068)-.065*bell((v-.64)/.036),
   ao:(p,u,v)=>.16*bell((v-.22)/.16)*bell((u-.75)/.19)+(s<0?.84*bell((p[1]-258)/45):0)});
 const collarTop=a=>198-9.2*sin(a-.34)+2.1*cos(2*a);
 const guard=(a,v,h=0)=>{
   const d=mix(collarTop(a),254,v),flared=1+5.7*(1-v)**3+2.4*bell((1-v)/.15);
   return armPoint(s,a,d,flared+h);
 };
 const bind=p=>arm(s,.538*(abs(p[0])-118.2)+.841*(p[1]-348)+128,p);
 b.patch(28,18,(u,v)=>guard(u*tau,v),ink,bind,lacquer,{loop:true,flip,zone:1,
    shade:(p,u,v)=>1+.26*bell((u-.12)/.052)-.18*bell((v-.77)/.1)});
 for(const end of [0,1]){
   b.patch(28,3,(u,v)=>guard(tau*u,end,(end?-4.7:-7.4)*v),night,bind,velvet,{loop:true,flip:end?!flip:flip,zone:1});
   b.cord(line(32,t=>guard(t*tau,end,.3)),2,bronze,bind,gilt,1);
   b.cord(line(32,t=>guard(t*tau,end,1.35)),1.31,gold,bind,gilt,1);
 }
 b.patch(19,12,(u,v)=>guard(-1.4+u*3.52,.27+.53*v+.15*sin(PI*u),.94),night,bind,velvet,{zone:1,flip});
 for(const e of [.27,.8]){
   b.cord(line(24,u=>guard(-1.4+u*3.52,e+.15*sin(PI*u),1.61)),1.16,gold,bind,gilt,1);
 }
 const origin=guard(.18,.55,3.47);
 const map=([x,y,z])=>[origin[0]+x,origin[1]+y,origin[2]+z-.018*(x-.45*s*y)**2];
 knot(b,map,bind,.79);
}

// Preserve the actor's articulated fingers, dorsal knuckles and palm wraps.
// The embroidered glove stops at the first phalanx and uses its own colours.
function hands(b){
 const rig=b.rig,raw=rig.modularSkin?.batches.find(entry=>entry.sections.some(([k])=>k==='gloves'));
 const g=raw?.source??rig.root.children.find(m=>m.geometry?.attributes.position.count===65258)?.geometry;
 if(!g)throw Error('Festival wrist requires Qinglan palm positions');
 const lo=raw?raw.sections[raw.sections.findIndex(([k])=>k==='gloves')-1][1]:59050;
 const {skinIndex:joint,skinWeight:weight,position}=g.attributes;
 const remap=new Int32Array(position.count-lo).fill(-1);
 for(let i=lo;i<position.count;i++){
   const local=(i-lo)%3104;
   // The metacarpal cap of the original glove is a separate hard shell.
   if(local>=2002&&local<2326)continue;
   remap[i-lo]=b.count;
   const p=[position.getX(i)/.00196,961.5-position.getY(i)/.00196,position.getZ(i)/.00196],bind={};
   for(let k=0;k<4;k++)if(weight.getComponent(i,k)>0)bind[rig.skeleton.bones[joint.getComponent(i,k)].name]=weight.getComponent(i,k);
   const key=rig.skeleton.bones[joint.getX(i)].name;
   const free=/Distal|Intermediate/.test(key)||(/Proximal/.test(key)&&p[1]>(key.includes('Thumb')?489:key.includes('Little')?492:499));
   b.vertex(p,bind,free?skin:night,free?nude:velvet,1,1);
 }
 const indices=g.index.array;
 for(let i=0;i<indices.length;i+=3)if(indices[i]>=lo&&remap[indices[i]-lo]>=0){
   b.faces.push(remap[indices[i]-lo],remap[indices[i+1]-lo],remap[indices[i+2]-lo]);
 }
 for(const s of sides){
   const bone=side(s)+'Hand';
   const tab=(u,v,h=0)=>{
     const x=(2*u-1)*15.3,y=-7.8-v*(23-12.1*Math.abs(2*u-1));
     return b.local(bone,[x,y,-10.16+.0089*x*x+.05*(y+16)**2*.18-h]);
   };
   b.patch(14,8,(u,v)=>tab(u,v),ink,bone,lacquer,{zone:1});
   b.cord(line(18,t=>tab(t,1,.71)),1.08,gold,bone,gilt,1);
   for(const k of [0,1])b.cord(line(8,t=>tab(k,t,.64)),.91,gold,bone,gilt,1);
   jewel(b,tab(.5,.89,1.21),1.73,flax,bone,gilt,7);
 }
}
export function jacket(b){
 bolero(b);
 for(const s of sides)sleeve(b,s);
 hands(b);
}
