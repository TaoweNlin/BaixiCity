import * as T from 'three';
import {PI,TAU} from '../../../library/kit.js';

// Shared unit-space components for the three building types. Angles in
// radians. Every shape has indexed UVs, sharp returns and deliberate
// smoothing at curved rails. No geometry is tied to a single seed.
const library=new Map();
function model(key,draw){
 if(library.has(key))return library.get(key);
 const positions=[],normals=[],uv=[],ix=[];
 const first=new T.Vector3(),second=new T.Vector3(),n=new T.Vector3();
 function face(points,direction,tex,smoothed){
   first.set(...points[1]).sub(n.set(...points[0]));
   second.set(...points[2]).sub(n);
   n.crossVectors(first,second).normalize();
   const reverse=n.x*direction[0]+n.y*direction[1]+n.z*direction[2]<0;
   if(reverse)n.negate();
   const base=positions.length/3;
   for(let j=0;j<points.length;j++){
     positions.push(...points[j]);
     if(smoothed)normals.push(...smoothed[j]);else normals.push(n.x,n.y,n.z);
     uv.push(...(tex?.[j]??[[0,0],[1,0],[1,1],[0,1]][j]));
     if(j>1){
       if(reverse)ix.push(base,base+j,base+j-1);else ix.push(base,base+j-1,base+j);
     }
   }
 }
 draw(face);
 const g=new T.BufferGeometry();
 g.setAttribute('position',new T.Float32BufferAttribute(positions,3));
 g.setAttribute('normal',new T.Float32BufferAttribute(normals,3));
 g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(ix);
 g.name='天际 / '+key;g.computeBoundingBox();g.computeBoundingSphere();
 library.set(key,g);
 return g;
}

