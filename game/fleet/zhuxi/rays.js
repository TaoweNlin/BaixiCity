import * as T from 'three'
import {lightShader} from './photon.js'
// Every stroke, circular segment, loose chip and lens sprite shares one
// of two transparent draws. The arrays and index buffers survive mode changes.
export const V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z)
export const rgb=(r,g,b)=>new T.Color(r,g,b)
export const C={
 ice:rgb(.29,1.81,2.96),blue:rgb(.018,.445,2.76),sea:rgb(.012,1.14,1.67),teal:rgb(.029,1.53,1.2),
 pale:rgb(.711,1.426,1.741),ink:rgb(.022,.082,.489),deep:rgb(.093,.126,.719),
 white:rgb(1.56,2.11,2.8),gold:rgb(2.81,.812,.062),amber:rgb(2.84,.306,.027),plum:rgb(.41,.202,1.7),
 lemon:rgb(2.53,1.488,.321),coral:rgb(2.744,.204,.047),flame:rgb(1.21,.189,.04)
}
export const seed=i=>{const k=Math.sin(i*253.473+7.586)*6168.3223;return k-Math.floor(k)}
export const tau=2*Math.PI
const up=V(0,1,0),right=V(1,0,0)
export function field(root,add=true,limit=4464){
 const g=new T.BufferGeometry
 const p=new Float32Array(limit*12),u=new Float32Array(limit*8),c=new Float32Array(limit*16)
 const a=new T.BufferAttribute(p,3),b=new T.BufferAttribute(u,2),f=new T.BufferAttribute(c,4)
 for(const v of [a,b,f])v.setUsage(T.DynamicDrawUsage)
 g.setAttribute('position',a);g.setAttribute('uv',b);g.setAttribute('color',f)
 const ind=new Uint16Array(limit*6)
 for(let j=0;j<limit;j++){
   let i=j<<2;ind.set([i,i+1,i+2,i+1,i+3,i+2],j*6)
 }
 g.setIndex(new T.BufferAttribute(ind,1))
 g.boundingSphere=new T.Sphere(V(),1)
 g.name=add?'逐汐 · 发光场':'逐汐 · 折射色带'
 const m=lightShader(add,add),mesh=new T.Mesh(g,m)
 mesh.visible=false;mesh.frustumCulled=false;mesh.renderOrder=add?32:31
 mesh.name=g.name
 root.add(mesh)
 const eye=V(),h=V(),v=V(),x=V(),y=V(),base=V(),span=V(),q=V(),e=V()
 const tmp=V(),s=V(),axis=V(),rad=V()
 let gain=1,used=0,dropped=0,j=0,kind=0,past=0
 const prev=V(),end=V(),shade=rgb(0,0,0)
 let a0=0,u0=0
 function start(cam){
   eye.copy(cam.position)
   h.copy(right).applyQuaternion(cam.quaternion)
   v.copy(up).applyQuaternion(cam.quaternion)
   used=0;dropped=0
 }
 function done(origin,radius){
   // Keep indirect ranges stable, collapsing only the unused tail.
   if(used<past)p.fill(0,12*used,12*past)
   past=used;mesh.visible=used>0
   if(mesh.visible){
     g.boundingSphere.center.copy(origin);g.boundingSphere.radius=radius
     a.needsUpdate=b.needsUpdate=f.needsUpdate=true
   }
 }
 function put(i,o,w,t,color,alpha){
   let k=i*3;p[k]=o.x;p[k+1]=o.y;p[k+2]=o.z
   k=i*2;u[k]=w;u[k+1]=kind+t
   k=i*4;c[k]=color.r;c[k+1]=color.g;c[k+2]=color.b;c[k+3]=alpha
 }
 function begin(style){j=0;kind=style*4+2}
 // Each section defines the two physical edges. Keep hard splits between
 // strokes. No long triangle is ever left across a break in the trail.
 function section(o,dx,width,alpha,col,t){
    alpha*=gain
    const a=q.copy(o).addScaledVector(dx,-width),b=e.copy(o).addScaledVector(dx,width)
    if(j++>0){
      if(used>=limit){dropped++;return}
      if(a0+alpha>.0007){
        const l=used++*4
        put(l,prev,u0,-1,shade,a0);put(l+1,end,u0,1,shade,a0)
        put(l+2,a,t,-1,col,alpha);put(l+3,b,t,1,col,alpha)
      }
    }
    prev.copy(a);end.copy(b);shade.copy(col);u0=t;a0=alpha
 }
 function face(p,d,old=null){
   axis.crossVectors(d,tmp.copy(eye).sub(p))
   if(axis.lengthSq()<.0000004)axis.copy(h)
   axis.normalize()
   if(old&&old.dot(axis)<0)axis.negate()
   return axis
 }
 function laser(a,b,width,alpha,col,kind=1,tail=width,fade=alpha){
   if(width<=0||alpha+fade<.0004)return
   const side=face(a,s.subVectors(b,a))
   begin(kind);section(a,side,width,alpha,col,-1);section(b,side,tail,fade,col,1)
 }
 function spot(o,rx,ry,alpha,col,style=4,spin=0){
   if(rx<.00015||ry<.00015||alpha<.0005)return
   const co=Math.cos(spin),si=Math.sin(spin)
   x.copy(h).multiplyScalar(co).addScaledVector(v,si)
   y.copy(v).multiplyScalar(co).addScaledVector(h,-si)
   begin(style)
   section(base.copy(o).addScaledVector(x,-rx),y,ry,alpha,col,-1)
   section(base.copy(o).addScaledVector(x,rx),y,ry,alpha,col,1)
 }
 function star(o,size,k,col=C.ice,angle=0){
   if(k<.001)return
   spot(o,size*1.18,size*.985,k*.206,col)
   spot(o,size*1.08,size*.116,k*.596,col,4,angle)
   spot(o,size,size*.56,k,col,5,angle)
   spot(o,.291*size,.285*size,k*.84,col,5,angle+.76)
 }
 function arc(o,A,B,r,w,col,alpha,t0=0,dt=tau,style=8,count=0,feather=0,flow=0,delta=0){
   if(alpha<.001||w<=0||r<.0005)return
   begin(style)
   const n=count||Math.max(5,Math.ceil(Math.abs(dt)*(r>.43?13:9)))
   for(let i=0;i<=n;i++){
     const t=i/n,b=t0+t*dt
     rad.copy(A).multiplyScalar(Math.cos(b)).addScaledVector(B,Math.sin(b))
     span.copy(o).addScaledVector(rad,r+t*delta)
     const gain=feather?Math.min(1,Math.min(t,1-t)/feather):1
     section(span,rad,w*gain,alpha*gain,col,flow*t)
   }
 }
 return {mesh,start,done,set gain(k){gain=k},begin,section,face,laser,arc,spot,star,eye,h,v,get used(){return used},get dropped(){return dropped}}
}
