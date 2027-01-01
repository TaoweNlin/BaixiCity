import {BufferGeometry,BufferAttribute,Color,Vector3,DynamicDrawUsage} from 'three';
import {bindGarment} from '@arcforge2/animation';
import {moonMaterial} from './light.js';

export const K=.00196,F=961.5,D=Math.PI/180;
export const V=(...p)=>new Vector3(...p);
export const mix=(a,b,k)=>a+(b-a)*k;
export const sat=x=>Math.min(1,Math.max(0,x));
export const fade=x=>sat(x)**2*(3-2*sat(x));
export const blend=(a,b,k)=>a.map((x,i)=>mix(x,b[i],k));
export const signed=(x,p=.9)=>Math.sign(x)*Math.abs(x)**p;
export const ring=(u,n=1)=>2*Math.PI*n*u;
export const bez=(a,b,c,d,t)=>blend(blend(blend(a,b,t),blend(b,c,t),t),blend(blend(b,c,t),blend(c,d,t),t),t);
export function profile(keys){
 // Hermite sections with a local slope limiter around hems and ridges.
 const d=keys.map((a,i)=>{
   const b=keys[i-1],c=keys[i+1];
   return a.slice(1).map((x,j)=>{
     const up=b?(x-b[j+1])/(a[0]-b[0]):0,dn=c?(c[j+1]-x)/(c[0]-a[0]):0;
     return !b?dn:!c?up:up*dn<=0?0:2*up*dn/(up+dn);
   });
 });
 return value=>{
   let i=0;
   while(i<keys.length-2&&keys[i+1][0]<value)i++;
   const a=keys[i],b=keys[i+1],h=b[0]-a[0],t=sat((value-a[0])/h);
   const v=fade(t),w=t*(1-t)*h;
   return a.slice(1).map((x,j)=>mix(x,b[j+1],v)+w*((1-t)*d[i][j]-t*d[i+1][j]));
 };
}
export const ink=[0,0x252741],blue=[0,0x343759],night=[0,0x2c3051],shade=[0,0x1d203b];
export const silver=[1,0xf5e9ec],platinum=[1,0xc6c7df],pearl=[2,0xfff8f2],skin=[3,0xffe0d2],opal=[4,0x26d8ed];
export const mist=[5,0x91f1f5,.59],milk=[5,0xe4f5ff,.77],mint=[5,0x66e5eb,.82];
export const line=[6,0x23223c];
export const upper=p=>{
 const y=(F-p[1])*K,hip=1-fade((y-1.08)/.15),chest=fade((y-1.155)/.202);
 return {Hips:hip,Spine:Math.max(0,1-hip-chest),Chest:chest};
};
const tint=new Color();
function batch(){return {p:[],j:[],w:[],c:[],d:[],ix:[]}}
export class Textile{
 constructor(rig){
   this.rig=rig;
   this.ids=Object.fromEntries(rig.skeleton.bones.map((bone,i)=>[bone.name,i]));
   this.axes=rig.skeleton.boneInverses.map(m=>m.clone().invert().elements);
   this.sources={shell:batch(),inlay:batch(),drape:batch(),gauze:batch()};
   this.items=[];this.links=[];
 }
 local(bone,x,y,z){
   const m=this.axes[this.ids[bone]];
   return [m[0]*x+m[4]*y+m[8]*z+m[12]/K,F-(m[1]*x+m[5]*y+m[9]*z+m[13]/K),m[2]*x+m[6]*y+m[10]*z+m[14]/K];
 }
 weave(nx,ny,point,mat,weights='Chest',flip=false,layer='shell'){
   const target=this.sources[layer];
   const fixed=typeof weights==='string'?{[weights]:1}:null;
   for(let y=0;y<=ny;y++)for(let x=0;x<=nx;x++){
     const u=x/nx,v=y/ny,q=point(u,v);
     const [kind,hex,alpha=1,tone=1]=typeof mat==='function'?mat(u,v,q):mat;
     const k=target.p.length/3;
     target.p.push(q[0]*K,(F-q[1])*K,q[2]*K);
     const links=fixed||weights(q,u,v);
     let count=0;
     for(const id in links)if(links[id]>0){
       const i=this.ids[id];
       if(i==null)throw Error('Unknown Lune joint '+id);
       target.j.push(i);target.w.push(links[id]);count++;
     }
     if(!count||count>4)throw Error('Invalid Lune influence count');
     while(count++<4){target.j.push(0);target.w.push(0)}
     if(typeof hex==='number')tint.setHex(hex);else tint.copy(hex);
     target.c.push(tint.r,tint.g,tint.b);target.d.push(kind,alpha,tone);
     if(x&&y){
       const a=k-nx-2,b=k-1,c=k-nx-1;
       if(flip)target.ix.push(a,c,b,b,c,k);
       else target.ix.push(a,b,c,b,k,c);
     }
   }
 }
 bead(xyz,scale,mat=pearl,bone='Head',layer='inlay',n=10,shape=null){
   const [x,y,z]=xyz,[a,b,c]=typeof scale==='number'?[scale,scale,scale]:scale;
   this.weave(n,Math.max(5,n/2|0),(u,v)=>{
     const angle=(v-.5)*Math.PI*.999,phi=ring(u);
     const r=Math.cos(angle)*(shape?shape(v):1);
     return [x+a*Math.sin(phi)*r,y+b*Math.sin(angle),z+c*Math.cos(phi)*r];
   },mat,bone,false,layer);
 }
 tube(n,curve,radius,mat=silver,bone='Chest',layer='inlay',sides=6){
   const data=[];
   let normal=V(0,0,1);
   for(let i=0;i<=n;i++){
     const t=i/n,q=curve(t);
     const v=V(...curve(Math.min(1,t+.25/n))).sub(V(...curve(Math.max(0,t-.25/n)))).normalize();
     if(Math.abs(v.dot(normal))>.98)normal=Math.abs(v.x)<.7?V(1,0,0):V(0,1,0);
     const a=V().crossVectors(v,normal).normalize();
     normal=V().crossVectors(a,v).normalize();
     const r=typeof radius==='function'?radius(t):radius;
     data.push([q,a.multiplyScalar(r),normal.clone().multiplyScalar(r)]);
   }
   this.weave(sides,n,(u,v)=>{
     const [q,a,b]=data[Math.round(v*n)],phi=ring(u),s=Math.sin(phi),c=Math.cos(phi);
     return [q[0]+a.x*c+b.x*s,q[1]+a.y*c+b.y*s,q[2]+a.z*c+b.z*s];
   },mat,bone,false,layer);
 }
 build(){
   const opaque=moonMaterial(),sheer=moonMaterial(true);
   const dynamic=[];
   for(const [name,t] of Object.entries(this.sources)){
     if(!t.p.length)continue;
     const g=new BufferGeometry();
     if(name==='drape'||name==='gauze'){
       // A narrow fitted saddle at the waist, opening to the long curl
       // behind the left knee. Trim and bead vertices take the same ease.
       for(let i=0;i<t.p.length;i+=3){
         const v=F-t.p[i+1]/K,z=t.p[i+2];
         const waist=1-fade((v-401)/152);
         const front=1-fade((v-391)/107);
         t.p[i+2]*=z<0?1-.25*waist+.08*fade((v-655)/67):1-.094*front;
         if(t.p[i]>.185)t.p[i]+=.014*fade((v-574)/57)*(1-fade((v-679)/48));
       }
     }
     const set=(key,data,n,Type=Float32Array)=>g.setAttribute(key,new BufferAttribute(new Type(data),n));
     set('position',t.p,3);set('color',t.c,3);set('skinIndex',t.j,4,Uint8Array);
     set('skinWeight',t.w,4);set('fabric',t.d,3);
     g.setIndex(t.ix);g.computeVertexNormals();
     const transparent=name==='gauze';
     if(transparent||name==='drape'){
       g.attributes.position.setUsage(DynamicDrawUsage);
       g.attributes.normal.setUsage(DynamicDrawUsage);
       dynamic.push({g,rest:g.attributes.position.array.slice(),soft:transparent});
     }
     this.items.push(bindGarment(this.rig,g,{name:'lune.'+name,material:transparent?sheer:opaque,
       edge:name==='shell'?this.rig.mats.edge:null,shadow:!transparent,order:transparent?2:0}));
   }
   this.sources=null;
   const drape=dynamic.find(d=>!d.soft).g;
   const veil=dynamic.find(d=>d.soft).g;
   const panels=this.links.map(({start,cols,rows,from,to,end})=>({
     geometry:veil,start,cols,rows,from:start,to:end??start+rows*cols,
     material:'chiffon',
     linked:[{geometry:drape,from,to}]
   }));
   return {dynamic,panels,dispose:()=>{
     for(const part of this.items)part.dispose();
     opaque.dispose();sheer.dispose();this.items.length=0;
   }};
 }
}
