import {Matrix3,Vector3,Color} from 'three'

// Share the streamer's temporary Wasm slab. The mesh owns a single copy
// of its final attributes and never retains a view of reusable scratch.
let kernel
export function installFusion(exports){kernel=exports?.fuse?exports:null}
function plain(a,size){
 return a&&a.itemSize===size&&!a.normalized&&!a.isInterleavedBufferAttribute&&a.array instanceof Float32Array
}
function layout(batches,vertices){
 let sourceBytes=0
 for(const {geo,m} of batches){
   const a=geo.attributes
   if(!plain(a.position,3)||!plain(a.normal,3)||!plain(a.uv,2)||
       a.normal.count!==a.position.count||a.uv.count!==a.position.count)return null
   sourceBytes=Math.max(sourceBytes,32*a.position.count+256*m.length)
 }
 const base=kernel.base(),start=base+Math.ceil(vertices*44/8)*8
 const need=start+sourceBytes-kernel.memory.buffer.byteLength
 if(need>0)kernel.memory.grow(Math.ceil(need/65536))
 return {base,start,slab:kernel.memory.buffer}
}
export function fuseAttributes(batches,metre,useKernel=true){
 let vertices=0,indices=0
 for(const row of batches){
   const count=row.geo.attributes.position.count
   vertices+=row.m.length*count
   indices+=row.m.length*(row.geo.index?.count??count)
 }
 const Index=vertices>65535?Uint32Array:Uint16Array,ix=new Index(indices)
 const native=useKernel&&kernel&&vertices>768?layout(batches,vertices):null
 const data=native?new Float32Array(native.slab,native.base,11*vertices):new Float32Array(11*vertices)
 const v=new Vector3(),w=new Vector3(),normalMatrix=new Matrix3(),dim=new Vector3(),tint=new Color()
 let offset=0,write=0
 for(const item of batches){
   const g=item.geo,A=g.attributes,N=A.position.count,repeat=item.m.length
   let poses
   if(native){
     const primitive=new Float32Array(native.slab,native.start,8*N)
     primitive.set(A.position.array)
     primitive.set(A.normal.array,3*N)
     primitive.set(A.uv.array,6*N)
     poses=new Float64Array(native.slab,native.start+N*32,32*repeat)
   }
   const first=offset
   for(let q=0;q<repeat;q++){
     const M=item.m[q]
     dim.setFromMatrixScale(M);normalMatrix.getNormalMatrix(M);tint.set(item.c[q])
     if(poses){
       const at=q*32
       M.toArray(poses,at);normalMatrix.toArray(poses,at+16)
       dim.toArray(poses,at+25);tint.toArray(poses,at+28)
     }else for(let k=0;k<N;k++){
       const j=offset+k,j3=j*3
       v.fromBufferAttribute(A.position,k).applyMatrix4(M).toArray(data,j3)
       w.fromBufferAttribute(A.normal,k)
       const cross=metre&&Math.abs(w.x)>.91,top=metre&&Math.abs(w.y)>.91
       data[6*vertices+2*j]=A.uv.getX(k)*(metre?.5*(cross?dim.z:dim.x):1.)
       data[6*vertices+2*j+1]=A.uv.getY(k)*(metre?.5*(top?dim.z:dim.y):1.)
       w.applyNormalMatrix(normalMatrix).toArray(data,vertices*3+j3)
       tint.toArray(data,8*vertices+j3)
     }
     if(g.index){
       const indices=g.index.array
       for(let k=0;k<indices.length;k++)ix[write++]=offset+indices[k]
     }else for(let j=0;j<N;j++)ix[write++]=offset+j
     offset+=N
   }
   if(poses)kernel.fuse(native.base,vertices,first,N,repeat,native.start,poses.byteOffset,+metre)
 }
 const own=native?data.slice():data
 return {p:own.subarray(0,3*vertices),n:own.subarray(3*vertices,6*vertices),
   t:own.subarray(6*vertices,8*vertices),col:own.subarray(8*vertices),ix}
}
// A busy metal group can contain a whole hotel's rails and balconies.
// Never yield with a view into the shared Wasm scratch slab. Each chunk
// owns its result and indices are rebased in their original draw order.
export function* fuseSteps(rows,metres,limit=18000){
 let vertices=0,indices=0
 for(const row of rows){
    const n=row.geo.attributes.position.count
    vertices+=row.m.length*n
    indices+=row.m.length*(row.geo.index?.count??n)
 }
 if(vertices<=limit)return fuseAttributes(rows,metres)
 const out=new Float32Array(vertices*11),Index=vertices>65535?Uint32Array:Uint16Array
 const p=out.subarray(0,3*vertices),n=out.subarray(3*vertices,6*vertices)
 const t=out.subarray(6*vertices,8*vertices),col=out.subarray(8*vertices),ix=new Index(indices)
 let offset=0,write=0,part=[],used=0
 const commit=()=>{
    const piece=fuseAttributes(part,metres)
    p.set(piece.p,offset*3);n.set(piece.n,offset*3)
    t.set(piece.t,offset*2);col.set(piece.col,offset*3)
    for(let j=0;j<piece.ix.length;j++)ix[write++]=piece.ix[j]+offset
    offset+=used;used=0;part=[]
 }
 for(const row of rows){
    const width=row.geo.attributes.position.count
    if(!width)continue
    for(let j=0;j<row.m.length;){
       if(used&&used+width>limit){commit();yield}
       const cnt=Math.min(row.m.length-j,Math.max(1,Math.floor((limit-used)/width)))
       part.push(cnt===row.m.length?row:{geo:row.geo,m:row.m.slice(j,j+cnt),c:row.c.slice(j,j+cnt)})
       used+=cnt*width;j+=cnt
    }
 }
 if(part.length)commit()
 return {p,n,t,col,ix}
}
