import {BufferAttribute,Box3,Sphere,Vector3} from 'three'

// Immutable world-space surfaces. Reorder only the draw indices, after the
// soil sampler has captured the survey topology. A triangle crossing a cut
// belongs to exactly one range. Its full extent is included in the bounds.
// The original attributes (including the normals across each cut) stay shared.
export function indexRegions(g,cell=670,coarseAfter=4700){
 if(g.afSlices)return g.afSlices
 if(!g.index||g.index.count%3||g.groups.length||g.drawRange.start||g.drawRange.count!==Infinity||cell<=0)
    throw Error('Only complete, indexed, single-material surfaces can be paged')
 const xyz=g.attributes.position.array,src=g.index.array
 const dest=new src.constructor(src.length)
 const slots=new Uint32Array(src.length/3),ranks=new Map()
 const sections=[]
 for(let k=0,i=0;k<src.length;k+=3,i++){
    const a=src[k]*3,b=src[k+1]*3,c=src[k+2]*3
    const x=(xyz[a]+xyz[b]+xyz[c])/3,z=(xyz[a+2]+xyz[b+2]+xyz[c+2])/3
    const distant=Math.max(Math.abs(x),Math.abs(z))>coarseAfter
    const span=distant?cell*3:cell
    const key=Math.floor(x/span)+65536*Math.floor(z/span)+(distant?2147483648:0)
    let id=ranks.get(key)
    if(id===undefined){
       id=sections.length
       ranks.set(key,id)
       sections.push({start:0,count:0,bounds:new Box3(),sphere:new Sphere()})
    }
    slots[i]=id;sections[id].count+=3
 }
 let offset=0
 for(const q of sections){q.start=offset;offset+=q.count;q.count=0}
 const p=new Vector3()
 for(let k=0,i=0;k<src.length;k+=3,i++){
   const q=sections[slots[i]]
   for(let j=0;j<3;j++){
     const v=src[k+j]
     dest[q.start+q.count++]=v
     q.bounds.expandByPoint(p.fromArray(xyz,3*v))
   }
 }
 for(const q of sections){
    q.bounds.getBoundingSphere(q.sphere)
    q.sphere.radius+=.065
 }
 g.setIndex(new BufferAttribute(dest,1))
 g.afSlices=sections
 return sections
}

// Intersect a conservative bounding sphere with the exact snapped sun
// coordinates used by blockSun(). Include a floating-point margin at the rim.
export function sunBounds(sun,cx,cz,width){
 const scale=Math.hypot(sun.x,sun.z)
 if(!(scale>.0001&&width>0))return null
 const ax=-sun.z/scale,az=sun.x/scale
 const bx=-az*sun.y,by=az*sun.x-ax*sun.z,bz=ax*sun.y
 const half=width*.5+1.25,pad=Math.max(1,Math.hypot(sun.x,sun.y,sun.z))
 return s=>{
   if(!s||s.radius<0)return true
   const p=s.center,x=p.x-cx,y=p.y-93,z=p.z-cz,r=s.radius*pad
   return Math.abs(ax*x+az*z)<=half+r&&Math.abs(bx*x+by*y+bz*z)<=half+r&&
      Math.abs(sun.x*x+sun.y*y+sun.z*z)<=3585.25+r
 }
}

// Coalesce neighbouring visible sections without constructing a new index
// buffer, both for indexed land and for the per-species tree instance list.
export function eachRun(sections,see,emit){
 let first=-1,last=0
 for(let i=0;i<sections.length;i++){
   const q=sections[i]
   if(see(q.sphere)){
     if(first<0)first=q.start
     last=q.start+q.count
   }else if(first>=0){emit(first,last-first);first=-1}
 }
 if(first>=0)emit(first,last-first)
}

// Finalize an immutable, indexed XYZ mesh. Accumulate each triangle back
// into f32 in index order, even across duplicated positions at hard edges.
// No welding, normal smoothing across seams, or index reordering here.
export function finishSurface(g){
 const pos=g.attributes.position,idx=g.index
 if(!idx||!pos||pos.itemSize!==3||pos.normalized||pos.isInterleavedBufferAttribute||
    idx.normalized||idx.itemSize!==1||idx.isInterleavedBufferAttribute||idx.count%3||
    g.attributes.normal||g.morphAttributes.position){
    g.computeVertexNormals();g.computeBoundingSphere()
    return
 }
 const p=pos.array,t=idx.array,n=new Float32Array(p.length)
 for(let j=0;j<t.length;j+=3){
   const a=3*t[j],b=3*t[j+1],c=3*t[j+2]
   const x=p[c]-p[b],y=p[c+1]-p[b+1],z=p[c+2]-p[b+2]
   const u=p[a]-p[b],v=p[a+1]-p[b+1],w=p[a+2]-p[b+2]
   const nx=y*w-z*v,ny=z*u-x*w,nz=x*v-y*u
   n[a]+=nx;n[a+1]+=ny;n[a+2]+=nz
   n[b]+=nx;n[b+1]+=ny;n[b+2]+=nz
   n[c]+=nx;n[c+1]+=ny;n[c+2]+=nz
 }
 let ax=Infinity,ay=Infinity,az=Infinity,bx=-Infinity,by=-Infinity,bz=-Infinity
 for(let j=0;j<n.length;j+=3){
   const x=n[j],y=n[j+1],z=n[j+2],k=1/(Math.sqrt(x*x+y*y+z*z)||1)
   n[j]=x*k;n[j+1]=y*k;n[j+2]=z*k
   ax=Math.min(ax,p[j]);ay=Math.min(ay,p[j+1]);az=Math.min(az,p[j+2])
   bx=Math.max(bx,p[j]);by=Math.max(by,p[j+1]);bz=Math.max(bz,p[j+2])
 }
 const normal=new BufferAttribute(n,3)
 g.setAttribute('normal',normal);normal.needsUpdate=true
 const s=g.boundingSphere??=new Sphere()
 const o=s.center.set(0,0,0)
 if(n.length)o.set(.5*(ax+bx),.5*(ay+by),.5*(az+bz))
 let far=0
 for(let j=0;j<p.length;j+=3){
   const x=o.x-p[j],y=o.y-p[j+1],z=o.z-p[j+2]
   far=Math.max(far,x*x+y*y+z*z)
 }
 s.radius=Math.sqrt(far)
}
