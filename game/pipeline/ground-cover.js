import * as T from 'three'
import {seeded} from '../library/kit.js'

// Orthographic aggregate of the stems below the 3-D grass. The same field
// feeds both renderers and both sides of the city perimeter. RG are the
// tangent slopes, B is diffused blade coverage and A the dried-tip tint.
// All marks wrap. Filtering the mip chain averages real blade area.
let tile
export function undergrowth(){
 if(tile)return tile
 const N=512,count=N*N,mask=N-1
 const p=new Float32Array(count),stain=new Float32Array(count)
 const pixels=new Uint8Array(4*count),random=seeded(5918226)
 for(let i=0;i<count;i++){p[i]=.207+.156*random();stain[i]=.271+.274*random()}
 for(let clump=0;clump<3876;clump++){
   const x=N*random(),z=N*random(),spin=random()*Math.PI*2
   const lay=.83*Math.sin(4*Math.PI*x/N)+.63*Math.cos(6*Math.PI*z/N)
   const length=4.1+10.7*random(),tint=.132+.623*random(),rise=.427+.376*random()
   const n=6+Math.floor(random()*13)
   for(let j=0;j<n;j++){
      const u=spin+j*2.39996,a=Math.cos(u),b=Math.sin(u),spread=random()*.43*length
      const cx=x+spread*a,cz=z+spread*b
      const m=Math.ceil(length*(.417+.671*random()))
      const drift=(.611+random()*.42)*Math.cos(lay),turn=.756*Math.sin(lay)
      const bright=rise+.082*(random()-.5)
      for(let k=0;k<m;k++){
        const f=k/m
        const X=Math.floor(cx+k*(.777*a+f*drift*.573))
        const Z=Math.floor(cz+k*(.777*b+f*turn*.573))
        const i=(X&mask)+(Z&mask)*N
        const l=bright*(.389+.797*f)
        p[i]=Math.max(p[i]*.942,l)
        stain[i]=tint+.136*f
        if(k<m*.691){
           const t=((X-1)&mask)+(Z&mask)*N
           p[t]=p[t]*.738+.298*l
        }
      }
   }
 }
 const byte=v=>Math.round(255*Math.min(1,Math.max(0,v)))
 for(let z=0,k=0;z<N;z++)for(let x=0;x<N;x++,k++){
    pixels[k*4]=byte(.5+.811*(p[((x-1)&mask)+z*N]-p[((x+1)&mask)+z*N]))
    pixels[k*4+1]=byte(.5+.811*(p[x+((z-1)&mask)*N]-p[x+((z+1)&mask)*N]))
    pixels[k*4+2]=byte(p[k]);pixels[k*4+3]=byte(stain[k])
 }
 tile=new T.DataTexture(pixels,N,N)
 tile.name='草甸 · 根茬与渐黄叶尖'
 tile.magFilter=T.LinearFilter;tile.minFilter=T.LinearMipmapLinearFilter
 tile.wrapS=tile.wrapT=T.RepeatWrapping;tile.anisotropy=4
 tile.generateMipmaps=true;tile.needsUpdate=true
 return tile
}
