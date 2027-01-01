// Lossless instance pages. A street reuses thousands of orientations, scales
// and HDR colours. Dictionary keys compare raw float bits, including signed
// zero. Non-affine matrices keep a full stream, never a quantized fallback.
function need(ok){if(!ok)throw new Error('Invalid world instance stream')}
function dictionary(data,width){
 const n=data.length/width
 const bits=new Uint32Array(data.buffer,data.byteOffset,data.length)
 const heads=new Int32Array(2*n+1), links=new Int32Array(n), ids=new Uint32Array(n)
 const words=new Uint32Array(data.length)
 let count=0
 for(let i=0,at=0;i<n;i++,at+=width){
   let hash=2166136261
   for(let j=0;j<width;j++)hash=Math.imul(hash^bits[at+j],16777619)
   const slot=(hash>>>0)%heads.length
   let index=heads[slot]-1
   while(index!==-1){
      const off=index*width
      let k=0
      while(k<width&&words[off+k]===bits[at+k])k++
      if(k===width)break
      index=links[index]-1
   }
   if(index===-1){
     index=count++
     links[index]=heads[slot];heads[slot]=index+1
     for(let j=0;j<width;j++)words[index*width+j]=bits[at+j]
   }
   ids[i]=index
 }
 const Type=count<=256?Uint8Array:count<=65536?Uint16Array:Uint32Array
 if(count*width*4+n*Type.BYTES_PER_ELEMENT>=data.byteLength)return [data,new Uint8Array(0)]
 return [new Float32Array(words.buffer,0,count*width),Type===Uint32Array?ids:new Type(ids)]
}
export function compileInstances(matrices,colors){
 need(matrices instanceof Float32Array&&matrices.length>0&&matrices.length%16===0)
 const count=matrices.length/16
 need(colors instanceof Float32Array&&colors.length===count*3)
 const basis=new Float32Array(count*9),positions=new Float32Array(count*3)
 const tint=dictionary(colors,3)
 for(let i=0,j=0,k=0;i<matrices.length;i+=16){
    if(!Object.is(matrices[i+3],0)||!Object.is(matrices[i+7],0)||!Object.is(matrices[i+11],0)||matrices[i+15]!==1)
       return [new Float32Array(0),matrices,new Uint8Array(0),...tint]
    for(let n=0;n<12;n+=4){
       basis[j++]=matrices[i+n]
       basis[j++]=matrices[i+n+1]
       basis[j++]=matrices[i+n+2]
    }
    positions[k++]=matrices[i+12]
    positions[k++]=matrices[i+13]
    positions[k++]=matrices[i+14]
 }
 return [positions,...dictionary(basis,9),...tint]
}
function validate(data,ids,count,width){
 need(data instanceof Float32Array&&data.length>0&&data.length%width===0)
 need(ids instanceof Uint8Array||ids instanceof Uint16Array||ids instanceof Uint32Array)
 if(!ids.length){need(data.length===count*width);return}
 const size=data.length/width
 need(ids.length===count)
 for(let i=0;i<count;i++)need(ids[i]<size)
}
// Decode ranges directly into instance buffers supplied by the scene adapter.
// No per-instance matrices, vectors, colours, or transient array slices.
export function openInstances([pos,linear,axis,tint,palette]){
 need(pos instanceof Float32Array&&pos.length%3===0)
 const count=pos.length?pos.length/3:linear.length/16
 need(Number.isInteger(count)&&count>0&&(pos.length||!axis.length))
 validate(linear,axis,count,pos.length?9:16)
 validate(tint,palette,count,3)
 return {count,
   copy(start,matrices,colors){
     const amount=matrices.length/16,end=start+amount
     need(matrices instanceof Float32Array&&colors instanceof Float32Array&&Number.isInteger(start)&&
          Number.isInteger(amount)&&amount*3===colors.length&&start>=0&&end<=count)
     if(!pos.length)matrices.set(linear.subarray(16*start,16*end))
     else for(let i=start,j=0,k=start*3;i<end;i++,j+=16,k+=3){
        const a=(axis.length?axis[i]:i)*9
        matrices[j]=linear[a];matrices[j+1]=linear[a+1];matrices[j+2]=linear[a+2];matrices[j+3]=0
        matrices[j+4]=linear[a+3];matrices[j+5]=linear[a+4];matrices[j+6]=linear[a+5];matrices[j+7]=0
        matrices[j+8]=linear[a+6];matrices[j+9]=linear[a+7];matrices[j+10]=linear[a+8];matrices[j+11]=0
        matrices[j+12]=pos[k];matrices[j+13]=pos[k+1];matrices[j+14]=pos[k+2];matrices[j+15]=1
     }
     if(!palette.length)colors.set(tint.subarray(start*3,end*3))
     else for(let i=start,j=0;i<end;i++){
        const k=palette[i]*3
        colors[j++]=tint[k];colors[j++]=tint[k+1];colors[j++]=tint[k+2]
     }
   }
 }
}
