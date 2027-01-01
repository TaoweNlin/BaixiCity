import * as T from 'three';
import {finish} from '../../../pipeline/finish.js';
import {letterSet} from '../../../library/letters.js';
import {plan,annulus,gable,arch} from '../skyline/forms.js';
import {tiles,coatings} from '../podium/coatings.js';
import {shopGlass} from '../../blocks/skin.js';
import {chart as slots,ink} from './graphics.js';
export {seeded} from '../../../library/kit.js';
export {gable,arch};
export const pi=Math.PI,qpi=pi/2,tau=pi*2;
export const C={
  coal:0x142536,night:0x172439,dark:0x1c303b,oil:0x2c3c4e,pine:0x164e49,brass:0xe1a759,
  gold:0xffcf65,melon:0xff8e54,peach:0xffb693,ochre:0x986035,wood:0x754c39,rust:0xa75838,
  pale:0xf8eddb,wheat:0xffdaad,cream:0xffefd0,white:0xfffcf0,silk:0xe8e7e2,
  edge:0x637481,iron:0x455564,salt:0x9cb2af,silver:0xb7c3c0,tin:0xd3dfdc,gray:0x78716e,
  stone:0xbcb1a5,cinder:0x695f5a,shadow:0x40353c,glass:0x518098,light:0xffe0a8,sky:0x91d6ec,teal:0x2bbdaa
};
const matrix=new T.Matrix4(),m3=new T.Matrix3(),up=new T.Vector3(0,1,0);
const e=new T.Euler(),q=new T.Quaternion(),a=new T.Vector3(),p=new T.Vector3(),n=new T.Vector3(),rgb=new T.Color();
const stock=new Map();
function shared(key,f){
 if(!stock.has(key))stock.set(key,f());
 return stock.get(key);
}
const cube=new T.BoxGeometry(),sheet=new T.PlaneGeometry(),pod=new T.IcosahedronGeometry(.5,0);
const disk=new T.CircleGeometry(.5,22),bud=new T.OctahedronGeometry(.5);
const cylinder=(k,ratio=1,cap=true)=>shared('tube'+[k,ratio,cap],()=>new T.CylinderGeometry(.5,.5*ratio,1,k,1,!cap));
const sphere=k=>shared('sphere'+k,()=>new T.SphereGeometry(.5,k,Math.max(4,Math.round(k*.568))));
export function outline(key,points){
 return shared('cut'+key,()=>{
   const s=new T.Shape(points.map(p=>new T.Vector2(...p)));
   const g=new T.ExtrudeGeometry(s,{depth:1,bevelEnabled:false,curveSegments:1});
   g.translate(0,0,-.5);return g;
 });
}
const neon=new T.MeshStandardMaterial({vertexColors:true,roughness:.263,metalness:.216,
 emissive:0xffdeb2,emissiveIntensity:.24});
