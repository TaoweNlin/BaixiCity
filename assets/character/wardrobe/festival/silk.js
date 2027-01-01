import {
 BufferAttribute,BufferGeometry,CanvasTexture,Vector3,Quaternion,DoubleSide,
 DataTexture,NoColorSpace
} from 'three';
import {NativeSurface} from '../../../surfaces/native-surface.js';
import {bindGarment} from '@arcforge2/animation';
import {Pattern,K,bodyWeight,ramp,rest,sheet,tau} from '../tide/pattern.js';
import {ClothSheet} from '@arcforge2/physics';
import {GarmentCloth} from '@arcforge2/animation';
import {brocade} from './brocade.js';
import {angles,pendants,weightDrop} from './swing.js';

export const ink=0x2a2026,night=0x392b32,garnet=0x771224,red=0xc61e28,scarlet=0xef3030,
  ruby=0xa20e19,ivory=0xfff4e5,flax=0xf9d990,gold=0xf7bf58,bronze=0xad591c,
  skin=0xffdfcd;
export const nude=[0,0,0],satin=[1,0,0],sash=[2,0,0],velvet=[3,0,0],gilt=[4,0,0],fur=[5,0,0],
  stocking=[6,0,0],eye=[7,0,0],lacquer=[8,0,0];

export class Loom extends Pattern {
 constructor(rig){
   super(rig);this.panels=[];this.uvs=[];this.pins=[];this.active=0;
   this.drops=[{pivot:[0,0,0],phase:0,k:0,depth:0}];
 }
 // A full-resolution silk panel and its cords are a contiguous render range.
 // Strips under the rigid loops have a shorter travel limit than the overskirt.
 panel(cols,rows,options,draw){
   const start=this.count;
   draw();
   this.panels.push({start,from:start,to:this.count,cols,rows,material:'silk',
     resolution:[6,7],maxDistance:.166,pin:.1,follow:1.58,shape:.85,stretch:.00004,shear:.00049,
     inertia:.78,drag:1.84,damping:.34,iterations:5,...options});
 }
 // Coupled ornaments on one cord share a pivot and period.
 hang([x,y,z],k,depth,draw,mode='fringe'){
   const previous=this.active,first=this.count;
   if(this.drops.length>=24)throw Error('Too many pendant groups');
   this.active=this.drops.push({pivot:[x*K,(961.5-y)*K,z*K],phase:this.drops.length*2.35,k,depth,mode})-1;
   try{draw();weightDrop(this,first,this.active)}finally{this.active=previous}
 }
 vertex(...args){
   super.vertex(...args);
   this.uvs.push(0,0);
   this.pins.push(...this.drops[this.active].pivot,this.active);
 }
 patch(nx,ny,point,tint,bind=bodyWeight,mat=satin,opt={}){
   const span=super.patch(nx,ny,point,tint,bind,mat,opt);
   if(opt.tile!=null){
     const dx=opt.tile%4,dy=Math.floor(opt.tile/4),width=nx+(opt.loop?0:1);
     for(let j=0;j<=ny;j++)for(let i=0;i<width;i++){
       const u=i/nx,v=j/ny,ix=2*(span[0]+j*width+i);
       const [s,t]=opt.uv?opt.uv(u,v):[u,v];
       this.uvs[ix]=(dx+.01+.98*s)*.25;
       this.uvs[ix+1]=1-(dy+.01+.98*t)*.25;
     }
   }
   return span;
 }
 // Close round piping without a discontinuity in the transported frame at
 // the centre of each boot, sleeve or bell. Open cords use the common seam.
 cord(path,r,color,bone=bodyWeight,mat=satin,zone=0,n=6){
   if(path.length<5||typeof r==='function'||path[0].some((q,i)=>Math.abs(q-path.at(-1)[i])>.003))
     return super.cord(path,r,color,bone,mat,zone,n);
   const pts=path.map(rest),last=pts.length-1,tangents=[],frames=[];
   let v=new Vector3(0,0,1);
   for(let j=0;j<=last;j++){
     const t=pts[(j+1)%last].clone().sub(pts[(j+last-1)%last]).normalize();
     if(j===0&&Math.abs(v.dot(t))>.98)v.set(1,0,0);
     const x=v.clone().cross(t).normalize();v=t.clone().cross(x).normalize();
     tangents.push(t);frames.push(v);
   }
   const mismatch=Math.atan2(v.clone().cross(frames[0]).dot(tangents[0]),v.dot(frames[0]));
   this.patch(n,last,(u,s,i,j)=>{
     const radial=frames[j].clone().applyAxisAngle(tangents[j],s*mismatch-u*tau);
     return sheet(pts[j].clone().addScaledVector(radial,K*r));
   },color,bone,mat,{loop:true,zone});
 }
 mount(){
   const g=new BufferGeometry(),rig=this.rig;
   for(const [name,v,n,Type] of [
     ['position',this.points,3],['skinIndex',this.bones,4,Uint8Array],['skinWeight',this.weights,4],
     ['color',this.colors,3],['finish',this.finish,4],['drapeZone',this.zone,1,Uint8Array],
     ['uv',this.uvs,2],['pivot',this.pins,4]
   ])g.setAttribute(name,new BufferAttribute(new (Type??Float32Array)(v),n));
   g.setIndex(this.faces);g.computeVertexNormals();
   const atlas=typeof document!=='undefined'?new CanvasTexture(brocade()):new DataTexture(new Uint8Array(4),1,1);
   atlas.name='醒狮庆典 · 织金纹样';atlas.colorSpace=NoColorSpace;atlas.anisotropy=4;
   const swing=angles();
   const paint=rig.mats.paint;
   const uniforms={...paint.uniforms,swing:{value:swing},embroidery:{value:atlas}};
   const material=new NativeSurface({name:'Festival / brocade',uniforms,
     vertexColors:true,side:DoubleSide,toneMapped:false});
   const edge=rig.mats.edge.clone();
   edge.uniforms.swing=uniforms.swing;
   edge.uniforms.size.value=.56;
   const part=bindGarment(rig,g,{name:'festival.silk',material,edge});
   const cloth=new GarmentCloth(rig,this.panels.map(panel=>({...panel,geometry:g})),
     {clothSheetClass:ClothSheet,thigh:.092,knee:.063,shin:.052,ankle:.043,colliders:seatCollider()});
   const drops=pendants(rig,this.drops,swing);
   const wrap=guideHipFolds(g,this.panels.slice(0,2));
   let disposed=false;
   return {
     cloth,
     reset(){cloth.reset();drops.reset()},
     update(pose,actor={},dt=1/60,time=0){
       cloth.before();
       wrap(pose);
       drops.step(actor,dt,time);
       cloth.update(pose,actor,dt,time);
     },
     dispose(){
       if(disposed)return;
       disposed=true;cloth.dispose();part.dispose();edge.dispose();material.dispose();atlas.dispose();
     }
   };
 }
}


