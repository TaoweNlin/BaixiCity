import * as T from 'three';
import {PI,TAU,brace} from '../skyline/kit.js';
import {annulus} from '../skyline/forms.js';
import {glowTube} from '../../../library/letters.js';
import {patch} from '../waterfront/geometry.js';
import {dome} from './site.js';
const R=dome.r,C=dome.slit,END=dome.end,BETA=Math.asin(C/R),POLE=PI*.5-.028;
const enamel=0xf6f3e9,pearl=0xe1ebed,aluminium=0xb8c8d0,silver=0x899da9,steel=0x405973,
 cast=0x253758,coal=0x132238,teal=0x287286,sun=0xf6b854,red=0xe75d39,light=0x9ce6e2;
const mix=(a,b,k)=>a+(b-a)*k;
const radial=(x,r,a)=>[x,r*Math.sin(a),r*Math.cos(a)];
const unit=(beta,a)=>[Math.sin(beta),Math.cos(beta)*Math.sin(a),Math.cos(beta)*Math.cos(a)];
const sphere=(beta,a,r)=>radial(r*Math.sin(beta),r*Math.cos(beta),a);
export const shutterTravel=C+.217;
export const shutterRadius=R+.342;
export const shutterThickness=.147;
export const clampOpen=v=>Math.min(1,Math.max(0,v));
function place(b,shape,c,m){b.put(shape,0,0,0,1,1,1,c,m);}
function surface(b,key,n,m,b0,b1,a0,a1,r,c,mat='paint',inside=false){
 const normal=(u,v)=>unit(mix(b0,b1,u),mix(a0,a1,v)).map(t=>inside?-t:t);
 const shell=patch('天文圆顶 / '+key,n,m,
   (u,v)=>sphere(mix(b0,b1,u),mix(a0,a1,v),r),normal);
 place(b,shell,c,mat);
}
// The true meridian slit is cut out of the hemisphere. A translucent
// strip on an intact sphere would never let the optical tube be seen.
function cheeks(b,key,n,beta,a0,a1,r,width,sign,c){
 const edge=patch('天文圆顶 / 边板 '+key,n,1,
   (u,v)=>sphere(beta,mix(a0,a1,v),r-u*width),[sign,0,0]);
 place(b,edge,c,'metal');
}
function returnAt(b,key,n,a,b0,b1,r,width,sign,c){
 const plate=patch('天文圆顶 / 楣板 '+key,1,n,
   (u,v)=>sphere(mix(b0,b1,u),a,r-width*v),[0,sign*Math.cos(a),-sign*Math.sin(a)]);
 place(b,plate,c,'metal');
}
function rail(b,key,n,x,r,a0,a1,width,depth,c,m='metal'){
 const shape=(id,pos,direction)=>patch('天文圆顶 / 槽轨 '+key+' / '+id,n,1,pos,direction);
 for(const k of [-1,1]){
   const face=shape('面'+k,(u,v)=>radial(x+width*(u-.5),r+k*depth*.5,mix(a0,a1,v)),
    (u,v)=>[0,k*Math.sin(mix(a0,a1,v)),k*Math.cos(mix(a0,a1,v))]);
   const side=shape('侧'+k,(u,v)=>radial(x+k*width*.5,r+depth*(u-.5),mix(a0,a1,v)),[k,0,0]);
   place(b,face,c,m);place(b,side,c,m);
 }
}
function cap(b,sign,l){
 const x=sign*Math.sin(POLE)*R,r=Math.cos(POLE)*R;
 const p=b.at(x,0,0,sign*PI/2),n=l?8:15;
 // The tiny polar closure is fan triangulated to avoid a zero derivative
 // at the pole and to keep all lighting normals finite.
 const key=sign*n;
 if(!polePieces.has(key)){
   const P=[0,0,0],N=[0,0,1],U=[.5,0],I=[];
   for(let i=0;i<=n;i++){
     const a=PI*i/n;
     P.push(r*Math.cos(a),r*Math.sin(a),0);N.push(0,0,1);U.push(.5+.5*Math.cos(a),Math.sin(a));
     if(i)I.push(0,i,i+1);
   }
   const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(P,3));
   g.setAttribute('normal',new T.Float32BufferAttribute(N,3));g.setAttribute('uv',new T.Float32BufferAttribute(U,2));
   g.setIndex(I);g.name='浅坂 / 极轴端片';polePieces.set(key,g);
 }
 place(p,polePieces.get(key),enamel,'metal');
}
const polePieces=new Map();
function shellHalf(b,l,sign){
 const n=[52,26,14][l],m=[22,12,7][l];
 const lo=BETA*sign,hi=POLE*sign;
 // Exact angular cuts at the end of the aperture. The interior, reveal
 // and rear cap share the same edge vertices, eliminating bright pinholes.
 const rear=[22,12,7][l],front=n-rear+6;
 surface(b,'白瓷前'+sign,front,m,lo,hi,0,END,R,sign<0?enamel:0xf0f4ef);
 surface(b,'白瓷背'+sign,rear,m,lo,hi,END,PI,R,sign<0?enamel:0xf0f4ef);
 if(l<2){
   surface(b,'前内衬'+sign,front,l?7:12,lo,hi,0,END,R-.264,coal,'metal',true);
   surface(b,'背内衬'+sign,14,l?7:12,lo,hi,END,PI,R-.264,coal,'metal',true);
 }
 cheeks(b,'侧'+sign,front,lo,0,END,R,.264,-sign,steel);
 returnAt(b,'南'+sign,m,0,lo,hi,R,.274,-1,cast);
 returnAt(b,'北'+sign,m,PI,lo,hi,R,.274,1,cast);
 cap(b,sign,l);
 const rim=Math.sqrt(R*R-C*C);
 rail(b,'门槛'+sign,l===2?11:23,sign*(C+.036),rim+.009,0,END+.046,.238,.181,steel);
 if(l===2)return;
 // Recessed inter-panel joints. Their outlines track the shell curvature
 // in both directions instead of using a spherical checker texture.
 for(let k=1;k<6;k++){
   const beta=mix(lo,hi,k/6),a=.0035;
   surface(b,'纵向拼缝'+sign+'-'+k,n,1,beta-a,beta+a,0,PI,R+.023,0x81949e,'metal');
   if(!l)surface(b,'纵向压边'+sign+'-'+k,n,1,beta+a,beta+a+.0041,0,PI,R+.039,pearl,'metal');
 }
 for(let k=1;k<10;k++){
   const a=k*PI/10;
   surface(b,'水平拼缝'+sign+'-'+k,1,m,lo,hi,a-.0037,a+.0037,R+.026,0x8a9ca4,'metal');
 }
 rail(b,'基准线'+sign,n,sign*(C+.11),rim+.109,0,END+.014,.066,.041,sun,'brass');
 if(!l){
   rail(b,'下沿导光'+sign,24,sign*(C-.081),rim-.072,.024,END-.011,.043,.046,light,glowTube());
   for(let k=0;k<12;k++){
     const a=.114+k*(END-.164)/11;
     const [x,y,z]=radial(sign*(C+.31),rim-.137,a);
     b.box(x,y,z,.647,.172,.216,aluminium,'metal',0,0,-a);
     b.box(x+sign*.152,y+.083*Math.sin(a),z+.083*Math.cos(a),.116,.127,.201,cast,'metal',0,0,-a);
   }
 }
}
function drive(b,l){
 // Tracks are outside the optical aperture. The lower one is carried by
 // the rotating ring, the other by the reinforced rear lip.
 for(const [index,a] of [[0,.021],[1,END+.036]]){
   const [,y,z]=radial(0,shutterRadius+.16,a);
   b.box(0,y,z,12.075,.166,.337,steel,'metal',0,0,-a);
   b.box(0,y+.106*Math.sin(a),z+.106*Math.cos(a),12.184,.067,.146,0xc7a873,'brass',0,0,-a);
   for(const sign of [-1,1]){
     const x=sign*5.754;
     b.box(x,y,z,.829,.642,.812,pearl,'paint',0,0,-a);
     b.box(x,y+.204*Math.sin(a),z+.204*Math.cos(a),.903,.446,.531,teal,'metal',0,0,-a);
     if(!l){
       b.box(x,y+.487*Math.sin(a),z+.487*Math.cos(a),.469,.199,.084,index?red:sun,'lit',0,0,-a);
       const [,ay,az]=radial(0,Math.sqrt(R*R-5.714*5.714)-.103,a);
       brace(b,[x,ay,az],[x,y,z],.119,steel);
       brace(b,[sign*4.696,ay+.261,az],[x,y,z],.088,aluminium);
     }
   }
 }
}
export function fixedDome(b,l){
 const p=b.at(dome.x,dome.y,dome.z);
 for(const sign of [-1,1])shellHalf(p,l,sign);
 const n=[22,12,7][l],m=[14,8,4][l];
 surface(p,'后罩',n,m,-BETA,BETA,END,PI,R,pearl);
 if(l<2){
   surface(p,'后衬',14,m,-BETA,BETA,END,PI,R-.264,coal,'metal',true);
   for(const side of [-1,1]){
     rail(p,'内枢架'+side,26,side*3.912,8.093,.163,PI-.214,.247,.144,steel);
     rail(p,'内构件'+side,21,side*6.714,5.921,.147,PI-.157,.219,.167,cast);
   }
   rail(p,'背缝内门槛',12,0,8.973,END+.012,PI-.097,.239,.213,steel);
   for(let i=0;i<3;i++){
     const a=END+.241+i*.291;
     surface(p,'内壳'+i,1,14,-BETA,BETA,a-.008,a+.008,R-.327,steel,'metal',true);
   }
   for(let i=1;i<=3;i++){
     const a=mix(END,PI,i*.25);
     surface(p,'背部拼缝'+i,1,m,-BETA,BETA,a-.003,a+.003,R+.029,silver,'metal');
   }
 }
 returnAt(p,'背梁',m,END,-BETA,BETA,R,.264,-1,cast);
 drive(p,l);
}

