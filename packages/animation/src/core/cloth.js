import {Vector3,Matrix4,Quaternion,DynamicDrawUsage} from 'three';
import {clamp} from '@arcforge2/core';

let defaultClothSheetClass = null;

/**
 * Optionally register a cloth solver constructor (e.g. ClothSheet from @arcforge2/physics)
 * without introducing a sibling Level 3 import in @arcforge2/animation.
 */
export function registerClothSolver(ClothSheetClass) {
  if (ClothSheetClass !== null && typeof ClothSheetClass !== 'function') {
    throw new TypeError('ClothSheetClass must be a constructor function or null');
  }
  defaultClothSheetClass = ClothSheetClass;
}

/**
 * Minimal pure-math fallback sheet used when no XPBD cloth solver is injected.
 * Follows the animated target vertices directly without sibling physics imports.
 */
class KinematicFallbackSheet {
  constructor({cols, rows, rest}) {
    this.cols = cols;
    this.rows = rows;
    this.count = cols * rows;
    this.ready = true;
    this.points = rest.slice();
  }
  step(_dt, target) {
    this.points.set(target);
    this.ready = true;
    return this.points;
  }
  stats() {
    return {mode: 'kinematic-fallback', particles: this.count, ready: this.ready};
  }
}

const V=()=>new Vector3();
const up=new Vector3(0,1,0);
const axes=(count,n)=>Array.from({length:Math.min(count,n)},(_,i)=>Math.round((count-1)*i/(Math.min(count,n)-1)));
function cell(rings,x){
 let k=0;
 while(k<rings.length-2&&x>rings[k+1])k++;
 return [k,clamp((x-rings[k])/(rings[k+1]-rings[k]),0,1)];
}
function weighted(j,attr,k){
 return attr.normalized?attr.getComponent(j,k):attr.array[4*j+k];
}
function skin(g,n,matrices,out){
 const {skinIndex:indices,skinWeight:weights}=g.attributes;
 const a=out.elements;
 const ix=indices.array[4*n];
 if(weighted(n,weights,0)>.99999)return out.copy(matrices[ix]);
 a.fill(0);
 for(let z=0;z<4;z++){
   const weight=weighted(n,weights,z);if(weight===0)continue;
   const matrix=matrices[indices.array[4*n+z]].elements;
   for(let k=0;k<16;k++)a[k]+=weight*matrix[k];
 }
 return out;
}
// Find a point in a trim strip on the unposed main pattern. Project on
// local tangent directions so fine stitches don't jump between grid nodes.
function near(p,base,start,w,h){
 let best=Infinity,pick=0;
 for(let k=0;k<w*h;k++){
   const i=3*(k+start);
   const dx=p.x-base[i],dy=p.y-base[i+1],dz=p.z-base[i+2];
   const d=dx*dx+dy*dy+dz*dz;
   if(d<best){pick=k;best=d}
 }
 const x=pick%w,y=Math.floor(pick/w),o=3*(pick+start);
 const dx=p.x-base[o],dy=p.y-base[o+1],dz=p.z-base[o+2];
 const shift=(a,b,n)=>{
   const vx=base[b]-base[a],vy=base[b+1]-base[a+1],vz=base[b+2]-base[a+2];
   return clamp(n*(dx*vx+dy*vy+dz*vz)/Math.max(1e-12,vx*vx+vy*vy+vz*vz),-.93,.93);
 };
 return [x+shift(o-(x?3:0),o+(x<w-1?3:0),x===0||x===w-1?1:2),
   y+shift(o-(y?w*3:0),o+(y<h-1?w*3:0),y===0||y===h-1?1:2)];
}

// Shared vertex streams may contain rigid details, multiple moving panels
// and a sculpt pass. Coalesce the dirty span without losing a full update
// requested by a different deformer. Never accumulate ranges offscreen.
const uploads=new WeakMap();
function changed(attr,start,end){
 const last=uploads.get(attr);
 if(last!==attr.version&&attr.version>0){
   start=0;end=attr.array.length;
 }
 for(const r of attr.updateRanges){
   start=Math.min(start,r.start);end=Math.max(end,r.start+r.count);
 }
 attr.clearUpdateRanges();attr.addUpdateRange(start,end-start);
 attr.needsUpdate=true;uploads.set(attr,attr.version);
}

