import * as T from 'three';
import {appliance} from './weather.js';
import {steel,silver,dark} from './skin.js';

let blade,frame,caseShape;
function buildCase(){
 if(caseShape)return caseShape;
 const p=[],uv=[],ix=[],loop=[[-.461,-.5],[.461,-.5],[.5,-.461],[.5,.461],[.461,.5],[-.461,.5],[-.5,.461],[-.5,-.461]];
 for(const [d,s] of [[-.5,1],[.334,1],[.5,.962]])for(const [x,y] of loop){p.push(x*s,y*s,d);uv.push(x+.5,y+.5)}
 for(let j=0;j<8;j++){
  for(let r=0;r<2;r++){
    const a=j+8*r,b=(j+1)%8+8*r;
    ix.push(a,b,a+8,a+8,b,b+8)
  }
  if(j>0&&j<7)ix.push(16,16+j,17+j,0,j+1,j)
 }
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
 g.setIndex(ix);caseShape=g.toNonIndexed();caseShape.computeVertexNormals();caseShape.name='接缝与折弯金属外壳';return caseShape
}
export function enclosure(b,x,y,z,w,h,d,tint){
 b.put(buildCase(),x,y,z,w,h,d,tint,appliance())
}
function guard(){
 if(frame)return frame;
 const p=[],uv=[],ids=[];
 for(const radius of [.213,.325,.453,.476]){
   const N=18,off=p.length/3;
   for(let i=0;i<N;i++)for(const size of [radius,radius+.012]){
     const a=i*Math.PI*2/N,x=Math.cos(a)*size,y=Math.sin(a)*size;
     p.push(x,y,.009);uv.push(x+.5,y+.5)
   }
   for(let i=0;i<N;i++){
    const a=i*2+off,b=off+(i+1)%N*2;
    ids.push(a,a+1,b,b,a+1,b+1)
   }
 }
 const g=frame=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));
 g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(ids);g.computeVertexNormals();return g
}
function rotor(){
 if(blade)return blade;
 const p=[],uv=[],ids=[],N=24;
 for(let j=0;j<N;j++){
   const a=Math.PI*2*j/N;
   p.push(.51*Math.cos(a),.51*Math.sin(a),0);uv.push(.5+.5*Math.cos(a),.5+.5*Math.sin(a));
   if(j>0&&j<N-1)ids.push(0,j,j+1)
 }
 for(let t=0;t<5;t++){
  const a=t*Math.PI*.4,i=p.length/3;
  for(const [r,q,h] of [[0,0,.012],[.39,a+.016,.024],[.435,a+.361,.031],[.316,a+.886,.018],[.099,a+.873,.01]]){
    p.push(r*Math.cos(q),r*Math.sin(q),h);uv.push(r*Math.cos(q)+.5,r*Math.sin(q)+.5)
  }
  ids.push(i,i+1,i+2,i,i+2,i+3,i,i+3,i+4)
 }
 const g=blade=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));
 g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(ids);g.computeVertexNormals();return g
}
export function condenserFace(b,x,h){
 b.put(rotor(),x,0,.427,h,h,h,0x233744,'metal');
 b.put(guard(),x,0,.449+h*.03,h,h,h,silver,'metal');
 for(let q=0;q<4;q++)b.box(x,0,.467+h*.03,.011,h*.944,.012,steel,'metal',0,q*Math.PI*.25);
 b.box(x,0,.478+h*.03,h*.117,h*.117,.021,0xb3c1c8,appliance(),0,.686)
}
