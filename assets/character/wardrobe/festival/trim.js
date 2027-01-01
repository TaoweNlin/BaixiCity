import {at,tau,offset,mix,stretch,line,bell,v3,rest,sheet,K} from '../tide/pattern.js';
import {red,garnet,ivory,flax,gold,bronze,ruby,gilt,fur,sash,velvet} from './silk.js';
const {sin,cos,PI}=Math;
export const sides=[-1,1],side=s=>s<0?'Right':'Left';
export const same=p=>p;
export const rail=(rows,n=20)=>line(n,v=>at(rows,mix(rows[0][0],rows.at(-1)[0],v)));
export const arc=(c,r,k=18,depth=0)=>line(k,v=>[c[0]+r[0]*sin(v*tau),c[1]+r[1]*cos(v*tau),c[2]+depth*sin(v*tau)]);
export function jewel(b,c,r,tint=gold,bone='Hips',mat=gilt,n=10,map=same,e=1){
 const [x,y,z]=c,[w,h,d]=Array.isArray(r)?r:[r,r,r];
 b.patch(n,Math.max(5,Math.round(n*.61)),(u,v)=>{
   const a=tau*u,f=(v-.5)*PI,q=stretch(cos(f),e);
   return map([x+w*stretch(sin(a),e)*q,y+h*stretch(sin(f),e),z+d*stretch(cos(a),e)*q]);
 },tint,bone,mat,{loop:true,zone:3,shade:(p,u,v)=>1.023-.23*v+.15*bell((v-.42)/.13)});
}

// A round, rolled-edged Chinese knot with alternating over and under passes.
// Local X points along the ornament, local Z toward the viewer.
export function knot(b,map,bone,size=1,petals=4){
 const thread=(u,a,k)=>{
   const s=sin(PI*u),r=1.35+14*s,w=4.4*sin(tau*u)*(.6+.5*s);
   return map([size*(r*cos(a)-w*sin(a)),size*(r*sin(a)+w*cos(a)),size*(.4+.93*sin(tau*u+k*PI)+.65*s)]);
 };
 for(let j=0;j<petals;j++){
   const a=j*PI/2;
   b.cord(line(16,v=>thread(v,a,j)),2.02*size,j%2?red:0xe32726,bone,sash,3);
 }
 jewel(b,[0,0,2*size],[4.4*size,4.4*size,3.8*size],ruby,bone,sash,9,map);
 jewel(b,[0,0,5*size],2.08*size,gold,bone,gilt,8,map);
}
export function bowKnot(b,map,bone,size=1){
 for(const s of sides){
   b.cord(line(16,t=>{
     const x=sin(t*PI),a=sin(t*tau);
     return map([s*(1+16*x)*size,(-2*x+5.3*a)*size,(2*x-.6*a)*size]);
   }),2.06*size,red,bone,sash,3);
 }
 jewel(b,[0,0,2.2*size],[4.6*size,4.4*size,3.6*size],ruby,bone,sash,10,map);
 jewel(b,[0,-.8*size,4.6*size],1.56*size,flax,bone,gilt,8,map);
}
export function fringe(b,start,bone,length=42,width=6,color=red,dx=0,dz=0){
 const atY=(x,y,z)=>offset(start,[x+dx*y/length,y,z+dz*y/length]);
 jewel(b,start,width*.71,gold,bone,gilt,10);
 const top=Math.min(length*.28,width*1.43);
 b.cord([atY(0,0,0),atY(0,top+.5,0)],width*.39,ruby,bone,sash,3,8);
 b.cord([atY(0,top-2,0),atY(0,top,0)],width*.69,flax,bone,gilt,3,10);
 b.patch(24,8,(u,v)=>{
   const a=tau*u,bristles=1+.043*sin(a*9+v*.87)+.026*cos(a*6+v*.54);
   const r=width*(.48+.54*v+.043*sin(3*PI*v))*bristles;
   return atY(r*sin(a),mix(top,length,v)+v*v*(.45*cos(a*3)+.56*sin(a*10)),r*cos(a));
 },color,bone,sash,{loop:true,zone:3,shade:(p,u,v)=>.72+.28*sin(PI*v)+.19*sin(tau*9*u-.71*v)-.27*bell(v/.17)});
 b.patch(12,1,(u,v)=>atY(width*v*sin(u*tau),length-.5*(1-v),width*v*cos(u*tau)),
   color===red?garnet:bronze,bone,velvet,{loop:true,zone:3});
}
// A three-strand rope. Its continuous transported frame follows the cable
// instead of turning with the sheet view.
export function braid(b,track,r,bone,turns=5){
 const nodes=track.map(rest),frames=[];
 let up=v3(0,0,1);
 for(let j=0;j<nodes.length;j++){
   const t=nodes[Math.min(nodes.length-1,j+1)].clone().sub(nodes[Math.max(0,j-1)]).normalize();
   if(Math.abs(up.dot(t))>.961)up=v3(0,1,0);
   const cross=up.clone().cross(t).normalize();
   up=t.clone().cross(cross).normalize();frames.push([up,cross]);
 }
 for(let k=0;k<3;k++){
   const path=nodes.map((p,i)=>{
     const angle=(i/(nodes.length-1)*turns+k/3)*tau;
     return sheet(p.clone().addScaledVector(frames[i][0],r*K*.48*cos(angle))
       .addScaledVector(frames[i][1],r*K*.48*sin(angle)));
   });
   b.cord(path,r*.565,[0xfff5de,0xf6dab2,0xffefd2][k],bone,fur,3,5);
 }
}
// The wool trim has a soft base tube and separate swept ridges. Keep the
// ridges in the same surface, with a diagonal lean along the growing hairs.
export function fleece(b,path,r,bone,tufts=18){
 const p=path.map(rest),frames=[];
 let n=v3(0,0,1);
 for(let i=0;i<p.length;i++){
   const t=p[Math.min(i+1,p.length-1)].clone().sub(p[Math.max(i-1,0)]).normalize();
   if(Math.abs(t.dot(n))>.976)n=Math.abs(t.y)<.8?v3(0,1,0):v3(1,0,0);
   const v=n.clone().cross(t).normalize();
   n=t.clone().cross(v).normalize();frames.push([n,v]);
 }
 const wave=(u,v)=>tau*tufts*v+1.6*sin(u*tau)+.36*sin(v*9*PI)+.67*sin(v*26);
 b.patch(14,p.length-1,(u,v,i,j)=>{
   const a=u*tau,phase=wave(u,v);
   const radius=(typeof r==='function'?r(v):r)*K*(.972+.066*cos(phase)+.031*sin(phase*1.91)+.058*sin(3*a+10*v));
   return sheet(p[j].clone().addScaledVector(frames[j][0],radius*cos(a)).addScaledVector(frames[j][1],radius*sin(a)));
 },ivory,bone,fur,{loop:true,zone:3,shade:(p,u,v)=>.968+.071*cos(wave(u,v))+.052*cos(2*wave(u,v))});
}
export function frog(b,base,bone,size=1,angle=0){
 const map=([x,y,z])=>base(size*(x*cos(angle)-y*sin(angle)),size*(y*cos(angle)+x*sin(angle)),size*z);
 for(const s of sides){
   b.cord(line(11,t=>map([s*(1+8*sin(t*PI)),2.7*sin(t*tau),.7+.71*sin(t*PI)])),
      1.51*size,ruby,bone,sash,3,5);
   jewel(b,[s*8.1,0,.9],[2.8,3,2.7],red,bone,sash,7,map);
 }
 jewel(b,[0,0,1.54],2.17,red,bone,sash,7,map);
}
