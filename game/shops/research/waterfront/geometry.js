import * as T from 'three';
import {PI,TAU} from '../../../library/kit.js';

const catalogue=new Map();
// A regular patch takes one forward and one transverse parameter. Positions
// are in metres. The direction callback fixes winding for each independent
// sheet and the seam vertices are shared for smooth continuous highlights.
export function patch(name,n,m,pos,direction){
 const key=name+'.'+n+'.'+m;
 if(catalogue.has(key))return catalogue.get(key);
 const vertices=[],indices=[],uv=[];
 const A=new T.Vector3(),B=new T.Vector3(),C=new T.Vector3(),normal=new T.Vector3();
 const along=new Float32Array(m+1);
 for(let j=0;j<=n;j++){
   let cross=0;
   for(let k=0;k<=m;k++){
     const v=j/n,u=k/m;
     const point=pos(u,v),index=vertices.length/3;
     if(j){
       A.fromArray(vertices,3*(index-m-1));along[k]+=A.distanceTo(B.set(...point));
     }
     if(k){
       A.fromArray(vertices,3*(index-1));cross+=A.distanceTo(B.set(...point));
     }
     vertices.push(...point);uv.push(cross,along[k]);
     if(j&&k){
       const a=index-m-2,b=a+1,c=index,d=index-1;
       A.fromArray(vertices,3*a);B.fromArray(vertices,3*b);C.fromArray(vertices,3*d);
       normal.crossVectors(B.sub(A),C.sub(A));
       const aim=typeof direction==='function'?direction(u,v):direction;
       if(normal.dot(B.set(...aim))>=0)indices.push(a,b,c,a,c,d);else indices.push(a,c,b,a,d,c);
     }
   }
 }
 const g=new T.BufferGeometry();
 g.setAttribute('position',new T.Float32BufferAttribute(vertices,3));
 g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(indices);
 g.computeVertexNormals();g.computeBoundingBox();g.computeBoundingSphere();g.name='水岸 / '+key;
 catalogue.set(key,g);return g;
}
export const put=(b,geo,color,material)=>b.put(geo,0,0,0,1,1,1,color,material);
export function wavePoint(u,v,dy=0,out=0){
 const x=u*(29.781-1.662*Math.pow(v,6));
 const sweep=.839*Math.cos((u+.29)*PI*1.431)+.327*Math.cos(u*PI*.674);
 const z=-2.033+12.717*v+1.279*v*Math.cos((u-.184)*PI*.733)+sweep+out;
 const crown=3.239*Math.exp(-Math.pow((u+.163)/.282,2));
 const edge=1.746*Math.pow(Math.abs(v),3.169);
 const y=11.484+2.487*u*u+.633*u+crown+edge+.626*v*Math.cos((u+.232)*TAU);
 return [x,y+dy,z];
}
const F=(k,r)=>k+(1-k)*r;
// Broken into opaque bays and two genuine skylight apertures. No opaque
// panel hides behind the translucent strips. Fascia, soffit and upper skin
// are separate so the lower path sees the framing and the sky.
export function sail(l,index,lower=false){
 const lanes=[[-1,-.727],[-.727,-.61],[-.61,.122],[.122,.253],[.253,1]];
 const [a,b]=lanes[index];
 const glazed=index===1||index===3;
 const height=(v)=>glazed?.641:(lower?0:.596+.243*(1.-v*v));
 const n=[14,5,3][l],m=[60,25,16][l];
 const path=(r,t)=>{const v=a+(b-a)*t;return wavePoint(r*2-1,v,height(v));};
 const bands=Math.max(1,Math.ceil((b-a)*n));
 const g=patch('白浪/屋面/'+index+'/'+(+lower),bands,m,path,[0,lower?-1:1,0]);
 if(glazed&&g.attributes.uv.getX(m)>1.1)for(let j=0;j<=bands;j++)for(let i=0;i<=m;i++)
   g.attributes.uv.setXY(j*(m+1)+i,i/m,j/bands);
 return g;
}
export function fascia(l,v,low,high,offset){
 const z=offset*(v>0?1:-1);
 const pose=(r,t)=>wavePoint(2*r-1,v,low+t*(high-low),z);
 return patch('白浪/檐口/'+[v,low,high,offset],1,[60,25,16][l],pose,[0,0,v>0?1:-1]);
}
export function portEnd(l,side){
 return patch('白浪/山墙/'+side,1,[26,15,8][l],(r,t)=>{
   const v=2*r-1;
   return wavePoint(side,v,t*(.596+.243*(1.-v*v)));
 },[side,0,0]);
}
export function slat(l,u,a,z,offset,reach,orientation=1){
 const path=(x,y)=>wavePoint(u+(x-.5)*reach,a+y*(z-a),offset);
 return patch('白浪/铝翼/'+[u,a,z,offset,reach],Math.max(1,Math.ceil([11,6,3][l]*(z-a))),1,path,[0,orientation,0]);
}
export function triangle(name,x0,y0,x1,y1,depth,peak=1){
 const key='厂房/山墙/'+name;
 if(catalogue.has(key))return catalogue.get(key);
 const p=[],uv=[],idx=[];
 for(const sign of [-1,1]){
   const front=depth*.5*sign,i=p.length/3;
   p.push(x0,y0,front,x1,y0,front,x0+(x1-x0)*peak,y1,front);
   uv.push(0,0,x1-x0,0,(x1-x0)*peak,y1-y0);
   if(sign>0)idx.push(i,i+1,i+2);else idx.push(i,i+2,i+1);
 }
 const g=new T.BufferGeometry();
 g.setAttribute('position',new T.Float32BufferAttribute(p,3));
 g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(idx);
 g.computeVertexNormals();g.computeBoundingSphere();g.name=key;catalogue.set(key,g);return g;
}
export function tunnel(l,offset=0){
 // Barrel vault arched above the museum entry.
 return patch('炉光/券廊/'+offset,1,[23,12,6][l],(u,v)=>{
   const a=PI*u;
   return [Math.cos(a)*(.5+offset),Math.sin(a)*(1+offset)-.5,v-.5];
 },(u,v)=>[Math.cos(PI*u),Math.sin(PI*u),0]);
}
export function tube(key,points,r=.05,steps=12,sides=8){
 const id='管线/'+[key,r,steps,sides];
 if(catalogue.has(id))return catalogue.get(id);
 const path=new T.CatmullRomCurve3(points.map(p=>new T.Vector3(...p)));
 const g=new T.TubeGeometry(path,steps,r,sides);
 g.name=id;catalogue.set(id,g);return g;
}
export function wedge(side,low,high,depth){
 // A vertical side, sealed below an inclined stair or ramp flight.
 const key='扶壁/'+[side,low,high,depth];
 return patch(key,1,1,(u,t)=>[0,(low*u+high*(1-u))*t,(u-.5)*depth],[side,0,0]);
}

