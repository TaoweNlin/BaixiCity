import * as T from 'three';
import {letterSet} from '../../../library/letters.js';
import {plan,disc,annulus,arch,lantern} from '../skyline/forms.js';
import {seeded} from '../../../library/kit.js';
import {rectangle} from './graphics.js';

export const PI=Math.PI,TAU=PI*2;
export {seeded,arch,lantern};
const paints=Object.freeze({
 // roughness, metallic, material mode. Slots 20 and 21 use the printed atlas.
 enamel:[.343,.087,0],paint:[.534,.081,0],plaster:[.784,.006,1],
 porcelain:[.237,.049,2],oak:[.504,.024,3],steel:[.239,.869,4],
 brass:[.28,.754,4],leather:[.54,.033,5],ceramic:[.193,.042,6],
 canvas:[.774,.012,7],crumb:[.599,0,8],groove:[.32,.067,9],
 grille:[.502,.306,10],felt:[.834,0,11],chrome:[.136,.881,4],
 rubber:[.762,.009,0],gold:[.215,.863,4],lamp:[.302,.023,12],
 gel:[.168,.164,13],floor:[.349,.029,14],timber:[.418,.041,15],
 terrazzo:[.371,.014,16],brick:[.672,.009,17],icing:[.31,.01,18],
 steamed:[.601,.0,19],print:[.534,.02,20],panel:[.289,.093,21],
 tea:[.167,.056,22],lacquer:[.226,.167,23],ripple:[.358,.154,24],meter:[.194,.12,25]
});
const stock=new Map();
function once(key,init){
 let g=stock.get(key);
 if(!g){g=init();stock.set(key,g);}
 return g;
}
function unit(key){
 if(typeof key!=='string')return key;
 return once(key,()=>{
   if(key==='box')return new T.BoxGeometry();
   if(key==='chamfer')return new T.BoxGeometry(1,1,1,3,3,3);
   if(key==='sheet')return new T.PlaneGeometry();
   if(key==='circle')return new T.CircleGeometry(.5,28);
   if(key==='leaf')return new T.SphereGeometry(.5,7,4);
   if(key==='ball')return new T.SphereGeometry(.5,12,7);
   if(key==='orb')return new T.SphereGeometry(.5,19,11);
   if(key==='wing')return new T.SphereGeometry(.5,18,8,0,TAU,0,PI*.5);
   if(key==='nut')return new T.IcosahedronGeometry(.5,0);
   if(key.startsWith('cyl'))return new T.CylinderGeometry(.5,.5,1,+key.slice(3)||12);
   if(key.startsWith('wire'))return new T.CylinderGeometry(.5,.5,1,+key.slice(4)||6,1,true);
   throw Error('Unknown interior shape '+key);
 });
}
// Smooth lathed ceramic, dough, glass and lighting profiles in unit space.
// Rows are (height in [0,1], diameter / largest diameter).
export function lathe(label,rows,n=16){
 return once('lathe:'+label+'_'+n,()=>new T.LatheGeometry(rows.map(([y,w])=>new T.Vector2(.5*w,y-.5)),n));
}
export function hoop(ratio=.088,n=26,segments=6,arc=TAU){
 return once('hoop:'+ratio+'_'+n+'_'+segments+'_'+arc,()=>new T.TorusGeometry(.5,.5*ratio,segments,n,arc));
}
export function circleExtrude(label,path,depth=.082,bevel=.017){
 return once('badge:'+label,()=>{
   const p=new T.Shape();path(p);
   const g=new T.ExtrudeGeometry(p,{depth,bevelEnabled:bevel>0,bevelSize:bevel,bevelThickness:bevel,curveSegments:15,bevelSegments:1});
   g.computeBoundingBox();const dims=g.boundingBox.getSize(new T.Vector3());
   g.center().scale(1/dims.x,1/dims.y,1/dims.z);return g;
 });
}
const vec=(a,b,c)=>new T.Vector3(a,b,c);
const up=vec(0,1,0),q=new T.Quaternion(),arg=new T.Euler(),pos=vec(),scale=vec(),nrm=vec(),tint=new T.Color();
const profile=new T.Matrix3();
function matrix(x,y,z,w,h,d,yaw=0,rx=0,rz=0){
 if(yaw?.isQuaternion)q.copy(yaw);
 else q.setFromEuler(arg.set(rx,yaw,rz,'YXZ'));
 return new T.Matrix4().compose(pos.set(x,y,z),q,scale.set(w,h,d));
}
function bevelVertex(v,n,dim,r){
 // Chamfers are expressed in metres. An anisotropic panel keeps the same
 // highlight width on its short returns as it does along the long edge.
 const x=Math.abs(v.x)>.39?Math.sign(v.x):0;
 const y=Math.abs(v.y)>.39?Math.sign(v.y):0;
 const z=Math.abs(v.z)>.39?Math.sign(v.z):0;
 const k=1/Math.sqrt(x*x+y*y+z*z);
 v.x=Math.sign(v.x)*(.5-r/dim.x)+x*r*k/dim.x;
 v.y=Math.sign(v.y)*(.5-r/dim.y)+y*r*k/dim.y;
 v.z=Math.sign(v.z)*(.5-r/dim.z)+z*r*k/dim.z;
 n.set(x*dim.x,y*dim.y,z*dim.z);
}

