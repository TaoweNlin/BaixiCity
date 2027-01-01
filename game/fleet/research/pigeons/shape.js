import * as T from 'three'
import {mapUV} from './plumage.js'

// Anatomical control sections are written in millimetres. Convert once on
// upload, with local +Z towards the beak, +X to the bird's left and +Y up.
export const pi=Math.PI,tau=2*pi,sides=[-1,1],sin=Math.sin,cos=Math.cos
export const mix=(x,y,u)=>x+(y-x)*u
const col=new T.Color(),blend=new T.Color()
export function tint(a,b,u){return col.setHex(a).lerp(blend.setHex(b),u).getHex()}
const up=new T.Vector3(0,1,0),X=new T.Vector3(1,0,0)
export class Shape{
 constructor(level){
  this.level=level;this.rich=level===0;this.far=level===2
  this.pos=[];this.ix=[];this.col=[];this.uv=[];this.map=null
 }
 choose(a,b,c){return this.rich?a:this.far?c:b}
 grid(cols,rows,point,tone,flip=false,wrap=false){
  const base=this.pos.length/3,width=wrap?cols:cols+1
  for(let j=0;j<=rows;j++)for(let i=0;i<width;i++){
   const s=i/cols,t=j/rows
   const p=point(s,t,i,j)
   const k=typeof tone==='function'?tone(s,t,p,j):tone
   col.setHex(k)
   this.pos.push(.001*p[0],.001*p[1],.001*p[2])
   this.col.push(col.r,col.g,col.b)
   mapUV(this.uv,this.map,p[3]??s,p[4]??t)
   if(j===rows||i>=cols)continue
   const a=base+j*width+i,b=a+1-(i+1===width?width:0)
   if(flip)this.ix.push(a,a+width,b,b,a+width,b+width)
   else this.ix.push(a,b,a+width,b,b+width,a+width)
  }
 }
 hull(rings,n,tone){
  const begin=this.pos.length/3
  this.grid(n,rings.length-1,(s,t,i,j)=>{
   const [z,y,w,h,x=0]=rings[j],a=tau*s
   return [x+w*cos(a),y+h*sin(a),z]
  },tone,false,true)
  // Seal the posterior and anterior ends, preserving the last coloured
  // ring. No background pinhole through the breast or bill at close range.
  for(const first of [true,false]){
   const j=first?0:rings.length-1
   const offset=begin+j*n
   const index=this.pos.length/3
   const [z,y,,,x=0]=rings[j]
   this.pos.push(x*.001,y*.001,z*.001)
   this.col.push(this.col[offset*3],this.col[offset*3+1],this.col[offset*3+2])
   this.uv.push(this.uv[offset*2],this.uv[offset*2+1])
   for(let i=0;i<n;i++){
    const v=offset+i,w=offset+(i+1)%n
    this.ix.push(index,first?w:v,first?v:w)
   }
  }
 }
 horizontal(rings,n,tone){
  this.grid(n,rings.length-1,(s,t,i,j)=>{
   const [y,z,w,d]=rings[j],a=tau*s
   return [w*cos(a),y,z-d*sin(a)]
  },tone,false,true)
 }
 bone(a,b,r,p,tone,n=5){
  const d=new T.Vector3(...b).sub(new T.Vector3(...a)).normalize()
  const e=new T.Vector3().crossVectors(d,Math.abs(d.y)<.749?up:X).normalize()
  const f=new T.Vector3().crossVectors(d,e)
  this.grid(n,1,(s,t)=>{
   const h=mix(r,p,t),m=cos(tau*s)*h,v=sin(tau*s)*h
   return [mix(a[0],b[0],t)+e.x*m+f.x*v,mix(a[1],b[1],t)+e.y*m+f.y*v,mix(a[2],b[2],t)+e.z*m+f.z*v]
  },tone,false,true)
 }
 orb(x,y,z,w,h,d,tone,n=8,rows=5){
  this.grid(n,rows,(s,t)=>{
   const az=tau*s,l=(t-.5)*pi*.998,a=cos(l)
   return [x+w*a*cos(az),y+h*sin(l),z-d*a*sin(az)]
  },tone,false,true)
 }
 // Move the last completed subassembly rigidly before joining it to a
 // distant silhouette. Coarser tiers don't allocate animated tiny joints.
 append(builder,x,y,z){
  const first=this.pos.length
  builder(this)
  for(let j=first;j<this.pos.length;j+=3){
   this.pos[j]+=x*.001;this.pos[j+1]+=y*.001;this.pos[j+2]+=z*.001
  }
 }
 finish(name){
  const g=new T.BufferGeometry()
  g.name='巷鸽 / '+name+' / '+this.level
  g.setAttribute('position',new T.Float32BufferAttribute(this.pos,3))
  g.setAttribute('color',new T.Float32BufferAttribute(this.col,3))
  g.setAttribute('uv',new T.Float32BufferAttribute(this.uv,2))
  g.setIndex(this.ix)
  g.computeVertexNormals();g.computeBoundingBox();g.computeBoundingSphere()
  return g
 }
}
