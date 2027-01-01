// Facades are built on the survey chain. Each sweep has its own local
// distance, a mitred offset, and tangent continuity at the rounded corners.
import {Color,DoubleSide,ShapeUtils,Vector2,BufferGeometry,BufferAttribute,MeshStandardMaterial,MeshBasicMaterial} from 'three'
import {NativeSurface} from '../../library/native-surface.js'
import {normalize} from '../shell.js'
import {curtain as windows} from '../../shops/research/windows.js'

export const P=Math.PI,T=2*P,{sin,cos,atan2,hypot,abs,max,min,sqrt,floor}=Math
export const lerp=(a,b,t)=>a+(b-a)*t
export const clamp=(x,l=0,h=1)=>max(l,min(h,x))
export const unit=(x,y,z)=>{const q=hypot(x,y,z)||1;return [x/q,y/q,z/q]}
export const sub=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]]
export const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]]
export const blend=(a,b,t)=>[lerp(a[0],b[0],t),lerp(a[1],b[1],t),lerp(a[2],b[2],t)]
export const plus=(v,e,k=1)=>[v[0]+e[0]*k,v[1]+e[1]*k,v[2]+e[2]*k]
export const arc=(x,z,r,from,to,n,q=r)=>Array.from({length:n+1},(_,j)=>{
 const a=lerp(from,to,j/n)
 return [x+r*cos(a),z+q*sin(a)]
})
export const oval=(x,z,r,q,n=32)=>arc(x,z,r,0,T,n,q).slice(0,-1)
export const point=(xz,y)=>[xz[0],y,xz[1]]
export const contour=(loops,f)=>loops.map(([x,z])=>f(x,z))
export const scale=(loop,x,z,k,a=k)=>contour(loop,(u,v)=>[x+(u-x)*k,z+(v-z)*a])
export const rect=(x,r,z,t)=>[[x-r,z-t],[x-r,z+t],[x+r,z+t],[x+r,z-t]]
export const spin=(x,z,t,dx,dz)=>[x+dx*cos(t)+dz*sin(t),z-dx*sin(t)+dz*cos(t)]
export const signRGB=new Map()
export const rgb=c=>{
 if(Array.isArray(c))return c
 if(!signRGB.has(c))signRGB.set(c,new Color(c).toArray())
 return signRGB.get(c)
}
export function paint(name,roughness=.53,metalness=.08){
 const a=new MeshStandardMaterial({vertexColors:true,roughness,metalness})
 a.name='Estuary / '+name
 return a
}
export function flat(name){
 const a=new MeshBasicMaterial({vertexColors:true})
 a.name='Estuary / '+name
 return a
}
export const pearl=paint('lacquer',.364,.22)
export const satin=paint('brushed aluminium',.356,.56)
export const stone=paint('cut stone',.784,.013)
export const lit=flat('lamplight')
export const leaf=paint('roof gardens',.81,.01)
export const tube=paint('edge light')
tube.name='signage.neon'
export const curtain=new NativeSurface({name:'glass.curtain'})
// Use the city's parallax office renderer for the room and light schedule.
// A local interlayer adds reflected sea and sky on the blue-glass fronts.
const baseWindow=windows.replace('fn architecture(', 'fn harbourRoom(')
if(baseWindow!==windows)curtain.userData.bxEstuarySurface={
 id:'estuary.heart.baywindow',textures:[],params:[0],wgsl:baseWindow+/* wgsl */`
fn architecture(i:SurfaceIn)->Surface{
 var s=harbourRoom(i);
 let n=normalize(i.normal);
 let v=normalize(frame.eye.xyz-i.world);
 let view=reflect(-v,n);
 let day=(1.-frame.clock.y)*(1.-.36*frame.clock.z);
 let cell=fract(i.uv);
 let pace=.5+.5*cos(1.35*floor(i.uv.x)-2.02*floor(i.uv.y));
 let bounce=smoothstep(-.31,.45,view.y);
 let glazed=select(.12,.83+.17*pace,s.kind==2.);
 let sky=mix(vec3f(.012,.082,.183),vec3f(.006,.263,.639),bounce);
 let rim=pow(1.-abs(clamp(dot(v,n),-1.,1.)),2.);
 let reflection=sky*(.74+.425*rim)*(1.-.16*cell.y);
 s.emission+=reflection*day*glazed;
 s.albedo*=mix(vec3f(1.),vec3f(.764,1.24,1.42),day*glazed);
 return s;
}`}
export const clearPane=new NativeSurface({name:'街屋 / 橱窗玻璃',transparent:true,depthWrite:false,side:DoubleSide})
export const membrane=paint('Sun prism fabric',.541,.021)
membrane.userData.bxEstuarySurface={id:'estuary.heart.membrane',textures:[],wgsl:/* wgsl */`
fn architecture(i:SurfaceIn)->Surface{
 var s=newSurface(i);
 let sun=dot(i.normal,frame.sun.xyz);
 let through=smoothstep(-.15,.66,-sun);
 let day=(1.-frame.clock.y)*(1.-.32*frame.clock.z);
 let veins=1.-smoothstep(.002,.041,min(i.uv.x,1.-i.uv.x));
 let weave=1.-smoothstep(.001,.005,fwidth(i.world.y));
 let pattern=weave*.021*cos(i.world.x*193.+i.world.z*158.);
 let tint=s.albedo;
 s.albedo*=.82+.14*veins+pattern;
 s.emission=tint*(.266+day*(.239+1.38*through))*(1.+.091*veins);
 s.roughness=.57;
 return s;
}`}
export const white=0xfffdf4,blue=0x1888b7,navy=0x123552,orange=0xff7027,aqua=0x56edff,bronze=0xd99455
const evalAt=(v,s)=>typeof v==='function'?v(s):v
const id3=[1,1,1]
const triUV=[[0,0],[1,0],[1,1],[0,1]]