// Bilinear offsets are sampled in the bind pose, including opaque trim
// and other linked meshes that use a different material from the cloth.
class Wrap{
 constructor(panel,{geometry:g,from,to,uv}){
   const {geometry,start,cols,rows,xs,ys}=panel;
   const position=g.attributes.position,normal=g.attributes.normal;
   if(!position||!normal||!(to>from&&from>=0&&to<=position.count))throw Error('Invalid cloth render range');
   this.g=g;this.from=from;this.to=to;
   const a=from*3,b=to*3;
   this.source=position.array.slice(a,b);this.normals=normal.array.slice(a,b);this.rest=this.source.slice();this.initial=this.normals.slice();
   position.setUsage(DynamicDrawUsage);normal.setUsage(DynamicDrawUsage);
   const n=to-from;
   this.i=new Uint16Array(n);this.uv=new Float32Array(2*n);
   const p=V();
   for(let j=0;j<n;j++){
     const k=j+from,q=k-start;
     const [u,v]=g===geometry&&q>=0&&q<cols*rows?[q%cols,Math.floor(q/cols)]:
       uv?uv(k):near(p.fromBufferAttribute(position,k),geometry.attributes.position.array,start,cols,rows);
     const [x,s]=cell(xs,u),[y,t]=cell(ys,v);
     this.i[j]=x+y*xs.length;this.uv[j*2]=s;this.uv[j*2+1]=t;
   }
 }
 restore(initial=false){
   const {position,normal}=this.g.attributes;
   if(initial){this.source.set(this.rest);this.normals.set(this.initial)}
   position.array.set(this.source,3*this.from);normal.array.set(this.normals,3*this.from);
   if(initial){changed(position,3*this.from,3*this.to);changed(normal,3*this.from,3*this.to)}
 }
 apply(width,shift,rot){
   const {position,normal}=this.g.attributes;
   const p=position.array,n=normal.array,b=this.from*3;
   this.source.set(p.subarray(b,this.to*3));this.normals.set(n.subarray(b,this.to*3));
   // Apply the rotation of the low-resolution patch to each authored
   // normal. This keeps piping and pearl highlights rounded after bending.
   for(let j=0;j<this.i.length;j++){
     const u=this.uv[2*j],v=this.uv[2*j+1],a=this.i[j];
     const k=b+3*j,wa=(1-u)*(1-v),wb=u*(1-v),wc=(1-u)*v,wd=u*v;
     const i=3*a,h=i+3*width;
     for(let d=0;d<3;d++)p[k+d]+=wa*shift[i+d]+wb*shift[i+3+d]+wc*shift[h+d]+wd*shift[h+3+d];
     const A=rot[a],B=rot[a+1],C=rot[a+width],D=rot[a+width+1];
     const x=wa*A.x+wb*B.x+wc*C.x+wd*D.x,y=wa*A.y+wb*B.y+wc*C.y+wd*D.y;
     const z=wa*A.z+wb*B.z+wc*C.z+wd*D.z,w=wa*A.w+wb*B.w+wc*C.w+wd*D.w;
     const s=2/Math.max(.01,x*x+y*y+z*z+w*w);
     const nx=n[k],ny=n[k+1],nz=n[k+2];
     const tx=s*(y*nz-z*ny),ty=s*(z*nx-x*nz),tz=s*(x*ny-y*nx);
     n[k]+=w*tx+y*tz-z*ty;n[k+1]+=w*ty+z*tx-x*tz;n[k+2]+=w*tz+x*ty-y*tx;
   }
   changed(position,b,3*this.to);changed(normal,b,3*this.to);
 }
}

const a=V(),b=V(),p=V(),q=V();
function normalAt(points,k,w,out){
 const i=k%w?k-1:k,j=k%w<w-1?k+1:k;
 const u=k>=w?k-w:k,v=k*3+w*3<points.length?k+w:k;
 a.fromArray(points,j*3).sub(b.fromArray(points,i*3));
 out.fromArray(points,v*3).sub(b.fromArray(points,u*3));
 return out.cross(a).normalize();
}
class Panel{
 constructor({geometry,start=0,cols,rows,from=start,to=start+cols*rows,linked=[],resolution=[8,9],clothSheetClass,clothFactory,...cfg}){
   if(!Number.isInteger(cols)||!Number.isInteger(rows)||Math.min(cols,rows)<2||
     start<from||start+cols*rows>to||!geometry.attributes.skinIndex)throw Error('Expected a skinned cloth grid');
   const xs=axes(cols,resolution[0]),ys=axes(rows,resolution[1]);
   Object.assign(this,{geometry,start,cols,rows,xs,ys});
   const ids=this.ids=ys.flatMap(y=>xs.map(x=>start+y*cols+x));
   const rest=new Float64Array(ids.length*3);
   ids.forEach((id,k)=>p.fromBufferAttribute(geometry.attributes.position,id).toArray(rest,k*3));
   const sheetConfig={guideContacts:true,freeHem:.73,flow:.92,strainLimit:.088,frequency:180,shape:.55,maxSpeed:20,inertia:.68,iterations:3,...cfg,cols:xs.length,rows:ys.length,rest};
   if(typeof clothFactory==='function'){
     this.sheet=clothFactory(sheetConfig);
   }else{
     const SheetCtor=clothSheetClass||defaultClothSheetClass||KinematicFallbackSheet;
     this.sheet=new SheetCtor(sheetConfig);
   }
   this.target=rest.slice();this.base=rest.slice();this.final=rest.slice();this.shift=rest.slice();
   this.inv=ids.map(()=>new Matrix4());this.normals=ids.map(()=>new Quaternion());
   this.wrap=[{geometry,from,to},...linked].map(spec=>new Wrap(this,spec));
 }
 step(matrices,dt,env){
   const {ids,inv,geometry:g,target,base,final,shift,normals}=this;
   for(let j=0;j<ids.length;j++){
     const id=ids[j],m=skin(g,id,matrices,inv[j]);
     p.fromBufferAttribute(g.attributes.position,id).toArray(base,j*3);
     p.applyMatrix4(m).toArray(target,j*3);m.invert();
   }
   const result=this.sheet.step(dt,target,env);
   const w=this.xs.length;
   for(let i=0;i<ids.length;i++){
     p.fromArray(result,3*i).applyMatrix4(inv[i]).toArray(final,i*3);
     p.sub(q.fromArray(base,3*i)).toArray(shift,i*3);
   }
   for(let i=0;i<ids.length;i++){
     normalAt(base,i,w,p);normalAt(final,i,w,q);
     normals[i].setFromUnitVectors(p,q);
   }
   for(const surface of this.wrap)surface.apply(w,shift,normals);
 }
}