function circle(n){
 return Array.from({length:n},(_,j)=>{
   const t=j*TAU/n,x=Math.sin(t),z=Math.cos(t);
   return [x*.5,z*.5,x,z];
 });
}
function rounded(n,r){
 const path=[];
 for(let j=0;j<4;j++){
   const x=([1,1,-1,-1][j])*(.5-r),z=([1,-1,-1,1][j])*(.5-r);
   for(let k=0;k<=n;k++){
     const a=(j+k/n)*PI*.5,nx=Math.sin(a),nz=Math.cos(a);
     path.push([x+nx*r,z+nz*r,nx,nz]);
   }
 }
 return path;
}
// Upright hollow or solid extrusion, wrapped UV follows the true perimeter.
function shell(face,path,inner=0,cap=true){
 const n=path.length,s=[0];
 for(let j=0;j<n;j++){
   const a=path[j],b=path[(j+1)%n];
   s.push(s[j]+Math.hypot(a[0]-b[0],a[1]-b[1]));
 }
 const point=(a,y,r)=>[a[0]*r,y,a[1]*r];
 const unit=(a,k)=>[a[2]*k,0,a[3]*k];
 const tex=(a,r)=>[.5+r*a[0],.5+r*a[1]];
 for(let j=0;j<n;j++){
   const a=path[j],b=path[(j+1)%n];
   const u=s[j]/s[n],v=s[j+1]/s[n];
   for(const k of inner?[1,-1]:[1]){
     const r=k===1?1:inner;
     face([point(a,-.5,r),point(b,-.5,r),point(b,.5,r),point(a,.5,r)],unit(a,k),
       [[u,0],[v,0],[v,1],[u,1]],[unit(a,k),unit(b,k),unit(b,k),unit(a,k)]);
   }
   if(cap)for(const k of [-1,1]){
     const y=k*.5;
     if(inner)face([point(a,y,1),point(b,y,1),point(b,y,inner),point(a,y,inner)],[0,k,0],
       [tex(a,1),tex(b,1),tex(b,inner),tex(a,inner)]);
     else face([[0,y,0],point(a,y,1),point(b,y,1)],[0,k,0],[[.5,.5],tex(a,1),tex(b,1)]);
   }
 }
}
export function plan(lod,radius=.247,cap=true){
 const steps=[6,3,1][lod];
 return model('转角 '+[steps,radius,+cap],f=>shell(f,rounded(steps,radius),0,cap));
}
export function annulus(lod,ratio=.813,cap=true){
 const steps=[48,24,16][lod];
 return model('环廊 '+[steps,ratio,+cap],f=>shell(f,circle(steps),ratio,cap));
}
export function disc(lod,cap=true){
 const steps=[36,20,12][lod];
 return model('圆厅 '+[steps,+cap],f=>shell(f,circle(steps),0,cap));
}
// Lofted copperwork, square mansard umbrellas and eight-sided lanterns.
// Profile rows hold elevation and diameter relative to the outer envelope.
export function lantern(key,rows,sides=8){
 return model('塔冠 '+[key,sides],face=>{
   const path=Array.from({length:sides},(_,i)=>{
     const angle=(i+.5)*TAU/sides;
     const half=.5/Math.cos(PI/sides);
     return [Math.sin(angle)*half,Math.cos(angle)*half];
   });
   const at=(p,row)=>[p[0]*row[1],row[0]-.5,p[1]*row[1]];
   for(let t=1;t<rows.length;t++)for(let j=0;j<sides;j++){
     const a=path[j],b=path[(j+1)%sides],lo=rows[t-1],hi=rows[t];
     face([at(a,lo),at(b,lo),at(b,hi),at(a,hi)],[a[0]+b[0],0,a[1]+b[1]],
       [[j/sides,lo[0]],[(j+1)/sides,lo[0]],[(j+1)/sides,hi[0]],[j/sides,hi[0]]]);
   }
   for(const sign of [-1,1])for(let i=0;i<sides;i++){
     const line=sign>0?rows.at(-1):rows[0],a=path[i],b=path[(i+1)%sides];
     face([[0,line[0]-.5,0],at(a,line),at(b,line)],[0,sign,0]);
   }
 });
}
export function gable(){
 return model('双坡山墙',f=>{
   for(const k of [-1,1]){
     f([[-.5,-.5,.5*k],[.5,-.5,.5*k],[0,.5,.5*k]],[0,0,k],[[0,0],[1,0],[.5,1]]);
     f([[.5*k,-.5,-.5],[.5*k,-.5,.5],[0,.5,.5],[0,.5,-.5]],[k,1,0]);
   }
   f([[-.5,-.5,-.5],[.5,-.5,-.5],[.5,-.5,.5],[-.5,-.5,.5]],[0,-1,0]);
 });
}
export function arch(lod,inner=.791){
 const n=[14,9,5][lod];
 return model('券石 '+[n,inner],f=>{
   function pt(j,r,z){const a=j*PI/n;return [.5*r*Math.cos(a),r*Math.sin(a)-.5,z*.5];}
   for(let j=0;j<n;j++){
     const m=j+1,a=(j+.5)*PI/n;
     for(const k of [-1,1]){
       const r=k===1?1:inner;
       f([pt(j,r,-1),pt(j,r,1),pt(m,r,1),pt(m,r,-1)],[Math.cos(a)*k,Math.sin(a)*k,0]);
       f([pt(j,1,k),pt(m,1,k),pt(m,inner,k),pt(j,inner,k)],[0,0,k]);
     }
   }
 });
}
// A continuous folded upright wing, narrow at the foot and broad at the
// cantilever. Profile points are (height, left side, right side).
export function flare(key,rows){
 return model('竖翼 '+key,f=>{
   for(let i=1;i<rows.length;i++){
     const [a,l,r]=rows[i-1],[b,u,v]=rows[i];
     for(const k of [-1,1]){
       f([[l,a,k*.5],[r,a,k*.5],[v,b,k*.5],[u,b,k*.5]],[0,0,k]);
       const x=k>0?r:l,X=k>0?v:u;
       f([[x,a,-.5],[x,a,.5],[X,b,.5],[X,b,-.5]],[k,0,0]);
     }
   }
   for(const k of [-1,1]){
     const [h,x,y]=k>0?rows.at(-1):rows[0];
     f([[x,h,-.5],[x,h,.5],[y,h,.5],[y,h,-.5]],[0,k,0]);
   }
 });
}

