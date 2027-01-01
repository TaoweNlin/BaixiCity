import * as T from 'three';
import {PI,smoke,silver,brace} from '../skyline/kit.js';

// Curved eaves and tapered tile rolls. The wall prism follows the undercroft,
// and the ridge, soffit and verge are separate from the glazed surface.
const cache=new Map();
const profile=(u,t)=>.5-t-.155*Math.sin(PI*t)+.025*t*t*t+.129*Math.pow(2*Math.abs(u),8)*t*t;
function shell(l,n,inside=false){
 const id=[l,n,+inside].join('.');
 if(cache.has(id))return cache.get(id);
 const p=[],uv=[],ix=[];
 const m=l===0?7:l===1?4:2,nx=inside?(l===0?6:2):[3*n,8,4][l];
 const vertex=(x,y,z,u,v)=>{p.push(x,y,z);uv.push(u,v);return p.length/3-1};
 function quad(a,b,c,d,reverse=false){
   if(reverse)ix.push(a,c,b,a,d,c);else ix.push(a,b,c,a,c,d);
 }
 for(const k of [-1,1]){
   const start=p.length/3;
   for(let j=0;j<=m;j++){
     const t=j/m;
     for(let i=0;i<=nx;i++){
       const u=i/nx-.5;
       const roll=inside||l>0?0:[0,.031,.024][i%3];
       const v=profile(u,t)+roll;
       const a=vertex(u,v,k*t*.5,u+.5,.5+k*.5*t);
       if(i&&j)quad(a-nx-2,a-nx-1,a,a-1,k>0);
     }
   }
   for(const s of [-1,1])for(let j=0;j<m;j++){
     const a=start+j*(nx+1)+(s>0?nx:0),b=a+nx+1;
     const c=vertex(s*.5,inside?-.565:p[3*b+1]-.098,p[3*b+2],.5+p[3*b+2],0);
     const d=vertex(s*.5,inside?-.565:p[3*a+1]-.098,p[3*a+2],.5+p[3*a+2],0);
     const e=vertex(s*.5,p[3*a+1],p[3*a+2],.5+p[3*a+2],.5+p[3*a+1]);
     const f=vertex(s*.5,p[3*b+1],p[3*b+2],.5+p[3*b+2],.5+p[3*b+1]);
     quad(e,f,c,d,s!==k);
   }
   for(let i=0;i<nx;i++){
     const a=start+m*(nx+1)+i;
     const under=u=>inside?-.565:profile(u,1)-.085;
     const u=i/nx-.5,v=(i+1)/nx-.5;
     const c=vertex(v,under(v),k*.5,v+.5,0),d=vertex(u,under(u),k*.5,u+.5,0);
     const e=vertex(u,p[a*3+1],k*.5,u+.5,1),f=vertex(v,p[3*a+4],k*.5,v+.5,1);
     quad(e,f,c,d,k>0);
   }
   const width=l?2:6;
   if(!inside)for(let j=0;j<m;j++)for(let i=0;i<width;i++){
     const P=(a,b)=>vertex(a,profile(a,b)-.085,k*.5*b,a+.5,b);
     const u=i/width-.5,v=(i+1)/width-.5,t=j/m,o=(j+1)/m;
     quad(P(u,t),P(v,t),P(v,o),P(u,o),k<0);
   }
 }
 const g=new T.BufferGeometry();
 g.setAttribute('position',new T.Float32BufferAttribute(p,3));
 g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
 g.setIndex(ix);g.computeVertexNormals();g.computeBoundingSphere();
 g.name=inside?'瓦院 / 封火墙':'瓦院 / 青釉筒瓦 '+id;
 cache.set(id,g);return g;
}
export function roof(b,l,y,w,d,h,tile=0x344e64,beam=0x5c3927,eave=.82){
 const W=w+eave*2,D=d+eave*2,n=Math.ceil(W/.316);
 b.put(shell(l,n,true),0,y+h*.382,0,w,h*.984,d,0xeacfae,'stucco');
 b.put(shell(l,n),0,y+h*.5,0,W,h,D,tile,'ceramic');
 b.rod(0,y+h+.072,0,.168,W+.358,0x536476,'ceramic',0,PI*.5);
 for(const s of [-1,1]){
   const z=s*(D*.5-.108);
   b.box(0,y-.163,s*(d*.5+.04),w+.638,.281,.295,beam,'wood');
   if(l>0)continue;
   b.rod(s*(W*.5+.058),y+h+.073,0,.229,.26,tile,'ceramic',0,PI*.5);
   if(!l)b.rod(s*(W*.5+.192),y+h+.073,0,.128,.057,silver,'metal',0,PI*.5);
   for(const side of [-1,1]){
     const N=l===0?7:4,X=side*(W*.5-.043);
     const pt=t=>[X,y+h*(.5+profile(.5,t))+.053,s*t*D*.5];
     for(let j=0;j<N;j++)brace(b,pt(j/N),pt((j+1)/N),.084,tile,'ceramic');
     if(!l)brace(b,[side*w*.5,y-.351,s*d*.5],[side*w*.5,y+.033,z],.061,beam,'wood');
   }
   if(l)continue;
   for(let j=0;j<n;j++){
     const u=(j+.5)/n-.5,x=u*W,Y=y+h*(profile(u,1)+.504);
     b.rod(x,Y,z+s*.118,.081,.098,0x53657a,'ceramic',PI*.5);
     if(j%2===0)b.box(x,Y-.267,z-s*.43,.112,.153,.937,beam,'wood',0,0,s*.155);
   }
   for(let j=1;j<=4;j++){
     const t=j/5;
     for(let k=0;k<6;k++){
       const pt=u=>[u*W,y+h*(profile(u,t)+.508),s*t*D*.5];
       brace(b,pt(k/6-.5),pt((k+1)/6-.5),.019,smoke,'ceramic');
     }
   }
 }
}