export class Forge{
 constructor(lod=0,parent=null,pose=new T.Matrix4()){
   this.l=lod;this.pose=pose;
   this.groups=parent?.groups??{body:[],glass:[]};
   this.level=parent?.level??lod;
 }
 at(x=0,y=0,z=0,yaw=0,rx=0,rz=0){
   return new Forge(this.l,this,this.pose.clone().multiply(matrix(x,y,z,1,1,1,yaw,rx,rz)));
 }
 push(shape,x,y,z,w,h,d,color,finish,yaw=0,rx=0,rz=0,round=0,rect=null,layer='body'){
   if(!(w>0&&h>0&&d>0))throw Error('Invalid interior scale '+[w,h,d]);
   const M=this.pose.clone().multiply(matrix(x,y,z,w,h,d,yaw,rx,rz));
   this.groups[layer].push({g:unit(shape),M,color,finish,rect,round});
   return this;
 }
 shape(shape,x,y,z,w,h,d,c,m='paint',yaw=0,rx=0,rz=0,emission=0,rounded=0){
   const p=paints[m];if(!p)throw Error('Unknown interior finish '+m);
   return this.push(shape,x,y,z,w,h,d,c,[p[0],p[1],emission,p[2]],yaw,rx,rz,rounded);
 }
 box(x,y,z,w,h,d,c,m='paint',yaw=0,rx=0,rz=0,e=0){
   return this.shape('box',x,y,z,w,h,d,c,m,yaw,rx,rz,e);
 }
 soft(x,y,z,w,h,d,r,c,m='paint',yaw=0,rx=0,rz=0,e=0){
   const bevel=Math.max(0,Math.min(Math.min(w,h,d)*.488,r));
   const rounded=this.l===0&&bevel>.0005;
   return this.shape(rounded?'chamfer':'box',x,y,z,w,h,d,c,m,yaw,rx,rz,e,rounded?bevel:0);
 }
 plate(x,y,z,w,h,d,r,c,m='paint',yaw=0,rx=0,rz=0,e=0){
   return this.shape(plan(Math.min(2,this.l+1),r),x,y,z,w,h,d,c,m,yaw,rx,rz,e);
 }
 cylinder(x,y,z,r,h,c,m='paint',n=14,rx=0,rz=0,e=0){
   return this.shape('cyl'+Math.max(4,this.l?Math.round(n*.613):n),x,y,z,2*r,h,2*r,c,m,0,rx,rz,e);
 }
 disc(x,y,z,w,h,d,c,m='paint',rx=0,rz=0,e=0){
   return this.shape(disc(this.l),x,y,z,w,h,d,c,m,0,rx,rz,e);
 }
 ball(x,y,z,w,h,d,c,m='paint',yaw=0,rx=0,rz=0,e=0){
   return this.shape(this.l?'leaf':'ball',x,y,z,w,h,d,c,m,yaw,rx,rz,e);
 }
 ring(x,y,z,r,thickness,c,m='steel',rx=0,ry=0,rz=0,e=0,n=24,arc=TAU){
   return this.shape(hoop(thickness/r,this.l?14:n,this.l?4:6,arc),x,y,z,2*r,2*r,2*r,c,m,ry,rx,rz,e);
 }
 wire(a,b,r,c,m='steel',e=0,n=7){
   const delta=vec(...b).sub(vec(...a)),len=delta.length();
   if(len<.00001)return this;
   const orient=new T.Quaternion().setFromUnitVectors(up,delta.normalize());
   return this.shape(n?'wire'+(this.l?5:n):'box',.5*(a[0]+b[0]),.5*(a[1]+b[1]),.5*(a[2]+b[2]),r*2,len,r*2,c,m,orient,0,0,e);
 }
 bend(points,r,c,m='steel',e=0,n=16,sides=6,closed=false){
   const path=new T.CatmullRomCurve3(points.map(v=>vec(...v)),closed,'centripetal');
   return this.shape(new T.TubeGeometry(path,this.l?Math.max(4,n>>1):n,r,this.l?4:sides,closed),0,0,0,1,1,1,c,m,0,0,0,e);
 }
 glyph(text,x,y,z,w,h,d,c,m='lamp',e=.513,options={}){
   return this.shape(letterSet(text,options),x,y,z,w,h,d,c,m,0,0,0,e);
 }
 print(slot,x,y,z,w,h,e=.093,yaw=0,rx=0,rz=0,c=0xffffff,panel=false){
   return this.push('sheet',x,y,z,w,h,1,c,[panel?.286:.539,panel?.139:.021,e,panel?21:20],yaw,rx,rz,0,rectangle(slot));
 }
 sticker(slot,x,y,z,w,h,e=.033,yaw=0,rx=0,c=0xffffff){
   return this.push('circle',x,y,z,w,h,1,c,[.497,.038,e,20],yaw,rx,0,0,rectangle(slot));
 }
 pane(x,y,z,w,h,alpha=.119,yaw=0,rx=0,c=0x7299ae,roughness=.092,mode=0){
   return this.push('sheet',x,y,z,w,h,1,c,[alpha,roughness,mode,0],yaw,rx,0,0,null,'glass');
 }
 shade(x,y,z,w,h,amount=.36,yaw=0,rx=-PI*.5,box=0){
   return this.push('sheet',x,y,z,w,h,1,0x191420,[amount,.91,box,1],yaw,rx,0,0,null,'glass');
 }
 glow(x,y,z,w,h,tint,energy=.114,yaw=0,rx=0,box=0){
   return this.push('sheet',x,y,z,w,h,1,tint,[energy,.95,box,2],yaw,rx,0,0,null,'glass');
 }
 bake(materials,name){
   const root=new T.Group();root.name=name;
   for(const [channel,ops] of Object.entries(this.groups)){
     if(!ops.length)continue;
     if(channel==='glass')ops.sort((a,b)=>b.finish[3]-a.finish[3]);
     const g=compile(ops);g.name=name+'/'+channel;
     const m=new T.Mesh(g,materials[channel]);m.name=g.name;m.frustumCulled=true;
     m.userData.interiorChannel=channel;
     m.castShadow=channel==='body';m.receiveShadow=channel==='body';
     m.renderOrder=channel==='glass'?8:0;root.add(m);
   }
   return root;
 }
}
function compile(ops){
 let vs=0,ix=0;
 for(const op of ops){vs+=op.g.attributes.position.count;ix+=op.g.index?.count??op.g.attributes.position.count;}
 const position=new Float32Array(3*vs),normal=new Float32Array(3*vs);
 const color=new Float32Array(3*vs),uv=new Float32Array(2*vs),finish=new Float32Array(4*vs);
 const index=vs>65535?new Uint32Array(ix):new Uint16Array(ix);
 let offset=0,idx=0;
 for(const {g,M,color:paint,finish:props,rect,round} of ops){
   const a=g.attributes,N=a.position.count;
   profile.getNormalMatrix(M);tint.set(paint);
   if(round)scale.setFromMatrixScale(M);
   for(let i=0;i<N;i++){
     const j=offset+i;
     pos.fromBufferAttribute(a.position,i);nrm.fromBufferAttribute(a.normal,i);
     if(round)bevelVertex(pos,nrm,scale,round);
     pos.applyMatrix4(M).toArray(position,3*j);
     nrm.applyNormalMatrix(profile).toArray(normal,3*j);
     tint.toArray(color,3*j);finish.set(props,4*j);
     const u=a.uv.getX(i),v=a.uv.getY(i);
     uv[2*j]=rect?rect[0]+rect[2]*u:u;
     uv[2*j+1]=rect?rect[1]+rect[3]*v:v;
   }
   if(g.index)for(const k of g.index.array)index[idx++]=offset+k;
   else for(let i=0;i<N;i++)index[idx++]=offset+i;
   offset+=N;
 }
 const g=new T.BufferGeometry();
 for(const [key,data,size] of [['position',position,3],['normal',normal,3],['color',color,3],['uv',uv,2],['finish',finish,4]])
   g.setAttribute(key,new T.BufferAttribute(data,size));
 g.setIndex(new T.BufferAttribute(index,1));
 g.computeBoundingBox();g.computeBoundingSphere();
 return g;
}

