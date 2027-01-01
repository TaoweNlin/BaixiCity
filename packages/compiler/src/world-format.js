// AFW2. A small directory and independent pages. JSON is only for descriptors;
// all numerical streams stay in their original typed representation. Pages
// can be read directly from an embedded byte range, without FS or IndexedDB.
const MAGIC=0x32574641, VERSION=1, HEADER=24
const types=[Uint8Array,Uint8ClampedArray,Int8Array,Uint16Array,Int16Array,Uint32Array,Int32Array,Float32Array,Float64Array]
const utf8=new TextEncoder(), decoder=new TextDecoder('utf-8',{fatal:true})
const align=n=>Math.ceil(n/8)*8
const table=new Uint32Array(8*256)
for(let i=0;i<256;i++){
 let n=i
 for(let bit=0;bit<8;bit++)n=(n>>>1)^((n&1)?0xedb88320:0)
 table[i]=n
}
for(let i=256;i<table.length;i++){
 const v=table[i-256]
 table[i]=(v>>>8)^table[v&255]
}
function crc(bytes){
 let h=-1,i=0
 // Slicing by eight keeps a single large façade from stalling a turn for
 // a serial byte-at-a-time checksum. Unaligned embedded pages work too.
 if(bytes.length>=64){
    const view=new DataView(bytes.buffer,bytes.byteOffset,bytes.length)
    for(;i+7<bytes.length;i+=8){
       const a=view.getUint32(i,true)^h,b=view.getUint32(i+4,true)
       h=table[1792+(a&255)]^table[1536+((a>>>8)&255)]^table[1280+((a>>>16)&255)]^table[1024+(a>>>24)]^
         table[768+(b&255)]^table[512+((b>>>8)&255)]^table[256+((b>>>16)&255)]^table[b>>>24]
    }
 }
 for(;i<bytes.length;i++)h=(h>>>8)^table[(h^bytes[i])&255]
 return (~h)>>>0
}
function check(ok,context){
 if(!ok)throw new Error('World archive: '+context)
}
function environment(){
 check(new Uint8Array(new Uint16Array([1]).buffer)[0]===1,'unsupported byte order')
}
function encode(value){
 return utf8.encode(JSON.stringify(value,(_,v)=>{
   if(v===null||typeof v==='string'||typeof v==='boolean'||Number.isFinite(v)||
       Array.isArray(v)||typeof v==='object'&&[Object.prototype,null].includes(Object.getPrototypeOf(v)))return v
   throw new TypeError('World archive metadata must contain plain JSON values. Use separate typed arrays for numerical data.')
 }))
}
function text(bytes,begin,length){
 check(Number.isSafeInteger(length)&&length>0&&begin+length<=bytes.byteLength,'invalid descriptor length')
 return JSON.parse(decoder.decode(bytes.subarray(begin,begin+length)))
}
const validKey=k=>typeof k==='string'&&k.length>0
const u32=(v,n,x)=>v.setUint32(n,x,true)
function bytesOf(view){return new Uint8Array(view.buffer,view.byteOffset,view.byteLength)}
function encodePage(meta,streams){
 let total=0
 const list=[]
 for(const stream of streams){
   const type=types.indexOf(stream?.constructor)
   check(type>=0&&ArrayBuffer.isView(stream),'unsupported stream type')
   total+=align(stream.byteLength)
   list.push(type,stream.length)
 }
 const desc=encode([meta,list])
 let offset=align(desc.length+4)
 check(total+offset<=0xffffffff,'page exceeds 4 GiB')
 const out=new Uint8Array(total+offset)
 u32(new DataView(out.buffer),0,desc.length)
 out.set(desc,4)
 for(const stream of streams){
    out.set(bytesOf(stream),offset)
    offset+=align(stream.byteLength)
 }
 return out
}
function decodePage(page){
 const n=new DataView(page.buffer,page.byteOffset,4).getUint32(0,true)
 const [meta,list]=text(page,4,n)
 check(Array.isArray(list)&&list.length%2===0,'invalid stream table')
 const streams=[]
 let cursor=align(4+n)
 for(let i=0;i<list.length;i+=2){
   const type=list[i],count=list[i+1],ctor=types[type]
   check(Number.isInteger(type)&&ctor&&Number.isSafeInteger(count)&&count>=0,'invalid stream entry')
   const bytes=count*ctor.BYTES_PER_ELEMENT
   check(cursor+bytes<=page.byteLength,'truncated stream')
   streams.push(new ctor(page.buffer,page.byteOffset+cursor,count))
   cursor+=align(bytes)
 }
 check(cursor===page.byteLength,'inconsistent page length')
 return {meta,streams}
}

