import {Color} from 'three';
import {profile,fade,mix,ring,night,silver,pearl,blend,D,bez,sat} from './pattern.js';
const {sin,cos,PI}=Math;
const flare=profile([[366,51,-35,76],[380,61,-39,79],[399,73,-45,82],[430,90,-61,83],
 [458,102,-76,86],[480,111,-82,87],[498,116,-86,89],[518,121,-89,91]]);
function bell(a,y,offset=0){
 const [r,b,f]=flare(y);
 const centre=(b+f)*.5;
 return [(r+offset)*sin(a),y,centre+((f-b)*.5+offset)*cos(a)];
}
export function silks(b){
 const number=12;
 for(let i=0;i<number;i++){
   const petal=(u,v)=>{
     const t=(i+u-.86)/number,a=ring(t);
     const y=mix(371,495+17*sin(PI*u)**.66+6*cos(a*3),v);
     const gap=(6*sin(PI*u)-3)*fade(v);
     return bell(a,y,gap);
   };
   b.weave(9,16,petal,(u,v)=>[0,night[1],1,.62+.46*sin(PI*u)+.09*v],'Hips',false,'drape');
   b.tube(12,t=>petal(t,1),1.5,silver,'Hips','drape');
 }
 cascades(b);
 shoulders(b);
}

