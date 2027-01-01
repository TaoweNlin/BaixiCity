// Material tags are reduced with the geometry, so wardrobe changes need
// no mask images and never tint the whites of the eyes or the shoelaces.
import * as T from 'three'
const rgb=new Map()
function bytes(value){
 if(!rgb.has(value))rgb.set(value,[value>>>16,(value>>8)&255,value&255])
 return rgb.get(value)
}
export function stamp(batch,kit){
 const A=new Uint8Array(batch.g.attributes.position.count*4),c=batch.g.attributes.color.array
 const lookup=new Map(kit.parts.map(b=>[b.name,b]))
 for(const range of batch.ranges){
    const b=lookup.get(range.name)
    const F=kit.F,coat=range.section==='jackets',lower=range.section==='lower',shoe=/trainer|Socks\./.test(b.name)
    for(let j=0;j<range.count;j++){
       const i=j+range.start,at=i*3,r=c[at],g=c[at+1],v=c[at+2]
       let tag=0,base=0
       if(b.material==='hair'){tag=5;base=F?0x9b5048:0x343655}
       else if(b.material==='face'||b.material==='skin')tag=b.name==='Ears'?9:1
       else if(b.material==='ink'){
          const n=j+128,k=n>=9477&&n<18826?n-9349:n
          if(k>=1756&&k<2012)tag=2
          else if(k>=7299&&k<9195)tag=3
          else if(k>=6146&&k<7299||F&&k>=9336&&k<9477)tag=4
          else if(k>=9195&&k<9477)tag=13
          else if(n>=18826&&n<19354)tag=12
       }else if(b.dye!=null){
          if(b.dye===1){tag=coat?6:8;base=b.dyeBase??(coat?0x446f8e:0x575161)}
          if(b.dye===2){tag=coat?7:10;base=b.dyeBase??0xeee2d7}
       }else if(b.material==='metal'&&r>v*1.75&&r>.32){
          tag=11;base=0xfabc58
       }else if(coat){
          if(F?r>1.73*g&&r>1.32*v:r<.627*g&&v>g*.816){
             tag=6;base=F?0xc64f57:0x367e96
          }else if(Math.min(r,g,v)>.415&&!/neck rib|rib knit|T-shirt|zip teeth|knit seams/.test(b.name)){
             tag=7;base=0xf9f3ec
          }
       }else if(lower&&shoe&&(F?r>1.76*g&&r>1.26*v:v>1.41*r&&g>1.31*r)){
          tag=10;base=F?0xbf4c54:0x367487
       }else if(lower&&!shoe&&!/buckle|pull tab/i.test(b.name)&&Math.max(r,g,v)<.48){
          tag=8;base=F?0x55516f:0x46455f
       }
       const bgr=bytes(base)
       A[4*i]=tag;A[4*i+1]=bgr[0];A[4*i+2]=bgr[1];A[4*i+3]=bgr[2]
    }
 }
 batch.g.setAttribute('dye',new T.BufferAttribute(A,4))
 return batch
}
