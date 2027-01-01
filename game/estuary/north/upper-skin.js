// Top faces are recorded in world space from the actual roof builder.
// Store plane coefficients instead of testing render triangles with a ray.
// The coarsest building is always created. Once a better section is seen,
// keep it independent of the mesh residency and camera.
const roofs=new Map(),cells=new Map()
const tile=v=>Math.floor(v/32),index=(i,j)=>i+j*2048
const noop=()=>{}
// The headless compiler captures every roof recipe, including landmarks.
// Publish the original double-precision corners on activation, not a sampled
// heightfield. The renderer and the character controller then share one shell.
let capture
export function recordRoofFaces(emit,build){
 const old=capture
 capture=emit
 try{return build()}finally{capture=old}
}
export function roofFace(id,lod){
 if(capture)return capture(id,lod)
 const previous=roofs.get(id)
 if(previous&&previous.lod<=lod)return noop
 if(previous)for(const k of previous.keys)cells.get(k)?.delete(previous)
 const q={lod,keys:new Set(),l:Infinity,r:-Infinity,n:Infinity,s:-Infinity,b:Infinity,triangles:[]}
 roofs.set(id,q)
 const add=(a,b,c)=>{
    const ax=a[0],az=a[2],dx=b[0]-ax,dz=b[2]-az,ex=c[0]-ax,ez=c[2]-az
    const det=dx*ez-dz*ex
    if(Math.abs(det)<1e-7)return
    const l=Math.min(ax,b[0],c[0])-.001,r=Math.max(ax,b[0],c[0])+.001
    const n=Math.min(az,b[2],c[2])-.001,s=Math.max(az,b[2],c[2])+.001
    q.l=Math.min(l,q.l);q.r=Math.max(r,q.r);q.n=Math.min(n,q.n);q.s=Math.max(s,q.s)
    q.b=Math.min(q.b,a[1],b[1],c[1])
    for(let i=tile(l);i<=tile(r);i++)for(let j=tile(n);j<=tile(s);j++){
       const k=index(i,j)
       if(q.keys.has(k))continue
       if(!cells.has(k))cells.set(k,new Set())
       cells.get(k).add(q);q.keys.add(k)
    }
    q.triangles.push({l,r,n,s,x:ax,z:az,y:a[1],u:ez/det,v:-ex/det,p:-dz/det,t:dx/det,dy:b[1]-a[1],ey:c[1]-a[1]})
 }
 return (a,b,c,d)=>{add(a,b,c);if(d)add(a,c,d)}
}
export function upperSkin(x,z,from){
 let y=0
 const area=cells.get(index(tile(x),tile(z)))
 if(!area)return 0
 for(const q of area){
    if(from<q.b-.414||x<q.l||x>q.r||z<q.n||z>q.s)continue
    for(const f of q.triangles){
       if(x<f.l||x>f.r||z<f.n||z>f.s)continue
       const dx=x-f.x,dz=z-f.z
       const u=dx*f.u+dz*f.v,v=dx*f.p+dz*f.t
       if(u<-.00001||v<-.00001||u+v>1.00001)continue
       const h=f.y+u*f.dy+v*f.ey
       if(h<=from+.409)y=Math.max(y,h)
    }
 }
 return y
}
