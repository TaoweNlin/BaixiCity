import {PI,TAU,seeded} from '../../../library/kit.js';
import {windowGlass} from '../../../library/architecture.js';
import {curtain} from '../../landmarks/shape.js';
import {plan,annulus,disc} from './forms.js';
import {bush} from './green.js';

export {PI,TAU,seeded,windowGlass,curtain};
export const ivory=0xefe8d9,limestone=0xdcc8ac,pearl=0xcbd9dc,silver=0xa5bcca,
  gold=0xdda763,bronze=0x98654c,smoke=0x334453,navy=0x162940,
  black=0x101b25,sea=0x236077,warm=0xffc36b,frost=0x94eeff,red=0xee5234;
export const clamp=(v,l,h)=>Math.min(h,Math.max(l,v));
export const round=(b,l,x,y,z,w,h,d,t,m='paint',r=.247,cap=true)=>
  b.put(plan(l,r,cap),x,y,z,w,h,d,t,m);
export const ring=(b,l,x,y,z,w,h,d,t,m='metal',ratio=.813,cap=true)=>
  b.put(annulus(l,ratio,cap),x,y,z,w,h,d,t,m);
export const drum=(b,l,x,y,z,w,h,d,t,m='metal')=>b.put(disc(l),x,y,z,w,h,d,t,m);
export const brace=(b,a,z,r,t,m='metal')=>b.line(a,z,r,t,m,true);
export function orbit(b,l,x,y,z,r,thickness,ratio,color,material='metal'){
 b.put(annulus(l,ratio),x,y,z,2*r,thickness,2*r,color,material,PI/2);
}
export function window(b,x,y,z,w,h,d,tint=sea){b.box(x,y,z,w,h,d,tint,windowGlass());}

// A four-point compass rose with a raised rim. The artwork consists of
// real metal pieces and can be read in silhouette on the roofline.
export function compass(b,l,x,y,z,r,tint=gold){
 orbit(b,l,x,y,z,r,.124,.879,tint,'brass');
 b.rod(x,y,z+.079,r*.117,.096,warm,'lit',PI*.5);
 for(let j=0;j<4;j++){
   const angle=j*PI*.5,c=Math.cos(angle),s=Math.sin(angle);
   const tip=[x+c*r*.847,y+s*r*.847,z+.122];
   const left=[x-s*r*.147,y+c*r*.147,z+.113],right=[x+s*r*.147,y-c*r*.147,z+.113];
   brace(b,left,tip,r*.042,ivory,'paint');
   brace(b,right,tip,r*.043,tint,'brass');
 }
}
// Rooftop tree with a forked trunk and compact layered, irregular crowns.
export function terraceTree(b,l,x,y,z,h,seed){
 const r=seeded(seed),stem=0x564338;
 const hue=r.pick([0x477542,0x3d7958,0x336449,0x557941]);
 const shade=r.pick([0x608c3d,0x819744,0x63994d,0x46764b]);
 if(l<2)b.rod(x,y+.272*h,z,h*.036,.55*h,stem,'wood');
 const bunch=(cx,cy,cz,w,H,d,col)=>bush(b,l,cx,cy,cz,w*1.267,H*1.185,d*1.221,col,r()*TAU);
 bunch(x,y+h*.669,z,h*.76,h*.519,h*.653,hue);
 if(!l){
   for(let i=0;i<3;i++){
     const a=i*TAU/3+seed*.25;
     const dx=Math.sin(a)*h*.211,dz=Math.cos(a)*h*.171,k=.48+.16*r();
     brace(b,[x,y+h*.216,z],[x+dx,y+h*k,z+dz],.036,stem,'wood');
     bunch(x+dx,y+h*k,z+dz,h*.461,h*.354,h*.416,i===0?shade:hue);
   }
 }
 if(l<2)bunch(x+h*.028,y+h*.821,z-h*.054,h*.568,h*.43,h*.42,shade);
}
export function garden(b,l,x,y,z,width,seed,trees=true){
 const r=seeded(seed);
 b.box(x,y+.208,z,width,.424,1.362,0x898879,'concrete');
 b.box(x,y+.485,z,width-.16,.307,1.286,0x355940,'green');
 const count=Math.max(2,Math.floor(width/(l===0?1.712:3.33)));
 for(let j=0;j<count;j++){
   const dx=x+width*((j+.5)/count-.5);
   const shade=r.pick([0x4e723c,0x7a963f,0x478351,0x285a45]);
   bush(b,l,dx,y+1.055,z+(r()-.5)*.229,width/count*1.411,.711+.826*r(),1.439,shade,r()*.319);
   if(trees&&j%3===0)terraceTree(b,l,dx,y+.331,z,2.15+1.31*r(),seed+143*j);
 }
}
export function equipment(b,l,x,y,z,w,d,tint=smoke){
 b.box(x,y+.166,z,w+.394,.366,d+.416,navy,'concrete');
 b.box(x,y+1.08,z,w,1.814,d,tint,'ribs');
 b.box(x,y+2.034,z,w+.16,.144,d+.178,silver,'metal');
 if(l===2)return;
 const n=Math.max(1,Math.floor(w/2.674));
 const diam=Math.min(w/n*.73,d*.712);
 for(let j=0;j<n;j++){
   const X=x+w*((j+.5)/n-.5);
   b.rod(X,y+2.167,z,diam*.5,.192,black,'grate');
   if(l===0){
     ring(b,1,X,y+2.276,z,diam,.11,diam,silver,'metal',.91);
     for(let m=0;m<4;m++)b.box(X,y+2.319,z,diam*.961,.027,.041,smoke,'metal',m*PI/4);
   }
 }
 if(!l)for(const side of [-1,1])for(let j=0;j<5;j++)
   b.box(x,y+.61+j*.256,z+side*(d*.5+.031),w-.396,.063,.106,black,'metal',0,0,.312);
}

