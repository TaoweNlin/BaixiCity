import * as T from 'three';
import {PI,TAU,seeded,brace,round,terraceTree} from '../skyline/kit.js';
import {bush} from '../skyline/green.js';
import {patch} from '../waterfront/geometry.js';
import {glowTube} from '../../../library/letters.js';
import {pot} from '../habitat/life.js';
import {ink,indigo,denim,marine,foam,porcelain,sand,fog,copper,amber,coral,marineLight} from './forms.js';

function capPoint(u,v,offset=0){
 const lift=.477+1.234*Math.pow(Math.abs(u-.356),1.623)*2.278;
 const x=(u-.511)*(14.635+1.061*v)-1.445;
 const z=3.563+3.63*v+.47*Math.cos(u*PI+.5);
 const y=3.872+lift*v+.272*u+offset;
 return [x,y,z];
}
const capPart=(level,kind,u,v,depth,direction)=>{
 const n=[20,10,5][level];
 return patch('洄湾里 / 檐口 '+kind,1,n,(a,b)=>capPoint(u(a,b),v(a,b),depth(a,b)),direction);
};
export function summerCanopy(b,l,east){
 if(east){
   // The short wing uses a crisp bronze brise-soleil rather than the
   // taller wing's curved roof. It turns with the whole eastern block.
   b.box(-1.846,3.201,1.106,11.553,.198,1.923,indigo,'ribs',0,0,-.108);
   b.box(-1.845,3.342,2.059,11.613,.166,.184,porcelain,'ceramic');
   if(l===2)return;
   for(let i=0;i<14;i++){
     const x=-7.377+.851*i;
     b.box(x,3.336,1.342,.157,.356,2.067,sand,'brass',0,-.218,-.111);
   }
   b.box(-1.845,3.208,2.108,11.588,.049,.067,amber,'lit');return;
 }
 const top=capPart(l,'上',u=>u,(u,t)=>t,()=>0,[0,1,0]);
 const bottom=capPart(l,'下',u=>u,(u,t)=>t,()=>-.21,[0,-1,0]);
 const nose=capPart(l,'前',u=>u,()=>1,(u,t)=>-.211*t,[0,0,1]);
 for(const [g,m,c] of [[top,'ceramic',foam],[bottom,'wood',0xa97651],[nose,'ceramic',porcelain]])
   b.put(g,0,0,0,1,1,1,c,m);
 for(const side of [0,1]){
   const g=capPart(2,'侧'+side,()=>side,u=>u,(u,t)=>-.211*t,[side?1:-1,0,0]);
   b.put(g,0,0,0,1,1,1,indigo,'metal');
 }
 if(l===2)return;
 const strips=l?6:12;
 for(let j=0;j<=strips;j++){
   const a=j/strips,back=capPoint(a,0,-.197),front=capPoint(a,1,-.193);
   brace(b,back,front,.067,denim,'metal');
   if(j<strips){
     brace(b,front,capPoint((j+1)/strips,1,-.193),.044,sand,'brass');
     if(!l)brace(b,capPoint(a,.932,-.237),capPoint((j+1)/strips,.932,-.237),.028,amber,glowTube());
   }
   if(j%3===0)brace(b,[front[0]-.021,.482,front[2]-.494],front,.088,porcelain,'ceramic');
 }
}
function parasol(b,l,x,z,bright){
 const p=b.at(x,0,z),shade=bright?0x27586d:0xd45d39;
 p.rod(0,.148,0,.428,.277,indigo,'metal');
 p.rod(0,1.547,0,.054,2.986,copper,'metal');
 if(l>0){
   p.rod(0,2.537,0,1.513,.177,shade,'canvas');return;
 }
 for(let i=0;i<8;i++){
   const a=i*TAU/8;
   const roof=patch('洄湾里 / 阳伞 '+i,1,2,(u,v)=>{
     const angle=a+u*TAU/8,r=.064+1.561*v;
     return [Math.sin(angle)*r,2.973-.504*v-.047*Math.sin(u*PI)*v,Math.cos(angle)*r];
   },[0,1,0]);
   p.put(roof,0,0,0,1,1,1,i%2===0?shade:foam,'canvas');
   brace(p,[0,2.938,0],[1.633*Math.sin(a),2.441,1.633*Math.cos(a)],.018,copper,'metal');
 }
 p.rod(0,3.046,0,.081,.193,sand,'brass');
}
function table(b,l,x,z,yaw){
 const p=b.at(x,0,z,yaw);
 p.rod(0,.364,0,.084,.729,indigo,'metal');
 p.rod(0,.786,0,.584,.119,0xa86842,'wood');
 for(const k of [-1,1]){
   const f=p.at(.969*k,0,0,-k*PI*.5);
   f.box(0,.251,-.013,.587,.504,.619,marine,'ribs');
   f.box(0,.519,-.012,.604,.091,.622,foam,'canvas');
   f.box(0,.747,-.293,.613,.47,.128,marine,'ribs',0,0,-.134);
 }
 if(!l){
   p.rod(.153,.966,.177,.089,.264,porcelain,'ceramic');
   p.rod(.154,1.101,.176,.076,.028,copper,'paint');
   p.box(-.155,.87,-.068,.327,.051,.245,coral,'canvas',.274);
 }
}
function greenhouse(b,l){
 const p=b.at(2.149,0,3.722,PI*.25);
 const curve=(t,x,v=0)=>{
   const a=t*PI;
   return [x,1.423+Math.sin(a)*(2.086+v),Math.cos(a)*(2.588+v)];
 };
 p.box(0,.582,0,6.821,1.167,5.177,indigo,'ribs');
 p.box(0,1.186,0,6.967,.147,5.336,copper,'brass');
 const roof=patch('洄湾里 / 采光顶',l===2?6:12,1,(u,v)=>curve(v,(u-.5)*6.817),(u,v)=>[0,Math.sin(v*PI),Math.cos(v*PI)]);
 p.put(roof,0,0,0,1,1,1,0x437b8e,'glass');
 for(const k of [-1,1]){
   const fan=patch('洄湾里 / 扇面'+k,1,l===2?6:12,(u,v)=>{
     const [x,y,z]=curve(u,3.408*k);
     return [x,1.367+(y-1.367)*v,z];
   },[k,0,0]);
   p.put(fan,0,0,0,1,1,1,0x30616f,'glass');
   p.box(0,1.364,k*2.584,6.897,.323,.174,porcelain,'ceramic');
 }
 if(l===2)return;
 for(let j=0;j<=4;j++){
   const x=(j-2)*1.711;
   for(let k=0;k<8;k++)brace(p,curve(k/8,x,.043),curve((k+1)/8,x,.043),.061,porcelain,'ceramic');
 }
 for(const t of [.33,.5,.67]){
   const [,y,z]=curve(t,0,.064);
   p.box(0,y,z,6.947,.088,.082,sand,'brass');
 }
 if(!l)for(const k of [-1,1])p.box(3.426*k,1.379,0,.081,.076,5.127,amber,'lit');
}
export function terraceClub(p,l,seed){
 greenhouse(p,l);
 const clustered=[[3.198,14.18,1],[14.175,4.29,0],[18.047,2.111,1]];
 for(const [j,[x,z,m]] of clustered.entries()){
   parasol(p,l,x,z,m);
   if(l<2)table(p,l,x+1.456,z+.23,j*1.997+1.127);
 }
 for(const [j,[x,z,width,angle]] of [
   [1.244,12.047,5.573,0],[10.748,2.883,5.826,PI*.5],[2.136,18.764,3.471,.636],
   [18.301,5.306,3.411,PI*.25]
 ].entries()){
   const q=p.at(x,0,z,angle);
   q.box(0,.438,0,width,.882,1.354,indigo,'ribs');
   q.box(0,.901,0,width+.116,.174,1.427,fog,'metal');
   if(l===2)continue;
   for(let k=0;k<3;k++)bush(q,1,width*(k-1)*.319,1.472,0,width*.552,1.764,1.531,k%2?0x347250:0x42793f,seed+j*k);
   terraceTree(q,1,0,.972,.063,3.87+(j%2)*.82,seed+j+36);
   if(!l){
     q.box(0,.757,.676,width-.267,.063,.073,amber,'lit');
     q.box(0,.311,1.101,width-.186,.479,.755,0x986445,'wood');
   }
 }
}
export function privacy(b,l,index,w,front,east,seed){
 if(l>0||index===3&&!front&&!east)return;
 const roll=(index+(front?4:1)+(east?2:0))%6;
 const rng=seeded(seed+index*91+roll*137);
 if(roll===1||roll===3){
   // Unoccupied bays keep their external sliding shutters partly closed.
   const x=(roll===1?-.268:.261)*w;
   const count=7;
   for(let j=0;j<count;j++){
     const X=x+(j-3)*.223;
     b.box(X,1.784,-.173,.121,2.814,.331,roll===1?0xbb8d63:0x765642,'wood',.451);
   }
   for(const sign of [-1,1])b.box(x,1.776+sign*1.422,-.219,1.689,.087,.312,indigo,'metal');
 }else if(roll===4||roll===5){
   const x=(roll===4?-.334:.337)*w;
   b.box(x,.42,-.656,2.418,.526,.959,indigo,'ribs');
   for(let i=0;i<4;i++){
     const X=x+(i-1.5)*.551,h=.485+rng()*.671;
     bush(b,1,X,1.045,-.45,.998,h,.94,i%2?0x4c783a:0x477d64,rng()*TAU);
     if(i%3===0)bush(b,2,X,.447,.053,.712,1.073,.731,0x538341,rng()*TAU);
   }
 }else if(front){
   const x=.253*w;
   b.box(x,.496,-.817,2.124,.542,.869,0x9b6741,'wood');
   b.box(x,.739,-.797,2.165,.117,.866,foam,'canvas');
   b.box(x,.941,-1.13,2.128,.42,.163,coral,'canvas');
 }
}

