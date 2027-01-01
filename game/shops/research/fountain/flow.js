import * as T from 'three';
import {PI,TAU,seeded} from '../../../library/kit.js';
import {surfaceY,contour,spill,fall,jetPoints,throwJet} from './site.js';
import {waterMaterial} from './material.js';

// Geometry holds ballistic trajectories. Vertex channels contain the surface
// role, flight time and phase. The GPU advects visible capillaries through
// each trajectory in seconds rather than scrolling one image down a quad.
class WaterMesh{
 constructor(){this.xyz=[];this.st=[];this.data=[];this.tri=[];}
 point(position,uv,role,duration=0,phase=0){
   const i=this.xyz.length/3;
   this.xyz.push(...position);this.st.push(...uv);this.data.push(role/8,duration,phase);
   return i;
 }
 grid(m,n,role,evaluate,invert=false){
   for(let j=0;j<=n;j++)for(let k=0;k<=m;k++){
     const u=k/m,v=j/n,args=evaluate(u,v),i=this.point(args[0],args[3]??[u,v],role,args[1],args[2]);
     if(j&&k){
       const a=i-m-2,b=a+1,c=i,d=i-1;
       if(invert)this.tri.push(a,c,b,a,d,c);else this.tri.push(a,b,c,a,c,d);
     }
   }
 }
 disk(n,y,r){
   const o=this.point([0,y,0],[0,0],0,0,0);
   for(let i=0;i<n;i++){
     const p=contour(i/n,r);
     this.point([p.x,y,p.z],[p.x,p.z],0,1,0);
     this.tri.push(o,o+1+i,o+1+(i+1)%n);
   }
 }
 bake(name){
   const g=new T.BufferGeometry();
   g.name='潮轮 / '+name;
   g.setAttribute('position',new T.Float32BufferAttribute(this.xyz,3));
   g.setAttribute('uv',new T.Float32BufferAttribute(this.st,2));
   g.setAttribute('color',new T.Float32BufferAttribute(this.data,3));
   g.setIndex(this.tri);g.computeVertexNormals();g.computeBoundingBox();g.computeBoundingSphere();
   return g;
 }
}
const cache=new Map();
function cooked(id,emit){
 if(!cache.has(id)){const m=new WaterMesh();emit(m);cache.set(id,m.bake(id));}
 return cache.get(id);
}
function drops(m,record,phase,width,n,mode=4){
 const vx=record.velocity[0],vz=record.velocity[2],mag=Math.max(.001,Math.hypot(vx,vz));
 const dx=-vz/mag,dz=vx/mag;
 m.grid(1,n,mode,(u,v)=>{
   const q=fall(record,v),r=(u-.5)*width*(1-.49*v);
   return [[q[0]+dx*r,q[1],q[2]+dz*r],record.T,phase];
 });
}
function burst(m,q,r,count,length){
 for(let i=0;i<count;i++){
   const a=TAU*(i+r()*.361)/count,h=.71+1.613*r(),v=.34+r()*1.44;
   const record={source:[q[0],surfaceY+.018,q[2]],velocity:[Math.sin(a)*v,h*length,Math.cos(a)*v],T:2*h*length/9.81};
   drops(m,record,r(),.024+r()*.039,6);
 }
}
function curtains(m,l){
 const r=seeded(28177),rows=[16,10,6][l],columns=[36,21,10][l];
 for(const edge of [-1,1])for(const side of [-1,1]){
   const phase=r();
   m.grid(columns,rows,1,(u,v)=>{
     const data=spill(side,edge,u),q=fall(data,v);
     // A small scallop at the lower edge scatters the reflection. Its
     // amplitude vanishes at the lip, so there is no detached leading edge.
     q[2]+=v*v*(.026*Math.sin(u*27.13+phase)+.017*Math.cos(u*58.1));
     return [q,data.T,phase];
   },side===edge);
   m.grid(columns,4,3,(u,v)=>{
     const q=fall(spill(side,edge,u),1),d=(v-.5)*1.167;
     q[2]+=d;q[1]=surfaceY+.02+.063*(1-Math.abs(d)*1.613)*(1+.233*Math.sin(19.14*u));
     return [q,.76,phase];
   });
   if(l===2)continue;
   const count=l?6:17;
   for(let i=0;i<count;i++){
     const u=(i+.174+.526*r())/count,d=spill(side,edge,u);
     // Fine runnels peel away from the moving sheet under their own
     // slightly different launch velocity. Their impacts seed the spray.
     d.velocity[2]+=edge*(.09+.323*r());d.velocity[0]+=side*(.16*r()-.082);
     drops(m,d,r(),.015+r()*.027,rows,i%2?4:6);
     const q=fall(d,1);
     burst(m,q,r,l?1:3,.869+.541*r());
   }
 }
}
function jet(m,q,l,seed){
 const d=throwJet(q),sides=[6,4,3][l],samples=[17,11,7][l],v=d.velocity;
 const A=new T.Vector3(v[2],0,-v[0]).normalize(),B=new T.Vector3(),tangent=new T.Vector3();
 const baseRadius=q.group?.051:.039;
 m.grid(sides,samples,2,(u,k)=>{
   const p=fall(d,k),radius=baseRadius*(.811+.239*Math.cos(2.915*k));
   tangent.set(v[0],v[1]-9.81*d.T*k,v[2]).normalize();B.crossVectors(tangent,A).normalize();
   const ca=Math.cos(TAU*u)*radius,sa=Math.sin(TAU*u)*radius;
   return [[p[0]+ca*A.x+sa*B.x,p[1]+ca*A.y+sa*B.y,p[2]+ca*A.z+sa*B.z],d.T,seed];
 });
 if(l===2)return;
 const fan=seeded(Math.floor(seed*9778982));
 for(let j=0;j<(l?1:3);j++){
   const sample=throwJet(q);sample.velocity[0]+=(fan()-.5)*.37;sample.velocity[2]+=(fan()-.5)*.396;
   const h=1.023+.064*fan();sample.velocity[1]*=h;sample.T*=h;
   drops(m,sample,fan(),.017+.011*fan(),samples);
 }
}
function splashback(m,l){
 const rand=seeded(65331);
 for(const q of jetPoints()){
   m.grid(5,4,5,(u,v)=>{
     const a=(u-.5)*1.283,b=(v-.5)*1.419;
     return [[q.tx+a,surfaceY+.021+.039*Math.cos(a*6),q.tz+b],.5,.23+q.group*.14];
   });
   if(!l)burst(m,[q.tx,surfaceY,q.tz],rand,3,.887);
 }
}
const add=(b,g,m,y=0)=>b.put(g,0,y,0,1,1,1,0xffffff,waterMaterial(m));
export function waterLayers(b,l){
 const points=[112,72,40][l];
 add(b,cooked('青釉池底'+l,m=>m.disk(points,.081,.684)),'bed');
 add(b,cooked('折射水面'+l,m=>m.disk(points,surfaceY,.68)),'pool');
 add(b,cooked('水幕'+l,m=>{curtains(m,l);if(l<2)splashback(m,l);}),'flow');
}
export function fountains(b,l,group,y=surfaceY){
 const mesh=cooked('拱泉'+l+'.'+group,m=>{
   const r=seeded(138611+group);
   for(const q of jetPoints())if(q.group===group)jet(m,q,l,r());
 });
 add(b,mesh,'flow',y);
}
