import * as T from 'three';
import {C,pi,qpi,tau,seeded} from './frame.js';

const greens=[0x17664f,0x407c46,0x658c42,0x7aa84e,0x598837,0x317460];
const buds=[0xff806e,0xffc692,0xffe2b0,0xeb4f77,0xff8939,0xffacbe,0xfaf4dc];
function stamp(name,vertices,faces){
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(vertices.flat(),3));
 g.setIndex(faces);g.computeVertexNormals();g.name=name;
 const uv=vertices.flatMap(([x,y,z])=>[x*.88+.5,y*.88+.5]);g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));return g;
}
// Folded stems and petal cups read from above and from pavement height.
// Every silhouette is geometry. No plant or blossom texture cards.
const leaf=stamp('叶脉',[[0,-.5,0],[.294,-.364,.061],[.437,-.074,.085],[.27,.221,.044],[0,.5,.183],
 [-.234,.197,.043],[-.414,-.072,.08],[-.314,-.303,.053],[0,-.147,.151],[0,.183,.175]],
 [0,1,8,1,2,8,2,9,8,2,3,9,3,4,9,4,5,9,5,6,9,6,8,9,6,7,8,7,0,8]);
const bud=stamp('花托',[[0,0,.5],[.5,0,0],[0,.5,0],[-.5,0,0],[0,-.5,0],[0,0,-.5]],
 [0,1,2,0,2,3,0,3,4,0,4,1,1,5,2,2,5,3,3,5,4,4,5,1]);
function petals(n){
 const vertices=[[0,0,-.116]],faces=[];
 for(let j=0;j<n*4;j++){
   const a=j*tau/(n*4),r=[.48,.431,.238,.431][j%4]*(1+.041*Math.sin(j*34));
   vertices.push([Math.cos(a)*r,Math.sin(a)*r,j%4===2?.037:.129+.04*Math.cos(j*7)]);
   faces.push(0,j+1,(j+1)%(n*4)+1);
 }
 return stamp('花冠',vertices,faces);
}
const flowers=[petals(5),petals(6)];
export function sprig(f,x,y,z,s,r,hue,full=true){
 const lod=f.lod;
 if(lod){
   for(let j=0;j<(lod===2?1:3);j++){
     const a=tau*j/3,b=lod===2?.681:.451;
     f.put(bud,x+Math.sin(a)*s*.201,y+s*.175,z+Math.cos(a)*s*.128,s*b,s*.651,s*b,r.pick(greens),'leaf',0,a,.276*Math.sin(a));
   }
   if(full)f.put(bud,x,y+s*.389,z+s*.116,s*.494,s*.249,s*.407,hue,'matte');
   return;
 }
 for(let i=0;i<8;i++){
   const a=i*2.399+.452*r(),b=.13+.32*r(),l=.434+.473*r();
   const dx=Math.sin(a),dz=Math.cos(a);
   const color=r.pick(greens);
   const p=f.at(x+dx*b*s*.61,y+s*(.124+.266*r()),z+dz*b*s*.61,a,0,.59+b);
   p.put(leaf,0,0,0,(.316+.211*r())*s,l*s,.384*s,color,'leaf',0,i%3?pi:0);
   if(i%4===0)p.put(leaf,0,.067*s,.022*s,.299*s,.623*s,.291*s,color,'leaf',.231,pi);
 }
 if(!full)return;
 for(let j=0;j<5;j++){
   const a=.237+r()*.472+j*2.399,dx=Math.sin(a)*.319,dz=Math.cos(a)*.277;
   const h=.319+.342*r(),width=(.29+r()*.105)*s;
   const u=x+dx*s,v=y+h*s,t=z+dz*s;
   f.beam([x,y,z],[u,v,t],.008*s,0x37643c,'leaf');
   const petal=f.at(u,v,t,(a<pi?.467:-.467)+.21*r(),a,-.412-.351*r());
   petal.put(flowers[j%2],0,0,0,width,width,width,j===0?r.pick(buds):hue,'matte');
   petal.put(bud,0,0,.081*width,width*.341,width*.341,width*.224,C.gold,'paint');
 }
}
export function pot(f,x,y,z,s,r,hue=C.pale,glaze=C.rust,full=true){
 const lod=f.lod;
 if(lod===2)return;
 f.cone(x,y+s*.271,z,s*.316,s*.538,.793,glaze,'paint',9);
 if(!lod){
   f.rod(x,y+s*.509,z,s*.337,s*.089,glaze,'paint',0,0,10);
   f.rod(x,y+s*.555,z,s*.297,s*.031,C.wood,'stone');
   f.rod(x,y+s*.392,z,s*.316,s*.029,C.wheat,'paint');
 }
 sprig(f,x,y+.553*s,z,s*.871,r,hue,full);
}
export function planter(f,x,y,z,w,key,palette=buds){
 const l=f.lod;
 f.box(x,y+.188,z,w,.374,.527,C.wood,'wood');
 f.box(x,y+.374,z,w+.087,.074,.571,C.ochre,'wood');
 const r=seeded(key),n=Math.max(2,Math.round(w/(l?.687:.539)));
 if(l===2){
   f.gem(x,y+.58,z,w+.047,.589,.572,greens[1],'leaf');return;
 }
 for(let k=0;k<n;k++)sprig(f,x+w*((k+.5)/n-.5),y+.384,z,.594+r()*.229,r,r.pick(palette),k%4!==1);
 if(!l){
   for(const k of [-1,1])f.box(x,y+.213+.092*k,z+.268,w,.019,.028,C.brass,'metal');
   for(const k of [-1,1])f.box(x+k*(w*.5-.155),y+.213,z+.277,.052,.368,.029,C.iron,'metal');
 }
}
export function vine(f,x,y,z,w,h,key=13){
 if(f.lod===2)return;
 const r=seeded(key),n=Math.round(w/.298)+2;
 for(let i=0;i<n;i++){
   const u=x+w*((i+.5)/n-.5),len=h*(.14+.86*r()**1.48);
   const count=Math.ceil(len/.159);
   if(f.lod){
     f.put(bud,u,y-len*.5,z,.321,len,.243,r.pick(greens),'leaf');continue;
   }
   const a=u+.091*r()-.046;
   f.beam([u,y,z],[a,y-len,z+.042],.013,C.wood,'wood');
   for(let j=0;j<=count;j++){
     const x1=u+(a-u)*j/count+(j%2?.06:-.06);
     f.put(leaf,x1,y-len*j/count,z+.058,.151+r()*.079,.237+r()*.109,.207,r.pick(greens),'leaf',-.38,.49*r(),pi+(j%2?.57:-.57));
   }
 }
}
export const bouquet=buds;

