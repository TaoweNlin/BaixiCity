import * as T from 'three';
import {PI} from '../../../library/kit.js';
import {plate} from './site.js';
export const ink=0x17203b,indigo=0x263758,denim=0x365373,marine=0x10566a,
 foam=0xf8efd9,porcelain=0xe2dfd0,fog=0xb3bac4,fawn=0xc4ab8a,
 sand=0xd9b578,amber=0xffb352,copper=0xa66646,coral=0xe9553c,
 shell=0xf9d2a8,marineLight=0x5fe7df,spruce=0x12675e,coal=0x101927;
const profiles=new Map();
const reflected=new WeakMap();
// Sharp-edged architectural extrusions in metre space. Side walls use
// perimeter UVs. Top and soffit have independent seams and normals.
export function slabShape(plan){
 const id=plan.flat().join('_');
 if(profiles.has(id))return profiles.get(id);
 let shape=plan.map(([x,z])=>new T.Vector2(x,z));
 if(T.ShapeUtils.isClockWise(shape))shape.reverse();
 const triangles=T.ShapeUtils.triangulateShape(shape,[]);
 const p=[],uv=[],indices=[];
 const emit=(v,y,u,t)=>{p.push(v.x,y,v.y);uv.push(u,t);};
 const n=shape.length;
 for(const a of shape)emit(a,-.5,a.x,a.y);
 for(const a of shape)emit(a,.5,a.x,a.y);
 for(const [a,b,c] of triangles)indices.push(a,b,c,n+c,n+b,n+a);
 let start=0;
 for(let i=0;i<n;i++){
   const a=shape[i],b=shape[(i+1)%n],next=start+a.distanceTo(b),offset=p.length/3;
   emit(a,-.5,start,0);emit(a,.5,start,1);emit(b,.5,next,1);emit(b,-.5,next,0);
   indices.push(offset,offset+1,offset+2,offset,offset+2,offset+3);start=next;
 }
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));
 g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(indices);g.computeVertexNormals();
 g.computeBoundingBox();g.computeBoundingSphere();g.name='洄湾里 / 折面楼板 '+profiles.size;
 profiles.set(id,g);return g;
}
export function slab(b,plan,y,h,tint,kind='ceramic',extension=0){
 const q=Array.isArray(plan)?plan:plate(plan,extension);
 b.put(slabShape(q),0,y,0,1,h,1,tint,kind);
}
export function pin(b,from,to,y=0){
 const [x,z]=from,[x1,z1]=to;
 return {w:Math.hypot(x1-x,z1-z),p:b.at((x+x1)*.5,y,(z+z1)*.5,Math.atan2(z-z1,x1-x))};
}
export function sides(b,q,y=0){
 const east=q.cut-q.r,corner=q.cut-q.f;
 return {
   front:pin(b,[q.l,q.f],[corner,q.f],y),
   edge:pin(b,[corner,q.f],[q.r,east],y),
   side:pin(b,[q.r,east],[q.r,q.b],y),
   west:pin(b,[q.l,q.b],[q.l,q.f],y),
   rear:pin(b,[q.r,q.b],[q.l,q.b],y)
 };
}
export function block(b,id,x,y,z,w,h,d,mask=7,color=indigo,yaw=0){
 b.solid(x,z,w,d,h,y,id,yaw);
 const c=b.boxes.at(-1);c.mask=mask;c.albedo=color;
}
// A clipped-corner solid is exactly three intersecting oriented boxes.
// The tangent span of the diagonal remains inside the two straight cuts.
export function volume(b,q,name,y,h,mask=7,color=indigo){
 const x=q.cut-q.f,z=q.cut-q.r;
 block(b,name,(q.l+q.r)*.5,y,(q.b+z)*.5,q.r-q.l,h,z-q.b,mask,color);
 block(b,name,(q.l+x)*.5,y,(z+q.f)*.5,x-q.l,h,q.f-z,mask,color);
 const {p,w}=sides(b,q).edge;
 block(p,name,0,y,-w*.25,w,h,w*.5,mask,color);
}
function mirrorGeometry(g){
 // Keep local reading direction and UVs for signs. Reflection in object
 // space is only needed for asymmetric shapes such as the clipped slab.
 if(g.type==='BoxGeometry'||g.type==='PlaneGeometry'||g.type==='CylinderGeometry'||
   g.type==='SphereGeometry'||g.name.startsWith('槽型字'))return g;
 if(reflected.has(g))return reflected.get(g);
 const q=g.clone();q.scale(-1,1,1);
 if(!q.index)q.setIndex(Array.from({length:q.attributes.position.count},(_,i)=>i));
 const indices=q.index.array;
 for(let j=0;j<indices.length;j+=3){
   const v=indices[j+1];indices[j+1]=indices[j+2];indices[j+2]=v;
 }
 q.computeBoundingBox();q.computeBoundingSphere();reflected.set(g,q);return q;
}
// M' = S M S has positive determinant and remains compatible with the
// native instance pipeline. Never put a negative world scale on a mesh.
export function mirror(build){
 for(const row of build.batches.values()){
   row.geo=mirrorGeometry(row.geo);
   for(const m of row.m){
     const a=m.elements;
     for(const k of [1,2,4,8,12])a[k]*=-1;
   }
 }
 for(const list of [build.boxes,build.points])for(const obj of list){
   obj.x=-obj.x;obj.yaw=-obj.yaw;
 }
}
export function porticoLight(b,x,y,z,power=5.28,reach=6.44,color=0xffbc7c,tilt=.073,yaw=0){
 b.anchor('light',x,y,z,yaw,{power,reach,color,fixture:'street',tilt});
}
export function pier(b,l,x,z,base,h,slim=false){
 const r=slim?.279:.389;
 block(b,'estuary.post',x,base,z,r*1.98,h,r*1.98,7,porcelain);
 if(l===2){b.box(x,base+h*.5,z,r*1.81,h,r*1.81,porcelain,'ceramic');return;}
 b.rod(x,base+h*.5,z,r,h,porcelain,'ceramic',0,0,!l);
 b.rod(x,base+.273,z,r+.091,.546,indigo,'ribs');
 b.rod(x,base+h-.123,z,r+.114,.246,indigo,'metal');
 b.rod(x,base+.561,z,r+.043,.067,sand,'brass');
 b.rod(x,base+h-.28,z,r+.04,.065,amber,'lit');
 if(!l){
   b.rod(x,base+.073,z,r+.127,.146,fog,'metal');
   for(let j=0;j<6;j++){
     const a=j*PI/3;
     b.box(x+r*Math.sin(a),base+.782,z+r*Math.cos(a),.064,.301,.023,fawn,'brass',a);
   }
 }
}
