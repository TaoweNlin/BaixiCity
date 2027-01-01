import {BufferAttribute,BufferGeometry,DoubleSide} from 'three';
import {NativeSurface} from '../../../surfaces/native-surface.js';
import {Pattern,line,mix,stretch,offset,blend,rest,sheet,bodyWeight,tau,D} from '../tide/pattern.js';
import {bindGarment} from '@arcforge2/animation';
import {makePrint} from './print.js';
export {at,bell,bodyWeight,ramp,mix,stretch,line,D,tau,sat,offset,blend,rest,sheet,K,ground} from '../tide/pattern.js';

export const colour={
 black:0x161220,edge:0x0c0b19,strap:0x2a2538,vinyl:0x292435,trim:0x534860,
 smoke:0x453956,slate:0x636073,heel:0x4a4259,mesh:0x282137,gun:0x8d829e,
 berry:0x482863,plum:0x372050,night:0x27193d,dusk:0x623386,orchid:0x9558c8,
 blue:0xb5beff,foil:0xfffaff,silver:0xcfc8df,chrome:0xeae7f2,
 acid:0xd8fc05,citrus:0xc3f203,lemon:0xedff5f,moss:0x849611,
 peach:0xffe1d4,flush:0xfbc4b8,rose:0xda927f,brown:0x9d5b53
};
// x selects the treatment. y and z are specular strength and metallic response.
export const flesh=[-1,.07,0],neon=[-2,.06,0],rubber=[.2,.09,0],satin=[.24,.35,.08],
 vinyl=[.1,.84,.16],grape=[.65,.88,.15],enamel=[.4,.6,.14],metal=[.05,.95,.94],darkMetal=[.05,.85,.62],
 lining=[1.6,.86,.17];

export class Workroom extends Pattern{
 constructor(rig){
   super(rig);
   this.mapping=[];
 }
 vertex(p,binding,tint,material,region,level,ao){
   super.vertex(p,binding,tint,material,region,level,ao);
   this.mapping.push(0,0,0,0);
 }
 patch(nx,ny,point,tint,bind=bodyWeight,mat=satin,options={}){
   const range=super.patch(nx,ny,point,tint,bind,mat,options);
   const {chart,loop=false}=options;
   if(chart){
     const cols=loop?nx:nx+1;
     for(let k=range[0];k<range[1];k++){
       const index=k-range[0],j=3*k;
       const p=[this.points[j]/.00196,961.5-this.points[j+1]/.00196,this.points[j+2]/.00196];
       const [u,v,w=1,side=0]=chart(p,(index%cols)/nx,Math.floor(index/cols)/ny);
       this.mapping[k*4]=u/1024;this.mapping[k*4+1]=v/1024;
       this.mapping[k*4+2]=w;this.mapping[k*4+3]=side;
     }
   }
   return range;
 }
 cut(){
   const geo=new BufferGeometry();
   for(const [name,src,size,Type] of [
     ['position',this.points,3],['skinIndex',this.bones,4,Uint8Array],['skinWeight',this.weights,4],
     ['color',this.colors,3],['finish',this.finish,4],['drapeZone',this.zone,1,Uint8Array],['chart',this.mapping,4]
   ])geo.setAttribute(name,new BufferAttribute(new (Type??Float32Array)(src),size));
   geo.setIndex(this.faces);geo.computeVertexNormals();
   return geo;
 }
}

// Share only the rest pattern. New GPU handles per actor let a fitting
// room close without invalidating a player's still-mounted instance.
export function mountEcho(rig,template){
   const geo=new BufferGeometry();
   for(const [name,a] of Object.entries(template.attributes)){
     const animated=name==='position'||name==='normal';
     geo.setAttribute(name,animated?a.clone():new BufferAttribute(a.array,a.itemSize,a.normalized));
   }
   geo.setIndex(new BufferAttribute(template.index.array,1));
   const atlas=makePrint(),source=rig.mats.paint;
   const material=new NativeSurface({
     name:'Echo / Cut vinyl, ink and chrome',toneMapped:false,vertexColors:true,side:DoubleSide,
     uniforms:{...source.uniforms,printPlate:{value:atlas}}
   });
   const part=bindGarment(rig,geo,{name:'echo.nightwave',material,edge:rig.mats.edge});
   let disposed=false;
   return {geo,dispose(){
     if(disposed)return;
     disposed=true;part.dispose();material.dispose();atlas.dispose();
   }};
}

// Local artists' frames use a downward y coordinate. Positive z always
// faces out of a clasp. Use the same curves for the pocket and headphones.
export const frame=(centre,angle=0,pitch=0,roll=0)=>{
 const s=Math.sin(angle*D),c=Math.cos(angle*D),a=Math.sin(pitch*D),b=Math.cos(pitch*D);
 const q=Math.sin(roll*D),r=Math.cos(roll*D);
 return ([x,y,z])=>{
   const u=x*r-y*q,v=x*q+y*r,h=v*a+z*b;
   return [centre[0]+u*c+h*s,centre[1]+v*b-z*a,centre[2]-u*s+h*c];
 };
};
export const locate=(base,centre,...args)=>{
 const sub=frame(centre,...args);
 return p=>base(sub(p));
};
export function ring(b,base,centre,w,h,r,key,bone,mat=metal,g=1,n=24,arc=[0,360]){
 const path=line(n,t=>{
   const a=D*mix(arc[0],arc[1],t);
   return base(offset(centre,[stretch(Math.sin(a),g)*w,-stretch(Math.cos(a),g)*h,0]));
 });
 b.cord(path,r,key,bone,mat,3,6);
}
export function disc(b,base,centre,rx,ry,depth,key,bone,mat=metal,n=36){
 const steps=[[0,-1],[.87,-1],[.98,-.86],[1,-.63],[1,.63],[.98,.86],[.9,1],[.83,1],[0,1]];
 return b.patch(n,steps.length-1,(u,v,i,j)=>{
   const [r,h]=steps[steps.length-1-j];
   return base(offset(centre,[r*rx*Math.sin(u*tau),-r*ry*Math.cos(u*tau),h*depth]));
 },key,bone,mat,{loop:true,zone:3,flip:true});
}
export function loop(b,base,centre,w,h,r,bone,extent=.38){
 ring(b,base,centre,w,h,r+.47,colour.edge,bone,rubber,extent);
 ring(b,base,offset(centre,[0,0,.62]),w,h,r,colour.chrome,bone,metal,extent);
}
export function piping(b,n,fn,bone,radius=1,mat=satin,key=colour.black){
 b.cord(line(n,fn),radius,key,bone,mat,3,6);
}
export function chain(b,fn,bone,count,w=2.58,h=5.7,r=1.23){
 for(let j=0;j<count;j++){
   const mid=(j+.5)/count,p=fn(mid),a=fn(j/count),z=fn((j+1)/count);
   const baseP=rest(p),up=rest(z).sub(rest(a)).normalize();
   const norm=rest([0,961.5,1]).cross(up).normalize();
   if(norm.lengthSq()<.5)norm.set(1,0,0);
   norm.applyAxisAngle(up,(j%2?.48:-.16)*Math.PI);
   const path=line(12,t=>sheet(baseP.clone().addScaledVector(up,.00196*stretch(Math.cos(t*tau),.61)*h)
     .addScaledVector(norm,.00196*stretch(Math.sin(t*tau),.61)*w)));
   b.cord(path,r,colour.chrome,bone,metal,3,5);
 }
}