neon.name='signage.neon';
const channel=new T.MeshStandardMaterial({vertexColors:true,roughness:.351,metalness:.178,emissive:0x372718,emissiveIntensity:.22});
channel.name='signage.channel';
const materials={channel:()=>channel,body:coatings,glass:shopGlass,neon:()=>neon,print:ink};
materials.facade=()=>finish('facade',{vertexColors:true});
const ticks=['body','glass','neon','print','facade','channel'];
class Batch{
 constructor(){
   this.ops=[];this.vertices=0;this.length=0;
 }
 push(geometry,local,c,slot){
   this.ops.push({geometry,local,c,slot});this.vertices+=geometry.attributes.position.count;
   this.length+=geometry.index?.count??geometry.attributes.position.count;
 }
 bake(name){
   if(!this.vertices)return null;
   const pos=new Float32Array(this.vertices*3),norm=new Float32Array(this.vertices*3),
     color=new Float32Array(this.vertices*3),uv=new Float32Array(this.vertices*2);
   const indices=this.vertices>65535?new Uint32Array(this.length):new Uint16Array(this.length);
   let offset=0,idx=0;
   for(const {geometry:G,local:M,c,slot} of this.ops){
     const A=G.attributes;
     m3.getNormalMatrix(M);rgb.set(c);
     let ox=0,oy=0,dx=1,dy=1;
     if(typeof slot==='number'){
       ox=((slot&3)+.018)/4;oy=(3-(slot>>2)+.018)/4;dx=.964/4;dy=dx;
     }else if(slot){
       const [x,y,w,h]=slots[slot];
       const gap=slot.startsWith('room')?7:4;
       ox=(x+gap)/2048;oy=1-(y+h-gap)/2048;dx=(w-2*gap)/2048;dy=(h-2*gap)/2048;
     }
     for(let i=0;i<A.position.count;i++){
       const j=offset+i,k=3*j;
       p.fromBufferAttribute(A.position,i).applyMatrix4(M).toArray(pos,k);
       n.fromBufferAttribute(A.normal,i).applyNormalMatrix(m3).toArray(norm,k);
       rgb.toArray(color,k);
       if(slot===false){
         const side=Math.abs(n.x)>.91,flat=Math.abs(n.y)>.91;
         uv[2*j]=side?-p.z*Math.sign(n.x):flat?p.x:p.x*Math.sign(n.z);
         uv[2*j+1]=flat?-p.z*Math.sign(n.y):p.y;
       }else{
         uv[2*j]=ox+dx*Math.min(1,Math.max(0,A.uv.getX(i)));
         uv[2*j+1]=oy+dy*Math.min(1,Math.max(0,A.uv.getY(i)));
       }
     }
     if(G.index){for(const v of G.index.array)indices[idx++]=v+offset;}
     else for(let i=0;i<A.position.count;i++)indices[idx++]=offset+i;
     offset+=A.position.count;
   }
   const g=new T.BufferGeometry();g.name=name;
   for(const [attr,data,size] of [['position',pos,3],['normal',norm,3],['color',color,3],['uv',uv,2]])
     g.setAttribute(attr,new T.BufferAttribute(data,size));
   g.setIndex(new T.BufferAttribute(indices,1));g.computeBoundingBox();g.computeBoundingSphere();
   this.ops.length=0;return g;
 }
}
export class Frame{
 constructor(lod=0,parent=null,pose=new T.Matrix4()){
   this.lod=lod;this.pose=pose;
   this.batch=parent?.batch??Object.fromEntries(ticks.map(k=>[k,new Batch()]));
 }
 at(x=0,y=0,z=0,yaw=0,roll=0,pitch=0){
   const t=new T.Matrix4().makeRotationFromEuler(e.set(pitch,yaw,roll,'YXZ')).setPosition(x,y,z);
   return new Frame(this.lod,this,this.pose.clone().multiply(t));
 }
 put(g,x,y,z,w,h,d,c,m='paint',rx=0,ry=0,rz=0){
   if(!(w>0&&h>0&&d>0))throw Error('Invalid commercial detail size '+[w,h,d]);
   const rot=rx?.isQuaternion?rx:q.setFromEuler(e.set(rx,ry,rz,'YXZ'));
   const M=matrix.compose(p.set(x,y,z),rot,n.set(w,h,d)).premultiply(this.pose).clone();
   if(m==='bulb'){m='lit';c=new T.Color(c).multiplyScalar(.296);}
   const target=m==='channel'?'channel':m==='ceramic'&&this.lod!==2?'facade':m==='lit'?'neon':m==='pane'?'glass':m.startsWith('@')?'print':'body';
   const slot=target==='body'?tiles[m]:target==='print'?m.slice(1):target==='facade'?false:null;
   if(slot===undefined||target==='print'&&!slots[slot])throw Error('Unknown lanelet finish '+m);
   this.batch[target].push(g,M,c,slot);
 }
 box(x,y,z,w,h,d,c,m='paint',yaw=0,roll=0,pitch=0){
   this.put(cube,x,y,z,w,h,d,c,m,pitch,yaw,roll);
 }
 face(x,y,z,w,h,c,m='paint',yaw=0,pitch=0,roll=0){
   this.put(sheet,x,y,z,w,h,1,c,m,pitch,yaw,roll);
 }
 glass(x,y,z,w,h,yaw=0,pitch=0){this.face(x,y,z,w,h,0xffffff,'pane',yaw,pitch);}
 art(key,x,y,z,w,h,yaw=0,roll=0,c=0xffffff,rot=0){
   this.face(x,y,z,w,h,c,'@'+key,yaw,rot,roll);
 }
 card(key,x,y,z,diam,c=0xffffff){
   this.put(disk,x,y,z,diam,diam,1,c,'@'+key);
 }
 round(x,y,z,w,h,d,r,c,m='paint',yaw=0){
   this.put(plan(this.lod,r),x,y,z,w,h,d,c,m,0,yaw);
 }
 plate(x,y,z,w,h,d,r,c,m='paint',roll=0){
   this.put(plan(this.lod,r),x,y,z,w,d,h,c,m,qpi,0,roll);
 }
 ball(x,y,z,w,h,d,c,m='paint',yaw=0,roll=0,pitch=0,steps=10){
   this.put(sphere(this.lod?6:steps),x,y,z,w,h,d,c,m,pitch,yaw,roll);
 }
 gem(x,y,z,w,h,d,c,m='leaf',yaw=0,roll=0,pitch=0){
   this.put(this.lod?bud:pod,x,y,z,w,h,d,c,m,pitch,yaw,roll);
 }
 rod(x,y,z,r,h,c,m='metal',rx=0,rz=0,res=8){
   this.put(cylinder(this.lod?Math.max(5,Math.round(res*.681)):res),x,y,z,r*2,h,r*2,c,m,rx,0,rz);
 }
 cone(x,y,z,r,h,k,c,m='paint',res=10){
   this.put(cylinder(this.lod?Math.max(5,res>>1):res,k),x,y,z,2*r,h,2*r,c,m);
 }
 disc(x,y,z,r,d,c,m='metal',res=20){
   this.rod(x,y,z,r,d,c,m,qpi,0,res);
 }
 ring(x,y,z,r,d,k,c,m='metal'){
   this.put(annulus(Math.min(2,this.lod+1),k),x,y,z,2*r,d,2*r,c,m,qpi);
 }
 bezel(x,y,z,r,k,c,m='metal'){
   const g=shared('flat-rim'+k,()=>new T.RingGeometry(.5*k,.5,24));
   this.put(g,x,y,z,r*2,r*2,1,c,m);
 }
 circle(x,y,z,r,c,m='paint'){this.put(disk,x,y,z,2*r,2*r,1,c,m);}
 cut(id,points,x,y,z,w,h,d,c,m='paint',roll=0){
   this.put(outline(id,points),x,y,z,w,h,d,c,m,0,0,roll);
 }
 beam(u,v,r,c,m='metal',tube=false){
   a.set(...v).sub(p.set(...u));const L=a.length();if(L<.001)return;
   q.setFromUnitVectors(up,a.normalize());
   this.put(tube?cylinder(this.lod?4:6,1,false):cube,(u[0]+v[0])*.5,(u[1]+v[1])*.5,(u[2]+v[2])*.5,r*2,L,r*2,c,m,q);
 }
 glyph(key,x,y,z,w,h,d,c,m='lit',opts={}){
   this.put(letterSet(key,opts),x,y,z,w,h,d,c,m);
 }
 // Front-only channel light. Keep actual spacing between relief glyphs:
 // a slanted eye-level view must not expose bright sidewalls inside counters.
 lettering(text,x,y,z,width,height,depth,advance,c,weight=500){
   const glyphs=Array.from(text);
   for(let i=0;i<glyphs.length;i++)this.glyph(glyphs[i],x+(i-(glyphs.length-1)*.5)*advance,y,z,
     width,height,depth,c,'channel',{weight});
 }
 bake(label){
   return ticks.map(k=>[this.batch[k].bake('巷角小店 / '+label+' / '+k),k]).filter(([g])=>g);
 }
}
export function install(b,ops,x,y,z,sx,sy,sz,tint=0xffffff){
 for(const [g,k] of ops)b.put(g,x,y,z,sx,sy,sz,k==='body'||k==='facade'?tint:0xffffff,materials[k]());
}
