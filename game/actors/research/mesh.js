import {limitDye} from '../art-direction.js'
import {reducedIndices} from './silhouette.js'
// CPU -> GPU source conversion for the Baixi forward character pass.
// Keep mutable cloth streams separate. No CPU skinning and no re-interleaving
// of static hair, portrait, decal or tailoring data while an actor moves.
export const Kind=Object.freeze({cloth:0,face:1,hair:2,trim:3,led:4,crowd:5,lune:6,tide:7,festival:8,echo:9,gauze:10})
export function classify(mesh){
 if(!mesh?.isSkinnedMesh||!mesh.skeleton||!mesh.material||!mesh.geometry)return -1
 const a=mesh.geometry.attributes,m=mesh.material,name=mesh.name||''
 if(!a.skinIndex||!a.skinWeight||!a.normal||!a.color||!a.position)return -1
 if(a.weave)return Kind.crowd
 if(a.fabric&&name.startsWith('lune.'))return m.transparent?Kind.gauze:Kind.lune
 if(a.pivot&&a.uv&&a.finish)return Kind.festival
 if(a.finish&&a.chart)return Kind.echo
 if(a.fiber&&a.rootNormal&&a.comb)return Kind.hair
 if(a.finish&&a.drapeZone)return /^Tide\./.test(name)?Kind.tide:Kind.cloth
 if(m.uniforms?.decal||name.endsWith('Q07.face'))return Kind.face
 if(name.endsWith('Q07.led'))return Kind.led
 if(name.endsWith('Q07.trim'))return Kind.trim
 if(name.includes('Q07.edge'))return Kind.face
 return -1
}
export const isInk=m=>m.material.side===1
export const layouts=[
 {arrayStride:12,attributes:[{shaderLocation:0,offset:0,format:'float32x3'}]},
 {arrayStride:12,attributes:[{shaderLocation:1,offset:0,format:'float32x3'}]},
 {arrayStride:24,attributes:[
   {shaderLocation:2,offset:0,format:'uint8x4'},
   {shaderLocation:3,offset:4,format:'unorm16x4'},
   {shaderLocation:4,offset:12,format:'float32x3'}
 ]}
]
function weightTriplet(attrs,kind){
 const dyed=[Kind.hair,Kind.cloth,Kind.tide,Kind.lune,Kind.festival,Kind.echo].includes(kind)
 const {skinIndex:j,skinWeight:w,color:c}=attrs,count=c.count
 const packed=new ArrayBuffer(24*count)
 const u8=new Uint8Array(packed),u16=new Uint16Array(packed),rgb=new Float32Array(packed)
 const a=j.array,d=w.array,color=c.array
 const scale=w.normalized?(d instanceof Uint8Array?257:1):65535
 for(let i=0;i<count;i++){
  const k=i*4,off=i*24,wi=i*12+2,ci=i*6+3,col=i*3
  for(let t=0;t<4;t++){
   u8[off+t]=a[k+t]
   u16[wi+t]=Math.min(65535,Math.max(0,Math.round(d[k+t]*scale)))
  }
  rgb[ci]=color[col];rgb[ci+1]=color[col+1];rgb[ci+2]=color[col+2]
  if(dyed&&!(attrs.drapeZone?.getX(i)>=3.5)&&!(attrs.finish?.getZ(i)>.81))limitDye(rgb,ci)
 }
 return u8
}
function packFields(a,kind){
 const {fiber,strandAxis,rootNormal,chart,comb,finish,drapeZone,uv,pivot,fabric,weave}=a
 const count=a.position.count
 const stride=fiber?5:pivot||chart?3:finish?2:fabric||weave?1:0
 if(!stride)return null
 const out=new Float32Array(stride*count*4)
 const emit=(attr,componentIndex)=>{
  if(!attr)return
  const src=attr.array,n=attr.itemSize,s=attr.normalized?(src instanceof Uint8Array?1/255:1/65535):1
  for(let i=0;i<count;i++){
   const p=i*stride*4+componentIndex,k=i*n
   for(let c=0;c<n;c++)out[p+c]=s*src[k+c]
  }
 }
 if(kind===Kind.hair){
   emit(fiber,0);emit(strandAxis,4);emit(rootNormal,8);emit(chart,12);emit(comb,16)
 }else if(finish){
   emit(finish,0);emit(drapeZone,4)
   if(pivot){emit(uv,5);emit(pivot,8)}
   if(chart)emit(chart,8)
 }else emit(fabric||weave,0)
 return out
}
function morphAtlas(geometry){
 const g=geometry.morphAttributes,pc=g.position?.length||0
 if(!pc)return null
 if(pc>8)throw new Error('Baixi character morph slots exceeded')
 const n=geometry.attributes.position.count,hasNormal=!!g.normal?.length
 const out=new Float32Array(pc*n*4*(hasNormal?2:1))
 for(const [field,offset] of [['position',0],['normal',pc]]){
  if(!g[field])continue
  const src=geometry.attributes[field].array
  for(let f=0;f<pc;f++){
   const a=g[field][f]?.array
   if(!a)continue
   const k=(f+offset)*n*4
   for(let i=0;i<n;i++)for(let c=0;c<3;c++)out[k+i*4+c]=a[i*3+c]-(geometry.morphTargetsRelative?0:src[i*3+c])
  }
 }
 return out
}
// Exact same packing as a cold acquisition. No device calls on the worker.
export function fitChannels(g,type){
 const kind=classify({isSkinnedMesh:true,skeleton:true,material:{},geometry:g,name:'Cast.Q07.'+type})
 if(kind<0)return null
 const shadows=[null,null,null]
 if(type!=='trim'&&g.index.count>=1536){
    for(let i=1;i<=2;i++)shadows[i]=reducedIndices(g,i===2?.014:.0075)?.slice()??null
 }
 return {kind,skin:weightTriplet(g.attributes,kind),morph:morphAtlas(g),shadows:type==='trim'?null:shadows}
}
const align4=n=>Math.ceil(n/4)*4
export function resident(device,geometry,kind,zero,book,motion=false,wardrobe){
 const a=geometry.attributes,idx=geometry.index
 const buffers=[]
 let footprint=0
 function buffer(data,label,usage){
   if(!data)return zero
   const bytes=align4(data.byteLength)
   const b=device.createBuffer({label:'actor/'+label,size:bytes,usage,mappedAtCreation:true})
   const source=new Uint8Array(data.buffer,data.byteOffset,data.byteLength)
   new Uint8Array(b.getMappedRange(),0,data.byteLength).set(source)
   b.unmap();buffers.push(b);footprint+=bytes
   return b
 }
 const writable=GPUBufferUsage.VERTEX|GPUBufferUsage.COPY_DST
 // Wardrobe templates own read-only data. An independently fitted face,
 // clothing simulation, dyes and the protagonist all keep private buffers.
 const base=wardrobe&&geometry.bxWardrobeSource
 let share=base&&wardrobe.get(base)
 if(base&&!share){
    share={refs:0,bytes:0,buffers:[],shadows:[null,null,null],variants:[]}
    wardrobe.set(base,share)
 }
 if(share)share.refs++
 function common(data,label,usage){
    if(!share||!data)return buffer(data,label,usage)
    const b=buffer(data,label,usage)
    buffers.pop();footprint-=b.size;share.buffers.push(b);share.bytes+=b.size
    book.memoryBytes+=b.size;book.staticBytes+=b.size
    return b
 }
 const pos=share?.pos??common(a.position.array,'positions',writable)
 const norm=share?.norm??common(a.normal.array,'normals',writable)
 const fit=geometry.bxChannels?.kind===kind?geometry.bxChannels:null
 const shadowIndices=fit?.shadows
 const skin=buffer(fit?.skin??weightTriplet(a,kind),'skin',GPUBufferUsage.VERTEX)
 const ib=idx?(share?.ib??common(idx.array,'triangles',GPUBufferUsage.INDEX)):null
 if(share){share.pos=pos;share.norm=norm;share.ib=ib}
 // Compact the shadow-only indices in rest space once. Skinning still
 // comes from the current bone/morph stream. Exclude skin and the ponytail.
 let fringe=null
 if(!geometry.name.startsWith('residents/')&&!geometry.name.startsWith('resident/')&&[Kind.hair,Kind.cloth,Kind.lune,Kind.tide,Kind.echo,Kind.festival].includes(kind)){
   const n=idx?.count??a.position.count,order=idx?.array,F=[]
   function include(j){
     if(kind===Kind.hair)return (a.fiber?.getZ(j)??0)<2.995
     if(a.drapeZone?.getX(j)>=3.5)return false
     const y=a.position.getY(j)
     return y>=1.305&&y<=1.537&&Math.abs(a.position.getX(j))<.188&&a.position.getZ(j)>-.16
   }
   for(let i=0;i+2<n;i+=3){
      const x=order?order[i]:i,y=order?order[i+1]:i+1,z=order?order[i+2]:i+2
      if(include(x)||include(y)||include(z))F.push(x,y,z)
   }
   if(F.length)fringe={ib:buffer(new Uint32Array(F),'bangs and collar',GPUBufferUsage.INDEX),count:F.length}
 }
 const presets=share?.variants[kind]??common(packFields(a,kind),'material channels',GPUBufferUsage.STORAGE)
 if(share)share.variants[kind]=presets
 const shapes=buffer(fit?fit.morph:morphAtlas(geometry),'expressions',GPUBufferUsage.STORAGE)
 if(geometry.bxChannels)geometry.bxChannels=null
 book.memoryBytes+=footprint;book.staticBytes+=footprint
 // Consume the initial update ranges once. Otherwise a single
 // full upload during creation is merged into every later cloth subrange.
 a.position.clearUpdateRanges?.();a.normal.clearUpdateRanges?.()
 const streams=[
    {attr:a.position,version:a.position.version,key:'pos',previous:'oldPos',other:null,ranges:null},
    {attr:a.normal,version:a.normal.version,key:'norm',previous:'oldNorm',other:null,ranges:null}
 ]
 function write(attr,buf,start,count){
    if(count<=0)return
    const bytes=count*attr.array.BYTES_PER_ELEMENT
    device.queue.writeBuffer(buf,start*4,attr.array.buffer,attr.array.byteOffset+start*4,bytes)
    book.uploadBytes+=bytes;book.writes++
 }
 function ranges(attr){
    const count=attr.array.length,r=attr.updateRanges
    if(!r.length||r.length>24)return [0,count]
    const a=[]
    for(const s of r){a.push(s.start,Math.min(count,s.start+s.count))}
    return a
 }
 function commit(attr,buf,r,old){
    // A reused back buffer may be two updates behind. Upload the union
    // without duplicating ranges where both frames touched the same hem.
    if(old&&old.length===r.length){
      let equal=true
      for(let i=0;i<old.length;i++)if(old[i]!==r[i]){equal=false;break}
      if(equal)old=null
    }
    if(old){
      let min=Infinity,max=0
      for(let i=0;i<old.length;i+=2){min=Math.min(min,old[i]);max=Math.max(max,old[i+1])}
      for(let i=0;i<r.length;i+=2){min=Math.min(min,r[i]);max=Math.max(max,r[i+1])}
      write(attr,buf,min,max-min)
    }else for(let i=0;i<r.length;i+=2)write(attr,buf,r[i],r[i+1]-r[i])
 }
 const binding=new Map()
 const snapshot={
  pos,norm,fringe,oldPos:pos,oldNorm:norm,skin,ib,binding,presets,shapes,geometry,
  indexType:idx?.array instanceof Uint32Array?'uint32':'uint16',
  n:a.position.count,indices:idx?.count??a.position.count,frame:-1,
  count:geometry.morphAttributes.position?.length??0,
  normals:!!geometry.morphAttributes.normal?.length,footprint,
  shadows:share?.shadows??[null,null,null],
  caster(level){
    if(this.shadows[level])return this.shadows[level]
    const reduced=shadowIndices?shadowIndices[level]:level>0?reducedIndices(geometry,level===2?.014:.0075):null
    if(shadowIndices)shadowIndices[level]=null
    let mesh={ib,count:this.indices}
    if(reduced){
      mesh={ib:common(reduced,'shadow '+level,GPUBufferUsage.INDEX),count:reduced.length}
      if(!share){book.memoryBytes+=mesh.ib.size;book.staticBytes+=mesh.ib.size;this.footprint=footprint}
    }
    return this.shadows[level]=mesh
  },
  update(frame){
    if(this.frame===frame)return
    this.frame=frame
    // Most resident meshes are immutable. A previously deformed mesh
    // still needs its history pointers rebased on the first quiet frame.
    this.oldPos=this.pos;this.oldNorm=this.norm
    if(streams[0].version===streams[0].attr.version&&streams[1].version===streams[1].attr.version)return
    for(const stream of streams){
      const {attr,key,previous}=stream
      if(stream.version===attr.version)continue
      const r=ranges(attr)
      if(motion){
        if(!stream.other){
          this[key]=buffer(attr.array,key+' motion',writable)
          book.memoryBytes+=attr.array.byteLength;book.staticBytes+=attr.array.byteLength
          this.footprint=footprint
        }else{
          this[key]=stream.other
          commit(attr,this[key],r,stream.ranges)
        }
        stream.other=this[previous];stream.ranges=r
      }else commit(attr,this[key],r,null)
      stream.version=attr.version
      attr.clearUpdateRanges?.()
    }
  },
  dispose(){
   if(!buffers.length)return
   for(const b of buffers)b.destroy()
   buffers.length=0;binding.clear();book.memoryBytes-=footprint
   if(share&&!--share.refs){
     for(const b of share.buffers)b.destroy()
     book.memoryBytes-=share.bytes;wardrobe.delete(base)
   }
  }
 }
 return snapshot
}