// The train can move across both legs. A short, soft capsule closes the
// space between the two thighs when the player reverses direction.
function seatCollider(){
 const belt={a:new Vector3(),b:new Vector3(),radius:.117};
 let list;
 return (pose,actor,root,legs)=>{
   list??=[...legs,belt];
   belt.a.set(-.067,-.01,.004).applyQuaternion(pose.hipsQ).add(pose.base).applyMatrix4(root);
   belt.b.set( .067,-.01,.004).applyQuaternion(pose.hipsQ).add(pose.base).applyMatrix4(root);
   return list;
 };
}

// Guide the side sash around the outer thigh in a deep tuck. The uncorrected
// guide would cross the centre line of the moving collision capsule, leaving
// two adjacent simulation nodes pinned on opposite sides of the leg.
function guideHipFolds(g,panels){
 const {position,normal}=g.attributes;
 const direction=new Vector3(),inverse=new Quaternion();
 const records=panels.map(({from,to},i)=>{
   const p=position.array.slice(3*from,3*to),n=normal.array.slice(3*from,3*to);
   const amount=new Float32Array(to-from),flare=amount.slice();
   for(let j=0;j<amount.length;j++){
     const y=p[3*j+1],z=p[3*j+2];
     const drop=ramp(y,1.181,1.042),front=ramp(z,-.116,.145);
     amount[j]=(i?.48:.89)*front*(.12+.88*drop);
     flare[j]=(i?.026:.054)*front*drop;
   }
   return {from,p,n,amount,flare};
 });
 return pose=>{
   direction.subVectors(pose.right.knee,pose.right.hip).normalize().applyQuaternion(inverse.copy(pose.hipsQ).invert());
   const curl=ramp(direction.y,-.63,.36)*ramp(direction.z,.1,.58);
   for(const {from,p,n,amount,flare} of records){
     for(let j=0;j<amount.length;j++){
       const t=3*j,r=t+from*3,angle=curl*amount[j],sn=Math.sin(angle),cs=Math.cos(angle);
       position.array[r]=cs*p[t]-sn*p[t+2]-curl*flare[j];
       position.array[r+2]=sn*p[t]+cs*p[t+2];
       normal.array[r]=cs*n[t]-sn*n[t+2];normal.array[r+2]=sn*n[t]+cs*n[t+2];
     }
   }
 };
}
