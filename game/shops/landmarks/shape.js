// Normalised solids shared by all setbacks. One instanced batch per profile
// and material. All ellipse normals account for nonuniform object scaling.
import * as T from 'three';
import {NativeSurface} from '../../library/native-surface.js';
const half=Math.PI*.5;
function path(radius,segments,corner){
 const out=[];
 for(let i=0;i<4;i++){
  const cx=([1,-1,-1,1][i])*(.5-radius),cz=([1,1,-1,-1][i])*(.5-radius);
  for(let j=0;j<=segments;j++){
   const a=(i+j/segments)*half,nx=Math.cos(a),nz=Math.sin(a);
   out.push([cx+radius*nx,cz+radius*nz,nx,nz])
  }
 }
 return out
}
function createProfile(radius,count,slope=0){
 const loop=path(radius,count),len=loop.length;
 const pos=[],norm=[],uv=[],idx=[];
 const partial=[0];
 for(let i=0;i<len;i++){
  const [x,z]=loop[i],n=loop[(i+1)%len];
  partial.push(partial[i]+Math.hypot(x-n[0],z-n[1]))
 }
 const vertex=(x,y,z,nx,ny,nz,u,v)=>{pos.push(x,y,z);norm.push(nx,ny,nz);uv.push(u,v)};
 const h=x=>.5-slope*(x+.5);
 for(let i=0;i<=len;i++){
  const [x,z,nx,nz]=loop[i%len],u=partial[i]/partial[len];
  vertex(x,-.5,z,nx,0,nz,u,0);
  vertex(x,h(x),z,nx,0,nz,u,1);
  if(i<len){
   const a=i*2;
   idx.push(a,a+1,a+2,a+1,a+3,a+2)
  }
 }
 for(const s of [-1,1]){
  const base=pos.length/3;
  vertex(0,s<0?-.5:h(0),0,s<0?0:slope,s,0,.5,.5);
  for(let i=0;i<len;i++){
   const [x,z]=loop[i];
   vertex(x,s<0?-.5:h(x),z,s<0?0:slope,s,0,x+.5,z+.5);
   const a=base+i+1,b=base+1+(i+1)%len;
   if(s<0)idx.push(base,a,b);else idx.push(base,b,a)
  }
 }
 const g=new T.BufferGeometry();
 g.setAttribute('position',new T.Float32BufferAttribute(pos,3));
 g.setAttribute('normal',new T.Float32BufferAttribute(norm,3));
 g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(idx);
 g.name='横向层板 '+radius;g.computeBoundingSphere();return g
}
export const arcShape=createProfile(.228,7),ovalShape=createProfile(.393,8),softShape=createProfile(.077,3),bevelShape=createProfile(.131,1),crownShape=createProfile(.131,1,.643);
export function arc(b,x,y,z,w,h,d,tint,mat='coat',profile=arcShape){
 b.put(profile,x,y,z,w,h,d,tint,mat)
}
let glass;
export function curtain(){
 if(glass)return glass;
 glass=new NativeSurface();
 glass.name='白汐湾 · 弧形低反射幕墙';
 return glass
}

export function glazing(b,x,y,z,w,h,d,tint,shape=arcShape){
 arc(b,x,y,z,w-.36,h-.08,d-.36,0x303944,'coat',shape);
 arc(b,x,y,z,w,h,d,tint,curtain(),shape)
}

// A continuous footprint under the recessed lobby. The curved portions are
// tangent OBBs, so pedestrians can round a corner without hitting an empty
// metre of pavement. radius uses the same normalised width/depth as the mesh.
export function roundedFootprint(b,id,x,z,w,d,h,radius,count){
 const ax=w*radius,az=d*radius;
 b.solid(x,z,w-ax*2,d,h,0,id);
 b.solid(x,z,w,d-az*2,h,0,id);
 if(count>1)b.solid(x,z,w-.676*ax,d-.676*az,h,0,id);
 for(const u of [-1,1])for(const v of [-1,1])for(let k=0;k<count;k++){
   const a=k*half/count,t=(k+1)*half/count;
   const p=(a+t)*.5;
   const cx=u*(w*.5-ax+.5*ax*(Math.cos(a)+Math.cos(t)));
   const cz=v*(d*.5-az+.5*az*(Math.sin(a)+Math.sin(t)));
   const width=Math.hypot(ax*(Math.cos(a)-Math.cos(t)),az*(Math.sin(a)-Math.sin(t)));
   const yaw=Math.atan2(u*Math.cos(p)/ax,v*Math.sin(p)/az);
   const depth=Math.min(ax,az)*(count===1?.964:.641);
   const inset=depth*.5-(count>1?.063:0);
   b.solid(x+cx-inset*Math.sin(yaw),z+cz-inset*Math.cos(yaw),width+.084,depth,h,0,id,yaw)
 }
}
