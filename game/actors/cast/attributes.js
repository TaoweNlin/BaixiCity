import {BufferAttribute} from 'three'

// Both the offline editor and the city worker use this exact quantisation.
// Keep float32 positions, integer skinning, and the six expression scales.
export function compact(a,name){
   const x=a.array
   let raw=x,code=x instanceof Float32Array?0:x instanceof Uint8Array?1:x instanceof Uint16Array?2:5,max=0
   if(code===0&&name!=='position'){
     if(name==='normal'){max=1/127;code=3;raw=Int8Array.from(x,v=>Math.round(v/max))}
     else if(name==='color'){max=1.24/255;code=1;raw=Uint8Array.from(x,v=>Math.round(Math.min(255,Math.sqrt(Math.max(0,v))/max)))}
     else if(name==='finish'||name==='drapeZone'){
        max=name==='finish'?1/255:1/32;code=1;raw=Uint8Array.from(x,v=>Math.round(Math.min(255,Math.max(0,v/max))))
     }else{
        let scale=.000001
        for(const v of x)scale=Math.max(scale,Math.abs(v))
        max=scale/32767;code=4;raw=Int16Array.from(x,v=>Math.round(v/max))
     }
   }
   return {raw,layout:[name,a.itemSize,a.count,code,+a.normalized,max]}
}

export function attribute(src,descriptor){
   const [name,w,n,code,norm,max]=descriptor
   let raw
   if(code===0||norm||!max)raw=src.slice()
   else{
      raw=new Float32Array(n*w)
      if(name==='color')for(let j=0;j<src.length;j++)raw[j]=(src[j]*max)**2
      else for(let j=0;j<src.length;j++)raw[j]=src[j]*max
   }
   const result=new BufferAttribute(raw,w,!!norm)
   result.name=name
   return result
 }
