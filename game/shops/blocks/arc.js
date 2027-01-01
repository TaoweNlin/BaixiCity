import * as T from 'three';
import {PI} from '../../library/kit.js';
import {board,screenMaterial,screenInk} from './screens.js';
import {steel,silver,dark,light} from './skin.js';

const quarter=PI/4,half=PI/2,forms=new Map();
export function cornerLayout({w,d,side:s,inset=2,radius:r}){
 const cx=s*(w*.5-inset-r),cz=-inset-r,back=-d+1.157;
 const far=-s*(w*.5-inset),yaw=s*quarter;
 const straight=Math.abs(far-cx),flank=cz-back;
 const frontX=(cx+far)*.5,sideZ=(cz+back)*.5;
 function at(b,fraction=.5,extra=0){
   const ang=s*half*fraction;
   return b.at(cx+Math.sin(ang)*(r+extra),0,cz+Math.cos(ang)*(r+extra),ang)
 }
 function face(b,isSide=false,extra=0){
   return isSide?b.at(cx+s*(r+extra),0,sideZ,s*half):b.at(frontX,0,-inset+extra)
 }
 return {r,s,w,d,cx,cz,frontX,sideZ,yaw,back,far,straight,flank,inset,at,face}
}
function curved(n,caps){
 const key=n+(caps?'c':'f');if(forms.has(key))return forms.get(key);
 const p=[],uv=[],norm=[],ix=[];
 for(let j=0;j<=n;j++){
  const t=j/n,a=(t-.5)*half,x=Math.sin(a),z=Math.cos(a),i=j*2;
  for(const y of [-.5,.5]){p.push(x,y,z);norm.push(x,0,z);uv.push(t,y+.5)}
  if(j<n)ix.push(i,i+2,i+1,i+2,i+3,i+1)
 }
 if(caps)for(const s of [-1,1]){
   const base=p.length/3;
   p.push(0,s*.5,0);uv.push(.5,.5);norm.push(0,s,0);
   for(let j=0;j<=n;j++){
    const a=(j/n-.5)*half,x=Math.sin(a),z=Math.cos(a);
    p.push(x,s*.5,z);uv.push(.5+.5*x,.5+.5*z);norm.push(0,s,0);
    if(j>0){const i=base+j;if(s>0)ix.push(base,i,i+1);else ix.push(base,i+1,i)}
   }
 }
 const g=new T.BufferGeometry();g.name=caps?'转角实体':'弧形表皮';
 g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
 g.setAttribute('normal',new T.Float32BufferAttribute(norm,3));g.setIndex(ix);forms.set(key,g);return g
}
export function segment(b,q,y,h,extra,tint,mat='metal',lod=0,caps=false){
 b.put(curved([24,12,5][lod],caps),q.cx,y,q.cz,q.r+extra,h,q.r+extra,tint,mat,0,q.yaw)
}
export function curvedScreen(b,q,key,y,h,extra=.353,gain=.7,motion=true,lod=0){
 segment(b,q,y,h,extra,screenInk(key,gain,motion),screenMaterial(),lod)
}
export function roundPlate(b,q,y,h,extra,tint,mat='paint',lod=0,trim=0){
 const {r,s,back,far,cx,cz}=q,R=r+extra,X=far-s*trim,F=cz+R,B=back-trim;
 b.box((X+cx)*.5,y,(F+B)*.5,Math.abs(X-cx),h,F-B,tint,mat);
 b.box(cx+s*R*.5,y,(B+cz)*.5,R,h,cz-B,tint,mat);
 segment(b,q,y,h,extra,tint,mat,lod,true)
}
export function belt(b,q,y,h,extra,tint,mat='metal',lod=0){
 const {r,s,frontX,sideZ,straight,flank,cx,cz}=q;
 b.box(frontX,y,cz+r+extra-.044,straight+.021,h,.09,tint,mat);
 b.box(cx+s*(r+extra-.044),y,sideZ,.09,h,flank+.021,tint,mat);
 segment(b,q,y,h,extra,tint,mat,lod)
}
export function adRack(b,{key,x=0,y,z=0,w,h,lod=0,border=steel,lamp=light,lightLevel=.65,animated=false}){
 const p=b.at(x,y,z);
 p.box(0,0,0,w+.288,h+.256,.394,dark,'metal');
 board(p,key,0,0,.202,w,h,lightLevel,animated);
 if(lod===2)return;
 for(const s of [-1,1]){
   p.box(s*(w*.5+.064),0,.184,.134,h+.374,.167,border,'metal');
   p.box(0,s*(h*.5+.063),.177,w+.346,.122,.192,border,'metal');
   if(lod===0){
    p.box(0,s*(h*.5+.025),.291,w-.082,.043,.042,lamp,'lit');
    p.box(s*(w*.5-.067),0,.234,.031,h-.067,.029,lamp,'lit');
    for(const k of [-1,0,1])p.box(s*w*.411,k*h*.371,-.331,.128,.21,.547,steel,'metal')
   }
 }
}
export function blade(p,x,y,h,key,base,lod=0){
 p.box(x,y,.929,.263,h,1.441,base,'metal');
 for(const s of [-1,1]){
   board(p,key,x+s*.137,y,.938,1.346,h-.192,.516,false,s*half);
   if(!lod){
    p.box(x,y+s*(h*.5-.087),.947,.315,.166,1.496,silver,'metal');
    p.box(x,y+s*h*.341,.263,.183,.129,.644,steel,'metal');
   }
 }
 p.box(x,y,1.648,.091,h-.193,.054,light,'lit')
}
export function curvedFootprint(b,q,height){
 const {s,cx,cz,frontX,far,back,r,flank,inset}=q;
 b.solid(frontX,(-inset+back)*.5,Math.abs(far-cx),back*-1-inset,height,0,'showcase.core');
 b.solid(cx+s*r*.5,(cz+back)*.5,r,flank,height,0,'showcase.side');
 for(let j=0;j<6;j++){
   const a=j*PI/12,e=a+PI/12,t=.5*(a+e);
   b.solid(cx+s*r*Math.sin(t)*.503,cz+r*Math.cos(t)*.503,2*r*Math.sin(PI/24)+.049,r,height,0,'showcase.bend',t*s)
 }
}
let frame;
export function portal(b,{x=0,z=0,y=0,w=4,h=3.9,top=.36,lod=0,tint=0xb98747}={}){
 const p=b.at(x,y,z);
 if(!frame){
   const pos=[],uv=[],idx=[];
   const n=14;
   for(let j=0;j<=n;j++){
     const a=j/n*PI,u=Math.cos(a),v=Math.sin(a);
     for(const [r,d] of [[.5,0],[.5,1],[.464,1],[.464,0]]){pos.push(r*u,2*r*v,d);uv.push(j/n,d)}
     if(j<n)for(let k=0;k<3;k++){const i=j*4+k;idx.push(i,i+4,i+1,i+1,i+4,i+5)}
   }
   frame=new T.BufferGeometry();
   frame.setAttribute('position',new T.Float32BufferAttribute(pos,3));frame.setAttribute('uv',new T.Float32BufferAttribute(uv,2));frame.setIndex(idx);frame.computeVertexNormals()
 }
 const arch=h*top;
 p.put(frame,0,h-arch,0,w,arch,.266,tint,'metal');
 for(const s of [-1,1])p.box(s*w*.482,(h-arch)*.5,.133,w*.036,h-arch,.266,tint,'metal');
 if(!lod){
  p.box(0,h-arch,.131,w,.076,.112,tint,'metal');
  for(const a of [-.888,-.449,0,.449,.888]){
   p.line([0,h-arch,.167],[Math.sin(a)*w*.475,h-arch+Math.cos(a)*arch*.978,.166],.026,tint,'metal',true)
  }
 }
}