const deep=new Color(0x7081ae),lagoon=new Color(0x82eadd),foam=new Color(0xe6ffff);
function silk(u,v,tone=.7){
 const wave=(.5+.5*sin(PI*(9*u+.74*sin(4*v)+.16)))**1.5;
 const centre=fade(.5+.5*sin(u*13.2+v*1.65));
 const c=deep.clone().lerp(lagoon,.42+.54*centre).lerp(foam,.12+.67*wave);
 const edge=fade((Math.abs(u-.5)-.37)/.13);
 return [5,c,tone*(.69+.27*wave+.14*edge),.72+.28*fade(v/.36)+.11*wave];
}
function crystal(b,q,scale=1){
 const [x,y,z]=q;
 b.tube(4,t=>[x,y+t*8*scale,z],.82*scale,silver,'Hips','drape',5);
 b.bead([x,y+5*scale,z],2*scale,pearl,'Hips','drape',8);
 b.bead([x,y+13*scale,z],[4.2*scale,7.6*scale,4.2*scale],pearl,'Hips','drape',10,v=>.28+1.08*v);
}
function pearls(b,path,total,r=1.78){
 b.tube(total,path,.64,silver,'Hips','drape',5);
 for(let j=0;j<=total;j++)b.bead(path(j/total),r*(.93+(j%5===0?.25:0)),pearl,'Hips','drape',7);
}
// Each couture panel is fitted from a few horizontal rulings measured
// in the three views. Curvature along a ruling forms the return of a fold.
function petal(b,rows,tone=.71,ends=[0,1],drop=null){
 const spine=profile(rows);
 const start=b.sources.gauze.p.length/3,from=b.sources.drape.p.length/3;
 const project=(u,v)=>{
   const [x,y,z,X,Y,Z,cx,cy,cz]=spine(v);
   const r=sin(PI*u),pleat=sin(PI*u*4+.13*v)*r;
   return [mix(x,X,u)+cx*r+3*pleat,mix(y,Y,u)+cy*r,mix(z,Z,u)+cz*r+4*pleat];
 };
 b.weave(16,24,project,(u,v)=>silk(u,v,tone),'Hips',false,'gauze');
 for(const s of ends)b.tube(27,t=>project(s,t),.92,silver,'Hips','drape',5);
 b.tube(22,t=>project(t,1),1.03,silver,'Hips','drape',5);
 if(drop!=null)crystal(b,project(drop,1));
 b.links.push({start,from,to:b.sources.drape.p.length/3,cols:17,rows:25});
}
function cascades(b){
 // Left hip. The lower tip comes to a point half way down the calf.
 petal(b,[
  [0,52,379,4,14,380,-42,9,0,-4],
  [.16,87,433,15,21,432,-70,12,0,-27],
  [.32,114,481,-8,18,477,-90,20,4,-25],
  [.52,132,551,-49,18,535,-113,21,-5,-36],
  [.69,164,606,-84,31,583,-122,15,-8,-34],
  [.82,153,657,-109,65,626,-123,12,5,-24],
  [.94,153,700,-103,106,679,-116,14,2,-20],
  [1,124,723,-110,122,723,-113,1,0,-2]
 ],.69,[0,1],.5);
 // Inner reflected panel visible through the split and from behind.
 petal(b,[
   [0,29,386,-39,6,381,-41,4,0,-7],
   [.19,97,451,-46,-5,452,-73,11,3,-27],
   [.37,108,500,-58,-16,497,-98,15,1,-25],
   [.65,115,571,-93,-15,555,-118,7,15,-12],
   [.84,113,633,-127,44,607,-122,8,12,-12],
   [1,105,674,-106,51,632,-91,-6,3,-5]
 ],.68,[0,1],0);
 // Broad reverse across the side. The near end stops at the hip while
 // the far end sweeps back, with independent pearl drops on both points.
 petal(b,[
   [0,46,378,54,39,386,-29,7,0,-4],
   [.21,82,408,44,57,429,-63,19,-4,-20],
   [.4,111,440,63,82,467,-91,21,-3,-6],
   [.6,116,475,38,131,510,-96,15,2,-4],
   [.78,98,505,40,160,549,-78,21,-3,-12],
   [.93,89,525,49,172,579,-64,25,-7,-14],
   [1,84,529,58,157,594,-66,26,-12,-10]
 ],.76,[0,1],1);
 crystal(b,[84,529,58]);
 b.links.at(-1).to=b.sources.drape.p.length/3;
 // Two narrow silk tails spring from the back clasp, twisting into a
 // different plane as they descend.
 petal(b,[
   [0,1,388,-61,15,392,-60,0,0,-2],
   [.2,2,448,-89,42,454,-92,-2,2,-10],
   [.42,35,500,-107,76,516,-105,8,6,-14],
   [.59,79,535,-97,94,549,-132,2,1,-7],
   [.77,68,570,-131,99,581,-135,2,2,-7],
   [.91,45,621,-122,71,609,-117,-4,-3,-7],
   [1,69,653,-110,70,651,-106,1,0,-1]
 ],.84);
 petal(b,[
   [0,-4,389,-62,-13,390,-57,0,0,-4],
   [.22,-27,441,-97,-11,442,-98,-3,0,-7],
   [.42,-16,493,-120,11,490,-116,2,2,-5],
   [.61,-7,532,-127,-14,530,-98,0,0,-4],
   [.75,-19,556,-103,-42,564,-118,0,-4,-8],
   [.91,-27,596,-127,-52,584,-106,-2,-4,-5],
   [1,-32,615,-118,-30,614,-117,1,0,-3]
 ],.82,[0,1],.5);
}
function shoulders(b){
 // Front peplum petals. Edge stations differ across the two sides.
 for(const s of [-1,1]){
   const long=s<0;
   const hem=profile(long?
     [[0,408],[.1,449],[.19,468],[.32,475],[.48,504],[.58,472],[.72,459],[.9,477],[1,463]]:
     [[0,394],[.15,436],[.31,458],[.5,477],[.65,458],[.8,477],[1,426]]);
   const surface=(u,v,extra=0)=>{
     const a=(mix(long?-15:21,176,u)-9*sin(PI*v)*cos(PI*u))*D;
     const y=mix(365+6*cos(a)+14*fade((cos(a)-.7)/.3),hem(u)[0],v);
     const folds=(3.4*sin(6*PI*u+v)+4.8*cos(11*PI*u-v*.68))*fade(v*2);
     const [x,h,z]=bell(a,y,4+extra+v*(long?18:13)+folds);
     return [x*s,h,z];
   };
   const start=b.sources.gauze.p.length/3,from=b.sources.drape.p.length/3;
   b.weave(52,15,surface,(u,v)=>silk(u,v,.77),'Hips',s<0,'gauze');
   b.tube(62,t=>surface(t,1),1.2,silver,'Hips','drape');
   if(long)crystal(b,surface(.48,1));
   const slip=(u,v)=>{
     const a=mix(.08,.51,u),t=mix(.03,.34+.56*sin(u*PI),v);
     return surface(a,t,1.8+3.7*sin(u*PI));
   };
   b.weave(24,12,slip,(u,v)=>silk(u,v,.55),'Hips',s<0,'gauze');
   b.tube(26,t=>slip(t,1),.93,silver,'Hips','drape');
   // Pearl chains follow actual garment curvature. Larger terminal
   // settings anchor at the shell clasp and opposite front corner.
   const chain=t=>{
     const a=(mix(29,172,t))*D;
     const y=mix(382,394,t)+46*sin(PI*t)+8*sin(2*PI*t);
     const [x,h,z]=bell(a,y,11+5*sin(PI*t));
     return [s*x,h,z];
   };
   pearls(b,chain,47,1.92);
   b.bead(chain(1),4.2,pearl,'Hips','drape');
   if(s>0)pearls(b,t=>bez([13,395,-68],[30,445,-109],[80,459,-93],[107,435,-32],t),31,1.72);
   b.links.push({start,from,to:b.sources.drape.p.length/3,end:b.sources.gauze.p.length/3,cols:53,rows:16});
 }
}