// Source identifies the complete procedural recipe, including its data and
// renderer contract. Schema identifies the consumer's stream layout.
export class WorldWriter {
 #pages=new Map()
 #unique=new Map()
 constructor({source,schema}){
   environment()
   check(validKey(source)&&validKey(schema),'missing schema or source revision')
   this.source=source
   this.schema=schema
 }
 get size(){return this.#pages.size}
 add(key,meta,streams=[]){
   check(validKey(key)&&!this.#pages.has(key),'invalid or duplicate key '+key)
   const page=encodePage(meta,streams)
   this.#pages.set(key,page)
   return page.byteLength
 }
 // Hashes select candidates only. Distinct byte patterns never share a page.
 intern(meta,streams=[]){
   const page=encodePage(meta,streams),hash=crc(page)
   let bucket=this.#unique.get(hash)
   if(!bucket){bucket=[];this.#unique.set(hash,bucket)}
   for(const id of bucket){
      const candidate=this.#pages.get(id)
      if(page.length!==candidate.length)continue
      let k=0
      while(k<page.length&&page[k]===candidate[k])k++
      if(k===page.length)return id
   }
   const id='@'+this.#pages.size
   check(!this.#pages.has(id),'reserved page key '+id)
   this.#pages.set(id,page)
   bucket.push(id)
   return id
 }
 finish(info=null){
   let bytes=0
   const entries=[]
   for(const [key,page] of this.#pages){
     entries.push([key,page.byteLength,crc(page)])
     bytes+=page.byteLength
   }
   const index=encode({schema:this.schema,source:this.source,info,entries})
   let cursor=align(HEADER+index.length)
   check(bytes+cursor<=0xffffffff,'archive exceeds 4 GiB')
   const out=new Uint8Array(bytes+cursor), view=new DataView(out.buffer)
   for(const [i,n] of [MAGIC,VERSION,out.byteLength,index.length,crc(index),cursor].entries())u32(view,i*4,n)
   out.set(index,HEADER)
   for(const page of this.#pages.values()){out.set(page,cursor);cursor+=page.byteLength}
   return out
 }
}

// Retain the immutable backing bytes for the lifetime of the returned views.
// A corrupt page cannot invalidate another page or a caller's original recipe.
export function openWorld(bytes,{source,schema}={}){
 environment()
 check(bytes instanceof Uint8Array&&bytes.byteLength>=HEADER,'truncated header')
 const view=new DataView(bytes.buffer,bytes.byteOffset,HEADER),get=i=>view.getUint32(i*4,true)
 check(get(0)===MAGIC&&get(1)===VERSION,'unsupported format')
 const n=get(3)
 let cursor=get(5)
 check(get(2)===bytes.byteLength&&cursor===align(HEADER+n)&&cursor<=bytes.byteLength,'invalid size')
 check(crc(bytes.subarray(HEADER,HEADER+n))===get(4),'directory checksum mismatch')
 const header=text(bytes,HEADER,n)
 check(validKey(header.schema)&&validKey(header.source)&&Array.isArray(header.entries),'invalid directory')
 check(schema===undefined||header.schema===schema,'schema mismatch')
 check(source===undefined||header.source===source,'stale source revision')
 const pages=new Map()
 for(const [id,length,sum] of header.entries){
   check(validKey(id)&&!pages.has(id)&&Number.isInteger(length)&&length>=8&&length%8===0&&
      (sum>>>0)===sum&&cursor+length<=bytes.byteLength,'invalid page descriptor')
   pages.set(id,{cursor,length,sum})
   cursor+=length
 }
 check(cursor===bytes.byteLength,'unindexed data')
 function read(id,{copy=false}={}){
   const entry=pages.get(id)
   if(!entry)return null
   let page=bytes.subarray(entry.cursor,entry.cursor+entry.length)
   check(crc(page)===entry.sum,'checksum mismatch for '+id)
   if(copy||page.byteOffset%8)page=new Uint8Array(page)
   return decodePage(page)
 }
 return Object.freeze({
   schema:header.schema,source:header.source,info:header.info,size:pages.size,
   keys:()=>pages.keys(),has:id=>pages.has(id),read,
   validate(){for(const id of pages.keys())read(id);return pages.size}
 })
}
