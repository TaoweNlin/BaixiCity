import * as T from 'three';
import {PI,TAU,brace,drum,ring} from '../skyline/kit.js';
import {annulus,lantern} from '../skyline/forms.js';
import {glowTube} from '../../../library/letters.js';
import {patch} from '../waterfront/geometry.js';
import {stellarEnamel} from './material.js';
import {lipPoint,surfaceY} from './site.js';
const chalk=0xf3f3e9,porcelain=0xe3e9df,metal=0xa8c2c6,blue=0x1b4c5c,teal=0x31787a,light=0x8dede7,
 gold=0xe0ad6a,copper=0x9e6143,pearl=0xffdfa1,sun=0xffb960,ink=0x193349;
export const centre=4.283;
function wing(b,l,sign){
 const n=[28,16,9][l],m=[8,4,2][l];
 const layer=(name,N,M,fn,direction,c,mat)=>{
   const shape=patch('潮轮 / 浪翼 '+name+'/'+sign,N,M,fn,direction);
   b.put(shape,0,0,0,1,1,1,c,mat);
 };
 layer('顶',m,n,(u,v)=>lipPoint(sign,u,v*2-1),[0,1,0],porcelain,'paint');
 layer('腹',m,n,(u,v)=>lipPoint(sign,u,v*2-1,1),[0,-1,0],teal,'metal');
 for(const face of [-1,1]){
   const side=(name,a,z,c,mat,out=0)=>{
     layer(name+'.'+face,1,n,(u,v)=>{
       const q=lipPoint(sign,u,face,a+(z-a)*v);
       q[2]+=out*face;return q;
     },[0,0,face],c,mat);
   };
   side('白壳',0,.753,chalk,'paint');
   side('铜线',.751,.858,gold,'brass');
   side('蓝鳍',.856,1,blue,'metal');
   if(l<2){
     side('内灯',.819,.853,pearl,glowTube(),.013);
     side('翻边',.003,.087,metal,'metal',.019);
     layer('槽口'+face,1,n,(u,v)=>{
       const q=lipPoint(sign,u,face*(.813+.161*v));
       q[1]+=.014;return q;
     },[0,1,0],0x449b9f,'glass');
   }
 }
 for(const k of [0,1])layer('端盖'+k,m,2,(u,v)=>lipPoint(sign,k,v*2-1,u),
   [sign*(2*k-1),0,0],k?gold:blue,'brass');
 if(!l){
   for(const k of [-1,1]){
     layer('弦'+k,1,n,(u,v)=>{
       const p=lipPoint(sign,u,k*(.491+.034*v));p[1]+=.019;return p;
     },[0,1,0],gold,'brass');
     for(const t of [.168,.442,.746,.971]){
       const a=lipPoint(sign,t,k,.281);
       b.rod(a[0],a[1],a[2]+k*.009,.041,.071,gold,'brass',PI/2);
     }
   }
 }
 // Cast white ribs carry the rising lips. The inner profile blends into
 // the foundation rather than leaving an unsupported horizontal weir.
 const rib=(u,v,depth)=>{
   const top=lipPoint(sign,.506,0,1),lift=u*u;
   const x=sign*(.529+1.214*u+1.389*lift+(.488+.227*u)*v);
   const y=.314+(top[1]-.211)*u;
   const z=sign*(.151+.316*Math.sin(PI*u))+depth*(.546-.201*u);
   return [x,y,z];
 };
 for(const k of [-1,1]){
   layer('骨外'+k,1,l?6:12,(u,v)=>rib(u,v-.5,k),[0,0,k],chalk,'paint');
   layer('骨梁'+k,1,l?6:12,(u,v)=>rib(u,k*.5,v*2-1),[k*sign,-k*.22,0],gold,'brass');
 }
}
const globes=new Map();
function globe(b,l,x,y,z,r,c,mat){
 const n=r>.511?[40,24,13][l]:[15,10,7][l];
 if(!globes.has(n))globes.set(n,new T.SphereGeometry(.5,n,Math.max(6,n*.63|0)));
 b.put(globes.get(n),x,y,z,r*2,r*2,r*2,c,mat);
}
function greatCircle(b,l){
 const p=b.at(0,centre,0,-.181);
 const arc=(r,d,ratio,c,m,z=0)=>{
   p.put(annulus(Math.min(1,l),ratio),0,0,z,2*r,d,2*r,c,m,PI*.5);
 };
 arc(2.918,.347,.908,gold,'brass');
 arc(2.663,.274,.965,blue,'metal');
 if(l===2)arc(2.925,.366,.978,pearl,glowTube());
 if(l<2){
   for(const k of [-1,1]){
     arc(2.901,.06,.983,pearl,glowTube(),k*.176);
     arc(2.753,.048,.986,copper,'metal',k*.176);
     arc(2.638,.031,.986,light,'lit',k*.141);
   }
   for(let i=0;i<24;i++){
     const a=i*TAU/24,major=i%6===0;
     p.box(Math.sin(a)*2.761,Math.cos(a)*2.761,0,major?.116:.054,major?.427:.169,.419,major?chalk:metal,major?'paint':'metal',0,-a);
     if(!l&&major)for(const k of [-1,1])p.rod(2.757*Math.sin(a),2.757*Math.cos(a),k*.234,.063,.041,gold,'brass',PI/2);
   }
 }
 // The central globe is carried between the two tips of a slightly tilted
 // brass axis. One short counterweight runs below the plate of the sun.
 const angle=.381;
 p.rod(0,0,0,.066,5.441,gold,'brass',0,-angle);
 for(const k of [-1,1]){
   const x=k*Math.sin(angle),y=k*Math.cos(angle);
   p.rod(1.591*x,1.591*y,0,.143,.893,teal,'metal',0,-angle);
   p.rod(.972*x,.972*y,0,.269,.062,gold,'brass',0,-angle);
   if(!l){
     for(let j=0;j<3;j++){
       const d=1.773+j*.127;
       p.rod(d*x,d*y,0,.159,.048,chalk,'metal',0,-angle);
     }
   }
 }
 globe(p,l,0,0,0,1.037,0xffffff,stellarEnamel());
 if(l<2){
   p.anchor('light',0,.019,.981,0,{color:0xffb362,power:3.329,reach:3.996,fixture:'neon'});
   p.anchor('light',0,.019,-.981,PI,{color:0xffb362,power:2.112,reach:3.959,fixture:'neon'});
 }
}
export const tilt=new T.Quaternion().setFromEuler(new T.Euler(0,-.181,-.381,'YXZ'));
export function angleAt(t,seed){
 const phase=(seed%379)*.183;
 return 1.094+.516*Math.sin(.204*t+phase)+.098*Math.sin(.419*t+.258*phase);
}
export function armature(b,l){
 // Local Y is the bronze spindle, held by both tips of the stationary
 // meridian. A second axle joins the two orbits at the equatorial nodes.
 const radius=2.269;
 b.put(annulus(l,.937),0,0,0,2*radius,.118,2*radius,porcelain,'paint',PI/2);
 b.put(annulus(l,.982),0,0,0,2*radius+.014,.154,2*radius+.014,gold,'brass',PI/2);
 for(const k of [-1,1]){
   b.rod(0,k*2.193,0,.192,.241,teal,'metal');
   b.rod(0,k*2.367,0,.119,.187,gold,'brass');
 }
 const inner=1.761,bearing=.432;
 b.put(annulus(l===2?2:1,.949),0,0,0,2*inner,.081,2*inner,copper,'brass',bearing);
 for(const k of [-1,1]){
   b.rod(1.942*k,0,0,.062,.679,metal,'metal',0,PI/2);
   b.rod(1.734*k,0,0,.131,.211,teal,'metal',0,PI/2);
   b.rod(2.147*k,0,0,.123,.277,gold,'brass',0,PI/2);
 }
 for(const [k,a] of [1.033,3.842].entries()){
   const pos=new T.Vector3(radius*.964*Math.sin(a),-radius*.964*Math.cos(a),0);
   globe(b,l,pos.x,pos.y,pos.z,k?.187:.263,k?gold:porcelain,k?'brass':'paint');
   if(!l)b.put(annulus(1,.896),pos.x,pos.y,pos.z,k?.591:.771,.049,k?.591:.771,gold,'brass',.269,0,-.343);
 }
 if(l===2)return;
 const orbit=new T.Vector3(0,0,inner*.969).applyAxisAngle(new T.Vector3(1,0,0),bearing);
 b.put(annulus(1,.977),0,0,0,2*inner+.013,.092,2*inner+.013,pearl,'lit',bearing);
 globe(b,1,orbit.x,orbit.y,orbit.z,.134,pearl,'lit');
}
export function monument(b,l){
 drum(b,l,0,.356,0,4.743,.306,3.491,ink,'ribs');
 ring(b,l,0,.506,0,4.598,.19,3.316,metal,'metal',.824);
 drum(b,l,0,.614,0,3.991,.189,2.663,gold,'brass');
 b.put(lantern('潮轮 / 腰'+l,[[0,1],[.21,.798],[.681,.447],[.837,.517],[1,.578]],l===2?9:22),
       0,1.08,0,3.496,.988,2.281,chalk,'paint');
 drum(b,l,0,1.546,0,1.947,.196,1.329,blue,'metal');
 if(l<2){
   ring(b,l,0,.431,0,4.789,.061,3.551,light,'lit',.921);
   drum(b,l,0,1.679,0,1.683,.113,1.287,gold,'brass');
 }
 for(const k of [-1,1]){
   wing(b,l,k);
   if(l<2)b.anchor('light',k*5.67,.391,.562*k,k<0?0:PI,
     {fixture:'street',tilt:2.874,power:4.347,reach:6.044,color:0xffd3a0});
 }
 greatCircle(b,l);
}
