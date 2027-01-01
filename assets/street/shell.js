// Profiles are in east, south metres. Local +Y is up. For a negative area
// ring the edge a -> c maps to local +X, its open street side to local +Z.
import {BufferGeometry,BufferAttribute,ShapeUtils,Vector2} from 'three'
export function signed(loop){
 let a=0,p=loop[loop.length-1]
 for(const q of loop){a+=p[0]*q[1]-p[1]*q[0];p=q}
 return a*.5
}
export function normalize(outline){
 const a=outline.filter((p,i,g)=>{const v=g[(i+g.length-1)%g.length];return Math.hypot(v[0]-p[0],v[1]-p[1])>.0001})
 return signed(a)>0?a.reverse():a
}
export function facade(b,a,c,y=0){
 return b.at((a[0]+c[0])/2,y,(a[1]+c[1])/2,Math.atan2(a[1]-c[1],c[0]-a[0]))
}
export function ring(b,outline,bottom,height,depth,color,mat='metal'){
 for(let i=0;i<outline.length;i++){
  const p=outline[i],q=outline[(i+1)%outline.length],l=Math.hypot(q[0]-p[0],q[1]-p[1])
  if(l>.001)facade(b,p,q).box(0,bottom+height*.5,0,l+Math.min(depth*.55,.12),height,depth,color,mat)
 }
 return b
}
export class Skin{
 constructor(){this.p=[];this.n=[];this.uv=[];this.ix=[]}
 point(x,y,z,u,v,nx,ny,nz){
  const i=this.p.length/3
  this.p.push(x,y,z);this.n.push(nx,ny,nz);this.uv.push(u,v)
  return i
 }
 panel(x,y,z,X,Y,Z,reverse=false){
  const len=Math.hypot(X-x,Z-z)
  if(len<.0001||Math.abs(Y-y)<.0001)return
  const a=(reverse?-1:1)*(z-Z)/len,c=(reverse?-1:1)*(X-x)/len
  const j=this.point(x,y,z,0,0,a,0,c)
  this.point(X,y,Z,len*.5,0,a,0,c)
  this.point(X,Y,Z,len*.5,(Y-y)*.5,a,0,c)
  this.point(x,Y,z,0,(Y-y)*.5,a,0,c)
  if(reverse)this.ix.push(j,j+2,j+1,j,j+3,j+2)
  else this.ix.push(j,j+1,j+2,j,j+2,j+3)
 }
 lid(outline,bottom,holes=[],flip=false){
  if(outline.length<3)return
  const project=g=>g.map(([x,z])=>new Vector2(x,z))
  const group=[project(outline),...holes.filter(k=>k.length>2).map(project)]
  const tris=ShapeUtils.triangulateShape(group[0],group.slice(1))
  const n=this.p.length/3,s=flip?-1:1,pts=group.flat()
  for(const p of pts)this.point(p.x,typeof bottom==='function'?bottom(p.x,p.y):bottom,p.y,p.x*.5,p.y*.5,0,s,0)
  for(const [a,b,c]of tris){
   const p=pts[a],q=pts[b],t=pts[c]
   const k=(q.y-p.y)*(t.x-p.x)-(q.x-p.x)*(t.y-p.y)
   if(Math.abs(k)<1e-9)continue
   if(k*s>0)this.ix.push(a+n,b+n,c+n)
   else this.ix.push(a+n,c+n,b+n)
  }
 }
 mass(outline,y,h,holes=[],base=true,top=true){
  const outer=normalize(outline)
  if(outer.length<3)return
  const voids=holes.map(normalize).filter(r=>r.length>2)
  if(h>0)for(const loop of [outer,...voids]){
   let a=loop[loop.length-1]
   for(const c of loop){this.panel(a[0],y,a[1],c[0],y+h,c[1],loop!==outer);a=c}
  }
  if(top)this.lid(outer,y+h,voids)
  if(base&&h>0)this.lid(outer,y,voids,true)
 }
 geometry(){
  const g=new BufferGeometry()
  g.setAttribute('position',new BufferAttribute(new Float32Array(this.p),3))
  g.setAttribute('normal',new BufferAttribute(new Float32Array(this.n),3))
  g.setAttribute('uv',new BufferAttribute(new Float32Array(this.uv),2))
  g.setIndex(this.ix)
  return g
 }
 put(b,color,mat='concrete'){
  if(this.ix.length)b.put(this.geometry(),0,0,0,1,1,1,color,mat)
  return b
 }
}
export function hull(b,outline,bottom,height,color,mat='concrete',holes=[]){
 const skin=new Skin()
 skin.mass(outline,bottom,height,holes)
 return skin.put(b,color,mat)
}