// All world-space ribbons belonging to a finish use a single indexed buffer.
// Paint is vertex data. UVs on the glass follow the developed facade length.
class Page{
 constructor(mat,tint){
  this.mat=mat;this.tint=tint
  this.p=[];this.n=[];this.uv=[];this.rgb=[];this.idx=[]
 }
 vertex(v,n,uv,c){
  const j=this.p.length/3
  this.p.push(v[0],v[1],v[2])
  this.n.push(n[0],n[1],n[2])
  this.uv.push(uv[0],uv[1])
  if(this.mat.vertexColors){
   const a=rgb(c)
   this.rgb.push(a[0],a[1],a[2])
  }
  return j
 }
 quad(a,b,c,d,col,uv=triUV,normals=null){
  const v=[a,b,c,d]
  const n=normals?null:unit(...cross(sub(b,a),sub(d,a)))
  const j=this.p.length/3
  for(let i=0;i<4;i++)this.vertex(v[i],normals?normals[i]:n,uv[i],col)
  this.idx.push(j,j+1,j+2,j,j+2,j+3)
 }
 tri(a,b,c,col,uv=triUV){
  const n=unit(...cross(sub(b,a),sub(c,a)))
  const j=this.vertex(a,n,uv[0],col)
  this.vertex(b,n,uv[1],col);this.vertex(c,n,uv[2],col)
  this.idx.push(j,j+1,j+2)
 }
 cap(loop,y,col,flip=false,holes=[]){
  const groups=[loop,...holes].map(g=>g.map(p=>new Vector2(...p)))
  const idx=ShapeUtils.triangulateShape(groups[0],groups.slice(1)),v=groups.flat()
  const n=[0,flip?-1:1,0],j=this.p.length/3
  for(const p of v)this.vertex([p.x,y,p.y],n,[p.x*.125,p.y*.125],col)
  for(const [a,b,c] of idx){
   const A=v[a],B=v[b],C=v[c]
   const cross=(B.y-A.y)*(C.x-A.x)-(B.x-A.x)*(C.y-A.y)
   if(abs(cross)<1e-6)continue
   if((cross>0)!==flip)this.idx.push(j+a,j+b,j+c)
   else this.idx.push(j+a,j+c,j+b)
  }
 }
 // Loft two aligned contours. When lower and upper coincide use the
 // original mitres for level trims instead of displacing each edge.
 loft(bottom,top,y1,y2,col,rev=false){
  const n=bottom.length
  for(let i=0;i<n;i++){
   const j=(i+1)%n
   const a=point(bottom[i],y1),b=point(bottom[j],y1),c=point(top[j],y2),d=point(top[i],y2)
   if(rev)this.quad(b,a,d,c,col)
   else this.quad(a,b,c,d,col)
  }
 }
 finish(b,name){
  if(!this.idx.length)return
  const g=new BufferGeometry()
  const set=(k,a,n)=>g.setAttribute(k,new BufferAttribute(new Float32Array(a),n))
  const size=this.mat===curtain?[1.68,3.66,1.68]:id3
  if(size!==id3)for(let j=0;j<this.p.length;j++)this.p[j]/=size[j%3]
  set('position',this.p,3);set('normal',this.n,3);set('uv',this.uv,2)
  if(this.mat.vertexColors)set('color',this.rgb,3)
  g.setIndex(this.idx)
  g.name='湾街 / '+name+' / '+this.mat.name
  g.computeBoundingSphere()
  b.put(g,0,0,0,...size,this.tint,this.mat)
 }
}

