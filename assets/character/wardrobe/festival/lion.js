import {line,tau,bell,stretch} from '../tide/pattern.js';
import {ink,garnet,red,ruby,scarlet,ivory,flax,gold,bronze,gilt,satin,sash,velvet,eye,lacquer,fur} from './silk.js';
import {jewel,sides,fringe,rail,arc,fleece} from './trim.js';
const {cos,sin,PI}=Math;
const bone='Chest';
// All features, down to the pupil reflections, are relief on a single rigid
// lacquer shell. Local yaw turns it out from the right shoulder.
const yaw=-.133,c=cos(yaw),s=sin(yaw);
const head=([x,y,z])=>[-89+x*c+z*s,221+y-.148*x,10+z*c-x*s];
const cord=(b,path,r,tint,mat=gilt,n=6)=>b.cord(path.map(head),r,tint,bone,mat,3,n);
function bead(b,p,r,tint=gold,mat=gilt,n=10,e=1){
 jewel(b,p,r,tint,bone,mat,n,head,e);
}
function hoop(b,x,y,z,w,h,r,tint=gold,mat=gilt,k=20){
 cord(b,arc([x,y,z],[w,h],k),r,tint,mat);
}
function crown(b){
 bead(b,[0,-29,2],[33,15,33],ruby,sash,16);
 bead(b,[0,-37,8],[21,13,20],scarlet,lacquer,16);
 bead(b,[0,-44,9],[16,11,17],red,lacquer,15);
 for(const [y,r,h] of [[-33,29.3,2.16],[-41,19.4,1.6],[-47,15.1,1.48]]){
   cord(b,line(24,t=>[r*sin(t*tau),y,8+r*cos(t*tau)]),h,gold);
 }
 b.patch(12,11,(u,v)=>{
   const r=7.85*(.12+.88*v**.81);
   return head([r*sin(tau*u),-59+13*v,18+6*(1-v)+r*cos(tau*u)]);
 },gold,bone,gilt,{loop:true,zone:3});
 bead(b,[0,-22.5,40],[11.8,11.5,4.5],gold,gilt,12);
 bead(b,[0,-22.5,44],[8.9,8.9,2.3],ruby,sash,12);
 for(let i=0;i<5;i++){
   const t=i*tau/5,p=sin(t),q=cos(t);
   cord(b,line(10,u=>{
     const v=1+6.42*sin(PI*u),w=2.23*sin(tau*u);
     return [p*v-q*w,-22.5-q*v-p*w,46.8];
   }),1.04,gold,gilt,5);
 }
 bead(b,[0,-22.5,47.8],2.8,flax);
}
function lionEye(b,j){
 const x=j*22.7,y=2.4,z=36;
 bead(b,[x,y,z],[22.6,23.7,10.9],garnet,sash,17);
 hoop(b,x,y,41,21.7,21.8,1.43,gold,gilt,21);
 bead(b,[x,y,z+4.33],[19.9,20.2,9.68],red,lacquer,20);
 bead(b,[x,y,z+7.7],[16.4,16.8,8.95],ivory,eye,19);
 hoop(b,x,y,z+14,15.33,15.51,2.02,0x562820,eye);
 const px=x-j*1.56,py=y-2.26;
 bead(b,[px,py,51.1],[13.06,13.37,4.97],0x4d261f,eye,18);
 hoop(b,px,py,53,11.34,11.58,1.42,gold,gilt,20);
 bead(b,[px,py,54.6],[9.6,10.55,4.05],0x21171a,eye,15);
 bead(b,[px-2.68,py-4.22,58.48],[3.91,4.14,.93],0xfffee9,eye,9);
 bead(b,[px+4.76,py+2.78,58.21],[1.4,1.42,.73],0xffdda1,eye,7);
 // Swept, curled brows, a separate inner eyelid and a warm fur return.
 const ridge=rail([[0,2*j,-1,54],[1,9*j,-10.62,56],[2,23*j,-18.7,52.6],
    [3,35*j,-19.47,45],[4,44*j,-14,33],[5,49*j,-8,23],[6,47*j,0,20]],50);
 fleece(b,ridge.map(head),t=>2.56+6.99*(sin(PI*t)**.53)+2.3*(1-t),bone,12);
 cord(b,rail([[0,8*j,9.4,55],[1,14*j,16.6,52],[2,28*j,20.1,46],
    [3,38*j,15.4,44],[4,42*j,7,36]],19),1.83,gold);
}
function ear(b,j){
 bead(b,[j*41,-7,-12],[14.7,18.4,19.4],red,lacquer,14);
 const rim=line(37,t=>head([j*(45.3+3.21*cos(t*tau)),-13+18.1*sin(t*tau),-11+16.6*cos(t*tau)]));
 fleece(b,rim,5.14,bone,10);
 bead(b,[j*49,-13,-11],[6.7,12.6,12.5],ruby,lacquer,12);
 cord(b,line(23,t=>{
   const a=t*tau*1.33,r=1+8.12*t;
   return [j*55,-13+r*sin(a),-11+r*cos(a)];
 }),1.35,gold);
 bead(b,[j*47,16,17],[9.89,11.72,12.3],gold,gilt,13);
 bead(b,[j*52,16,18],[5.8,8.91,8.9],bronze,gilt,11);
 bead(b,[j*54.6,16,18],[4.92,6.32,6.31],flax,gilt,10);
 bead(b,[j*59.21,15,18],[1.06,2.5,2.48],ink,eye,8);
 if(j===-1){
   const p=head([-51,25,17]);
   b.hang(p,.73,.86,()=>{
     hoop(b,-51,30,17,4.43,5.65,1.31,gold,gilt,11);
     bead(b,[-51,37,17],3.5,ruby,sash,8);
     bead(b,[-51,42,17],4.2,gold,gilt,8);
     fringe(b,head([-51,46,17]),bone,45,10.2,red,-2);
   });
 }
}
function jaws(b){
 bead(b,[0,30,19],[39.6,16.4,25.3],garnet,velvet,18,.84);
 bead(b,[0,29.2,34],[33.24,13.82,14.95],0x5b1f25,velvet,17);
 bead(b,[0,34,43],[22.4,7.64,7.04],red,sash,14);
 const lip=t=>[38*sin(PI*(t-.5)),21.7+22.2*sin(PI*t),25+21*sin(PI*t)];
 cord(b,line(33,lip),4.82,red,lacquer,8);
 cord(b,line(33,t=>{const [x,y,z]=lip(t);return [x,y+2.23,z+3.13]}),2.18,gold);
 for(const j of sides){
   bead(b,[j*6,5.78,54],[6.2,6.4,5.3],scarlet,lacquer,11);
   bead(b,[j*16,24.4,46.7],[4,6.82,3.12],ivory,satin,8);
   bead(b,[j*7,24.2,46.8],[4.82,5.51,3.24],ivory,satin,8);
   const whisker=rail([[0,-2*j,15.4,53.8],[1,11.5*j,16.7,54.9],[2,28*j,24.11,50],
      [3,38.94*j,26.85,37.42],[4,44*j,23.4,29],[5,44*j,18.92,27]],47);
   fleece(b,whisker.map(head),t=>2.91+4.46*satRoot(1-t)+1.42*sin(PI*t),bone,11);
 }
 bead(b,[0,9,56],4.43,gold,gilt,10);
 b.hang(head([0,42,38]),.23,.26,()=>{
   for(let i=-5;i<=5;i++){
     const x=i*4.02,h=1-(i/5.5)**2;
     const a=[x-4,34+11*h,33+9*h],z=[x*1.05-7,67+10.47*h,33+8.83*h];
     cord(b,[a,z],2.09,bronze,gilt,5);
     cord(b,[a,[z[0],z[1]-.71,z[2]+1.39]],1.51,gold,gilt,6);
   }
 });
}
const satRoot=x=>Math.sqrt(Math.max(0,x));
export function lion(b){
 const shell=(u,v,h=0)=>{
   const a=tau*u,t=(v-.5)*PI,r=stretch(cos(t),.83);
   return head([(48+h)*sin(a)*r,(39+h)*stretch(sin(t),.8),(45+h)*cos(a)*r]);
 };
 b.patch(36,25,(u,v)=>shell(u,v),red,bone,lacquer,{loop:true,zone:3,
   shade:(p,u,v)=>.99-.23*bell((v-.71)/.13)-.13*bell((v-.27)/.06)});
 b.patch(29,17,(u,v)=>shell(.273+.454*u,.28+.47*v,1.14),ruby,bone,sash,{tile:12,zone:3});
 for(const v of [.28,.77,.81])cord(b,line(34,t=>{
   const a=t*tau,g=(v-.5)*PI,r=stretch(cos(g),.83);
   return [49.4*sin(a)*r,40.16*stretch(sin(g),.8),46.56*cos(a)*r];
 }),1.6,gold);
 for(const j of sides){ear(b,j);lionEye(b,j)}
 crown(b);jaws(b);
}