// Each door is a rigid, curved body in its own coordinates. A single
// lateral displacement is shared by static placement and live animation.
export function shutterLeaf(b,l,sign){
 const r=shutterRadius+(sign<0?.047:0),a0=.035,a1=END+.023;
 const b0=sign*.00081,b1=sign*Math.asin((C+.067)/r);
 const n=[36,19,11][l],m=[8,5,3][l],tag=sign+' / ';
 surface(b,tag+'外门',n,m,b0,b1,a0,a1,r,pearl);
 surface(b,tag+'内门',n,Math.max(3,m-1),b0,b1,a0,a1,r-shutterThickness,cast,'metal',true);
 cheeks(b,tag+'中缝',n,b0,a0,a1,r,shutterThickness,-sign,cast);
 cheeks(b,tag+'外缝',n,b1,a0,a1,r,shutterThickness,sign,silver);
 returnAt(b,tag+'前门梁',m,a0,b0,b1,r,shutterThickness,-1,cast);
 returnAt(b,tag+'后门梁',m,a1,b0,b1,r,shutterThickness,1,cast);
 rail(b,tag+'导向',n,sign*.133,r+.023,a0,a1,.214,.096,aluminium);
 if(sign<0)rail(b,tag+'压缝',n,.013,r+.102,a0,a1,.084,.063,teal);
 if(l===2)return;
 for(let k=1;k<7;k++){
   const a=mix(a0,a1,k/7);
   surface(b,tag+'门板缝'+k,1,m,b0,b1,a-.004,a+.004,r+.022,steel,'metal');
 }
 for(const [j,a] of [[0,.039],[1,END+.017]]){
   const [x,y,z]=radial(sign*1.397,r+.073,a);
   b.box(x,y,z,2.621,.184,.204,0x355066,'metal',0,0,-a);
   for(const side of [-1,1]){
     const X=x+.871*side;
     b.box(X,y,z,.336,.379,.307,silver,'metal',0,0,-a);
     if(!l)b.rod(X,y+.181*Math.sin(a),z+.181*Math.cos(a),.081,.086,cast,'rubber',PI/2-a);
   }
   if(!l&&j===0)b.box(x,y,z+.16,1.212,.105,.104,sun,'lit');
 }
 if(!l){
   const beta=sign*.177;
   surface(b,tag+'叶片着色',16,3,beta-.041,beta+.041,.101,.369,r+.037,teal,'paint');
   surface(b,tag+'叶片金边',16,2,beta-.044,beta+.044,.372,.398,r+.047,sun,'brass');
   for(let k=0;k<3;k++){
     const a=.765+k*.035;
     surface(b,tag+'维修警示'+k,2,m,b0*.2,b1*.7,a,a+.016,r+.034,sun,'paint');
   }
 }
}
export function staticShutters(b,l,open){
 const amount=clampOpen(open);
 for(const sign of [-1,1])shutterLeaf(b.at(dome.x+sign*shutterTravel*amount,dome.y,dome.z),l,sign);
}
// Optical barrel, fork, focusing collars and secondary guide telescope.
export function optics(b,l){
 const p=b.at(dome.x,dome.y,dome.z),angle=.577,phi=PI*.5-angle;
 const c=Math.cos(angle),s=Math.sin(angle),originY=-.774,originZ=-.821;
 const line=(t,offset=0)=>[originY+t*s+offset*c,originZ+t*c-offset*s];
 const tube=(t,r,h,color,material='metal',x=0,offset=0)=>{
   const [y,z]=line(t,offset);
   p.rod(x,y,z,r,h,color,material,phi,0,l<2);
 };
 p.rod(0,-1.219,-.473,3.138,1.513,cast,'ribs',0,0,true);
 p.box(0,-.081,8.962,5.415,.419,.622,cast,'ribs');
 if(l<2){
   p.box(0,.139,8.992,5.144,.063,.484,steel,'metal');
   for(const k of [-1,1]){
     p.box(k*2.176,.212,8.853,.44,.131,.17,red,'lit');
     p.rod(k*3.383,-.139,-3.327,.593,.519,steel,'metal');
   }
   p.put(annulus(1,.957),0,.078,0,16.434,.151,16.434,steel,'metal');
 }
 p.rod(0,-.477,-.524,2.868,.241,silver,'metal',0,0,true);
 tube(1.242,1.277,8.247,aluminium,'paint');
 tube(-2.902,1.451,.556,coal,'metal');
 tube(4.724,1.387,.943,teal,'metal');
 tube(5.693,1.558,1.383,cast,'ribs');
 tube(6.368,1.603,.187,pearl,'metal');
 tube(6.469,1.421,.069,coal,'rubber');
 tube(6.517,1.244,.054,l?0x204e75:0xffffff,l?'glass':opticalFinish());
 const [ay,az]=line(6.563);
 p.put(annulus(l,.906),0,ay,az,2.652,.079,2.652,silver,'metal',phi);
 if(l===2)return;
 for(const sign of [-1,1]){
   const x=sign*1.637;
   p.box(x,-.819,-.368,.513,2.237,2.116,teal,'ribs');
   p.rod(x,originY,originZ,.823,.752,pearl,'metal',0,PI*.5);
   p.rod(x+sign*.409,originY,originZ,.611,.176,cast,'metal',0,PI*.5);
   p.rod(x+sign*.521,originY,originZ,.52,.071,sun,'brass',0,PI*.5);
 }
 for(const t of [-2.203,1.661,2.217,3.751])tube(t,1.341,.136,cast);
 tube(4.962,1.422,.074,sun,'brass');
 tube(6.107,1.602,.096,sun,'brass');
 tube(6.602,.201,.121,coal);
 if(!l){
   p.put(annulus(1,.964),0,ay+.038*s,az+.038*c,2.384,.033,2.384,teal,'metal',phi);
   tube(6.681,.106,.049,aluminium);tube(6.71,.041,.037,sun,'brass');
 }
 for(let k=0;k<3;k++){
   const a=k*TAU/3+.2,dx=Math.cos(a),dy=Math.sin(a);
   const [y,z]=line(6.588,dy*1.252);
   brace(p,[0,ay,az],[dx*1.252,y,z],.016,coal);
 }
 if(!l){
   for(let k=0;k<10;k++){
     const a=k*TAU/10+.318;
     const [y,z]=line(6.504,Math.sin(a)*1.499);
     p.rod(Math.cos(a)*1.499,y,z,.049,.082,steel,'metal',phi);
   }
   for(const t of [1.791,3.652]){
     const [y,z]=line(t,.573);
     p.box(1.328,y,z,.671,.359,.249,silver,'metal',0,0,-angle);
   }
   tube(2.751,.251,3.779,pearl,'metal',1.643,.558);
   tube(4.576,.317,.34,steel,'metal',1.643,.558);
   tube(4.779,.247,.106,0x326ab2,'glass',1.643,.558);
   for(let k=0;k<3;k++)tube(4.059+.088*k,.279,.051,sun,'brass',1.643,.558);
 }
 // Roof service lights illuminate the instruments, never the landscape.
 p.anchor('light',1.787,3.811,6.438,PI,{power:10.64,reach:4.904,color:0xdff6ff,fixture:'neon'});
}


