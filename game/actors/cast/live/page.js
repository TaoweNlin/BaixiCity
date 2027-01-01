import {BufferAttribute,BufferGeometry,Matrix4,Sphere,Vector3} from 'three'
import {attribute,compact} from '../attributes.js'

// A tier has its own exact index stream and bind matrix. The two silhouettes
// must never be substituted for each other. Instead share source vertices
// between them, with a remap for each independent order after simplification.
const common=['position','color','skinIndex','skinWeight','normal']
export function captureOrigins(target){
 return (batch,lookup,count)=>{
   const origins=new Uint32Array(count)
   for(const r of batch.ranges){
     if(!Number.isInteger(r.origin))throw Error('Missing vertex range')
     for(let i=0;i<r.count;i++){
       const to=lookup[r.start+i]
       if(to!==0xffffffff)origins[to]=r.origin+i
     }
   }
   target.push(origins)
 }
}
function piece({type,bind,g}){
 const cols=Object.entries(g.attributes).map(([name,col])=>compact(col,name))
 return {type,bind:bind.toArray().map(v=>v||0),name:g.name,cols,ix:compact(g.index,'index'),
   morph:(g.morphAttributes.position||[]).map(m=>compact(m,m.name))}
}
function coalesce(views,origins,size){
 const rows=Object.values(views).flat(),total=rows.reduce((n,p)=>n+p.cols[0].layout[2],0)
 const byId=new Uint32Array(size)
 const shared=Object.create(null)
 let written=0
 for(const [j,row] of rows.entries()){
    const ids=origins[j]
    const fields=common.map(k=>row.cols.find(c=>c.layout[0]===k))
    if(!ids||fields.some(o=>!o||o.layout[2]!==ids.length))throw Error('Malformed wardrobe view')
    const pairs=fields.map(col=>{
       const {raw,layout:[name,width]}=col
       const target=shared[name]??=new raw.constructor(total*width)
       // Check bit equality (even signed zero) before using the other
       // simplification's vertex. Normal splits may need a unique slot.
       const words=a=>a instanceof Float32Array?new Uint32Array(a.buffer,a.byteOffset,a.length):a
       return [width,words(raw),words(target)]
    })
    const ref=new (total<65536?Uint16Array:Uint32Array)(ids.length)
    for(let k=0;k<ids.length;k++){
       const id=ids[k]
       let slot=byId[id]-1
       if(slot>=0){
         verify:for(let p=0;p<pairs.length;p++){
           const [w,a,b]=pairs[p]
           for(let t=0;t<w;t++)if(a[k*w+t]!==b[slot*w+t]){slot=-1;break verify}
         }
       }
       if(slot<0){
          slot=written++
          byId[id]=slot+1
          for(let p=0;p<pairs.length;p++){
             const [w,a,b]=pairs[p]
             for(let t=0;t<w;t++)b[slot*w+t]=a[k*w+t]
          }
       }
       ref[k]=slot
    }
    row.ref=ref
    for(const f of fields)f.raw=null
 }
 for(const key of common)shared[key]=shared[key].slice(0,written*(shared[key].length/total))
 return {shared,saved:total-written,vertices:written}
}
export function pageOf(key,batches,samples,origins=null,count=0){
 const views={}
 for(const [name,batch] of Object.entries(batches)){
   views[name]=batch.map(piece)
   for(const p of batch)p.g.dispose()
 }
 return {key,views,samples,...(origins?coalesce(views,origins,count):{})}
}
function gather(column,view,shared){
 const {layout,raw}=column
 if(raw)return attribute(raw,layout)
 const [name,w,n]=layout,pool=shared[name],ref=view.ref
 const dst=new pool.constructor(n*w)
 if(w===3){
   for(let i=0,j=0;i<n;i++,j+=3){
     const f=3*ref[i];dst[j]=pool[f];dst[j+1]=pool[f+1];dst[j+2]=pool[f+2]
   }
 }else if(w===4){
   for(let i=0,j=0;i<n;i++,j+=4){
     const f=4*ref[i];dst[j]=pool[f];dst[j+1]=pool[f+1];dst[j+2]=pool[f+2];dst[j+3]=pool[f+3]
   }
 }else throw Error('Unknown pool '+name)
 return attribute(dst,layout)
}
export function materialize(page,slot){
 return page.views[slot].map(row=>{
   const g=new BufferGeometry()
   g.name=row.name
   for(const col of row.cols)g.setAttribute(col.layout[0],gather(col,row,page.shared))
   g.setIndex(attribute(row.ix.raw,row.ix.layout))
   if(row.morph.length){
     g.morphTargetsRelative=true
     g.morphAttributes.position=row.morph.map(m=>attribute(m.raw,m.layout))
   }
   g.computeBoundingSphere()
   return {g,type:row.type,bind:new Matrix4().fromArray(row.bind)}
 })
}
// A decoded cold template crosses the worker boundary once. Only transfer
// copies. The worker still owns the shared originals used by future outfits.
export function packTemplate(batch){
 return batch.map(({g,type})=>{
    const ball=g.boundingSphere
    return {name:g.name,type,cols:Object.values(g.attributes).map(col=>col.array.slice()),
      ix:g.index.array.slice(),morph:(g.morphAttributes.position??[]).map(m=>m.array.slice()),
      sphere:[ball.center.x,ball.center.y,ball.center.z,ball.radius]}
 })
}
function restored(data,col){
 const [name,size,count,code,normalized,max]=col.layout
 const ctor=!normalized&&max?Float32Array:col.raw?.constructor
 if(!ArrayBuffer.isView(data)||data.length!==size*count||ctor&&!(data instanceof ctor))throw Error('Invalid prepared attribute '+name)
 const result=new BufferAttribute(data,size,!!normalized)
 result.name=name
 return result
}
export function restoreTemplate(page,slot,parts){
 const rows=page.views[slot]
 if(!parts||parts.length!==rows.length)return null
 const batch=[]
 try{
   for(let i=0;i<rows.length;i++){
     const row=rows[i],p=parts[i]
     if(row.type!==p.type||row.name!==p.name||p.cols.length!==row.cols.length||p.morph.length!==row.morph.length||
       p.sphere.length!==4||!p.sphere.every(Number.isFinite)||p.sphere[3]<0)throw Error('Stale prepared template')
     const g=new BufferGeometry()
     batch.push({g,type:row.type,bind:new Matrix4().fromArray(row.bind)})
     g.name=row.name
     for(let k=0;k<row.cols.length;k++){
        const attr=restored(p.cols[k],row.cols[k])
        g.setAttribute(attr.name,attr)
     }
     g.setIndex(restored(p.ix,row.ix))
     if(row.morph.length){
       g.morphTargetsRelative=true
       g.morphAttributes.position=row.morph.map((m,j)=>restored(p.morph[j],m))
     }
     g.boundingSphere=new Sphere(new Vector3().fromArray(p.sphere),p.sphere[3])
   }
   return batch
 }catch{
   for(const part of batch)part.g.dispose()
   return null
 }
}
export function buffers(x,bag=new Set()){
 if(ArrayBuffer.isView(x)){bag.add(x.buffer);return bag}
 if(x&&typeof x==='object')for(const v of Object.values(x))buffers(v,bag)
 return bag
}
