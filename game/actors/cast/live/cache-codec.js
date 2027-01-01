import {digest} from './storage.js'
const types=[Float32Array,Uint8Array,Uint16Array,Int8Array,Int16Array,Uint32Array]
const text=new TextEncoder(),decoder=new TextDecoder()
const aligned=n=>(n+3)&~3
// The browser database holds a lossless, portable cache, never game state.
export function pack(value){
 let end=0
 const arrays=[]
 const map=text.encode(JSON.stringify(value,(_,x)=>{
    if(!ArrayBuffer.isView(x))return x
    const type=types.indexOf(x.constructor)
    if(type<0)throw Error('Unsupported geometry column')
    arrays.push(new Uint8Array(x.buffer,x.byteOffset,x.byteLength))
    const descriptor={$stream:[type,end,x.length]}
    end+=aligned(x.byteLength)
    return descriptor
 }))
 const start=4+aligned(map.length),result=new Uint8Array(start+end)
 new DataView(result.buffer).setUint32(0,map.length,true)
 result.set(map,4)
 let at=start
 for(const a of arrays){result.set(a,at);at+=aligned(a.length)}
 return result
}
export function unpack(buffer){
 const size=new DataView(buffer).getUint32(0,true)
 const start=4+aligned(size)
 return JSON.parse(decoder.decode(new Uint8Array(buffer,4,size)),(_,x)=>{
   if(!x?.$stream)return x
   const [type,offset,count]=x.$stream
   return new types[type](buffer,start+offset,count)
 })
}
async function pipe(bytes,transform){
 const stream=new Blob([bytes]).stream().pipeThrough(transform)
 return new Response(stream).arrayBuffer()
}
export async function seal(page,revision){
 const bytes=await pipe(pack(page),new CompressionStream('gzip'))
 return {revision,bytes,check:await digest(bytes)}
}
export async function restore(record,revision,key){
 if(!record||record.revision!==revision||!record.bytes||record.check!==await digest(record.bytes))return null
 const page=unpack(await pipe(record.bytes,new DecompressionStream('gzip')))
 if(page.key!==key||!page.views||!page.samples)return null
 return page
}
