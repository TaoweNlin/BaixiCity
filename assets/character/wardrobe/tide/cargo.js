import {K,D,tau,sat,at,bodyWeight,stretch,blend,ramp,bell,rest,mix,line,metal,canvas,leather,rubber,cloth} from './pattern.js';
const {sin,cos,PI,max,min,abs}=Math;
// Hips split into full leg rings at the inseam. The medial transition is
// welded in space, including weights, until the bottom of the gusset.
const seat=[
 [392,61,-38,74],[406,66,-40,73],[419,71,-43,69],[435,78,-48,66],
 [458,86,-52,64],[474,91,-51,62],[498,95,-46,60]
];
const stations=[
 [394,36,35,48,15],[430,39,40,51,13],[456,42.5,43,55,11],[476,46,46,55,10],
 [490,47,46.9,54.7,10],[511,48,45.9,53.5,11],[538,48,45.8,52,12],
 [568,49,46,49,12],[604,50,44.8,47,9],[624,52,47.5,46,7],
 [641,50,43,45,4],[656,49,39,43,1],[674,49,37.7,41,-1],
 [701,51,38.1,42,-8],[724,53,44,45,-12],[741,54,46,47,-14],[762,55,43,45.8,-15],
 [783,55.4,46,46.9,-15],[795,55.4,47,46,-15],[809,56,42,43,-15],
 [822,56,34,35,-15],[831,56,25,26,-15],[844,56,23,25,-15],[850,56,15,17,-15]
];
export function waist(y,a,r=0){
 const [w,back,front]=at(seat,y);
 return [(w+r)*stretch(sin(a*D),.88),y,(front+back)/2+((front-back)/2+r)*stretch(cos(a*D),.89)];
}
function folds(t,a,s){
 const side=sin(a),fore=cos(a),k=t+14*side-8*fore;
 const z=t-12*side-6*fore;
 let d=.93*sin(4*a+.032*t)+1.33*cos(5*a+.021*t+s)+.86*sin(7*a+.017*t+s*.7);
 const elbow=t+23*side+12*fore;
 d+=4.5*bell((elbow-620)/19)-5.3*bell((elbow-632)/7);
 d+=2.22*bell((z-677)/18)-2.61*bell((k-685)/7);
 d+=4.24*bell((k-734)/14)-4.96*bell((k-749)/7);
 d+=5.08*bell((z-780)/16)-5.9*bell((z-794)/7.8);
 d+=2.99*cos(a*9+t*.052)*bell((t-814)/16);
 d+=1.4*cos(a*10-.028*t)*bell((t-561)/75);
 d+=(-3.4*bell((t+22*side-492)/6)+2.42*bell((t+24*side-504)/8))*max(0,fore);
 return d*ramp(t,456,494)*(1-ramp(t,816,832));
}
// Ease from the waist into the wider canvas cut. Keep the inner
// contours independent so the trousers gather rather than intersect.
const ease=[
 [439,0,0,0,0],[481,.7,0,5,0],[508,3,-2,9,1],[541,9,-2,17,9],
 [567,16,-3,19,12],[588,21,-1,19,11],[613,27,0,25,10],[637,31,1,30,7],
 [661,29,-1,28,8],[688,24,0,24,9],[713,28,-1,25,5],[738,34.3,0,23,4],
 [754,29,0,24,5],[770,23,0,28,3],[788,19,-2,29,2],[809,19,0,28,1],
 [822,18,3,27,0],[831,17,3,24,-1],[842,9,8,20,-6],[850,7,8,10,-4]
];
export function legSurface(s,t,angle,r=0){
 const [x,w,h,c]=at(stations,t),a=angle*D,f=folds(t,a,s);
 const shape=.91;
 const inwards=1-ramp(t,595,676);
 const side=stretch(sin(a),shape);
 const rx=(w+f)*(1-.12*max(0,-side)**2*ramp(t,553,629)*(1-ramp(t,730,805)));
 const front=stretch(cos(a),shape);
 const depth=h+f-5*bell((t-652)/23)*max(-front,0);
 const [out,inside,rear,forward]=at(ease,t);
 const horizontal=.5*(out+inside)+.5*(out-inside)*side;
 const z=.5*(forward-rear)+.5*(forward+rear)*front;
 const point=[s*(x+(rx+r)*side+horizontal),t,c+(depth+r)*front+z];
 if(t>=492)return point;
 const join=ramp(t,436+6*cos(a),492);
 const start=waist(t,s*(angle+90)*.5,r);
 const k=blend(start,point,join);
 // No opening on the inner seam before the fork.
 const seam=1-ramp(abs(cos(a)),0,.46);
 k[0]*=1-seam*(1-ramp(t,490,506))*(side<0?1:0);
 return k;
}
export function cargo(b){
 const patterns=[];
 for(const s of [-1,1]){
   const side=s<0?'Right':'Left',thigh=side+'UpperLeg',shin=side+'LowerLeg',volume=side+'KneeVolume';
   const inv=b.rig.skeleton.boneInverses[b.joints[shin]];
   const skin=p=>{
     const [x,y]=p;
     if(y<419)return bodyWeight(p);
     if(y<570){
       const t=ramp(y,437,535)*ramp(abs(x),0,21)+ramp(y,492,547)*(1-ramp(abs(x),0,21));
       return {Hips:1-t,[thigh]:t};
     }
     const v=rest(p).applyMatrix4(inv);
     const q=sat(abs(v.y)/(.109+.036*ramp(-v.z,-.008,.057)));
     const weight=1-(1-q)**2.1;
     return {[volume]:1-weight,[v.y>0?thigh:shin]:weight};
   };
   const point=(t,a,r=0)=>legSurface(s,t,a,r);
   const options={flip:s<0,zone:2};
   patterns.push({start:b.count,cols:45,rows:101});
   b.patch(44,100,(u,v)=>point(mix(394,850,v),360*u-90),'sand',skin,canvas,{...options,
     ao:(p,u,v)=>.72*bell((p[1]-416)/17)+.11*bell((p[1]-830)/6),
     shade:([x,y,z],u)=>{
       const a=u*tau-PI*.5;
       return max(.52,.98+.093*cos(a)+.064*sin(a)+.0282*folds(y,a,s)-.19*bell(x/23)*bell((y-490)/92));
     }});
   for(const a of [73,116,205,-32]){
     const path=line(65,u=>point(mix(479,822,u),a+4*sin(u*6)*s,1.05));
     b.cord(path,.85,'sandLo',skin,cloth,2);
     if(a!==205)b.cord(line(65,u=>point(mix(479,822,u),a+3+4*sin(u*6)*s,1.03)),.49,'sandHi',skin,cloth,2,5);
   }
   for(const [y1,y2,r,key] of [[824,848,2,'sandLo'],[828,846,3.8,'sandHi'],[845,882,0,'tar']]){
     b.patch(40,5,(u,v)=>b.local(shin,[s*(key==='tar'?5:9)+(r+21+(key==='sandHi'?sin(18*u*tau):0))*sin(tau*u),656-mix(y1,y2,v),-5+(r+23)*cos(tau*u)]),
       key,shin,cloth,{loop:true,zone:2,shade:(p,u)=>.88+.12*sin(18*u*tau)});
   }
   // Raised knee guard with tapered outline, stitched binding and studs.
   const guard=(u,v,add)=>{
     const t=633+106*v-12*abs(2*u-1)*v+4*abs(2*u-1)*(1-v);
     const a=(u*2-1)*(37+4*sin(PI*v)-18*v**5-6*(1-v)**6)-7+5*v;
     return point(t,a,4.15+add+1.73*sin(PI*v)*sin(PI*u));
   };
   b.patch(20,25,(u,v)=>guard(u,v,0),'sandHi',skin,canvas,options);
   b.patch(20,25,(u,v)=>guard(.031+.938*u,.02+.96*v,1.62),'tar',skin,rubber,options);
   b.patch(20,25,(u,v)=>guard(.069+.862*u,.046+.91*v,2.6),'steel',skin,rubber,{...options,shade:(p,u,v)=>.68+.17*sin(v*PI)});
   for(const u of [.15,.85])b.pad(([a,y,d])=>guard(u+a*.008,.174+y*.01,d+3.34),[0,0,0],[3,2.1,1.6],'silver',skin,metal,.95,2,10);
   for(const [v,key] of [[0,'sandHi'],[1,'sandLo']]){
     b.cord(line(14,u=>guard(u,v,.76)),1.25,key,skin,cloth,2);
   }
   if(s<0){
     // Canted double-layer right cargo pocket and its utility tab.
     const frame=([x,y,z])=>point(578+y+.128*x,63-x,5+z);
     for(const [centre,size,key] of [
       [[0,0,1],[34,43,6],'sandLo'],[[0,0,5],[32,41,6],'sand'],[[0,-25,9],[35,16,5],'sandHi'],
       [[2,6,10],[7,39,2],'tar'],[[2,39,12],[6,6,2],'gold'],[[2,48,12],[4,7,1],'ochre']])
       b.pad(frame,centre,size,key,thigh,key==='tar'?leather:canvas,.17,2,24);
     for(const x of [-24,24])b.pad(frame,[x,-22,15],[3.2,2.5,1.6],'steel',thigh,metal,.95,2,12);
   }
 }
 return patterns;
}