export class Mill{
 constructor(b,h,lod){
  this.b=b;this.h=h;this.lod=lod;this.pages=new Map()
 }
 page(mat=pearl,tint=0xffffff){
  const key=mat.id+'/'+tint
  let g=this.pages.get(key)
  if(!g){g=new Page(mat,tint);this.pages.set(key,g)}
  return g
 }
 solid(loop,base,top,tint,mat=pearl,cap=true,soffit=true){
  const g=this.page(mat)
  const ring=normalize(loop)
  g.loft(ring,ring,base,top,tint)
  if(cap)g.cap(ring,top,tint)
  if(soffit)g.cap(ring,base,tint,true)
  return ring
 }
 cap(loop,y,col,mat=pearl,rev=false,holes=[]){this.page(mat).cap(loop,y,col,rev,holes)}
 pipe(a,b,r,col,mat=satin,n=5,end=r,caps=false){
  const g=this.page(mat)
  const dir=unit(...sub(b,a))
  const first=unit(...cross(dir,abs(dir[1])>.91?[1,0,0]:[0,1,0]))
  const second=cross(dir,first)
  const row=i=>plus(first.map(u=>u*cos(i*T/n)),second,sin(i*T/n))
  let prev=row(0)
  for(let i=1;i<=n;i++){
   const next=row(i)
   const p=plus(a,prev,r),q=plus(a,next,r),m=plus(b,next,end),t=plus(b,prev,end)
   g.quad(p,q,m,t,col,triUV,[prev,next,next,prev])
   if(caps){g.tri(a,q,p,col);g.tri(b,t,m,col)}
   prev=next
  }
 }
 put(){for(const g of this.pages.values())g.finish(this.b,this.h.name)}
}

