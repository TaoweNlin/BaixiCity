import {Vector3,BufferGeometry,BufferAttribute,Color} from 'three';
import {bindGarment} from '@arcforge2/animation';

// The design table uses millimetre-calibrated drawing coordinates. Convert
// once at the seam, so the entire outfit is authored in a single rest pose.
export const K=.00196,ground=961.5,D=Math.PI/180,tau=Math.PI*2;
export const sat=v=>Math.min(1,Math.max(0,v)),mix=(a,b,u)=>a+(b-a)*u;
export const ease=n=>sat(n)**2*(3-2*sat(n));
export const ramp=(n,a,b)=>ease((n-a)/(b-a));
export const bell=n=>Math.exp(-n*n);
export const stretch=(x,g)=>Math.sign(x)*Math.abs(x)**g;
export const cloth=[.76,.28,.16],canvas=[.87,.21,.1],leather=[.3,.49,.53],metal=[.08,.81,.87],skin=[.2,.1,.1],silk=[.35,.4,.37],rubber=[.67,.24,.19];
export const dye={
 ink:0x212033,tar:0x332f38,steel:0x5e5b67,thread:0xe9cf9f,boot:0x3b3438,seal:0x211f2c,bronze:0x9a551a,
 knit:0x222b45,light:0x424967,skin:0xffddca,shade:0xe6b097,sand:0xd0af8c,sandHi:0xecd0af,sandLo:0x99775c,
 bags:0xffedd1,zip:0xb88c65,heel:0x4e4851,bib:0xf4a621,bibHi:0xffc041,apricot:0xeb721f,ochre:0xc67116,
 ocean:0x1c6b7e,deep:0x113753,foam:0xffedbc,gold:0xffb12d,aqua:0x50e9f5,silver:0xe8e1d7,
 sky:0x67cee6,white:0xfff8e9,black:0x181724
};
// Piecewise monotone cubic profiles. Prevent overshoot at sharp cuff breaks.
export function at(rows,t){
 let j=1;
 while(j<rows.length-1&&rows[j][0]<t)j++;
 const a=rows[j-1],b=rows[j],l=rows[Math.max(0,j-2)],r=rows[Math.min(rows.length-1,j+1)];
 const h=b[0]-a[0],u=sat((t-a[0])/h),w=u*u;
 const slope=(p,q)=>p*q<=0?0:2*p*q/(p+q);
 return a.slice(1).map((v,i)=>{
   const k=i+1,s=(b[k]-v)/h;
   const m=l===a?s:slope((v-l[k])/(a[0]-l[0]),s);
   const n=r===b?s:slope((r[k]-b[k])/(r[0]-b[0]),s);
   return v+(b[k]-v)*w*(3-2*u)+h*u*(1-u)*(m*(1-u)-n*u);
 });
}
export function bodyWeight(p){
 const y=(ground-p[1])*K,hip=1-ramp(y,1.08,1.23),chest=ramp(y,1.155,1.357);
 return {Hips:hip,Spine:Math.max(0,1-hip-chest),Chest:chest};
}
export const v3=(x,y,z)=>new Vector3(x,y,z);
export const rest=([x,y,z])=>v3(K*x,K*(ground-y),K*z);
export const sheet=p=>[p.x/K,ground-p.y/K,p.z/K];
export const blend=(a,b,t)=>a.map((v,k)=>mix(v,b[k],t));
export const offset=(a,b,q=1)=>a.map((x,i)=>x+q*b[i]);
export const vec=(a,b)=>a.map((x,i)=>x-b[i]);
export const scale=(p,t)=>p.map(q=>q*t);
const rgb=new Color();
const colorMap=new Map();
function tone(name){
 const key=dye[name]??name;
 if(!colorMap.has(key)){
   if(typeof key!=='number')throw Error('Unknown garment colour '+name);
   colorMap.set(key,rgb.setHex(key).toArray());
 }
 return colorMap.get(key);
}
export class Pattern{
 constructor(rig){
   this.rig=rig;
   this.joints=Object.fromEntries(rig.skeleton.bones.map((b,i)=>[b.name,i]));
   this.transforms=rig.skeleton.boneInverses.map(m=>m.clone().invert());
   this.points=[];this.colors=[];this.bones=[];this.weights=[];this.faces=[];this.finish=[];this.zone=[];
 }
 local(bone,[x,y,z]){
   return sheet(v3(x*K,y*K,z*K).applyMatrix4(this.transforms[this.joints[bone]]));
 }
 get count(){return this.points.length/3}
 vertex(p,binding,tint,material,region,level=1,ao=0){
   const [x,y,z]=p;
   this.points.push(x*K,(ground-y)*K,z*K);
   const [r,g,b]=tone(tint);
   this.colors.push(r*level,g*level,b*level);
   this.finish.push(material[0],material[1],material[2],ao);this.zone.push(region);
   if(typeof binding==='string'){
     const id=this.joints[binding];
     if(id===undefined)throw Error('No joint '+binding);
     this.bones.push(id,0,0,0);this.weights.push(1,0,0,0);
   }else{
     let n=0,sum=0;
     for(const k in binding)if(binding[k]>0){
       if(this.joints[k]===undefined)throw Error('No joint '+k);
       this.bones.push(this.joints[k]);this.weights.push(binding[k]);
       n++;sum+=binding[k];
     }
     if(!n||n>4)throw Error('Invalid skin weights');
     if(Math.abs(sum-1)>1e-6)for(let j=1;j<=n;j++)this.weights[this.weights.length-j]/=sum;
     for(let j=n;j<4;j++){this.bones.push(0);this.weights.push(0)}
   }
 }
 // U follows the hem. V runs down the grain. Closed sections wrap the
 // actual triangle indices so a specular seam cannot appear at the back.
 patch(nx,ny,point,tint,bind=bodyWeight,mat=cloth,options={}){
   const {flip=false,loop=false,zone=0,shade,ao}=options;
   const first=this.count,nx1=loop?nx:nx+1;
   const fn=typeof bind==='function',map=typeof tint==='function';
   for(let j=0;j<=ny;j++)for(let i=0;i<nx1;i++){
     const u=i/nx,v=j/ny,p=point(u,v,i,j);
     this.vertex(p,fn?bind(p,u,v):bind,map?tint(p,u,v):tint,mat,zone,shade?.(p,u,v)??1,ao?.(p,u,v)??0);
     if(j>0&&(i||loop)){
       const d=first+j*nx1+i,c=i?d-1:d+nx1-1,b=d-nx1,a=c-nx1;
       if(flip)this.faces.push(a,b,c,c,b,d);
       else this.faces.push(a,c,b,c,d,b);
     }
   }
   return [first,this.count];
 }
 // Centreline in sheet space. Construct the transverse frame by parallel
 // transport along each rising seam. No world-axis switch at corners.
 cord(path,radius,key,bone=bodyWeight,mat=leather,zone=0,n=6){
   const curve=path.map(p=>rest(p)),frames=[];
   let across=v3(0,0,1);
   for(let j=0;j<curve.length;j++){
     const tan=curve[Math.min(j+1,curve.length-1)].clone().sub(curve[Math.max(0,j-1)]).normalize();
     if(Math.abs(across.dot(tan))>.98)across=Math.abs(tan.x)<.92?v3(1,0,0):v3(0,1,0);
     const side=across.clone().cross(tan).normalize();
     across=tan.clone().cross(side).normalize();
     frames.push([across,side]);
   }
   this.patch(n,curve.length-1,(u,v,i,j)=>{
     const a=tau*u,r=K*(typeof radius==='function'?radius(v):radius);
     return sheet(curve[j].clone().addScaledVector(frames[j][0],Math.cos(a)*r).addScaledVector(frames[j][1],Math.sin(a)*r));
   },key,bone,mat,{loop:true,zone});
 }
 // Rounded rectangular volumes in a local frame. The work belt, buckle
 // parts, protective panels and pocket flaps use the same rolled edges.
 pad(frame,centre,size,key,bone=bodyWeight,mat=leather,shape=.24,zone=0,n=16){
   this.patch(n,8,(u,v)=>{
     const a=tau*u,b=(.5-v)*Math.PI*.999;
     const co=v===0||v===1?0:stretch(Math.cos(b),shape);
     return frame([centre[0]+size[0]*stretch(Math.sin(a),shape)*co,centre[1]-size[1]*stretch(Math.sin(b),shape),
       centre[2]+size[2]*stretch(Math.cos(a),shape)*co]);
   },key,bone,mat,{loop:true,zone});
 }
 mount(name,edge=true){
   const g=new BufferGeometry();
   for(const [channel,values,width,Type] of [
     ['position',this.points,3],['skinIndex',this.bones,4,Uint8Array],['skinWeight',this.weights,4],
     ['color',this.colors,3],['finish',this.finish,4],['drapeZone',this.zone,1,Uint8Array]
   ])g.setAttribute(channel,new BufferAttribute(new (Type??Float32Array)(values),width));
   g.setIndex(this.faces);g.computeVertexNormals();
   return bindGarment(this.rig,g,{name,edge:edge?this.rig.mats.edge:null});
 }
}
export const line=(n,cb)=>Array.from({length:n+1},(_,i)=>cb(i/n));
