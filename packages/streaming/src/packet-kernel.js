import {binary} from './packet-kernel-binary.js'

// One immutable module can serve multiple renderers. Each renderer owns an
// independent linear heap so disposal and device recovery are independent.
let compiled
const pageSize=65536
const align=n=>16*Math.ceil(n/16)
const bucket=words=>64+Math.max(16,4*2**Math.ceil(Math.log2(Math.max(1,words))))
const pow2=n=>2**Math.ceil(Math.log2(Math.max(1,n)))

export function createPacketKernel(){
  try {
    if(!compiled){
      const bytes=Uint8Array.from(atob(binary),c=>c.charCodeAt(0))
      compiled=new WebAssembly.Module(bytes)
    }
    return new PacketKernel(new WebAssembly.Instance(compiled).exports)
  }catch{
    // Sandboxed embeddings may disable Wasm. The original JS path stays
    // usable for those clients, and on engines without SIMD/bulk memory.
    return null
  }
}

class PacketKernel {
  constructor(wasm){
    this.wasm=wasm
    this.frusta=align(wasm.__heap_base.value)
    this.cursor=this.frusta+5*24*8
    this.holes=new Map()
    this.stats={frames:0,compiled:0,reused:0,bytes:0,copied:0,fallbacks:0}
    this.update(this.cursor)
  }
  update(required){
    const memory=this.wasm.memory
    if(required>0xffff0000)throw new RangeError('Packet workspace exceeds wasm32 space')
    if(required>memory.buffer.byteLength){
      const pages=Math.ceil(required/pageSize),current=memory.buffer.byteLength/pageSize
      memory.grow(Math.min(65535,Math.max(pages,current*2))-current)
    }
    if(memory.buffer!==this.u?.buffer){
      this.u=new Uint32Array(memory.buffer)
      this.f=new Float64Array(memory.buffer)
      this.stats.bytes=memory.buffer.byteLength
      this.rows=this.output=null
    }
  }
  register(page){
    if(!this.wasm||this.busy)return 0
    const span=bucket(page.additions.length)
    let ptr=this.holes.get(span)?.pop()
    if(ptr)this.stats.reused++
    else{
      ptr=this.cursor
      try{this.update(ptr+span)}catch{return 0}
      this.cursor+=span
    }
    const k=ptr/4
    if(page.bounds)this.f.set(page.bounds,ptr/8)
    this.u[k+12]=page.first
    this.u[k+13]=page.jobs
    this.u[k+14]=page.additions.length/2
    this.u[k+15]=page.bounds?1:0
    this.u.set(page.additions,k+16)
    this.stats.compiled++
    return ptr
  }
  release(page){
    if(!page.packet)return
    const span=bucket(page.additions.length)
    if(page.packet+span===this.cursor)this.cursor=page.packet
    else{
      const a=this.holes.get(span)
      if(a)a.push(page.packet)
      else this.holes.set(span,[page.packet])
    }
    page.packet=0
  }
  // The scratch tail is created *after* all this frame's page selections.
  // Its storage can be used for another immutable page between frames.
  stage(planes,count,size){
    if(!this.wasm||this.busy||!count||size<2)return null
    try{
      const dst=this.cursor+count*16
      this.update(dst+size*4)
      const memory=this.u.buffer
      if(this.rows?.byteOffset!==this.cursor||this.rows.length!==count*4)
        this.rows=new Uint32Array(memory,this.cursor,count*4)
      if(this.output?.byteOffset!==dst||this.output.length!==size)
        this.output=new Uint32Array(memory,dst,size)
      let flags=0
      if(planes)for(let i=0;i<5;i++){
        const p=planes[i]
        if(!p)continue
        const start=this.frusta/8+i*24
        if(p.length===24)this.f.set(p,start)
        else for(let k=0;k<24;k++)this.f[start+k]=p[k]
        flags|=1<<i
      }
      this.flags=flags
      this.busy=true
      return this.rows
    }catch{
      this.stats.fallbacks++
      return null
    }
  }
  commit(sums,directory){
    this.busy=false
    const rows=this.rows,n=rows.length/4
    let count
    try{
      count=this.wasm.packets(rows.byteOffset,n,this.output.byteOffset,
        sums.length,this.frusta,this.flags)>>>0
    }catch{
      // A trapped kernel never publishes a partially reduced array.
      this.stats.fallbacks++
      this.dispose()
      return false
    }
    if(count===0xffffffff){
      this.stats.fallbacks++
      return false
    }
    // Keep public arrays owned by JS. A later memory.grow never detaches
    // the renderer's buffers, nor a previous frame held by a diagnostic.
    if(directory.table.length<rows.length)directory.table=new Uint32Array(pow2(rows.length))
    directory.table.set(rows)
    directory.size=n
    directory.count=count
    sums.set(this.output)
    this.stats.frames++
    this.stats.copied=rows.byteLength+sums.byteLength
    return true
  }
  dispose(){
    this.holes.clear()
    this.wasm=this.u=this.f=this.rows=this.output=null
    this.stats.bytes=0
  }
}
