// Internal layout v2 for elastic-kernel.cpp. A vertex has one 24-byte
// header: a sweep stamp, eight inline block IDs and an overflow offset.
// A block can contain several incident edges, so it needs only one stamp.
export function compileClothFans(vertices,a,b){
 if(!Number.isSafeInteger(vertices)||vertices<0||a.length!==b.length)throw RangeError('Invalid cloth layout')
 const fan=Array.from({length:vertices},()=>[])
 let begin=a.length?vertices*3:0,end=0
 for(let k=0;k<a.length;k++){
   const p=a[k],q=b[k],row=k>>>3
   if(!Number.isSafeInteger(p)||!Number.isSafeInteger(q)||p%3||q%3||p<0||q<0||
      p>=vertices*3||q>=vertices*3)throw RangeError('Invalid cloth edge')
   const x=fan[p/3],y=fan[q/3]
   if(x[x.length-1]!==row)x.push(row)
   if(y[y.length-1]!==row)y.push(row)
   begin=Math.min(begin,p,q);end=Math.max(end,p+3,q+3)
 }
 const words=new Uint32Array(vertices*6),ids=new Uint16Array(words.buffer),extra=[]
 for(let i=0;i<vertices;i++){
   const bucket=fan[i]
   if(!bucket.length)continue
   // Padding repeats the first valid row. Never truncate a high index,
   // silently mark row zero or cap the valence of an authored seam.
   if(bucket.length<=8&&bucket[bucket.length-1]<=65535){
     for(let j=0;j<8;j++)ids[12*i+2+j]=bucket[j]??bucket[0]
   }else{
     words[6*i+5]=extra.length+1
     extra.push(bucket.length)
     for(const row of bucket)extra.push(row)
   }
 }
 return {words,extra:Uint32Array.from(extra),begin,end}
}

// Only exact zero displacement and bit-equal before/after area normals can
// use this normal. Keep the general arithmetic for either sign of zero in
// the authored coordinates, since adding zero can change a sign bit.
export function bakeStableNormals(rest,normals){
 if(rest.length!==normals.length||rest.length%3)throw RangeError('Invalid cloth normals')
 const result=new Float32Array(rest.length/3*4)
 for(let i=0,j=0;i<rest.length;i+=3,j+=4){
   const x=normals[i],y=normals[i+1],z=normals[i+2]
   const s=1/Math.max(.00001,Math.sqrt(x*x+y*y+z*z))
   result[j]=x*s;result[j+1]=y*s;result[j+2]=z*s
   result[j+3]=x&&y&&z&&rest[i]&&rest[i+1]&&rest[i+2]?1:0
 }
 return result
}
