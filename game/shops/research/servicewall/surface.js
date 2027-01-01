import * as T from 'three';
import {cells,paint} from './paint.js';
import {seeded} from '../../../library/kit.js';
const mod=(a,b)=>a-Math.floor(a/b)*b;
const interval=(x,t)=>Math.abs(mod(x+t*.5,t)-t*.5);
let master,bulbs;
export function serviceFinish(){
 if(master)return master;
 const size=1024,relief=new Float32Array(size*size),N=new Uint8Array(size*size*4),O=new Uint8Array(size*size*4);
 const r=seeded(131728);
 // The colour drawing is top-down; the WebGPU upload respects flipY on
 // canvas maps. DataTexture is bottom-up. Generate both channels in one pass.
 const grain=new Float32Array(65536);
 for(let i=0;i<grain.length;i++)grain[i]=r()-.5;
 // Six short profiles cover all the running and straight bonds. This
 // avoids re-solving the same brick for each of the million texels.
 const profiles=new Map();
 function profile(tile,step,phase){
   const key=tile*2+phase;
   if(!profiles.has(key)){
     const span=new Float32Array(1024);
     for(let i=0;i<1024;i++)span[i]=interval(i*2+phase*step*.5,step);
     profiles.set(key,span);
   }
   return profiles.get(key);
 }
 function band(row,a,b,y,tile){
   const mural=tile===0,tiled=tile===2||tile===4,exit=tile>=3;
   const ax=mural?109:tiled?47:exit?147:114,ay=mural?49:tiled?23:exit?68:53;
   const dy=tiled?y-(exit?408:318):y;
   const sx=profile(tile,ax,(mural||!exit&&tiled)&&Math.floor(dy/ay)%2?1:0);
   const sy=interval(dy-1,ay),unit=1/(mural?4.95:tiled?3.32:3.65);
   const gr=mural?.361:.283,rough=mural?.772:tiled?.292:exit?.519:.695;
   const off=row*size+a,noise=row*349;
   for(let i=off;i<row*size+b;i++){
     const n=grain[(i+noise)&65535],j=i*4;
     const edge=Math.min(sx[i-off],sy),gap=1-Math.min(1,edge*unit);
     relief[i]=.48+n*.072-gap*gr-(mural&&n>.471?.132:0)-(tiled?.059*Math.max(0,1-edge*.136):0);
     O[j]=(1-gap*.24)*255+.5;O[j+1]=(rough+gap*.19+n*.1)*255+.5;O[j+2]=4;O[j+3]=255;
   }
 }
 for(let row=0;row<size;row++){
   const y=2047-2*row,v=y-1040;
   if(y<1040)band(row,0,1024,y,0);
   else if(y<1680){
     band(row,0,512,v,v>=318?2:1);
     band(row,512,1024,v,v>=408?4:3);
   }else{
     const offset=row*size;
     for(let col=0;col<size;col++){
       const glass=col>478&&col<557&&y<1982;
       const n=grain[(offset+col+row*349)&65535],j=(offset+col)*4;
       relief[offset+col]=glass?.49:.48+n*.035;
       O[j]=255;O[j+1]=((glass?.167:col<478?.791:.465)+n*.1)*255+.5;
       O[j+2]=glass?17:4;O[j+3]=255;
     }
   }
 }
 for(let y=0;y<size;y++)for(let x=0;x<size;x++){
   const i=y*size+x,j=i*4;
   const dx=(relief[i-(x?1:0)]-relief[i+(x<size-1?1:0)])*1.634;
   const dy=(relief[i-(y?size:0)]-relief[i+(y<size-1?size:0)])*1.634;
   const inv=127.5/Math.sqrt(1+dx*dx+dy*dy);
   N[j]=128+inv*dx;N[j+1]=128+inv*dy;N[j+2]=128+inv;N[j+3]=255;
 }
 const b=paint(),A=new T.CanvasTexture(b);
 A.name='街巷后墙 / 手绘与瓷砖';A.colorSpace=T.SRGBColorSpace;A.anisotropy=4;
 function linear(data,label){
   const q=new T.DataTexture(data,size,size,T.RGBAFormat);
   q.name='街巷后墙 / '+label;q.generateMipmaps=true;q.minFilter=T.LinearMipmapLinearFilter;
   q.magFilter=T.LinearFilter;q.anisotropy=4;q.needsUpdate=true;
   return q;
 }
 const orm=linear(O,'毛度与金属');
 master=new T.MeshStandardMaterial({vertexColors:true,map:A,normalMap:linear(N,'砖缝与压纹'),normalScale:new T.Vector2(.791,.791),
   roughnessMap:orm,metalnessMap:orm,roughness:1,metalness:1});
 master.name='街巷后墙 / 壁画与印刷';master.userData.finish='servicewall.pigment';master.userData.repeat=0;
 return master;
}
export function lightFinish(){
 if(!bulbs){
   bulbs=new T.MeshBasicMaterial({vertexColors:true});bulbs.name='街巷后墙 / 灯罩';
 }
 return bulbs;
}
// Printed, stamped and paper surfaces share one draw call per assembled panel.
// Distressed paper edges are physical strips instead of cut-out alpha cards.
export class Ink {
 constructor(key,lod){this.key=key;this.lod=lod;this.P=[];this.N=[];this.C=[];this.U=[];this.I=[];}
 face(key,x,y,z,w,h,rot=0,tint=0xffffff,tear=0,aspect=0){
   const [u,v,W,H]=cells[key],off=key==='mural'||key==='utility'||key==='exit'?6:3;
   const trims=aspect?Math.min(1,aspect*H/W):1,trimt=aspect?Math.min(1,W/(H*aspect)):1;
   const sx=(W-2*off)*trims,sy=(H-2*off)*trimt,ox=u+(W-sx)*.5,oy=v+(H-sy)*(aspect?.12:.5);
   const c=Math.cos(rot),s=Math.sin(rot),shade=new T.Color(tint),r=seeded((x*3981+y*3172)|0);
   const n=!this.lod&&tear?16:1;
   for(let j=0;j<=n;j++){
     const p=this.P.length/3;
     for(let side=0;side<=1;side++){
       const a=side+(side?-.037:.028)*r()**4*tear,crumple=j===0||j===n;
       const cut=crumple&&tear?(j===0?1:-1)*.071*r():0;
       const b=j/n+cut,horiz=(a-.5)*w,vert=(b-.5)*h,depth=tear*r()*.0014;
       this.P.push(x+c*horiz-s*vert,y+s*horiz+c*vert,z+depth);
       this.N.push(0,0,1);this.C.push(shade.r,shade.g,shade.b);
       this.U.push((ox+sx*a)/2048,1-(oy+sy*(1-b))/2048);
     }
     if(j)this.I.push(p-2,p-1,p,p-1,p+1,p);
   }
 }
 bake(){
   if(!this.I.length)return null;
   const g=new T.BufferGeometry();
   for(const [id,data,n] of [['position',this.P,3],['normal',this.N,3],['uv',this.U,2],['color',this.C,3]])
     g.setAttribute(id,new T.Float32BufferAttribute(data,n));
   g.setIndex(this.I);g.computeBoundingBox();g.computeBoundingSphere();g.name='服务墙 / '+this.key+' / 印刷';
   return g;
 }
}