// Call before() ahead of authored secondary animation, then update() after
// the pose and any skinned guide shapes. All quantities are in metres.
export class GarmentCloth{
 constructor(rig,panels,{thigh=.092,knee=.064,shin=.054,ankle=.041,wind,colliders,ground=true,clothSheetClass,clothFactory}={}){
   this.rig=rig;
   this.panels=panels.map(opts=>new Panel({clothSheetClass,clothFactory,...opts}));
   this.bones=rig.skeleton.bones.map(()=>new Matrix4());
   this.root=new Matrix4();this.rotation=new Quaternion();this.origin=V();
   this.wind=wind;this.colliders=colliders;this.ground=ground;
   this.windScale=1;this.enabled=true;
   this.legs=[0,1].flatMap(()=>[
     {a:V(),b:V(),radius:thigh,endRadius:knee},
     {a:V(),b:V(),radius:shin,endRadius:ankle}
   ]);
   this.applied=false;
 }
 before(){
   if(!this.applied)return;
   for(const panel of this.panels)for(const surface of panel.wrap)surface.restore();
   this.applied=false;
 }
 reset(){
   for(const panel of this.panels){
     panel.sheet.ready=false;
     for(const surface of panel.wrap)surface.restore(true);
   }
   this.applied=false;
 }
 update(pose,actor={},dt=1/60,time=0){
   this.before();
   if(!this.enabled){
     for(const panel of this.panels){
       panel.sheet.ready=false;
       for(const surface of panel.wrap){
         for(const attr of [surface.g.attributes.position,surface.g.attributes.normal])changed(attr,surface.from*3,surface.to*3);
       }
     }
     return;
   }
   const {root,rig,bones,legs}=this;
   this.origin.set(actor.x??rig.root.position.x,actor.y??rig.root.position.y,actor.z??rig.root.position.z);
   const rot=actor.yaw==null?rig.root.quaternion:this.rotation.setFromAxisAngle(up,actor.yaw);
   root.compose(this.origin,rot,rig.root.scale);
   for(let i=0;i<bones.length;i++)bones[i].multiplyMatrices(root,rig.world[i]).multiply(rig.skeleton.boneInverses[i]);
   for(let i=0;i<2;i++){
     const v=i?pose.left:pose.right,top=legs[2*i],bottom=legs[2*i+1];
     top.a.copy(v.hip).lerp(v.knee,.053).applyMatrix4(root);
     top.b.copy(v.knee).applyMatrix4(root);bottom.a.copy(top.b);
     bottom.b.copy(v.ankle).applyMatrix4(root);
   }
   const speed=Math.min(6.6,Math.hypot(actor.vx??0,actor.vz??0));
   // Ambient harbour breeze and a body wake. The solver calculates
   // relative wind from world velocity, so travel is not added twice.
   const gust=.75*Math.sin(time*1.76)+.33*Math.sin(time*3.97);
   const air=[1.08+gust+.39*Math.sin(.61*time),.18+.29*gust+.104*speed,
     .53*Math.sin(time*1.53)+.38*Math.sin(time*.59)];
   const options={colliders:this.colliders?.(pose,actor,root,legs)??legs,
     floor:this.ground?(actor.y??this.origin.y)-.002:-Infinity,
     wind:typeof this.wind==='function'?this.wind(time,actor):this.wind??air};
   if(this.windScale!==1){
     const v=options.wind,k=clamp(this.windScale,0,3);
     options.wind=[(v.x??v[0])*k,(v.y??v[1])*k,(v.z??v[2])*k];
   }
   for(const panel of this.panels)panel.step(bones,dt,options);
   this.applied=true;
 }
 stats(){return this.panels.map(p=>p.sheet.stats())}
 dispose(){this.before();this.panels.length=0}
}
