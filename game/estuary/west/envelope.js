// West bank facade shop. Geometry is built in local metres, then put into
// the city batch once per material. The perimeter is the surveyed wall line.
import {BufferGeometry,BufferAttribute,ShapeUtils,Vector2,Color} from 'three'
import {propMaterial} from '../../library/surfaces.js'
import {NativeSurface} from '../../library/native-surface.js'
import {normalize,facade} from '../shell.js'

export const pi=Math.PI,tau=2*pi,signs=[-1,1]
export const pale=0xfffcf6,white=0xf8fcff,porcelain=0xe0eef3,silver=0xb7ccdc,
 steel=0x87a6b9,ink=0x162c49,carbon=0x29415b,foam=0x83eeee,
 turquoise=0x00c5cd,aqua=0x058b9c,blue=0x006bc3,deep=0x154475,
 orange=0xff7134,lemon=0xffcd34,rose=0xf43f68,pink=0xff8b9c,
 honey=0xf3ba75,cedar=0xb87446,glass=0x409abb
// Use the city's recessed-glass pass without importing other shop artwork.
let panes
export const windowGlass=()=>panes??=new NativeSurface({name:'glass.curtain'})
const paints=new Map(),toned=new Map()
function rgb(c){
 if(!paints.has(c))paints.set(c,new Color(c).toArray())
 return paints.get(c)
}
export function painted(id){
 if(!toned.has(id)){
   const m=propMaterial(id).clone()
   m.vertexColors=true
   toned.set(id,m)
 }
 return toned.get(id)
}
const sub=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]]
function normal(a,b,c){
 const u=sub(b,a),v=sub(c,a)
 const x=u[1]*v[2]-u[2]*v[1],y=u[2]*v[0]-u[0]*v[2],z=u[0]*v[1]-u[1]*v[0]
 const l=Math.hypot(x,y,z)
 return l<1e-7?null:[x/l,y/l,z/l]
}
export const d2=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1])
const d3=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1],a[2]-b[2])
const attr=(g,k,data,sz)=>g.setAttribute(k,new BufferAttribute(Float32Array.from(data),sz))

class Sheet {
 constructor(){this.p=[];this.n=[];this.c=[];this.t=[];this.i=[]}
 vertex(p,n,c,u,v){
   this.p.push(...p);this.n.push(...n);this.c.push(...rgb(c));this.t.push(u,v)
 }
 face(a,b,c,d,tint,uv=null){
   const n=normal(a,b,c)
   if(!n)return
   const base=this.p.length/3,L=uv?.[0]??d3(a,b),H=uv?.[1]??d3(a,d||c),u=uv?.[2]??0,v=uv?.[3]??0
   this.vertex(a,n,tint,u,v);this.vertex(b,n,tint,u+L,v);this.vertex(c,n,tint,u+L,v+H)
   this.i.push(base,base+1,base+2)
   if(d&&normal(a,c,d)){
     this.vertex(d,n,tint,u,v+H)
     this.i.push(base,base+2,base+3)
   }
 }
 // A single ruled patch, with shared edges for smooth foil and sail curves.
 grid(nx,ny,at,tint,invert=false,repeat=1){
   const m=this.p.length/3
   const pts=Array.from({length:ny+1},(_,j)=>Array.from({length:nx+1},(_,i)=>at(i/nx,j/ny)))
   for(let j=0;j<=ny;j++)for(let i=0;i<=nx;i++){
     const u=sub(pts[j][Math.min(i+1,nx)],pts[j][Math.max(i-1,0)])
     const v=sub(pts[Math.min(j+1,ny)][i],pts[Math.max(j-1,0)][i])
     const n=normal([0,0,0],invert?v:u,invert?u:v)||[0,invert?-1:1,0]
     this.vertex(pts[j][i],n,typeof tint==='function'?tint(i,j):tint,i/nx*repeat,j/ny)
     if(i<nx&&j<ny){
       const a=m+j*(nx+1)+i,b=a+1,c=a+nx+2,d=c-1
       if(invert)this.i.push(a,c,b,a,d,c)
       else this.i.push(a,b,c,a,c,d)
     }
   }
 }
 put(b,kind){
   if(!this.i.length)return
   const g=new BufferGeometry()
   attr(g,'position',this.p,3);attr(g,'normal',this.n,3);attr(g,'uv',this.t,2)
   if(kind!=='curtain')attr(g,'color',this.c,3)
   g.setIndex(this.i);g.computeBoundingSphere()
   g.name='白帆 / '+(kind.name||kind)
   if(kind==='curtain')b.put(g,0,0,0,1,1,1,0x255575,windowGlass())
   else b.put(g,0,0,0,1,1,1,0xffffff,kind.isMaterial?kind:painted(kind))
 }
}