export class Walk{
 constructor(outline){
  const loop=this.loop=normalize(outline),size=loop.length
  const frames=this.frames=[]
  let s=0
  for(let i=0;i<size;i++){
   const a=loop[i],b=loop[(i+1)%size]
   const dx=b[0]-a[0],dz=b[1]-a[1]
   const length=hypot(dx,dz),u=dx/length,v=dz/length
   frames.push({x:a[0],z:a[1],u,v,s,w:length,n:[-v,0,u]});s+=length
  }
  this.L=s
  for(let i=0;i<size;i++){
   const f=frames[i],prev=frames[(i+size-1)%size]
   const m=1/max(.27,1+f.u*prev.u+f.v*prev.v)
   f.ox=-(f.v+prev.v)*m;f.oz=(f.u+prev.u)*m
   f.smooth=f.u*prev.u+f.v*prev.v>.881
  }
  for(let i=0;i<size;i++)frames[i].next=frames[(i+1)%size]
 }
 nearest(x,z){
  let best=Infinity,pos=0
  for(const f of this.frames){
   const t=clamp((x-f.x)*f.u+(z-f.z)*f.v,0,f.w)
   const d=(x-f.x-f.u*t)**2+(z-f.z-f.v*t)**2
   if(d<best){best=d;pos=f.s+t}
  }
  return pos
 }
 delta(a,b){return ((a-b+this.L*1.5)%this.L)-this.L/2}
 frame(u){
  const s=(u%this.L+this.L)%this.L
  let i=0,j=this.frames.length
  while(i+1<j){const k=i+j>>1;if(this.frames[k].s<=s)i=k;else j=k}
  return this.frames[i]
 }
 sample(f,s,d=0,y=0){
  const t=s-f.s,r=t/f.w
  return [f.x+t*f.u+d*lerp(f.ox,f.next.ox,r),y,f.z+t*f.v+d*lerp(f.oz,f.next.oz,r)]
 }
 pos(s,d=0,y=0){return this.sample(this.frame(s),(s%this.L+this.L)%this.L,d,y)}
 base(b,s,d=0,y=0){
  const f=this.frame(s),v=this.pos(s,d,y)
  return b.at(v[0],y,v[2],atan2(-f.v,f.u))
 }
 offset(d){
  return this.frames.map(f=>{
   const q=evalAt(d,f.s)
   return [f.x+q*f.ox,f.z+q*f.oz]
  })
 }
 span(from,to,emit){
  const len=this.L
  if(to<from)to+=len
  for(let j=floor(from/len);j<=floor(to/len);j++){
   const shift=j*len
   for(const f of this.frames){
    const l=max(f.s,from-shift),r=min(f.s+f.w,to-shift)
    if(r>l+.0005)emit(f,l,r,shift)
   }
  }
 }
 // Sweep from (offset, elevation) to (offset, elevation). Positive offset
 // points to the street. A negative elevation delta faces the building.
 band(g,d0,y0,d1,y1,col,from=0,to=this.L,opts={}){
  const {smooth=false,uv,arcStep=0}=opts
  this.span(from,to,(f,l,r,shift)=>{
   const count=arcStep?Math.ceil((r-l)/arcStep):1
   for(let k=0;k<count;k++){
    const j=lerp(l,r,k/count),q=lerp(l,r,(k+1)/count)
    const s=j+shift,t=q+shift
    const a=this.sample(f,j,evalAt(d0,s),evalAt(y0,s)),b=this.sample(f,q,evalAt(d0,t),evalAt(y0,t))
    const c=this.sample(f,q,evalAt(d1,t),evalAt(y1,t)),d=this.sample(f,j,evalAt(d1,s),evalAt(y1,s))
    let normals=null
    if(smooth){
      const axis=v=>v.smooth?unit(v.ox,0,v.oz):f.n
      const left=axis(f),right=axis(f.next)
      const normal=x=>unit(...blend(left,right,(x-f.s)/f.w))
      const x=normal(j),z=normal(q)
      normals=[x,z,z,x]
    }
    const mapping=uv?[uv(s,0),uv(t,0),uv(t,1),uv(s,1)]:triUV
    g.quad(a,b,c,d,evalAt(col,(s+t)*.5),mapping,normals)
   }
  })
 }
 panel(g,d,y,h,col,from=0,to=this.L,opts={}){
  this.band(g,d,y,d,typeof y==='function'?s=>y(s)+h:y+h,col,from,to,opts)
 }
 profile(g,rows,from=0,to=this.L,opts={}){
  let a=rows[0]
  for(const r of rows.slice(1)){
   this.band(g,a[0],a[1],r[0],r[1],r[2],from,to,opts)
   a=r
  }
 }
}
