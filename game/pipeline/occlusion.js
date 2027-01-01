import * as T from 'three'
import archive from './cavities.js'
// This stamp also runs offline. A stale bake must never be applied to changed
// geometry. A changed mesh keeps its albedo until the next offline bake.
export function fingerprint(g){
 let h=2166136261
 // Quantise the source data before hashing. Different JS runtimes can
 // produce a few last-bit differences when building trigonometric curves.
 for(const a of [g.attributes.position.array,g.attributes.normal.array]){
   for(let i=0;i<a.length;i++)h=Math.imul(h^Math.round(a[i]*2048),16777619)
 }
 const index=g.index?.array
 if(index)for(let i=0;i<index.length;i++)h=Math.imul(h^index[i],16777619)
 return (h>>>0).toString(36)+'-'+g.attributes.position.count
}
export function installOcclusion(g){
 if(!g||g.userData.baked)return g
 const key=fingerprint(g),data=archive[key]
 if(!data)return g
 const bytes=atob(data),src=g.getAttribute('color'),raw=src.array
 if(src.itemSize!==3||src.count!==g.attributes.position.count)return g
 const out=new Float32Array(src.count*4)
 let n=0
 for(let i=0;i<bytes.length;i++){
   const code=bytes.charCodeAt(i),run=(code>>4)+1,v=.25+.05*(code&15)
   for(let j=0;j<run;j++,n++){
     out[4*n]=raw[3*n];out[4*n+1]=raw[3*n+1];out[4*n+2]=raw[3*n+2];out[4*n+3]=v
   }
 }
 if(n!==src.count)throw Error('遮蔽烘焙数据不完整 '+g.name)
 g.setAttribute('color',new T.BufferAttribute(out,4))
 g.userData.baked=key
 return g
}