let lens;
export function opticalFinish(){
 if(lens)return lens;
 const n=192,albedo=new Uint8Array(n*n*4),normal=new Uint8Array(n*n*4);
 for(let y=0;y<n;y++)for(let x=0;x<n;x++){
   const u=(x+.5)*2/n-1,v=(y+.5)*2/n-1,k=4*(y*n+x);
   const d=Math.min(1,Math.hypot(u,v)),angle=Math.atan2(v,u);
   const glint=Math.exp(-Math.pow((d-.859)/.055,2))*.5*(1+Math.cos(2*angle-.667));
   const film=.484+.463*Math.sin(3.775*d-1.964*angle+1.7);
   const band=Math.pow(Math.max(0,1-Math.abs(.13+v-.347*u+u*u*.232)*5.476),2);
   const shade=.371+.614*d;
   albedo[k]=(14+film*16+glint*59+band*32)*shade;
   albedo[k+1]=(42+film*61+glint*87+band*45)*shade;
   albedo[k+2]=(83+film*47+glint*83+band*71)*shade;
   albedo[k+3]=255;
   normal[k]=128-43*u;normal[k+1]=128-43*v;normal[k+2]=252;normal[k+3]=255;
 }
 const bake=(a,srgb=false)=>{
   const map=new T.DataTexture(a,n,n,T.RGBAFormat);map.generateMipmaps=true;
   map.minFilter=T.LinearMipmapLinearFilter;map.magFilter=T.LinearFilter;
   if(srgb)map.colorSpace=T.SRGBColorSpace;map.needsUpdate=true;return map;
 };
 lens=new T.MeshStandardMaterial({map:bake(albedo,true),normalMap:bake(normal),
   roughness:.097,metalness:.286,emissive:0x062339,emissiveIntensity:.146});
 lens.name='Baixi · laminated glass';return lens;
}
