import * as T from 'three';
import {blockKinds,swatch,blockWall,faceMeta,dark,steel,light,silver} from './skin.js';
const statics=new Map();
export const baseHeight=4.5,floorPitch=3.24;
function geometry(key,points,indices){
 if(statics.has(key))return statics.get(key);
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(points.flat(),3));
 g.setAttribute('uv',new T.Float32BufferAttribute(points.flatMap(p=>[p[0]+.5,p[1]+.5]),2));
 g.setIndex(indices);g.computeVertexNormals();g.name='街屋 / '+key;
 statics.set(key,g);return g
}
export function shed(){
 return geometry('锯齿屋顶',[[-.5,0,-.5],[.5,0,-.5],[.5,1,-.5],[-.5,0,.5],[.5,0,.5],[.5,1,.5]],
   [0,2,1,3,4,5,0,1,3,1,4,3,0,3,2,3,5,2,1,2,4,2,5,4])
}
export function reveal(){
 const pts=[],ix=[];
 // Outside return, projecting bullnose and recessed aperture.
 for(const [w,h,z] of [[.549,.548,0],[.549,.548,.779],[.5,.5,1],[.5,.5,.037]]){
    pts.push([-w,-h,z],[w,-h,z],[w,h,z],[-w,h,z])
 }
 for(let k=0;k<3;k++)for(let i=0;i<4;i++){
  const a=k*4+i,b=k*4+(i+1)%4;
  ix.push(a,b,a+4,b,b+4,a+4)
 }
 return geometry('窗套',pts,ix)
}
export function lintel(){
 return geometry('窗台',[[-.5,.5,0],[.5,.5,0],[-.5,.5,1],[.5,.5,1],[-.5,-.5,1],[.5,-.5,1]],[0,2,1,2,3,1,2,4,3,3,4,5])
}
export function corner(){
 // Rounded quarter-turn cornice. Straight front and side are mated to
 // the two radial edges. Closed top, return lip and shaded underside.
 const points=[[0,-.5,0],[0,.5,0]],idx=[];
 for(let j=0;j<=6;j++){
   const a=j*Math.PI/12,x=-Math.sin(a),z=Math.cos(a);
   points.push([x,-.5,z],[x,.5,z]);
   if(j<6){const k=2*j+2;idx.push(0,k+2,k,1,k+1,k+3,k,k+2,k+1,k+1,k+2,k+3)}
 }
 return geometry('转角檐',points,idx.reverse())
}
function triangleCount(shape){
 if(typeof shape!=='string')return (shape.index?.count??shape.attributes.position.count)/3;
 return ({box:12,plane:2,rod:40,drum:96,globe:20,frond:80,ball:120,ring:504})[shape]??24
}
// Budget is local even when hundreds of buildings share one Build.
export function budget(b,limit){
 let used=0;
 function layer(original){
  const p=Object.create(original);
  p.at=(...a)=>layer(original.at(...a));
  p.put=function(shape,...args){
   const n=triangleCount(shape);
   if(used+n<=limit){original.put(shape,...args);used+=n}
   return this
  };
  return p
 }
 return {model:layer(b),left:()=>limit-used}
}
export function dimensions({kind='cafe',w=24,d=22,levels=6,seed=1,lod=0}={}){
 const id=blockKinds.indexOf(kind);
 if(id<0)throw Error('Unknown block kind '+kind);
 levels=Math.max(2,Math.min(16,Math.floor(levels)));
 const width=w-2.19,front=-1.632,back=-d+1.807,depth=front-back;
 const H=baseHeight+(levels-1)*floorPitch;
 return {kind,id,seed,w,d,levels,lod,width,front,back,depth,mid:(front+back)/2,H,...swatch(id,seed),parts:[]}
}
export function buildMass(b,c){
 const {id,seed,w,d,width:W,front:F,back:B,depth:D,mid:M,levels,H,wall,base,trim,lamp}=c;
 const shell=(x,y,front,back,width,count)=>{
   if(count<1)return;
   const h=count*floorPitch,z=(front+back)*.5;
   b.box(x,y+h*.5,z,width,h,front-back,faceMeta(id,count,seed),blockWall());
   c.parts.push({x,y,front,back,width,count});
 };
 const mat=blockWall();
 b.box(0,2.248,(-2.698-d+.413)*.5,w-2.233,4.496,d-3.111,faceMeta(id,1,seed,1),mat);
 b.box(0,4.417,M+.25,w-.839,.284,D+1.211,base,'paint');
 b.box(0,3.947,-1.349,w-.936,.417,2.432,id===5?base:trim,'paint');
 b.solid(0,(-1.81-d+.277)*.5,w-1.962,d-2.087,4.5,0,'city.block');
 b.solid(0,M,W,D,H-4.5,4.5,'city.upper');
 b.solid(0,-1.457,w-.827,2.538,.719,3.718,'city.awning');
 const count=levels-1;
 if(id===0){
   const terraces=count>3?1:0,y=H-terraces*floorPitch;
   shell(0,4.5,F,B,W,count-terraces);
   if(terraces)shell(W*.086,y,F-1.578,B+.633,W*.765,terraces);
   b.box(W*.086,H+.193,M-.541,W*.809,.392,D-1.517,wall,'paint');
   b.box(-W*.401,y+.381,M,.818,.721,D-.292,base,'metal');
   b.box(-W*.277,y+.337,F+.278,W*.471,.603,.792,wall,'paint')
 }else if(id===1){
   shell(0,4.5,F,B,W,count);
   const n=w<26?3:4;
   for(let k=0;k<n;k++)b.put(shed(),((k+.5)/n-.5)*W,H-.022,M,W/n-.094,2.18,D-.214,0x495761,'metal');
   b.box(W*.34,H+.759,B+2.192,1.282,6.244,1.369,0x824632,'paint');
   b.box(W*.34,H+3.864,B+2.192,1.451,.239,1.532,dark,'metal');
 }else if(id===2){
   for(const s of [-1,1])shell(s*W*.296,4.5,F-(s===1?.641:0),B,W*.408,count);
   b.box(0,(H+5.66)*.5,M+.291,W*.185,H-3.31,D+.659,base,'ribs');
   b.box(0,H+1.314,M+.155,W*.219,.407,D+1.013,silver,'paint');
   b.box(0,H+.128,M,W+.762,.318,D+.839,wall,'paint');
   b.box(-W*.269,H+.991,B+D*.383,W*.242,1.921,D*.267,steel,'ribs')
 }else if(id===3){
   shell(-W*.099,4.5,F,B,W*.802,count);
   b.box(W*.398,(H+6.341)*.5,M-.331,W*.202,H-2.606,D-.296,base,'metal');
   b.box(W*.388,H+1.897,M-.292,W*.223,.352,D-.305,trim,'metal');
   b.box(-W*.097,H+.177,M,W*.834,.412,D+.523,steel,'metal');
   b.box(-W*.103,H+.916,M-.3,W*.496,1.721,D*.44,dark,'ribs')
 }else if(id===4){
   shell(0,4.5,F,B,W,count);
   b.box(0,H+.201,M,W+.694,.407,D+.854,base,'paint');
   b.box(-W*.33,H+1.911,F-.957,W*.361,3.725,.416,dark,'metal');
   b.box(W*.34,H+1.648,M-.666,W*.289,3.445,3.753,trim,'ribs');
   b.box(-W*.431,(H+4.533)*.5,F+.477,1.389,H-4.317,1.032,trim,'paint')
 }else if(id===5){
   const plinth=Math.min(2,count),y=4.5+plinth*floorPitch;
   shell(0,4.5,F,B,W,plinth);
   if(count>plinth)shell(-W*.131,y,F-2.461,B+.617,W*.684,count-plinth);
   b.box(0,y+.128,M+.197,W+1.772,.477,D+1.354,steel,'metal');
   b.box(-W*.135,H+.204,M-.916,W*.719,.498,D-2.268,base,'paint');
   b.box(W*.301,y+.718,M,W*.264,1.317,D*.843,trim,'ribs');
   b.box(0,4.381,-.601,w-.296,.483,1.04,base,'metal')
 }else{
   const lower=Math.min(count,Math.max(1,Math.floor(count*.45))),y=4.5+lower*floorPitch;
   shell(W*.057,4.5,F-.791,B,W*.847,lower);
   if(count>lower)shell(-W*.062,y,F+.577,B+.763,W*.879,count-lower);
   b.box(W*.409,(H+5.445)*.5,M-.389,W*.183,H-3.521,D-.241,trim,'ribs');
   b.box(-W*.061,y+.049,M+.597,W*.926,.536,D+.95,wall,'paint');
   b.box(-W*.057,H+.216,M+.381,W*.925,.499,D+.719,wall,'paint');
   b.box(-W*.193,H+1.237,M-.427,W*.503,1.993,D*.436,base,'metal')
 }
 return c
}
