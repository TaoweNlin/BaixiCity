import * as T from 'three';
import {uv,leaseAtlas} from './atlas.js';
export const pi=Math.PI,tau=2*pi,hp=pi/2;
export const K={
 paint:-1,accent:-2,smoke:-14,front:-3,stop:-4,turnL:-5,turnR:-6,marker:-7,warm:-8,number:-9,
 fabricRed:-15,fabricSea:-16,optic:-19,vinyl:-21,pale:-22,
 cover:-23,redCover:-24,reflector:-25,projector:-26,guide:-27,ruby:-28,redGuide:-29,graphite:-30,mirror:-31,rotor:-32,
 denim:-33,canvas:-34,leather:-35,skin:-36,paper:-37,safety:-38,heather:-39,coachFloor:-40,visor:-41,
 carbon:-45,dashboard:-46,punched:-47,inlay:-48,tft:-49,windscreen:-50,
 teak:-55,brass:-56,hawser:-57,sailIce:-58,sailAzure:-59,deckGrip:-60,deckLamp:-61,
 rubber:0x141b27,tread:0x242d3a,dark:0x0e1826,black:0x0a101b,slate:0x273445,metal:0x546573,
 rim:0xa6b8bd,chrome:0xd4e2de,milk:0xfff3da,amber:0xff9f28,teal:0x168a86,red:0xff5136
};
const c=new T.Color(),q=new T.Quaternion(),e=new T.Euler(),v=new T.Vector3(),m=new T.Matrix4(),scl=new T.Vector3(1,1,1);
const up=new T.Vector3(0,1,0),tmp=new T.Vector3(),tmp2=new T.Vector3(),tmp3=new T.Vector3();
const unitBox=new T.BoxGeometry(),fillets=new Map(),cylinders=new Map();
// Cache the fillet direction field, not every possible box dimension.
// Each face remains indexed. Thin mouldings only allocate their own vertices.
function bevelShell(n){
 if(fillets.has(n))return fillets.get(n)
 const steps=2*n+1,unit=new T.BoxGeometry(2,2,2,steps,steps,steps)
 const raw=unit.attributes.position.array,normals=new Float32Array(raw.length)
 const bend=x=>Math.sign(x)*Math.tan(Math.max(0,(Math.abs(x)*steps-1)/(steps-1))*pi*.25)
 for(let k=0;k<raw.length;k+=3){
  v.set(bend(raw[k]),bend(raw[k+1]),bend(raw[k+2])).normalize().toArray(normals,k)
 }
 const geometry={raw,normals,indices:unit.index.array}
 fillets.set(n,geometry);return geometry
}
function removeZeroArea(index,position){
 let k=0
 for(let j=0;j<index.length;j+=3){
  const a=3*index[j],b=3*index[j+1],c=3*index[j+2]
  const x=position[b]-position[a],y=position[b+1]-position[a+1],z=position[b+2]-position[a+2]
  const u=position[c]-position[a],v=position[c+1]-position[a+1],w=position[c+2]-position[a+2]
  if((y*w-z*v)**2+(z*u-x*w)**2+(x*v-y*u)**2<1.e-18)continue
  index[k++]=index[j];index[k++]=index[j+1];index[k++]=index[j+2]
 }
 index.length=k
}
const equal=(a,b)=>Math.abs(a[0]-b[0])+Math.abs(a[1]-b[1])+Math.abs(a[2]-b[2])<1.e-6;
function tangent(out,a,b,c){
 const dx=c[0]-b[0],dy=c[1]-b[1],dz=c[2]-b[2];
 const x=b[0]-a[0],y=b[1]-a[1],z=b[2]-a[2];
 const k=1/Math.max(1.e-12,x*x+y*y+z*z);
 const t=1/Math.max(1.e-12,dx*dx+dy*dy+dz*dz);
 out.set(dx*t+x*k,dy*t+y*k,dz*t+z*k)
}
export const clamp=(x,lo,hi)=>Math.max(lo,Math.min(x,hi));
// Monotone cubic station interpolation. Preserve each control section and
// make the longitudinal curvature continuous without overshooting tight lips.
function refineSections(rows){
 if(rows.length<3||rows.some((p,i)=>i>0&&p[0]-rows[i-1][0]<.0001))return rows
 const out=[]
 const read=(p,k)=>p[k]??(k===4?.04:0)
 const slope=(i,k)=>{
  const a=rows[Math.max(0,i-1)],b=rows[i],c=rows[Math.min(i+1,rows.length-1)]
  const l=(read(b,k)-read(a,k))/Math.max(1.e-8,b[0]-a[0])
  const h=(read(c,k)-read(b,k))/Math.max(1.e-8,c[0]-b[0])
  if(i===0)return h
  if(i===rows.length-1)return l
  return l*h>0?2*l*h/(l+h):0
 }
 for(let i=0;i+1<rows.length;i++){
  const a=rows[i],b=rows[i+1],span=b[0]-a[0],m=Math.min(13,Math.ceil(span/.085)+3)
  for(let j=0;j<m;j++){
   const t=j/m,u=1-t,s=t*t*(3-2*t)
   const next=[a[0]+t*span]
   for(let k=1;k<6;k++)next[k]=read(a,k)*(1-s)+read(b,k)*s+t*u*span*(u*slope(i,k)-t*slope(i+1,k))
   out.push(next)
  }
 }
 out.push(rows.at(-1));return out
}
export class Batch{
 constructor(far=false,glass=false,detail=far?0:1){this.detail=detail;this.high=detail>1;this.frames=glass?[]:null;this.far=far;this.p=[];this.n=[];this.c=[];this.k=[];this.i=[];this.labels=[]}
 color(tone,scale=1){
  c.setHex(tone<0?0xffffff:tone).multiplyScalar(scale);this.rgb=[c.r,c.g,c.b];this.mode=tone<0?-tone:tone===K.chrome||tone===K.rim||tone===K.metal?17:tone===K.rubber||tone===K.tread?18:tone===K.black?20:0
 }
 vertex(x,y,z,nx,ny,nz){this.p.push(x,y,z);this.n.push(nx,ny,nz);this.c.push(this.rgb[0],this.rgb[1],this.rgb[2]);this.k.push(this.mode)}
 geo(geom,x,y,z,tone,rot=null,scale=null){
  if(rot?.isQuaternion)q.copy(rot);else if(rot)q.setFromEuler(e.set(rot[0],rot[1],rot[2],rot[3]||'XYZ'));else q.identity();
  if(scale)scl.fromArray(scale);else scl.set(1,1,1);
  m.compose(v.set(x,y,z),q,scl);
  const src=geom.attributes.position,ns=geom.attributes.normal,idx=geom.index,base=this.p.length/3;
  const pass=tone==null&&geom.attributes.partKind;
  this.color(tone??0xffffff);
  for(let j=0;j<src.count;j++){
   if(pass){const col=geom.attributes.color;this.rgb[0]=col.getX(j);this.rgb[1]=col.getY(j);this.rgb[2]=col.getZ(j);this.mode=geom.attributes.partKind.getX(j)}
   tmp.fromBufferAttribute(src,j).applyMatrix4(m);
   tmp2.fromBufferAttribute(ns,j).divide(scl).applyQuaternion(q).normalize();
   this.vertex(tmp.x,tmp.y,tmp.z,tmp2.x,tmp2.y,tmp2.z)
  }
  if(idx){for(let j=0;j<idx.count;j++)this.i.push(base+idx.getX(j))}else for(let j=0;j<src.count;j++)this.i.push(base+j);
  return this;
 }
 box(x,y,z,a,b,d,tone,round=0,rot=null){
  if(!round||this.far)return this.geo(unitBox,x,y,z,tone,rot,[a,b,d]);
  const count=this.high&&round>.024?3:this.high&&round>.012?2:1
  const radius=Math.min(round,Math.min(a,b,d)*.48)
  const {raw,normals,indices}=bevelShell(count)
  const ix=this.k.length;this.color(tone)
  if(rot?.isQuaternion)q.copy(rot);else if(rot)q.setFromEuler(e.set(rot[0],rot[1],rot[2],rot[3]||'XYZ'))
  for(let i=0;i<raw.length;i+=3){
   tmp2.fromArray(normals,i)
   tmp.set(Math.sign(raw[i])*(.5*a-radius),Math.sign(raw[i+1])*(.5*b-radius),Math.sign(raw[i+2])*(.5*d-radius)).addScaledVector(tmp2,radius)
   if(rot){tmp.applyQuaternion(q);tmp2.applyQuaternion(q)}
   this.vertex(x+tmp.x,y+tmp.y,z+tmp.z,tmp2.x,tmp2.y,tmp2.z)
  }
  for(let j=0;j<indices.length;j++)this.i.push(ix+indices[j])
  return this
 }
 rod(a,b,r,tone,N=8,r2=r){
  tmp.set(b[0]-a[0],b[1]-a[1],b[2]-a[2]);const len=tmp.length();if(!len)return this;
  q.setFromUnitVectors(up,tmp.multiplyScalar(1/len));
  const n=this.far?(N>=15?14:6):N,x=(a[0]+b[0])*.5,y=(a[1]+b[1])*.5,z=(a[2]+b[2])*.5;
  if(r!==r2)return this.geo(new T.CylinderGeometry(r2,r,len,n),x,y,z,tone,q)
  if(!cylinders.has(n))cylinders.set(n,new T.CylinderGeometry(1,1,1,n))
  return this.geo(cylinders.get(n),x,y,z,tone,q,[r,len,r]);
 }
 wire(points,r,tone,N=6){
  if(points.length<2)return this;
  if(points.length===2)return this.rod(points[0],points[1],r,tone,N);
  // Parallel-transport the cross-section. A-pillar, hood seals and control
  // cables have no independent cylinder lids at the intermediate bends.
  this.color(tone);
  const base=this.k.length,axis=new T.Vector3(),u=new T.Vector3(),v=new T.Vector3();
  for(let j=0;j<points.length;j++){
   const p=points[j];
   axis.fromArray(points[Math.min(points.length-1,j+1)]).sub(tmp.fromArray(points[Math.max(0,j-1)])).normalize();
   if(j===0)u.set(Math.abs(axis.x)<.85?1:0,0,Math.abs(axis.x)<.85?0:1);
   u.addScaledVector(axis,-u.dot(axis));
   if(u.lengthSq()<1e-8)u.set(0,1,0).cross(axis);
   u.normalize();v.crossVectors(axis,u).normalize();
   for(let i=0;i<N;i++){
    const a=tau*i/N;tmp.copy(u).multiplyScalar(Math.cos(a)).addScaledVector(v,Math.sin(a));
    this.vertex(p[0]+r*tmp.x,p[1]+r*tmp.y,p[2]+r*tmp.z,tmp.x,tmp.y,tmp.z);
    if(j>0){
     const start=base+(j-1)*N,x=start+i,y=start+(i+1)%N;
     this.i.push(x,y,y+N,x,y+N,x+N)
    }
   }
  }
  const end=base+(points.length-1)*N;
  for(let i=1;i<N-1;i++)this.i.push(base,base+i+1,base+i,end,end+i,end+i+1);
  return this
 }
 ring(x,y,z,r,t,tone,rot=[0,hp,0],N=26,M=5){
  return this.geo(new T.TorusGeometry(r,t,M,N),x,y,z,tone,rot)
 }
 face(points,col){
  const base=this.p.length/3;this.color(col);
  if(this.frames&&points.length===4)this.frames.push([base,0,0]);
  const a=points[0],b=points[1],z=points[2];
  tmp.fromArray(a);tmp2.fromArray(b).sub(tmp);tmp3.fromArray(z).sub(tmp);
  tmp2.cross(tmp3).normalize();
  for(const p of points)this.vertex(p[0],p[1],p[2],tmp2.x,tmp2.y,tmp2.z);
  for(let i=1;i<points.length-1;i++)this.i.push(base,base+i,base+i+1);
  return this;
 }
 // Cross-section surfaces share smooth normals only within a single patch.
 grid(rows,tone,flip=false){
  const base=this.p.length/3,w=rows[0].length;
  const n=rows.length,mid=rows[n>>1];
  const wrapI=w>3&&equal(mid[0],mid[w-1])&&equal(rows[0][0],rows[0][w-1]);
  const wrapJ=n>3&&equal(rows[0][w>>1],rows[n-1][w>>1])&&equal(rows[0][0],rows[n-1][0]);
  if(this.frames)this.frames.push([base,w,rows.length]);
  this.color(tone);
  for(let j=0;j<n;j++){
   const y0=j?j-1:wrapJ?n-2:j,y1=j+1<n?j+1:wrapJ?1:j;
   const row=rows[j],before=rows[y0],after=rows[y1]
   for(let i=0;i<w;i++){
    const x0=i?i-1:wrapI?w-2:i,x1=i+1<w?i+1:wrapI?1:i;
    const point=row[i]
    tangent(tmp,row[x0],point,row[x1]);
    tangent(tmp2,before[i],point,after[i]);
    tmp.cross(tmp2);
    if(tmp.lengthSq()<1.e-18){
     const u=i===0?x1:x0,v=j===0?y1:y0;
     tangent(tmp,rows[v][x0],rows[v][i],rows[v][x1]);
     tangent(tmp2,rows[y0][u],rows[j][u],rows[y1][u]);tmp.cross(tmp2)
    }
    if(tmp.lengthSq()<1.e-18)tmp.set(0,1,0);
    tmp.normalize().multiplyScalar(flip?-1:1);
    this.vertex(point[0],point[1],point[2],tmp.x,tmp.y,tmp.z)
    if(i&&j){
     const a=base+(j-1)*w+i-1,b=a+1,d=a+w,c=d+1;
     if(flip)this.i.push(a,c,b,a,d,c);else this.i.push(a,b,c,a,c,d)
    }
   }
  }
  return this
 }
 // Rounded X-Y profiles ordered from tail (-Z) to nose (+Z).
 loft(rows,tone,N=1){
  if(this.high){rows=refineSections(rows);N=Math.max(N,5)}
  const sets=rows.map(([z,w,lo,hi,r=.04,cx=0])=>{
   const arr=[],t=clamp(r,.0001,Math.min(w,(hi-lo)*.49));
   for(let k=0;k<4;k++)for(let i=0;i<=N;i++){
    const a=(k+i/N)*hp;
    arr.push([cx+(k===0||k===3?w-t:-w+t)+t*Math.cos(a),(k<=1?hi-t:lo+t)+t*Math.sin(a),z]);
   }
   arr.push(arr[0]);return arr
  });
  this.grid(sets,tone);
  const close=(row,flip)=>{
   const cx=(row[0][0]+row[(row.length-1)/2][0])*.5;
   const cy=(row[0][1]+row[(row.length-1)/2][1])*.5;
   const base=this.p.length/3;this.color(tone);const nz=flip?-1:1;
   this.vertex(cx,cy,row[0][2],0,0,nz);
   for(let j=0;j<row.length;j++){
    this.vertex(row[j][0],row[j][1],row[j][2],0,0,nz);if(j)this.i.push(base,base+j+(flip?1:0),base+j+(flip?0:1))
   }
  };
  close(sets[0],true);close(sets.at(-1),false);return this
 }
 sticker(key,quad,lit=false){
  const trip=key==='departure'||key==='bay17';
  this.labels.push([this.k.length,key==='departure'?'tram':key]);
  const panel=key==='speedGT'?-42:key==='speedS2'?-43:key==='drivePower'?-44:0
  return this.face(quad,panel||(trip?-12:key==='speed'?-13:lit?-11:-10))
 }
 endSign(key,x,y,z,w,h,facing=1,lit=false){
  const half=w*.5*facing,top=y+h*.5,bottom=y-h*.5;
  return this.sticker(key,[[x-half,bottom,z],[x+half,bottom,z],[x+half,top,z],[x-half,top,z]],lit)
 }
 sideSign(key,x,y,z,w,h,lit=false){
  const half=w*.5*Math.sign(x),top=y+h*.5,bottom=y-h*.5;
  return this.sticker(key,[[x,bottom,z+half],[x,bottom,z-half],[x,top,z-half],[x,top,z+half]],lit)
 }
 // Extruded side silhouettes with a distinct trim at their edges.
 flank(x1,x2,outline,tone){
  if(this.high&&Math.abs(x1-x2)>.005){
   const count=outline.length,trim=[]
   for(let j=0;j<count;j++){
    const a=outline[(j+count-1)%count],p=outline[j],z=outline[(j+1)%count]
    const cut=(q)=>{const t=Math.min(.265,.021/Math.max(.0001,Math.hypot(q[0]-p[0],q[1]-p[1])));return [p[0]+t*(q[0]-p[0]),p[1]+t*(q[1]-p[1])]}
    const l=cut(a),r=cut(z)
    for(let k=0;k<=5;k++){
     const t=k/5,q=1-t
     trim.push([0,1].map(i=>l[i]*q*q+2*p[i]*t*q+r[i]*t*t))
    }
   }
   const mid=[0,1].map(i=>outline.reduce((v,p)=>v+p[i],0)/count)
   const dir=Math.sign(x2-x1),bevel=Math.min(.007,Math.abs(x2-x1)*.39)
   const profile=(p,k)=>[mid[0]+(p[0]-mid[0])*k,mid[1]+(p[1]-mid[1])*k]
   const rows=trim.map(p=>[[x1,...p],[x2-dir*bevel,...p],[x2-dir*bevel*.261,...profile(p,.987)],[x2,...profile(p,.959)]])
   rows.push(rows[0]);this.grid(rows,tone)
   const end=trim.map(p=>profile(p,.959))
   const fill=T.ShapeUtils.triangulateShape(end.map(([y,z])=>new T.Vector2(y,z)),[])
   for(const ids of fill)this.face(ids.map(k=>[x2,...end[k]]),tone)
   return this
  }
  const verts=outline.map(([y,z])=>new T.Vector2(y,z));
  const polys=T.ShapeUtils.triangulateShape(verts,[]);
  const rev=x2>x1;
  for(const tri of polys){
   const points=tri.map((i)=>[x2,...outline[i]]);
   this.face(rev?points:points.reverse(),tone);
  }
  for(let i=0;i<outline.length;i++){
   const a=outline[i],b=outline[(i+1)%outline.length];
   this.face([[x1,...a],[x2,...a],[x2,...b],[x1,...b]],tone)
  }
  return this
 }
 geometry(){
  const out=new T.BufferGeometry();
  for(const [key,data,k] of [['position',this.p,3],['normal',this.n,3],['color',this.c,3],['partKind',this.k,1]])
    out.setAttribute(key,new T.Float32BufferAttribute(data,k));
  const labelCoords=new Uint16Array(this.k.length*2);
  if(this.frames)for(const [offset,w,h] of this.frames){
   if(!w){labelCoords.set([0,0,65535,0,65535,65535,0,65535],offset*2);continue}
   for(let j=0;j<h;j++)for(let i=0;i<w;i++){
    const k=(offset+j*w+i)*2;
    labelCoords[k]=Math.round(i/(w-1)*65535);labelCoords[k+1]=Math.round(j/(h-1)*65535)
   }
  }
  if(this.light)for(let i=0;i<this.light.length;i++)labelCoords[i*2+1]=Math.round(this.light[i]*65535);
  for(const [from,key] of this.labels){
   const coords=uv(key);
   for(let j=0;j<4;j++){
    labelCoords[(from+j)*2]=Math.round(coords[j][0]*65535);labelCoords[(from+j)*2+1]=Math.round(coords[j][1]*65535)
   }
  }
  out.setAttribute('partTex',new T.BufferAttribute(labelCoords,2,true));
  // Stash the occupant at the tail of the same index buffer. A single
  // material draws both regions together. A parked object's material array
  // can then select just the cabin and body, sharing both GPU buffers.
  const span=this.driverSpan
  const driver=span?this.i.splice(span[0],span[1]-span[0]):null
  removeZeroArea(this.i,out.attributes.position.array)
  if(driver?.length){
   removeZeroArea(driver,out.attributes.position.array)
   const start=this.i.length
   out.addGroup(0,start,0);out.addGroup(start,driver.length,1)
   for(const j of driver)this.i.push(j)
   this.driverSpan=[start,this.i.length]
  }
  out.setIndex(this.i);out.computeBoundingSphere();out.computeBoundingBox();
  return out
 }
}
// Shell, glass, instrument cluster and lamps share one high-resolution
// atlas lease. The vehicle program reads the same live data cells.
export function materials(paint,accent){
 const tex=leaseAtlas();
 const data={fleetAtlas:{value:tex.image},body:{value:new T.Color(paint)},inset:{value:new T.Color(accent)},lamps:{value:new T.Vector4(0,0,0,0)},glow:{value:.35},fleetGoingB:{value:0},fleetRoute:{value:0},fleetCluster:{value:0},fleetKph:{value:0}};
 const shell=new T.MeshStandardMaterial({vertexColors:true,roughness:.44,metalness:.18,side:T.DoubleSide});
 shell.name='Baixi · porcelain shell'; shell.shadowSide=T.FrontSide;
 const glass=new T.MeshStandardMaterial({color:0x192c3a,metalness:.384,roughness:.164,transparent:true,opacity:.34,depthWrite:false,side:T.DoubleSide});
 glass.forceSinglePass=true;glass.name='Baixi · laminated glass';
 shell.bxVehicle=glass.bxVehicle=data;
 return {shell,glass,data,release(){tex.release();shell.dispose();glass.dispose()}};
}