export class Panels {
 constructor(b){this.b=b;this.materials=new Map()}
 mat(kind='paint'){
  if(!this.materials.has(kind))this.materials.set(kind,new Sheet())
  return this.materials.get(kind)
 }
 close(){
  for(const [kind,sheet]of this.materials)sheet.put(this.b,kind)
 }
 // Flat plate. For a hole pass an inset loop or a list of inner boundaries.
 cap(loop,y,col,kind='paint',bottom=false,holes=[]){
  const flat=[loop,...holes].flat(),project=l=>l.map(([x,z])=>new Vector2(x,z))
  const tris=ShapeUtils.triangulateShape(project(loop),holes.map(project))
  const sheet=this.mat(kind)
  for(const [a,b,c]of tris){
    const p=flat[a],q=flat[b],r=flat[c]
    const flip=((q[1]-p[1])*(r[0]-p[0])-(q[0]-p[0])*(r[1]-p[1])>0)===bottom
    const pt=([x,z])=>[x,y,z]
    sheet.face(pt(p),pt(flip?r:q),pt(flip?q:r),null,col)
  }
 }
 sweep(lo,y,hi,Y,col,kind='paint',inward=false){
  const sheet=this.mat(kind)
  for(let j=0;j<lo.length;j++){
   const k=(j+1)%lo.length
   const a=[lo[j][0],y,lo[j][1]],b=[lo[k][0],y,lo[k][1]],c=[hi[k][0],Y,hi[k][1]],d=[hi[j][0],Y,hi[j][1]]
   if(inward)sheet.face(b,a,d,c,col)
   else sheet.face(a,b,c,d,col)
  }
 }
}

export function ellipse(x,z,rx,rz,n,angle=0){
 const a=Math.cos(angle),b=Math.sin(angle)
 return Array.from({length:n},(_,i)=>{
   const r=-tau*i/n,u=rx*Math.cos(r),v=rz*Math.sin(r)
   return [x+a*u-b*v,z+b*u+a*v]
 })
}
export function plan(b,h,lod){
 const origin=b.at(h.x,0,h.z)
 const local=p=>[p[0]-h.x,p[1]-h.z]
 return new Frame(origin,normalize(h.outline.map(local)),local(h.entry),h.h,lod)
}

