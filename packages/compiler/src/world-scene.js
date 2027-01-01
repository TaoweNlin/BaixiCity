import {WorldWriter,openWorld} from './world-format.js'
import {compileInstances,openInstances} from './world-instances.js'

// The compiler has no scene-graph or renderer dependency. Material tokens
// identify live factories. Geometry can be a shared procedural primitive,
// a deferred asset (e.g. glyphs), or an exact vertex/index payload.
const fail=msg=>{throw new Error('Static world: '+msg)}
function checkGeometry(attributes,index){
 let count=-1
 for(const {array,itemSize} of Object.values(attributes)){
   if(!Number.isInteger(itemSize)||itemSize<1||!array?.length||array.length%itemSize)fail('invalid vertex attribute')
   if(count<0)count=array.length/itemSize
   if(count!==array.length/itemSize)fail('inconsistent vertex attribute lengths')
 }
 if(count<1)fail('empty geometry')
 if(index!=null){
   if(!(index instanceof Uint16Array||index instanceof Uint32Array||index instanceof Uint8Array))fail('unsupported index type')
   for(let i=0;i<index.length;i++)if(index[i]>=count)fail('invalid vertex index')
 }
}
function validBounds(v){
 return v.length===10&&v.every(Number.isFinite)&&v[3]>=0&&v[4]<=v[7]&&v[5]<=v[8]&&v[6]<=v[9]
}
export class StaticWorldCompiler {
 #writer
 #refs=new WeakMap()
 #cells=0
 #batches=0
 #instances=0
 constructor(identity){this.#writer=new WorldWriter(identity)}
 get counts(){return {cells:this.#cells,geometries:this.#writer.size-this.#cells,batches:this.#batches,instances:this.#instances}}
 #geometry(source){
   if(typeof source==='string'&&source.startsWith('@'))fail('reserved geometry prefix')
   if(typeof source==='string'||Array.isArray(source))return source
   const previous=this.#refs.get(source)
   if(previous)return previous
   const {attributes,index,meta=null}=source
   checkGeometry(attributes,index)
   const streams=[],channels=[]
   for(const [name,attr] of Object.entries(attributes)){
     streams.push(attr.array)
     channels.push(name,attr.itemSize,!!attr.normalized)
   }
   if(index)streams.push(index)
   const key=this.#writer.intern([channels,meta],streams)
   this.#refs.set(source,key)
   return key
 }
 addCell(key,batches,meta=null,extras=[]){
   if(typeof key!=='string'||!key||!batches.length)fail('missing cell key or batches')
   let count=0
   for(const {matrices,colors} of batches){
      if(!(matrices instanceof Float32Array)||matrices.length%16||!matrices.length||
         !(colors instanceof Float32Array)||colors.length!==matrices.length/16*3)fail('inconsistent instance data')
      count+=matrices.length/16
   }
   const matrices=new Float32Array(count*16),colors=new Float32Array(count*3)
   const bounds=new Float64Array(batches.length*10),refs=[]
   let offset=0,box=0
   for(const batch of batches){
      const n=batch.matrices.length/16
      refs.push(this.#geometry(batch.geometry),batch.material,n)
      if(batch.bounds){
         if(!validBounds(batch.bounds))fail('invalid world bounds')
         bounds.set(batch.bounds,box)
      }else bounds[box+3]=-1
      matrices.set(batch.matrices,offset*16)
      colors.set(batch.colors,offset*3)
      offset+=n;box+=10
   }
   const size=this.#writer.add('c/'+key,[refs,meta],[...compileInstances(matrices,colors),bounds,...extras])
   this.#cells++
   this.#batches+=batches.length
   this.#instances+=count
   return size
 }
 finish(info=null){return this.#writer.finish({counts:this.counts,info})}
}
export function openStaticWorld(data,identity){
 const reader=openWorld(data,identity)
 const {counts,info}=reader.info??{}
 if(!counts||counts.cells+counts.geometries!==reader.size)fail('unexpected scene format')
 function geometry(key){
   const page=reader.read(key)
   if(!page)fail('missing geometry '+key)
   const [list,meta]=page.meta,streams=page.streams
   if(!Array.isArray(list)||list.length%3||streams.length<list.length/3||streams.length>list.length/3+1)fail('invalid vertex streams')
   const attributes=Object.create(null)
   for(let i=0;i<list.length;i+=3){
     attributes[list[i]]={array:streams[i/3],itemSize:list[i+1],normalized:list[i+2]}
   }
   const index=streams[list.length/3]??null
   checkGeometry(attributes,index)
   return {attributes,index,meta}
 }
 function readCell(key){
   const page=reader.read('c/'+key)
   if(!page)return null
   const [refs,meta]=page.meta,streams=page.streams
   const instances=openInstances(streams),bounds=streams[5]
   if(!Array.isArray(refs)||refs.length%3||!(bounds instanceof Float64Array)||bounds.length!==refs.length/3*10)fail('invalid batches')
   const batches=[]
   let start=0
   for(let i=0,j=0;i<refs.length;i+=3,j+=10){
     const count=refs[i+2]
     if(!Number.isSafeInteger(count)||count<1)fail('invalid instance count')
     const box=bounds[j+3]===-1?null:bounds.subarray(j,j+10)
     if(box&&!validBounds(box))fail('invalid bounds')
     batches.push({geometry:refs[i],material:refs[i+1],count,start,bounds:box})
     start+=count
   }
   if(start!==instances.count)fail('invalid batch sum')
   return {meta,instances,batches,extras:streams.slice(6)}
 }
 return {
   counts,info,source:reader.source,schema:reader.schema,has:key=>reader.has('c/'+key),
   geometry,readCell,validate:()=>reader.validate(),
   *keys(){for(const key of reader.keys())if(key.startsWith('c/'))yield key.slice(2)}
 }
}