let poolWater;
export function poolFinish(){
 if(poolWater)return poolWater;
 const w=384,h=112,normals=new Uint8Array(w*h*4),tile=new Uint8Array(w*h*4);
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){
   const u=(x+.5)/w,v=(y+.5)/h,k=4*(y*w+x);
   const a=TAU*(u*11.29+v*2.64),b=TAU*(u*7.73-v*3.79),d=TAU*(u*21.16+v*4.56);
   const ax=Math.sin(a+1.36*Math.cos(b)),ay=Math.cos(b+1.74*Math.sin(d));
   const lobe=Math.pow(Math.max(0,1-Math.abs(ax+ay*.674+Math.sin(d)*.16)),7.21);
   const grid=(Math.abs(Math.sin((u+.0028*ax)*PI*57))<.136||Math.abs(Math.sin((v+.007*ay)*PI*17))<.127)?.85:1.;
   const lane=(Math.abs(v-.25+.004*ay)<.014||Math.abs(v-.75+.004*ay)<.014)&&u>.09&&u<.91?.61:1;
   const gain=grid*lane*(.92+.34*lobe+.048*ax+.033*ay);
   tile[k]=Math.min(255,43*gain+28*lobe);tile[k+1]=Math.min(255,177*gain);
   tile[k+2]=Math.min(255,201*gain);tile[k+3]=255;
   normals[k]=128+17*ax+7*Math.sin(d);normals[k+1]=128+23*ay;normals[k+2]=250;normals[k+3]=255;
 }
 const make=(bytes,srgb)=>{
   const t=new T.DataTexture(bytes,w,h,T.RGBAFormat);
   t.generateMipmaps=true;t.minFilter=T.LinearMipmapLinearFilter;t.magFilter=T.LinearFilter;
   if(srgb)t.colorSpace=T.SRGBColorSpace;
   t.needsUpdate=true;return t;
 };
 poolWater=new T.MeshStandardMaterial({map:make(tile,true),normalMap:make(normals,false),
   normalScale:new T.Vector2(.63,.63),roughness:.13,metalness:.106});
 poolWater.name='Baixi · laminated glass';return poolWater;
}
