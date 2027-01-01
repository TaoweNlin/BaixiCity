import * as T from 'three';
import {tiles} from './coatings.js';
import {artUV} from './labels.js';

export const W=28,H=9.6,PI=Math.PI,TAU=PI*2;
export const pale=0xf4ecdb,chalk=0xe5e2d4,clay=0xcdac8b,brass=0xe5b76e,bronze=0xb57e54,
 dark=0x151e2c,smoke=0x30424f,frame=0x637b82,silver=0xb9cbcc,ice=0xacedef,
 red=0xe34136,apricot=0xfda252,cream=0xffdaa1,sea=0x0c7061,green=0x55843b;
const plane=new T.PlaneGeometry(1,1),block=new T.BoxGeometry(),orb=new T.IcosahedronGeometry(.5,0);
const meshes=new Map();
const diskOverlay=new T.CircleGeometry(.5,20);
function cylinder(n){
 if(!meshes.has(n))meshes.set(n,new T.CylinderGeometry(.5,.5,1,n));
 return meshes.get(n);
}
function shape(id,points,holes=[]){
 if(meshes.has(id))return meshes.get(id);
 const contour=new T.Shape(points.map(p=>new T.Vector2(...p)));
 for(const loop of holes)contour.holes.push(new T.Path(loop.map(p=>new T.Vector2(...p))));
 const g=new T.ExtrudeGeometry(contour,{depth:1,bevelEnabled:false,curveSegments:1});
 g.translate(0,0,-.5);
 const a=g.attributes.uv,P=g.attributes.position;
 for(let i=0;i<a.count;i++)a.setXY(i,.5+.49*P.getX(i),.5+.49*P.getY(i));
 meshes.set(id,g);return g;
}
function rim(n,ratio){
 const id='rim.'+n+'.'+ratio;
 if(meshes.has(id))return meshes.get(id);
 const circle=r=>Array.from({length:n},(_,k)=>[r*Math.cos(TAU*k/n),r*Math.sin(TAU*k/n)]);
 return shape(id,circle(.5),[circle(.5*ratio).reverse()]);
}
const pos=new T.Vector3(),dim=new T.Vector3(),color=new T.Color(),normal=new T.Vector3(),point=new T.Vector3();
const q=new T.Quaternion(),e=new T.Euler(),up=new T.Vector3(0,1,0),normalMat=new T.Matrix3(),local=new T.Matrix4();
const solidUV=(slot,u,v)=>[((slot%4)+.017+.966*u)/4,(3-(slot>>2)+.017+.966*v)/4];
class Batch{
 constructor(){this.p=[];this.n=[];this.c=[];this.u=[];this.index=[];}
 stamp(g,matrix,tint,mat,lamp,lod){
   const A=g.attributes,V=A.position.count,o=this.p.length/3;
   const slot=lamp?mat:tiles[mat];
   if(slot===undefined)throw Error('Unknown podium coating '+mat);
   normalMat.getNormalMatrix(matrix);color.set(tint);
   const scale=lamp&&mat==='lamp'?1.28:1;
   const r=color.r*scale,green=color.g*scale,b=color.b*scale;
   for(let i=0;i<V;i++){
     point.fromBufferAttribute(A.position,i).applyMatrix4(matrix);
     normal.fromBufferAttribute(A.normal,i).applyNormalMatrix(normalMat);
     const u=A.uv.getX(i),v=A.uv.getY(i);
     const [x,y]=lamp?artUV(slot,u,v):solidUV(slot,Math.min(1,Math.max(0,u)),Math.min(1,Math.max(0,v)));
     this.p.push(point.x,point.y,point.z);this.n.push(normal.x,normal.y,normal.z);
     this.u.push(x,y);this.c.push(r,green,b);
   }
   const length=g.index?.count??V;
   for(let i=0;i<length;i+=3){
     const a=o+(g.index?.array[i]??i),b=o+(g.index?.array[i+1]??i+1),c=o+(g.index?.array[i+2]??i+2);
     // Omit the inaccessible reverse of the opaque wall assembly. A player
     // can look back at the underside of an awning, so keep both sides there.
     if(!lamp&&this.n[a*3+2]<-.9999&&this.p[a*3+2]<.169)continue;
     this.index.push(a,b,c);
   }
 }
 geometry(name){
   if(!this.p.length)return null;
   const g=new T.BufferGeometry();
   g.setAttribute('position',new T.Float32BufferAttribute(this.p,3));
   g.setAttribute('normal',new T.Float32BufferAttribute(this.n,3));
   g.setAttribute('uv',new T.Float32BufferAttribute(this.u,2));
   g.setAttribute('color',new T.Float32BufferAttribute(this.c,3));
   g.setIndex(this.index);g.computeBoundingBox();g.computeBoundingSphere();g.name=name;return g;
 }
}
export class Front{
 constructor(kind,lod,parent=null,matrix=new T.Matrix4(),yaw=0){
   this.kind=kind;this.lod=lod;this.fixed=parent?.fixed??[];this.matrix=matrix;this.yaw=yaw;
   this.body=parent?.body??new Batch();this.prints=parent?.prints??new Batch();
   this.panes=parent?.panes??[];this.lamps=parent?.lamps??[];this.overhead=parent?.overhead??[];
 }
 at(x,y,z,yaw=0){
   const m=new T.Matrix4().makeRotationY(yaw).setPosition(x,y,z);
   return new Front(this.kind,this.lod,this,this.matrix.clone().multiply(m),this.yaw+yaw);
 }
 put(g,x,y,z,w,h,d,c,m='paint',rx=0,ry=0,rz=0){
   const rotation=rx?.isQuaternion?rx:q.setFromEuler(e.set(rx,ry,rz,'YXZ'));
   local.compose(pos.set(x,y,z),rotation,dim.set(w,h,d)).premultiply(this.matrix);
   const lit=m==='lit'||m.startsWith('@');
   (lit?this.prints:this.body).stamp(g,local,c,lit?(m==='lit'?'lamp':m.slice(1)):m,lit,this.lod);
 }
 box(x,y,z,w,h,d,c,m='paint',yaw=0,roll=0,pitch=0){
   this.put(block,x,y,z,w,h,d,c,m,pitch,yaw,roll);
 }
 face(x,y,z,w,h,c,m='paint',yaw=0,pitch=0){
   this.put(plane,x,y,z,w,h,1,c,m,pitch,yaw);
 }
 art(key,x,y,z,w,h,tint=0xffffff,yaw=0,pitch=0){
   this.face(x,y,z,w,h,tint,'@'+key,yaw,pitch);
 }
 badge(key,x,y,z,r,tint=0xffffff){
   this.put(diskOverlay,x,y,z,2*r,2*r,1,tint,'@'+key);
 }
 glass(x,y,z,w,h,yaw=0){
   const p=new T.Vector3(x,y,z).applyMatrix4(this.matrix);
   this.panes.push({x:p.x,y:p.y,z:p.z,w,h,yaw:yaw+this.yaw});
 }
 rod(x,y,z,r,h,c,m='metal',rx=0,rz=0,n=8){
   this.put(cylinder(n),x,y,z,r*2,h,r*2,c,m,rx,0,rz);
 }
 disc(x,y,z,r,d,c,m='metal',n=20){
   this.rod(x,y,z,r,d,c,m,PI*.5,0,n);
 }
 ring(x,y,z,r,d,ratio,c,m='metal',n=24){
   this.put(rim(n,ratio),x,y,z,2*r,2*r,d,c,m);
 }
 solidShape(name,points,x,y,z,w,h,d,c,m='paint',roll=0){
   this.put(shape(name,points),x,y,z,w,h,d,c,m,0,0,roll);
 }
 fruit(x,y,z,w,h,d,c,roll=0){this.put(orb,x,y,z,w,h,d,c,'paint',0,0,roll);}
 beam(a,b,r,c,m='metal',tube=false){
   const vector=new T.Vector3(...b).sub(new T.Vector3(...a));
   const length=vector.length();
   if(length<.001)return;
   q.setFromUnitVectors(up,vector.normalize());
   this.put(tube?cylinder(6):block,(a[0]+b[0])*.5,(a[1]+b[1])*.5,(a[2]+b[2])*.5,r*2,length,r*2,c,m,q);
 }
 light(x,y,z,power,reach,tint,fixture='street',tilt=.14){
   const p=new T.Vector3(x,y,z).applyMatrix4(this.matrix);
   this.lamps.push({x:p.x,y:p.y,z:p.z,power,reach,color:tint,fixture,tilt,yaw:this.yaw});
 }
 canopy(x,y,z,w,h,d){
   const p=new T.Vector3(x,y,z).applyMatrix4(this.matrix);
   this.overhead.push({x:p.x,y:p.y,z:p.z,w,h,d});
 }
 feature(x,y,draw,independent=true){
   if(this.lod&&!independent){draw(this.at(x,y,0));return;}
   // Emblems and billboards keep their aspect ratio when the host tower
   // gets wider. The storefront frame and cladding still fit the full wall.
   const child=new Front(this.kind,this.lod);draw(child);
   const q=child.finish();this.fixed.push({x,y,body:q.body,prints:q.prints});
 }
 finish(){
   const id='塔下商街 / '+this.kind+' / '+this.lod;
   return {body:this.body.geometry(id+' 构件'),prints:this.prints.geometry(id+' 字画'),
     panes:this.panes,lamps:this.lamps,overhead:this.overhead,fixed:this.fixed};
 }
}
