import {line,leather,metal,canvas,cloth,D,at,bodyWeight,ramp,sat,mix,blend,tau,offset} from './pattern.js';
import {waist} from './cargo.js';
const {cos,sin,PI,sqrt,abs}=Math;

export function belt(b){
 const wrap=(u,v,depth=0)=>{
   const angle=360*u;
   return waist(398+(v-.5)*15+4*cos(tau*u),angle,4.75+depth);
 };
 const tilt=(a,v,depth=0)=>{
   const t=a*D;
   return waist(418-22*sin(t)+6*cos(t)+(v-.5)*25,a,9.2+depth);
 };
 const weights=p=>p[1]<416?bodyWeight(p):{Hips:1};
 for(const [,w,r,key] of [[0,22,1,'black'],[0,18,2,'heel']]){
   b.patch(90,5,(u,v)=>wrap(u,.5+(v-.5)*w/15,r+sin(v*PI)),key,weights,leather,{loop:true});
 }
 for(const j of [-164,-95,-22,54,110,154]){
   b.patch(7,5,(u,v)=>wrap((j+10*(u-.5))/360,v*1.51-.27,3.98),'tar',weights,leather);
   b.pad(([x,y,z])=>wrap((j+x)/360,.5+y/15,z+4),[0,0,0],[1.82,1.95,1.11],'silver',weights,metal,.98,0,10);
 }
 b.patch(112,6,(u,v)=>tilt(360*u,v,2*sin(PI*v)),'tar',weights,leather,{loop:true,
   shade:(p,u)=>.89+.07*cos(5*tau*u)});
 for(const e of [0,1]){
   b.cord(line(98,u=>tilt(u*360,e,0)),1.5,'black',weights);
   b.cord(line(98,u=>tilt(u*360,e?.91:.09,1.12)),.5,'steel',weights);
 }
 for(const a of [-160,-120,-100,-81,54,115,161]){
   b.patch(6,5,(u,v)=>tilt(a+13*(u-.5),v*1.18-.09,3.68),'boot',weights,leather);
   b.cord(line(6,v=>tilt(a+6.5,v*1.18-.09,4)),.85,'ink',weights);
 }
 // Ring buckle, inset tongue and the three punched belt eyelets.
 const buckle=([x,y,z])=>tilt(22+x,.5+y/25,4.84+z);
 for(const [x,y,w,h] of [[0,-13,12,1.7],[0,13,12,1.7],[-11,0,1.42,13],[11,0,1.42,13],[8,0,6,1.61]]){
   b.pad(buckle,[x,y,0],[w,h,2.4],'silver',weights,metal,.25,0,12);
 }
 for(const a of [-11,0,41]){
   const stud=([x,y,z])=>tilt(a+x,.5+y/25,z+2.8);
   b.pad(stud,[0,0,0],[2.18,2.86,1.86],'silver',weights,metal,.9,0,10);
   b.pad(stud,[0,0,1.41],[1.5,1.92,1.7],'ink',weights,leather,.9,0,10);
 }
}
export function pouch(b){
 const pivot=[-72,415,56];
 const frame=([x,y,z])=>[pivot[0]+x*.874-.55*z-y*.19,pivot[1]+y*.976+x*.205,pivot[2]+x*.516+z*.853];
 const pad=(c,r,key,mat=canvas,p=.21,n=24)=>b.pad(frame,c,r,key,'Hips',mat,p,2,n);
 pad([0,44,-7],[43,47,16],'tar',leather);
 pad([0,42,1],[42,45,15],'zip');
 pad([0,42,2.5],[40.5,43,15],'bags');
 pad([0,43,17],[9,43,1.56],'apricot',leather,.17);
 pad([0,16,15],[43,21,7],'bronze',leather);
 pad([0,15,16.6],[41.7,19.8,6.64],'bags');
 pad([0,15,23.3],[9.6,20,1.27],'apricot',leather);
 for(const side of [-1,1]){
   pad([side*32,24,23.5],[2.94,2.94,1.85],'steel',metal,1,12);
   pad([side*32,23.8,24.55],[1.8,1.8,1.12],'silver',metal,1,10);
   b.cord(line(10,u=>frame([side*36,32+u*49,17.14])),.62,'zip','Hips',leather);
   b.cord(line(10,u=>frame([side*41.4,8+u*71,9.03])),.93,'zip','Hips',leather);
 }
 pad([0,37,22],[13,8.2,4],'ink',leather,.25);
 pad([0,37,25],[10,5.7,1.9],'steel',metal);
 pad([0,37,26.3],[7.2,4.1,1.3],'ochre',leather);
 pad([0,40,27.1],[2.1,2.9,1.1],'gold',metal);
 pad([43.3,39,3.6],[2.1,26,8.7],'heel',leather);
 return pivot;
}
// A curved canvas pennant with actual raised embroidery. Every stitch
// and both hems share its deformation field; no sprites or billboards.
export function apron(b){
 const rows=[
   [0,9,139,412,420,411,80,60,13],
   [.19,13,141,452,454,437,99,67,10],
   [.49,17,144,506,511,473,112,70,10],
   [.79,21,143,559,565,503,124,72,8],
   [1,25,141,596,593,526,131,75,3]
 ];
 function on(u,v,d=0){
   const [lo,hi,front,back,side,w,h,c]=at(rows,v),a=mix(lo,hi,u)*D;
   const y=mix(mix(front,back,u),side,1-abs(2*u-1)**1.28);
   const lift=1.83*sin(u*PI*3.4+.67*v)*v+d;
   return [(w+lift)*sin(a),y,c+(h+lift)*cos(a)];
 }
 const hips='Hips';
 b.patch(39,28,(u,v)=>on(u,v),(p,u,v)=>Math.min(u,v,1-u,1-v)<.015?'deep':'ocean',hips,canvas,{zone:2,
   shade:(p,u,v)=>.91+.13*sin(u*11+v)-.23*(1-ramp(v,.03,.3))});
 for(const j of [0,1]){
   b.cord(line(32,v=>on(j?.97:.03,v,1.66)),.82,'thread',hips,cloth,2);
   b.cord(line(32,v=>on(v,j?.965:.05,1.66)),.83,'thread',hips,cloth,2);
 }
 // Offset the stroke edges in the parametric plane. Tapering a pair of
 // opposed foam curls avoids stretching a UV emblem at the outer seam.
 b.foam=b.count;
 const stroke=(rows,side=0)=>{
   b.patch(3,42,(u,v)=>{
     const [x,y,w]=at(rows,v);
     const [x0,y0]=at(rows,v-.005),[x1,y1]=at(rows,v+.005);
     const dx=x1-x0,dy=y1-y0,l=Math.hypot(dx,dy)||1;
     const r=(u-.5)*w;
     return on(.01+.91*(x-r*dy/l),y+r*dx/l,2.82+side);
   },'foam',hips,cloth,{flip:true,zone:2});
 };
 stroke([[0,.036,.884,.019],[.13,.135,.88,.031],[.33,.285,.815,.071],[.52,.29,.708,.089],
   [.68,.205,.675,.072],[.8,.162,.724,.037],[.9,.194,.73,.024],[1,.189,.705,0]]);
 stroke([[0,.19,.84,.005],[.15,.31,.763,.04],[.39,.33,.64,.083],[.58,.255,.574,.051],
   [.79,.206,.59,.021],[1,.202,.627,0]],.12);
 stroke([[0,.28,.66,0],[.37,.391,.58,.046],[.62,.477,.632,.039],[1,.486,.711,0]],.09);
 stroke([[0,.337,.719,0],[.27,.405,.688,.039],[.53,.459,.723,.026],[1,.47,.781,0]]);
 b.toggles=b.count;
 const tab=([x,y,z])=>on(.083+x/225,.898+y/163,3+z);
 for(const [r,d,c] of [[6.5,0,'gold'],[4.33,1.4,'deep']])b.pad(tab,[0,0,d],[r,r,1.42],c,hips,metal,.94,2,16);
 // An actual brass D-ring and cloth pull, wrapped around the belt edge.
 const hook=([x,y,z])=>on(.29+x/230,.079+y/191,4+z);
 b.cord(line(27,u=>hook([9*sin(u*tau),12*cos(u*tau),0])),1.68,'silver',hips,metal,2);
 b.pad(hook,[0,22,2],[4,15,1.7],'gold',hips,leather,.34);
 b.pad(hook,[0,12,3],[2.71,3.16,2.21],'steel',hips,metal,.72);
 return [42,424,16];
}