export class Frame extends Panels{
 constructor(b,loop,entry,height,lod){
  super(b);this.entry=entry;this.h=height;this.lod=lod;this.loop=loop
  this.sides=loop.map((a,i)=>{
    const c=loop[(i+1)%loop.length],L=d2(a,c),u=(c[0]-a[0])/L,v=(c[1]-a[1])/L
    const x=(a[0]+c[0])/2,z=(a[1]+c[1])/2
    const shift=(entry[0]-x)*u+(entry[1]-z)*v
    const gap=Math.abs(-(entry[0]-x)*v+(entry[1]-z)*u)
    const dist=Math.hypot(gap,Math.max(0,Math.abs(shift)-L*.5))
    return {a,c,L,x,z,u,v,nx:-v,nz:u,shift,dist,f:facade(b,a,c)}
  })
  this.door=this.sides.reduce((a,v)=>a.dist<v.dist?a:v)
  this.normals=this.sides.map((s,j,all)=>{
    const p=all[(j+all.length-1)%all.length]
    const k=Math.max(.48,1+p.nx*s.nx+p.nz*s.nz)
    return [(p.nx+s.nx)/k,(p.nz+s.nz)/k]
  })
 }
 rim(r){
   if(!r)return this.loop
   return this.loop.map(([x,z],j)=>[x+r*this.normals[j][0],z+r*this.normals[j][1]])
 }
 wall(y,Y,col,kind='paint',r=0){
   const p=this.rim(r)
   this.sweep(p,y,p,Y,col,kind)
 }
 // Folded metal strip closed on top, underside and the street-facing edge.
 lip(y,Y,out,col,kind='paint',inner=0){
   const a=this.rim(inner),c=this.rim(out)
   this.sweep(a,y,c,y,col,kind)
   this.sweep(c,y,c,Y,col,kind)
   this.sweep(c,Y,a,Y,col,kind)
 }
 deck(y,thick,out,col,kind='paint',roof=col){
   this.lip(y,y+thick,out,col,kind)
   this.cap(this.loop,y+thick,roof,kind)
 }
 windows(y,Y,floors=1,module=1.75){
   const sheet=this.mat('curtain')
   let prior=0
   for(const {a,c,L} of this.sides){
      const bays=Math.max(1,Math.round(L/module)),U=L<1.45?L/module:bays
      // With a unit instance the renderer uses a 1 x 1 cell. Integral UVs
      // are the actual bay and story counts, including rounded corners.
      if(L>1.45)prior=Math.ceil(prior)
      sheet.face([a[0],y,a[1]],[c[0],y,c[1]],[c[0],Y,c[1]],[a[0],Y,a[1]],ink,[U,floors,prior,0])
      prior+=U
   }
 }
}

export function rails(frame,y,Y,mod=2.4,depth=.16,col=white){
 const {lod,sides}=frame
 if(lod===2)return
 for(const s of sides){
   const {f,L}=s
   const n=Math.max(1,Math.round(L/mod))
   if(L<.55)continue
   for(let i=0;i<n;i++){
     if(lod===1&&i%3)continue
     const x=L*(i/n-.5)
     f.box(x,(y+Y)/2,depth*.31,.105,Y-y,depth,col,'metal')
   }
 }
}

export function outlineRail(b,loop,y,h,tint=steel,stanchions=2.1){
 for(let i=0;i<loop.length;i++){
   const a=loop[i],c=loop[(i+1)%loop.length],L=d2(a,c)
   const f=facade(b,a,c)
   f.box(0,y+h,0,L+.025,.075,.08,tint,'metal')
   const n=Math.max(1,Math.ceil(L/stanchions))
   for(let j=0;j<n;j++)f.box(L*(j/n-.5),y+.5*h,0,.055,h,.055,tint,'metal')
 }
}

// Narrow repeated rivet/stud strips are kept off the shared frontage silhouette.
export function lineRun(b,points,r,tint,kind='metal',square=true){
 for(let i=1;i<points.length;i++)b.line(points[i-1],points[i],r,tint,kind,square)
}
export const samples=(n,fn)=>Array.from({length:n+1},(_,i)=>fn(i/n))
export const bar=(b,a,c,r,col,kind='metal')=>b.line(a,c,r,col,kind,true)

export function vents(b,x,y,z,w=2.45,d=1.29,high=true){
 b.box(x,y+.105,z,w+.1,.21,d+.1,carbon,'metal')
 b.box(x,y+.52,z,w,.71,d,silver,'paint')
 b.box(x,y+.894,z,w+.04,.053,d,porcelain,'paint')
 if(!high)return
 b.box(x,y+.52,z+d*.5+.012,w*.84,.48,.031,ink,'grate')
 for(let i=0;i<4;i++)b.box(x,y+.34+i*.126,z+d*.5+.047,w*.84,.024,.045,steel,'metal')
 for(const side of signs){
    const f=b.at(x+side*w*.23,y+.92,z)
    f.rod(0,.016,0,d*.34,.035,carbon,'grate')
    for(let i=0;i<5;i++)f.box(0,.043,0,d*.68,.019,.026,steel,'metal',i*pi/5)
 }
}
