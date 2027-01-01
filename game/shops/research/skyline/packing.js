import {finishSteps} from '../../../pipeline/approach.js'
import * as T from 'three';
import {fuseSteps} from '../../../library/fusion.js';
import {Build} from '../../../library/kit.js';

// The normal Build already instances repeated primitives. A landmark also
// contains many one-off arcs, bevel profiles, roofs and narrow extrusions.
// Fuse those with their matching metal / stone / emitting parts per material.
// Preserve the individual transforms of all parametric room and leaf shaders.
const cache=new WeakMap();
function canBake(m){
 return !m.vertexColors&&!m.transparent&&!m.bxNativeSurface&&!m.alphaTest&&
  !m.userData.dynamicColor&&!m.userData.finish&&!m.userData.skipBake&&
  ['metal','brass','ceramic','ribs','lit','paint','stucco','coat','glass'].includes(m.name);
}
function canonical(m){
 let item=cache.get(m);
 if(!item){
   const material=m.clone();material.vertexColors=true;
   if(m.userData.surface)material.userData.repeat=-1;
   item={material,objects:new Map()};
   cache.set(m,item);
 }
 return item;
}
function keyFor(batches,label){
 let a=2166136261,b=0x9e3779b9;
 const absorb=n=>{
   const x=Math.round(n*65536);
   a=Math.imul(a^x,16777619);
   b=Math.imul(b+(x^a),0x45d9f3b)^(a>>>11);
 };
 for(const item of batches){
   absorb(item.geo.id);absorb(item.m.length);
   for(let j=0;j<item.m.length;j++){
     const values=item.m[j].elements;
     for(let k=0;k<16;k++)absorb(values[k]);
     const c=item.c[j];
     if(c?.isColor){absorb(c.r);absorb(c.g);absorb(c.b);}
     else {absorb(c/65536);absorb(c%65536);}
   }
 }
 return label+'/'+(a>>>0).toString(36)+'/'+(b>>>0).toString(36);
}
function* fuse(batches,label,m){
 const bundle=canonical(m);
 const tag=keyFor(batches,label);
 const hit=bundle.objects.get(tag);
 if(hit)return [hit,bundle.material];
 // The handful of variants uses stable metre-space geometry. A procedural
 // colour chosen independently for every lot should remain instanced.
 if(bundle.objects.size>=36)return null;
 const {p,n,t,col,ix}=yield* fuseSteps(batches,!!m.userData.surface)
 if(p.length>48000)yield
 // A simultaneous preview may have finished the same prototype.
 const ready=bundle.objects.get(tag)
 if(ready)return [ready,bundle.material]
 const geo=new T.BufferGeometry();
 geo.setAttribute('position',new T.BufferAttribute(p,3));
 geo.setAttribute('normal',new T.BufferAttribute(n,3));
 geo.setAttribute('uv',new T.BufferAttribute(t,2));
 geo.setAttribute('color',new T.BufferAttribute(col,3));geo.setIndex(new T.BufferAttribute(ix,1));
 geo.afRigid=true;
 geo.name='建筑构件 / '+tag
 // Indexed geometry has no morph targets. Scan packed XYZ directly.
 let x0=Infinity,y0=Infinity,z0=Infinity,x1=-Infinity,y1=-Infinity,z1=-Infinity
 for(let i=0;i<p.length;i+=3){
    x0=Math.min(x0,p[i]);y0=Math.min(y0,p[i+1]);z0=Math.min(z0,p[i+2])
    x1=Math.max(x1,p[i]);y1=Math.max(y1,p[i+1]);z1=Math.max(z1,p[i+2])
 }
 const box=geo.boundingBox=new T.Box3(new T.Vector3(x0,y0,z0),new T.Vector3(x1,y1,z1))
 const center=box.getCenter(new T.Vector3())
 let far=0
 for(let i=0;i<p.length;i+=3){
    const x=p[i]-center.x,y=p[i+1]-center.y,z=p[i+2]-center.z
    far=Math.max(far,x*x+y*y+z*z)
 }
 geo.boundingSphere=new T.Sphere(center,Math.sqrt(far))
 bundle.objects.set(tag,geo);
 return [geo,bundle.material];
}
function commit(parent,batch){
 const key=batch.geo.id+':'+batch.mat.id;
 let group=parent.batches.get(key);
 if(!group){
   group={geo:batch.geo,mat:batch.mat,m:[],c:[]};
   parent.batches.set(key,group);
 }
 for(let i=0;i<batch.m.length;i++){
   group.m.push(new T.Matrix4().multiplyMatrices(parent.xf,batch.m[i]));
   group.c.push(batch.c[i]);
 }
}

export function assemble(parent,label,draw,options){
 return finishSteps(assembleSteps(parent,label,draw,options))
}
export function* assembleSteps(parent,label,draw,{pack=true}={}){
 const draft=new Build()
 const recipe=draw(draft)
 if(recipe?.next)yield* recipe
 if(draft.root.children.length||draft.boxes.length)throw Error('Static components only. Emit colliders in scaled coordinates.');
 const groups=new Map();
 for(const row of draft.batches.values()){
   if(!pack||!canBake(row.mat)){commit(parent,row);continue;}
   let group=groups.get(row.mat);
   if(!group){group=[];groups.set(row.mat,group);}
   group.push(row);
 }
 for(const [m,group] of groups){
   const compiled=group.length>1?(yield* fuse(group,label,m)):null;
   if(compiled)parent.put(compiled[0],0,0,0,1,1,1,0xffffff,compiled[1]);
   else for(const row of group)commit(parent,row);
   if(group.length>1)yield m
 }
 for(const point of draft.points){
   const {name,x,y,z,yaw,...other}=point;
   parent.anchor(name,x,y,z,yaw,other);
 }
 return parent;
}
