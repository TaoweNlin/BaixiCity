import {PI} from '../../../library/kit.js';
export const fountainSpec=Object.freeze({
 title:'潮轮 · 海风广场',w:19.6,d:12.8,h:7.38,seatHeight:.463,water:.294,levels:3,
 seats:10
});
export const surfaceY=fountainSpec.water;
export const corner=4.86,cx=fountainSpec.w*.5-corner,cz=fountainSpec.d*.5-corner;
export const desk=.463;
export const seats=Object.freeze([
 ...[-3.39,-1.13,1.13,3.39].map(x=>[x,6.108,0]),
 ...[-3.39,-1.13,1.13,3.39].map(x=>[x,-6.108,PI]),
 [9.506,0,PI*.5],[-9.506,0,-PI*.5]
]);
const centres=[[cx,cz],[cx,-cz],[-cx,-cz],[-cx,cz]];
export function contour(t,inset=0){
 const x=((t%1)+1)%1*8,j=Math.floor(x*.5),v=x-j*2;
 const q=centres[j],next=centres[(j+1)%4];
 const a=(j+Math.min(1,v))*PI*.5,normal=[Math.sin(a),Math.cos(a)];
 const k=Math.max(v-1,0),r=corner-inset;
 return {x:q[0]+(next[0]-q[0])*k+r*normal[0],z:q[1]+(next[1]-q[1])*k+r*normal[1],a,n:normal};
}
export function lipPoint(side,u,v,depth=0){
 // The top, flutes, soffit and spill edge share one formula. The pressure
 // trough tapers from the central stem to the windward fin.
 const a=Math.sin(u*PI),curl=u*u*u;
 const y=1.112+(1.723+.213*side)*Math.pow(Math.sin(PI*.5*u),.828)+1.959*curl*curl+.237*a;
 const thickness=.698+.241*a-.425*curl*u;
 const centre=side*(.82-1.431*u+.214*Math.sin(1.223*PI*u)-.371*curl*u);
 const radius=(1.348-.814*u+.217*a)*(1-.773*curl*curl);
 const X=side*(.516+6.147*u+.461*a-.657*curl*curl+.119*a*v*v-.346*depth*(1-.611*u));
 const Y=y+(.158+.176*curl)*side*v+.148*(1-v*v)*a-depth*thickness;
 const Z=centre+radius*(1-.319*depth)*v;
 return [X,Y,Z];
}
export function spill(side,face,u){
 const s=face===1?.211+.717*u:.251+.633*u;
 const P=lipPoint(side,s,face);
 const zSpeed=face*(1.143+.527*Math.sin(PI*u)+.209*side*Math.cos(PI*u));
 const xSpeed=side*(.113+.459*u);
 const T=Math.sqrt(2*Math.max(.01,P[1]-surfaceY)/9.81);
 return {source:P,velocity:[xSpeed,0,zSpeed],T};
}
export function fall(record,v){
 const p=record.source,a=record.velocity,t=record.T*v;
 return [p[0]+a[0]*t,p[1]+a[1]*t-4.905*t*t,p[2]+a[2]*t];
}
export function jetPoints(){
 const arcs=[];
 for(const s of [-1,1]){
   for(let j=0;j<5;j++){
     const x=(j-2)*1.391,k=1-Math.abs(j-2)*.38;
     arcs.push({side:s,x,z:4.543*s,tx:x*.857,tz:2.324*s,height:.57+.654*k,group:Math.abs(j-2)%2});
   }
   for(const offset of [-1.413,0,1.413])arcs.push({
     side:s,x:s*(8.319-.159*Math.abs(offset)),z:offset,tx:5.811*s,tz:offset*.691,
     height:offset===0?1.722:1.412,group:offset===0?1:0
   });
 }
 return arcs;
}
export function throwJet(q){
 const rise=Math.sqrt(2*9.81*q.height),nozzle=.057,T=(rise+Math.sqrt(rise*rise+2*9.81*nozzle))/9.81;
 return {source:[q.x,nozzle,q.z],velocity:[(q.tx-q.x)/T,rise,(q.tz-q.z)/T],T};
}
