import {finishSurface} from '../pipeline/mesh-ranges.js'
import * as T from 'three'
import {windowAddress} from './window-light.js'
import {profiles,profileFor} from './profiles.js'
import {PI,cos,sin,hypot,max,min} from './region.js'
export const buildingFaces=new WeakMap(),envelopes=new WeakMap()
const tones=new Map()
export function linear(hex){
 if(Array.isArray(hex))return hex
 if(!tones.has(hex)){const c=new T.Color(hex);tones.set(hex,[c.r,c.g,c.b])}
 return tones.get(hex)
}
export const dye=(color,v)=>linear(color).map(k=>k*v)
export const surface=new T.MeshStandardMaterial({vertexColors:true,roughness:.47,side:T.FrontSide})
surface.userData.metro=true;surface.name='大都会 · 幕墙和地面'
export const outcrops=new T.MeshStandardMaterial({vertexColors:true,roughness:.82})
outcrops.name='山地 · 岩壁与草甸'
outcrops.userData.metro=true;outcrops.userData.earth=true
const shapes=new Map()
export function outline(s=0){
 if(shapes.has(s))return shapes.get(s)
 let a
 if(!s)a=[[-1,1],[1,1],[1,-1],[-1,-1]]
 else if(s<1){
   const k=1-s
   a=[[-k,1],[k,1],[1,k],[1,-k],[k,-1],[-k,-1],[-1,-k],[-1,k]]
 }else a=Array.from({length:s},(_,i)=>[sin(2*PI*(i+.5)/s),cos(2*PI*(i+.5)/s)])
 shapes.set(s,a);return a
}
class Triangles{
 constructor(){this.buffer=new Uint32Array(8192);this.length=0}
 // Triangles and quads append one or two triangles, respectively.
 push(a,b,c,d,e,f){
    const n=this.length
    let dst=this.buffer
    if(n+6>dst.length){
       this.buffer=new Uint32Array(dst.length*2)
       this.buffer.set(dst);dst=this.buffer
    }
    dst[n]=a;dst[n+1]=b;dst[n+2]=c
    if(d!==undefined){
       dst[n+3]=d;dst[n+4]=e;dst[n+5]=f;this.length=n+6
    }else this.length=n+3
 }
 finish(count){
    const src=this.buffer.subarray(0,this.length)
    // Use the same primitive-restart boundary as BufferGeometry.setIndex.
    if(count>=65536){
       for(let j=src.length-1;j>=0;j--)if(src[j]>=65535)return new T.Uint32BufferAttribute(src,1)
    }
    return new T.Uint16BufferAttribute(src,1)
 }
}
// Urban cells finish serially. Share only the transient vertex streams,
// then copy each exact used prefix into its own immutable geometry. XYZ
// stays f64 until the roof chart has been evaluated in world coordinates.
function reserve(pool,n){
 const size=Math.max(4096,n*2)
 const p=new Float64Array(3*size),colors=new Float32Array(3*size),uv=new Float32Array(2*size)
 if(n){p.set(pool.p);colors.set(pool.colors);uv.set(pool.uv)}
 pool.p=p;pool.colors=colors;pool.uv=uv;pool.capacity=size
}
export class MeshBook{
 constructor(pool=null){
   this.pool=pool;this.count=0
   if(pool&&!pool.p)reserve(pool,0)
   this.p=pool?.p??[];this.colors=pool?.colors??[];this.uv=pool?.uv??[]
   this.i=pool?(pool.index??=new Triangles()):[];this.i.length=0
   this.walls=[];this.edges=[];this.roofCharts=[];this.parcel=null;this.frame(0,0,0)
 }
 frame(x,z,yaw,y=0){this.x=x;this.z=z;this.y=y;this.sn=sin(yaw);this.cs=cos(yaw);return this}
 point(x,y,z){
   return [this.x+x*this.cs+z*this.sn,y+this.y,this.z+z*this.cs-x*this.sn]
 }
 add(p,color,u,v){
   const n=this.count++
   if(this.pool){
      if(n===this.pool.capacity){
         reserve(this.pool,n)
         this.p=this.pool.p;this.colors=this.pool.colors;this.uv=this.pool.uv
      }
      const k=3*n
      this.p[k]=p[0];this.p[k+1]=p[1];this.p[k+2]=p[2]
      this.colors[k]=color[0];this.colors[k+1]=color[1];this.colors[k+2]=color[2]
      this.uv[2*n]=u;this.uv[2*n+1]=v
      return
   }
   this.p.push(p[0],p[1],p[2])
   this.colors.push(color[0],color[1],color[2])
   this.uv.push(u,v)
 }
 // Positive V is a facade in physical storeys. Negative V selects a roof,
 // direct light strip, parapet, planted area, or lane surface.
 quad(a,b,c,d,tint,code=-1,width=1,base=0,origin=0){
   const n=this.count,t=linear(tint)
   const v=code<0?code:base
   this.add(a,t,origin,v);this.add(b,t,origin+width,v)
   this.add(c,t,origin+width,code);this.add(d,t,origin,code)
   this.i.push(n,n+1,n+2,n,n+2,n+3)
 }
 road(a,b,c,d,tint,lane,sa,sb){
   const i=this.count,t=linear(tint),u=lane*2
   const towards=+(sa<sb)
   this.add(a,t,u+towards,-8-sa);this.add(b,t,u+1-towards,-8-sa)
   this.add(c,t,u+1-towards,-8-sb);this.add(d,t,u+towards,-8-sb)
   this.i.push(i,i+1,i+2,i,i+2,i+3)
 }
 polygon(points,tint,code=-1,reverse=false){
   const n=this.count,c=linear(tint)
   const a=points[0],u=points[points.length>>1]
   const roof=!reverse&&code===-1&&this.parcel&&a[1]>this.parcel.y+9&&hypot(u[0]-a[0],u[2]-a[2])>7.6
   const bearing=roof?Math.atan2(this.sn,this.cs):0
   // Reuse the negative finish extents for a metric roof plan. Caps with
   // chamfered or curved edges need a common local basis too.
   if(roof&&points.length>4){
      let x0=Infinity,x1=-Infinity,z0=Infinity,z1=-Infinity
      for(const p of points){
         const x=p[0]*this.cs-p[2]*this.sn,z=p[0]*this.sn+p[2]*this.cs
         x0=min(x0,x);x1=max(x1,x);z0=min(z0,z);z1=max(z1,z)
      }
      if(min(x1-x0,z1-z0)>6.1)this.roofCharts.push(n,points.length,x0,z0,x1-x0,z1-z0,this.cs,this.sn)
   }
   for(const p of points)this.add(p,c,roof?bearing:p[0],roof?-1.09:code)
   for(let k=1;k<points.length-1;k++)if(!reverse)this.i.push(n,n+k,n+k+1);else this.i.push(n,n+k+1,n+k)
 }
 ring(x,y,z,w,d,s,turn=0,tilt=0){
   const cs=cos(turn),sn=sin(turn)
   return outline(s).map(([u,v])=>{
     const X=u*w*.5,Z=v*d*.5
     return this.point(x+cs*X+sn*Z,y+tilt*u,z-sn*X+cs*Z)
   })
 }
 skin(a,b,tint,mat,index=0){
   // Retain references to structural sections only. Chasing a tower at
   // altitude must follow its setbacks, not the lot at street level.
   if(this.parcel?.h>=12&&(mat>0||mat===-1.124||mat===-1.109)&&b[0][1]-a[0][1]>.69){
      let volumes=envelopes.get(this.parcel)
      if(!volumes)envelopes.set(this.parcel,volumes=[])
      volumes.push({a,b})
   }
   let u=index+max(0,mat-1)*512
   const address=mat>0?windowAddress(this.parcel,this.x,this.z,mat):1
   for(let i=0;i<a.length;i++){
     const j=(i+1)%a.length
     if(mat>0){
       const w=hypot(a[i][0]-a[j][0],a[i][2]-a[j][2])
       const q=this.parcel
       const code=profileFor(q,mat)
       const [bay,h]=profiles[code]
       const cols=max(1,Math.round(w/bay))
       const ground=q?.y||0,base=a[i][1]-ground,top=b[j][1]-ground
       const f={address,orthogonal:a.length===4,a:a[i],b:a[j],c:b[j],d:b[i],w,cols,h,mat,tint,base,top,u,code,at:this.count}
       f.high=q?q.h:max(top,8)
       f.raked=Math.abs(b[i][1]-b[j][1])>.001||Math.abs(a[i][1]-a[j][1])>.001
       this.walls.push(f)
       if(q&&top-base>2.31&&w>2.61){
          let list=buildingFaces.get(q)
          if(!list)buildingFaces.set(q,list=[])
          list.push(f)
       }
       this.quad(a[i],a[j],b[j],b[i],tint,max(.01,top/h+3),cols,base/h+3,u%512+512*(mat-1)+1536*code)
       if(f.raked){
          // The two triangles share a horizontal floor datum. V is the
          // true height at every corner, including the low eave.
          this.uv[this.count*2-5]=max(.01,(a[j][1]-ground)/h+3)
          this.uv[this.count*2-1]=max(.01,(b[i][1]-ground)/h+3)
       }
       u+=cols
     }else this.quad(a[i],a[j],b[j],b[i],tint,mat)
   }
 }
 solid(x,y,z,w,h,d,tint,mat=-1,s=0,top=0x889199,turn=0,extra=null){
   const a=this.ring(x,y,z,w,d,s,turn),b=this.ring(x,y+h,z,w,d,s,turn)
   // Hard rectangular charts reuse the same four finish channels as
   // modular cladding. Negative extents are disjoint from facade addresses.
   if(!s&&mat!==-2&&w>.003&&h>.003&&d>.003){
     const start=this.count
     if(mat<0&&mat>=-1.5)for(let i=0;i<4;i++)this.edges.push(start+4*i,i%2?d:w,h)
     if(top!==false)this.edges.push(start+16,w,d)
     if(extra)this.edges.push(start+(top!==false?20:16),w,d)
   }
   this.skin(a,b,tint,mat,Math.floor(Math.abs(this.x+this.z))%197)
   // Architectural ribbon lights face out. Their horizontal service decks
   // are opaque, even when the lit profile and the slab share a footprint.
   const fascia=mat===-2&&this.parcel&&min(w,d)>2.63&&w*d>21
   if(top!==false)this.polygon(b,fascia?0x667482:top||tint,mat===-2&&!fascia?-2:-1)
   if(extra)this.polygon(a,extra,-1,true)
 }
 plate(x,y,z,w,d,tint,code=-1,turn=0){
   this.polygon(this.ring(x,y,z,w,d,0,turn),tint,code)
 }
 tube(from,to,r,color,mat=-1,sides=4){
   const a=new T.Vector3(...from),b=new T.Vector3(...to),axis=b.clone().sub(a).normalize()
   const u=(Math.abs(axis.y)>.93?new T.Vector3(1,0,0):new T.Vector3(0,1,0)).cross(axis).normalize()
   const v=axis.clone().cross(u)
   const pa=[],pb=[]
   for(let j=0;j<sides;j++){
     const t=j*2*PI/sides
     const q=u.clone().multiplyScalar(cos(t)*r).addScaledVector(v,sin(t)*r)
     pa.push(this.point(...q.clone().add(a).toArray()))
     pb.push(this.point(...q.add(b).toArray()))
   }
   this.skin(pa,pb,color,mat)
 }
 finish(title,material=surface){
   const g=new T.BufferGeometry()
   // Reuse the staging arrays only. Buffer attributes own a separate copy.
   const prefix=(values,width)=>this.pool?values.subarray(0,this.count*width):values
   g.afRigid=true
   g.setAttribute('position',new T.Float32BufferAttribute(prefix(this.p,3),3))
   if(this.walls.length){
      const tint=new Float32Array(this.count*4),src=this.colors
      for(let j=0,k=0;j<this.count*3;j+=3,k+=4){
         tint[k]=src[j];tint[k+1]=src[j+1];tint[k+2]=src[j+2];tint[k+3]=1
      }
      for(const f of this.walls)for(let j=0;j<4;j++)tint[(f.at+j)*4+3]=f.address
      g.setAttribute('color',new T.BufferAttribute(tint,4))
   }else g.setAttribute('color',new T.Float32BufferAttribute(prefix(this.colors,3),3))
   g.setAttribute('uv',new T.Float32BufferAttribute(prefix(this.uv,2),2))
   if(this.walls.length||this.edges.length||this.roofCharts.length){
      const data=new Float32Array(4*this.count)
      for(const f of this.walls){
         const {w,at,base,top}=f,i=4*at,high=Math.round(f.high*8)*.125
         // Frontal parcels are classified after footprints are visible.
         // The texture atlas has four shop families, with four views each.
         if(base<2.41)f.panelData=data
         data[i+4]=data[i+8]=w
         data[i+1]=data[i+5]=base;data[i+9]=data[i+13]=top
         data[i+2]=data[i+6]=data[i+10]=data[i+14]=w
         data[i+3]=data[i+7]=data[i+11]=data[i+15]=high
         if(f.raked){
            data[i+5]=base+f.b[1]-f.a[1]
            data[i+13]=top+f.d[1]-f.c[1]
         }
      }
      const e=this.edges
      for(let j=0;j<e.length;j+=3){
        const w=e[j+1],h=e[j+2],at=e[j]*4
        for(let k=0;k<4;k++){
          const p=at+4*k
          data[p]=(k===1||k===2)?w:0;data[p+1]=k>=2?h:0
          data[p+2]=-w;data[p+3]=-h
        }
      }
      const labels=this.roofCharts
      for(let j=0;j<labels.length;j+=8){
         const first=labels[j],count=labels[j+1],cs=labels[j+6],sn=labels[j+7]
         for(let k=first;k<first+count;k++){
            const x=this.p[3*k],z=this.p[3*k+2]
            data[4*k]=x*cs-z*sn-labels[j+2];data[4*k+1]=x*sn+z*cs-labels[j+3]
            data[4*k+2]=-labels[j+4];data[4*k+3]=-labels[j+5]
         }
      }
      g.setAttribute('finish',new T.BufferAttribute(data,4))
   }
   g.setIndex(this.pool?this.i.finish(this.count):this.i);finishSurface(g)
   const o=new T.Mesh(g,material)
   o.name=g.name=title;o.castShadow=o.receiveShadow=true
   o.updateMatrix();o.matrixAutoUpdate=false
   return o
 }
}
