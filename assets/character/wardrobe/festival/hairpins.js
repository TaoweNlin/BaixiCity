import {line,tau,bell} from '../tide/pattern.js';
import {gold,flax,bronze,red,ruby,ivory,gilt,sash,fur,eye} from './silk.js';
import {sides,jewel,knot,rail,fringe} from './trim.js';
const {sin,cos,PI}=Math;
const head='Head';

// The pin curves with the fringe. Its two combs follow the same weighted
// strand as the locks beneath, so the gold scroll stays seated when jogging.
function comb(b){
 const bind={Head:.68,FringeR_Fall1:.32};
 const path=rail([[0,-60,112,42],[1,-52,107,59],[2,-45,99,63.8],[3,-46,93,65.8],
   [4,-42,89,67.2],[5,-37,92,69.8],[6,-38,98,70],[7,-43,97,67.8],[8,-41,94,67.9]],31);
 b.cord(path,t=>2.07+1.34*sin(PI*t),bronze,bind,gilt,3,8);
 b.cord(path.map(([x,y,z])=>[x,y-1,z+1.4]),t=>1.4+1.26*sin(PI*t),gold,bind,gilt,3,8);
 const branch=rail([[0,-39,98,67.4],[1,-33,99,73.9],[2,-31,94,74.6],[3,-27,91,78],
   [4,-24,95,79.3],[5,-26,98,78.4],[6,-28,96,77.1]],25);
 b.cord(branch,1.85,gold,bind,gilt,3);
 b.cord(rail([[0,-54,101,59],[1,-51,96,61],[2,-45,95,62.7]],9),1.64,gold,bind,gilt,3);
 jewel(b,[-54.1,100.6,60],3.35,gold,bind,gilt,10);
 jewel(b,[-54.1,100,62.53],1.72,flax,bind,eye,8);
}
function drops(b,s){
 const p=[s*44.1,151,43.86];
 b.cord(rail([[0,53.5*s,141.4,10.8],[1,49.2*s,148,29],[2,...p]],11),
   .9,gold,head,gilt,3,5);
 jewel(b,[s*53.5,142,11.1],2.67,gold,head,gilt,9);
 b.hang(p,.92,.91,()=>{
   for(let k=0;k<4;k++)b.cord(line(10,t=>{
     const a=k*PI/2,r=.9+4.23*sin(t*PI),w=1.72*sin(t*tau);
     return [p[0]+r*sin(a)+w*cos(a),p[1]+3+r*cos(a)-w*sin(a),p[2]+sin(t*PI)];
   }),.84,gold,head,gilt,3,5);
   jewel(b,[p[0],161.1,p[2]],3.88,gold,head,gilt,9);
   fringe(b,[p[0],165.2,p[2]],head,s<0?20:29,5.39,red,s*.71,1.5);
 });
}
function tie(b){
 const root=[4.1,46.8,-39.4];
 for(const s of sides){
   const ribbon=(u,v,h=0)=>{
     const a=u*PI,x=sin(a),w=v*2-1;
     return [root[0]+s*(7+32*x+6*w*x-6*x*w*w),root[1]-5.4*x+w*(9+6.7*x)+3.4*sin(a*2),
       root[2]+21.1*sin(2*a)+3.84*sin(w*4.4)*x+8.13*w*x+h];
   };
   b.hang(root,.33*s,.33,()=>{
     for(const j of [0,1])b.patch(16,10,(u,v)=>ribbon((u+j)/2,v),j?ruby:red,head,sash,{
       flip:s<0,tile:13,zone:3,shade:(p,u,v)=>.93-.23*bell((v-.7)/.11)+.16*sin(u*PI)});
     for(const v of [0,1])b.cord(line(29,t=>ribbon(t,v)),1.13,gold,head,gilt,3);
   },'loop');
 }
 jewel(b,root,[18,18.4,15.8],red,head,sash,17);
 jewel(b,[4,36,-21],7.63,gold,head,gilt,10);
 const bobble=[4.1,25.8,-39];
 b.patch(26,17,(u,v)=>{
   const a=u*tau,t=(v-.5)*PI,w=sin(8*a+5*t)+.5*cos(11*t+3*a)+.4*sin(11*a-7*t);
   const r=17.2+.97*w;
   return [bobble[0]+r*sin(a)*cos(t),bobble[1]+(r-.68)*sin(t),bobble[2]+r*cos(a)*cos(t)];
 },ivory,head,fur,{loop:true,zone:3,shade:(p,u,v)=>1-.17*v+.062*sin(8*tau*u+7*v)});
 for(const j of [0,1]){
   const start=[19.5,41,-30-j*4],end=[85-12*j,69+7*j,-20-j*4];
   b.cord([start,end],1.83,gold,head,gilt,3,8);
   jewel(b,end,[4.74,3.69,3.7],gold,head,gilt,10);
 }
 const e=[73,79,-29.3];
 b.hang(e,.86,.81,()=>{
   knot(b,([x,y,z])=>[e[0]+x,e[1]+4+y,e[2]+z],head,.44);
   jewel(b,[74,93,-32.3],3.03,ruby,head,sash,8);
   fringe(b,[75,99,-34.3],head,45,8.24);
 });
}
export function hairpins(b){
 comb(b);tie(b);
 for(const s of sides)drops(b,s);
}