export function antenna(b,l,x,y,z,h){
 b.rod(x,y+h*.368,z,.129,h*.733,silver,'metal');
 b.rod(x,y+h*.855,z,.041,h*.29,pearl,'metal');
 b.rod(x,y+h-.133,z,.166,.266,red,'lit');
 if(l===2)return;
 for(let i=0;i<3;i++)b.rod(x,y+h*(.29+.174*i),z,.19,.127,smoke,'metal');
 for(const side of [-1,1]){
   b.box(x+side*.331,y+h*.572,z,.22,h*.27,.24,ivory,'ceramic');
   b.box(x+side*.157,y+h*.523,z,.486,.087,.097,navy,'metal');
 }
}

export function lobby(b,l,x,y,z,w,h,accent=gold){
 // A double-height inset entrance, doors, canopy struts and a transom.
 b.box(x,y+h*.5,z-.46,w+.75,h,.56,navy,'metal');
 window(b,x,y+h*.5,z-.156,w,h-.146,.188,0x376579);
 const bays=Math.max(3,Math.round(w/2.387));
 for(let j=0;j<=bays;j++){
   const X=x+(j/bays-.5)*w;
   b.box(X,y+h*.5,z+.003,.105,h,.169,accent,'brass');
 }
 b.box(x,y+h*.638,z+.058,w+.252,.147,.173,navy,'metal');
 b.box(x,y+h*.659,z+.897,w+.857,.319,2.27,smoke,'metal');
 b.box(x,y+h*.685,z+2.043,w+.927,.127,.131,accent,'brass');
 if(l)return;
 for(let j=0;j<=bays;j++){
   const X=x+(j/bays-.5)*w;
   b.box(X,y+h*.63,z+.987,.093,.137,2.05,smoke,'metal');
   if(j%2===0)brace(b,[X,y+h*.65,z+1.97],[X,y+h*.916,z+.084],.026,silver);
 }
 b.box(x,y+h*.618,z+1.631,w-.41,.047,.056,warm,'lit');
 for(const side of [-1,1]){
   const X=x+side*.748;
   b.box(X,y+1.491,z+.084,1.435,2.982,.076,0x27444d,'glass');
   for(const s of [-1,1])b.box(X+s*.701,y+1.496,z+.133,.059,2.99,.123,gold,'brass');
   b.box(X,y+2.971,z+.133,1.489,.079,.124,accent,'brass');
   b.box(x+side*.189,y+1.311,z+.258,.052,.77,.081,accent,'brass');
   b.box(x+side*(w*.5+.119),y+1.5,z+.377,.254,3.,.73,smoke,'metal');
 }
 for(let j=0;j<3;j++)b.box(x,y+.041+j*.082,z+.331+(2-j)*.367,w+.67,.083,.851,0xad9d8c,'stone');
}
