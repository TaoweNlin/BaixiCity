// Metre-scale shop prefabs. Bake transforms once; moving leaves stay separate.
import * as T from 'three';
import {makeSigns} from './signs.js';
import {NativeSurface} from '../library/native-surface.js';

const hw=Math.PI/2;
const surface={
 paint:[.44,.12,0], satin:[.3,.7,0], steel:[.26,.9,1], black:[.65,.28,0],
 tile:[.32,.03,2], stone:[.78,.04,3], wood:[.62,.01,4], fabric:[.77,.02,5],
 vinyl:[.26,.09,6], foil:[.28,.64,6], rubber:[.78,0,0], ceramic:[.34,.03,0], rind:[.482,.03,7], knit:[.739,.017,8]
};
const forms=new Map();
function unit(id){
 if(id.isBufferGeometry)return id;
 let g=forms.get(id);if(g)return g;
 if(id==='box')g=new T.BoxGeometry();
 if(id==='canopy')g=new T.CylinderGeometry(.5,.5,1,20,1,false,0,Math.PI);
 if(id==='citrus')g=new T.CylinderGeometry(.5,.5,1,7,1,false,.04,Math.PI*2/7-.08).rotateX(hw);
 if(id==='rect')g=new T.PlaneGeometry();
 if(id==='fruit')g=new T.IcosahedronGeometry(.5,0);
 if(id==='orange')g=new T.SphereGeometry(.5,9,5);
 if(id==='stamp')g=new T.CircleGeometry(.5,8);
 if(id==='egg')g=new T.SphereGeometry(.5,7,4);
 if(id==='drink')g=new T.CylinderGeometry(.397,.5,1,7,1,false);
 if(id==='mug')g=new T.CylinderGeometry(.5,.372,1,7,1,false);
 if(id==='taper')g=new T.CylinderGeometry(.5,.27,1,13,1,false);
 if(id==='pot')g=new T.CylinderGeometry(.49,.392,1,8);
 if(id.startsWith('bead'))g=new T.CylinderGeometry(.5,.5,1,Number(id.slice(4)),1,true);
 if(id==='round')g=new T.SphereGeometry(.5,9,6);
 if(id==='cap')g=new T.CylinderGeometry(.29,.5,1,9,1,true);
 if(id.startsWith('tube'))g=new T.CylinderGeometry(.5,.5,1,Number(id.slice(4))||10);
 if(id.startsWith('loop'))g=new T.TorusGeometry(.5,Number(id.slice(4)),5,28);
 if(!g)throw Error('Invalid shop shape '+id);
 if(!g.index)g.setIndex(Array.from({length:g.attributes.position.count},(_,i)=>i));
 forms.set(id,g);return g;
}
const tint=new T.Color(),q=new T.Quaternion(),up=new T.Vector3(0,1,0),pos=new T.Vector3(),normal=new T.Vector3(),ang=new T.Euler();
function grainMap(){
 const n=256,bytes=new Uint8Array(n*n*4);let seed=3041;
 function rand(){seed=Math.imul(seed,1664525)+1013904223|0;return (seed>>>0)/4294967296}
 const randLine=Array.from({length:n},rand);
 for(let y=0;y<n;y++)for(let x=0;x<n;x++){
   const i=(y*n+x)*4,r=rand(),v=Math.sin(x*.049)*1.85+Math.cos(x*.12)*.41;
   bytes[i]=r*255;
   bytes[i+1]=(randLine[y]*.77+r*.23)*255;
   bytes[i+2]=(Math.sin(y*.589+v)*.26+.34+randLine[y]*.25+r*.11)*255;
   bytes[i+3]=(Math.sin(x*.098)*Math.sin(y*.171)*.18+Math.cos(y*.0736)*.12+.3+.36*rand())*255;
 }
 const t=new T.DataTexture(bytes,n,n);t.wrapS=t.wrapT=T.RepeatWrapping;t.generateMipmaps=true;
 t.magFilter=T.LinearFilter;t.minFilter=T.LinearMipmapLinearFilter;t.anisotropy=4;t.needsUpdate=true;return t;
}
function createMaterials(atlas,noise){
 const opaque=new T.MeshStandardMaterial({vertexColors:true,roughness:.55,metalness:.15});
 opaque.bxShopTextures=[noise];
 const print=new T.MeshBasicMaterial({map:atlas.texture,vertexColors:true,side:T.DoubleSide,alphaTest:.31});
 const sheet=()=>new NativeSurface({transparent:true,depthWrite:false,side:T.DoubleSide,vertexColors:true});
 const glass=sheet(),fog=sheet();
 const map={opaque,print,glass,fog};
 return {map,dispose(){for(const m of Object.values(map))m.dispose()}};
}
let shared=null;
export function borrow(){
 if(!shared){
  const atlas=makeSigns(),noise=grainMap(),mat=createMaterials(atlas,noise);
  shared={atlas,noise,mat,refs:0};
 }
 const item=shared;item.refs++;
 let disposed=false;
 return {...item,release(){if(disposed)return;disposed=true;if(--item.refs===0){item.atlas.texture.dispose();item.noise.dispose();item.mat.dispose();shared=null}}};
}
export function seedRand(seed){let a=seed|0;return ()=>{a=Math.imul(a,1664525)+1013904223|0;return (a>>>0)/4294967296}}
export function kit(shared,mirror=null){
 const batches=Object.create(null);
 function pack(key,id,x,y,z,w,h,d,col,params,yaw=0,rx=0,rz=0,slot=null){
  if(mirror)mirror(key,id,x,y,z,w,h,d,col,params,yaw,rx,rz,slot);
  let b=batches[key];
  if(!b)b=batches[key]={points:[],normals:[],indices:[],color:[],finish:[],uv:[]};
  const g=unit(id),a=g.attributes,p=a.position,n=a.normal,offset=b.points.length/3,idx=g.index.array;
  if(yaw?.isQuaternion)q.copy(yaw);
  else q.setFromEuler(ang.set(rx,yaw,rz,'YXZ'));
  tint.set(col);
  for(let i=0;i<p.count;i++){
   pos.set(p.getX(i)*w,p.getY(i)*h,p.getZ(i)*d).applyQuaternion(q);
   normal.set(n.getX(i)/w,n.getY(i)/h,n.getZ(i)/d).normalize().applyQuaternion(q);
   b.points.push(x+pos.x,y+pos.y,z+pos.z);b.normals.push(normal.x,normal.y,normal.z);
   b.color.push(tint.r,tint.g,tint.b);b.finish.push(params[0],params[1],params[2],params[3]);
   {const u=a.uv.getX(i),v=a.uv.getY(i);b.uv.push(slot?slot[0]+u*slot[2]:u,slot?slot[1]+v*slot[3]:v)}
  }
  for(let i=0;i<idx.length;i++)b.indices.push(idx[i]+offset)
 }
 function solid(id,x,y,z,w,h,d,col,kind='paint',lit=0,yaw=0,rx=0,rz=0){
  const f=surface[kind];if(!f)throw Error('No finish '+kind);
  pack('opaque',id,x,y,z,w,h,d,col,[f[0],f[1],lit,f[2]],yaw,rx,rz)
 }
 const b=(...a)=>solid('box',...a),cyl=(...a)=>solid('tube12',...a),orb=(...a)=>solid('round',...a);
 const rod=(a,e,r,col,kind='steel',power=0,sides=7)=>{
   const v=new T.Vector3(e[0]-a[0],e[1]-a[1],e[2]-a[2]),l=v.length();if(l<.00001)return;
   const q=new T.Quaternion().setFromUnitVectors(up,v.normalize());
   solid('tube'+sides,(a[0]+e[0])*.5,(a[1]+e[1])*.5,(a[2]+e[2])*.5,r,l,r,col,kind,power,q)
 };
 const card=(key,x,y,z,w,h,lit=0,yaw=0,rx=0,rz=0,col=0xffffff)=>{
   const slot=shared.atlas.rects[key];if(!slot)throw Error('No art '+key);
   const led=key==='racer'||key==='rhythm'||key==='arcadeMix'||key==='recordMix';
   pack('print','rect',x,y,z,w,h,1,col,[slot[0]*2+slot[2],+led,lit,0],yaw,rx,rz,slot)
 };
 const pane=(x,y,z,w,h,a=.157,yaw=0,color=0x6cb2d6)=>pack('glass','rect',x,y,z,w,h,1,color,[a,0,0,0],yaw);
 const halo=(x,y,z,w,h,c,alpha,flat=true,square=0,yaw=0)=>pack('fog','rect',x,y,z,w,h,1,c,[alpha,c===0?0:1,0,square],yaw,flat?-hw:0);
 const ao=(x,y,z,w,d,a=.48)=>halo(x,y,z,w,d,0,a,true,1);
 function bake(name,casts=true){
  const group=new T.Group();group.name=name;
  for(const [k,b] of Object.entries(batches)){
   const g=new T.BufferGeometry();
   for(const [key,arr,n] of [['position',b.points,3],['normal',b.normals,3],['finish',b.finish,4],['color',b.color,3],['uv',b.uv,2]])if(arr.length)g.setAttribute(key,new T.Float32BufferAttribute(arr,n));
   g.setIndex(b.indices);g.computeBoundingSphere();
   const m=new T.Mesh(g,shared.mat.map[k]);m.name=name+' / '+k;m.userData.shopChannel=k;m.castShadow=casts&&k==='opaque';m.receiveShadow=k==='opaque';
   m.renderOrder=k==='glass'?3:k==='fog'?2:k==='print'?1:0;
   group.add(m);
  }
  return group;
 }
 return {solid,b,cyl,orb,rod,card,pane,halo,ao,bake,pack}
}

