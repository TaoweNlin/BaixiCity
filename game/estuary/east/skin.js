// Survey geometry for the eastern quays. Metres, +Y up, +Z seaward.
// Continuous bends carry a common UV chart across all bays. Styled surfaces
// with the same paint and shader are put into a single indexed geometry.
import {BufferAttribute,BufferGeometry,ShapeUtils,Vector2} from 'three'
import {normalize} from '../shell.js'
import {NativeSurface} from '../../library/native-surface.js'
let curtain
export function windowGlass(){return curtain??=new NativeSurface({name:'glass.curtain'})}
export const PI=Math.PI,turn=2*PI
export const frost=0xeaf6fe, mist=0xb5cada, steel=0x617a92, blue=0x10335d, ink=0x14263e
export const azure=0x0677dd, sea=0x09bfcb, light=0x53e6eb, sun=0xffb123, coral=0xff5d4f, rose=0xfc437d
export const shell=0xfff8e8, pane=0x1c6994, spruce=0x116a83
export const mix=(a,b,t)=>a+(b-a)*t
export const lerp=(a,b,t)=>a.map((v,i)=>mix(v,b[i],t))
export const blend=(a,b,c,t)=>lerp(lerp(a,b,t),lerp(b,c,t),t)
export const seq=(n,fn)=>Array.from({length:n+1},(_,i)=>fn(i/n,i))
export const distance=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1],(a[2]||0)-(b[2]||0))
export function outline(h){return normalize(h.outline.map(([x,z])=>[x-h.x,z-h.z]))}
export const step=(a,b,x)=>Math.max(0,Math.min(1,(x-a)/(b-a)))
export const norm=v=>{const L=Math.hypot(...v)||1;return v.map(x=>x/L)}
export const cross=([x,y,z],[X,Y,Z])=>[y*Z-z*Y,z*X-x*Z,x*Y-y*X]
export const add=(a,b,r=1)=>a.map((x,i)=>x+r*b[i])
export function perimeter(path,close=true){
 let lengths=[0],n=path.length
 for(let j=0;j<n-1+Number(close);j++)lengths.push(lengths[j]+distance(path[j],path[(j+1)%n]))
 return lengths
}
export function unitPath(path,closed=true){
 const d=perimeter(path,closed),length=d.at(-1)
 return [t=>{
   let s=t*length
   if(closed)s=((s%length)+length)%length
   else s=Math.max(0,Math.min(s,length))
   let j=1;while(j<d.length-1&&s>d[j])j++
   return lerp(path[j-1],path[j%path.length],(s-d[j-1])/Math.max(1e-6,d[j]-d[j-1]))
 },length,d]
}
export function edge(a,c){
 const l=distance(a,c),u=(c[0]-a[0])/l,v=(c[1]-a[1])/l
 return {a,c,l,u,v,off:[-v,u],yaw:Math.atan2(-v,u)}
}
export function boundary(loop){
 return loop.map((a,i)=>edge(a,loop[(i+1)%loop.length]))
}
export function offset(loop,k){
 if(k===0)return loop
 const runs=boundary(loop)
 return runs.map(({a,off},j)=>{
  const prev=runs[(j+runs.length-1)%runs.length].off
  const amount=k/Math.max(.32,1+prev[0]*off[0]+prev[1]*off[1])
  return add(a,add(prev,off),amount)
 })
}
export function streetEdge(b,a,c){
 const {l,u,v,yaw}=edge(a,c)
 return [b.at(a[0]+u*l*.5,0,a[1]+v*l*.5,yaw),l]
}
export function entryEdge(h,loop){
 const p=[h.entry[0]-h.x,h.entry[1]-h.z]
 let at=null
 for(const run of boundary(loop)){
   const {a,u,v,l}=run
   const t=Math.min(l,Math.max(0,(p[0]-a[0])*u+(p[1]-a[1])*v))
   const q=[a[0]+u*t,a[1]+v*t]
   const dist=distance(p,q)
   if(!at||dist<at.dist)at={...run,t,q,dist}
 }
 return at
}
export function arc(cx,cz,r,a0,a1,n,depth=r){
 return seq(n,t=>[cx+r*Math.cos(mix(a0,a1,t)),cz+depth*Math.sin(mix(a0,a1,t))])
}
export function rounded(cx,cz,w,d,r,n=4){
 const corners=[[1,1,0],[1,-1,-.5],[-1,-1,-1],[-1,1,-1.5]]
 r=Math.min(r,w*.499,d*.499)
 return corners.flatMap(([sx,sz,base])=>arc(cx+sx*(w*.5-r),cz+sz*(d*.5-r),r,(base+.5)*PI,base*PI,n))
}
export function reduceLoop(loop,tolerance){
 if(!tolerance||loop.length<5)return loop
 let pts=Array.from(loop)
 for(let n=pts.length;n>4;n--){
   let best=Infinity,k=0
   for(let i=0;i<n;i++){
     const prev=pts[(i+n-1)%n],next=pts[(i+1)%n],q=pts[i]
     const {v,u}=edge(prev,next),s=Math.abs((q[0]-prev[0])*v-(q[1]-prev[1])*u)
     if(s<best){k=i;best=s}
   }
   if(best>tolerance)break
   pts.splice(k,1)
 }
 return pts
}
export function lid(b,loop,y,h,color,mat='paint'){
 const pad=new Pad()
 pad.slab(loop,y,h,color,mat)
 pad.commit(b)
}
// In strip(), columns are the running direction, rows climb from the
// first rail to the last. A positive run crossed with a rise faces out.
export class Pad{
 constructor(){
  this.bank=new Map()
 }
 bucket(tint,mat){
  const key=tint+':'+(typeof mat==='string'?mat:mat.id)
  if(!this.bank.has(key))this.bank.set(key,{tint,mat,p:[],uv:[],ix:[],weld:[]})
  return this.bank.get(key)
 }
 grid(rows,tint,mat='paint',{flip=false,uv=null,wrap=false,flow=null}={}){
   const m=rows.length,n=rows[0].length
   const bucket=this.bucket(tint,mat)
   const{p,uv:dest,ix,weld}=bucket
   const base=p.length/3
   for(let j=0;j<m;j++){
    for(let i=0;i<n;i++){
     const a=rows[j][i]
     p.push(a[0],a[1],a[2])
     if(flow)(bucket.color??=[]).push(...flow)
     if(uv){const q=uv(i,j,a);dest.push(q[0],q[1])}
     else dest.push(i/(n-1),j/(m-1))
     if(i&&j){
       const d=base+j*n+i,c=d-1,r=d-n,l=r-1
       if(flip)ix.push(l,d,r,l,c,d)
       else ix.push(l,r,d,l,d,c)
     }
    }
    if(wrap)weld.push([base+j*n,base+j*n+n-1])
   }
 }
 strip(a,b,tint,mat='paint',flip=false){
   this.grid([a,b],tint,mat,{flip})
 }
 face(a,b,c,d,tint,mat='paint'){
   this.grid([[a,b],[d,c]],tint,mat)
 }
 cap(loop,y,tint,mat='paint',down=false){
   // Remove collinear samples only from the lid; the elevations keep all
   // their measured stations. Earcut would otherwise leave orphan normals.
   if(typeof y==='number')loop=reduceLoop(loop,.00012)
   const {p,uv,ix}=this.bucket(tint,mat)
   const base=p.length/3
   const coords=loop.map(([x,z])=>new Vector2(x,z))
   const triangles=ShapeUtils.triangulateShape(coords,[])
   for(const [x,z]of loop){
     p.push(x,typeof y==='function'?y(x,z):y,z)
     uv.push(x,-z)
   }
   for(const [i,j,k] of triangles){
     const a=loop[i],b=loop[j],c=loop[k]
     const normal=(b[1]-a[1])*(c[0]-a[0])-(b[0]-a[0])*(c[1]-a[1])
     if(Math.abs(normal)<1e-9)continue
     if(down?normal<0:normal>0)ix.push(base+i,base+j,base+k)
     else ix.push(base+i,base+k,base+j)
   }
 }
 wall(loop,y,height,tint,mat='paint',bay=0,smooth=false){
   const lengths=perimeter(loop)
   const n=loop.length,w=lengths[n],u=bay?Math.max(1,Math.round(w/bay))/w:1,v=bay?Math.max(1,Math.round(height/4)):height
   const low=loop.map(([x,z])=>[x,y,z]),high=loop.map(([x,z])=>[x,y+height,z])
   if(smooth){
     this.grid([[...low,low[0]],[...high,high[0]]],tint,mat,{wrap:true,uv:(i,j)=>[lengths[i]*u,j*v]})
   }else for(let i=0;i<n;i++){
     const k=(i+1)%n
     this.grid([[low[i],low[k]],[high[i],high[k]]],tint,mat,
        {uv:(a,b)=>[bay?a*Math.max(1,Math.round((lengths[i+1]-lengths[i])/bay)):lengths[i+a],b*v]})
   }
 }
 glazed(loop,y,height,tint,bay=2.65,smooth=false){
   this.wall(loop,y,height,tint,windowGlass(),bay,smooth)
 }
 slab(loop,y,height,tint,mat='paint',base=true,cover=true){
   const a=normalize(loop)
   this.wall(a,y,height,tint,mat)
   if(base)this.cap(a,y,tint,mat,true)
   if(cover)this.cap(a,y+height,tint,mat)
 }
 // Thin blade on an irregular polygon; both faces return to the glazing.
 ledge(loop,y,h,depth,tint,mat='paint'){
   const inn=loop,out=offset(loop,depth)
   this.wall(out,y,h,tint,mat)
   for(let i=0;i<out.length;i++){
     const j=(i+1)%out.length
     const [a,b,c,d]=[out[i],out[j],inn[j],inn[i]].map(([x,z])=>[x,y+h,z])
     this.face(a,b,c,d,tint,mat)
     if(y>0)this.face([d[0],y,d[2]],[c[0],y,c[2]],[b[0],y,b[2]],[a[0],y,a[2]],tint,mat)
   }
 }
 commit(b){
   for(const {p,uv,ix,weld,tint,mat,color} of this.bank.values()){
    if(!ix.length)continue
    const g=new BufferGeometry()
    g.setAttribute('position',new BufferAttribute(new Float32Array(p),3))
    g.setAttribute('uv',new BufferAttribute(new Float32Array(uv),2))
    if(color)g.setAttribute('color',new BufferAttribute(new Float32Array(color),3))
    g.setIndex(ix);g.computeVertexNormals()
    if(weld.length){
      const attr=g.attributes.normal,na=attr.array
      for(const [a,c]of weld){
         const vec=norm([na[a*3]+na[c*3],na[a*3+1]+na[c*3+1],na[a*3+2]+na[c*3+2]])
         attr.setXYZ(a,...vec);attr.setXYZ(c,...vec)
      }
    }
    b.put(g,0,0,0,1,1,1,tint,mat)
   }
   this.bank.clear()
 }
}
export function lattice(b,a,c,d,e,n,r,col,mat='paint'){
 let f=a
 for(let i=1;i<=n;i++){
   const p=lerp(...(i%2?[d,e]:[a,c]),i/n)
   b.line(f,p,r,col,mat,true);f=p
 }
}
export function pipe(b,points,r,col,mat='metal',sq=false){
 for(let i=1;i<points.length;i++)b.line(points[i-1],points[i],r,col,mat,sq)
}
export function measure(item){
 const xs=item.outline.map(([x])=>x),zs=item.outline.map(([x,z])=>z)
 return [Math.max(...xs)-Math.min(...xs),Math.max(...zs)-Math.min(...zs)]
}
export function align(b,item){
 const [w,d]=measure(item)
 return b.at(item.x,0,item.z,w<d?PI*.5:0)
}
