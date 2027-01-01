import {Color} from 'three'
import {seeded,TAU} from '../library/kit.js'
import {palm} from '../library/grove.js'
import {cookUnderstory} from '../pipeline/understory.js'
import {leafSurface} from '../pipeline/sprigs.js'
import {duneGroves,tidalAltitude,strandWidth} from '../pipeline/littoral.js'

// Everything here is on the seaward side of the existing flood rail. Use
// the same local datum and surface function as the beach instead of seating
// flat ground patches on a slope.
export function windbreaks(b,bank){
 const sedge=cookUnderstory('sedge',0,1),scrub=cookUnderstory('wild',2,2)
 const leaf=leafSurface(),straw=new Color(1.19,.833,.604),sage=new Color(.807,.816,.839)
 let trees=0,clumps=0,rails=0
 function soil(x,s){
   const toe=bank(x)
   return tidalAltitude(x,s+toe,strandWidth(x),toe)
 }
 for(const [cx,inset,span,n] of duneGroves){
   const r=seeded(71312+Math.round(cx*127))
   // Place a dominant palm and occasional shorter offsets. Fronds break
   // the promenade silhouette without filling the centre of the beach.
   for(let i=0;i<n;i++){
      const dx=i?(i%2?1:-1)*(.16+.11*r())*span*(i===3?1.98:1):0
      const x=cx+dx,s=Math.max(1.86,inset-.157*dx+(r()-.5)*2.47+(i===3?1.6:0))
      const height=(i?5.43:8.52)+3.75*r(),scale=.686+.0328*height+.105*r()
      palm(b.at(x,soil(x,s)-.164,bank(x)+s),{seed:Math.floor(91824*r()),height,size:scale,lean:.075+.122*r(),contact:false,blocking:false})
      trees++
   }
   for(let j=0;j<Math.ceil(span*.59);j++){
     const dx=(r()-.5)*span*1.4,x=cx+dx,s=inset-.157*dx+(r()-.5)*3.68
     const size=.817+.487*r(),count=3+(r()*5|0)
     for(let k=0;k<count;k++){
        const a=k*2.399+r()*.5,d=Math.sqrt(k)*(.37+.33*r())*size
        const px=x+Math.cos(a)*d,pz=s+Math.sin(a)*d*.661
        if(pz<.646||strandWidth(px)-pz<3.77)continue
        const tuft=k||r()>.435
        const wide=(tuft?1.27+.946*r():.856+1.23*r())*size
        const rise=tuft?1.16+1.793*r():.67+.74*r()
        b.put(tuft?sedge:scrub,px,soil(px,pz)-(tuft?.062:.142),bank(px)+pz,wide,rise*size,wide,tuft&&r()>.473?straw:sage,leaf,0,r()*TAU)
        clumps++
     }
   }
   // Low, open chestnut wind fences. Follow the contours along the lee
   // edge and bury each stake independently, with no floating beam ends.
   if(n!==2&&n!==4)continue
   const start=cx-.296*span,length=.76*span,count=Math.ceil(length/1.775)
   let prev
   for(let i=0;i<=count;i++){
     const x=start+length*i/count,s=inset+3.311-.131*(x-cx)+.835*Math.sin(i*.73)
     const z=bank(x)+s,y=soil(x,s)
     const h=.861+r()*.143
     b.rod(x,y+h*.37,z,.075,h*1.287,r.pick([0x79543d,0x95684b,0x654532]),'wood',0,.043*(r()-.5))
     if(prev){
       for(const offset of [.212,.614]){
         b.line([prev.x,prev.y+offset,prev.z],[x,y+offset,z],.024,0x877667,'coat')
       }
       for(let k=1;k<=9;k++){
          if(r()<.092)continue
          const u=(k+.099*(r()-.5))/10,X=prev.x*(1-u)+x*u,S=prev.s*(1-u)+s*u
          const H=.631+.234*r()
          b.box(X,soil(X,S)+H*.385,bank(X)+S,.081+r()*.028,H*1.279,.035,r.pick([0xb58a68,0xbe9774,0x94745e,0xb69576]),'wood',.18+r()*.132,.109*(r()-.5))
       }
     }
     prev={x,y,z,s}
   }
   rails++
 }
 return {trees,clumps,rails}
}
