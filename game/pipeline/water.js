import {enabled,canalBank} from '../estuary/plan.js'
// Extend the very same water mesh landward. Both ends of the splice share
// the coastal samples so displacements and the screen-space shore stay continuous.
function inletGeometry(g,originX,originZ,outline){
 const nx=7,nz=58,cols=nx+1,cap=(nx+1)*(nz+1)
 const count=g.attributes.position.count
 for(const name of Object.keys(g.attributes)){
   const a=g.attributes[name],v=new Float32Array((count+cap)*a.itemSize)
   v.set(a.array)
   g.setAttribute(name,new T.BufferAttribute(v,a.itemSize))
 }
 const {position,normal,uv}=g.attributes
 const a=g.index.array,ix=new Uint32Array(a.length+nx*nz*6)
 ix.set(a)
 let i=a.length
 for(let j=0;j<=nz;j++)for(let u=0;u<=nx;u++){
    const x=148+16*u,bank=outline(x),shore=bank-.298
    const z=-112+(shore+112)*(j/nz)
    const k=count+j*cols+u
    const b=canalBank(Math.max(162,Math.min(253,x)))
    position.setXYZ(k,x-originX,0,z-originZ)
    normal.setXYZ(k,0,1,0)
    uv.setXY(k,b,Math.max(0,(z-b)/248))
    if(j===nz||u===nx)continue
    ix[i++]=k;ix[i++]=k+cols;ix[i++]=k+1
    ix[i++]=k+cols;ix[i++]=k+cols+1;ix[i++]=k+1
 }
 g.setIndex(new T.BufferAttribute(ix,1))
}
import {NativeSurface} from '../library/native-surface.js'
import {windBands} from '../fleet/research/water/waves.js'
import * as T from 'three'
import {seeded} from '../library/kit.js'
// The R,G channels store the slope of a repeatable sum of travelling waves.
// B is a periodic cellular caustic mask, A is foam coverage. The fragment
// program distorts, rotates and scrolls several independent frequency bands.
let packed
function waves(){
 if(packed)return packed
 const n=384,pixels=new Uint8Array(n*n*4)
 const r=seeded(1881),N=12,points=Array.from({length:N*N},()=>[.11+.79*r(),.11+.79*r()])
 const spectrum=windBands(seeded(1758),n)
 const byte=x=>Math.max(0,Math.min(255,Math.round(x*255)))
 for(let y=0;y<n;y++){
  spectrum.row(y)
  for(let x=0;x<n;x++){
    const u=x/n,v=y/n,j=4*(y*n+x)
    const dx=spectrum.X[x],dz=spectrum.Z[x],H=spectrum.H[x]
    const U=u*N+dx*.355,V=v*N+dz*.339,X=Math.floor(U),Y=Math.floor(V)
    let best=10,next=10
    for(let iy=Y-1;iy<=Y+1;iy++)for(let ix=X-1;ix<=X+1;ix++){
      const pt=points[((iy+N)%N)*N+((ix+N)%N)]
      const d=(ix+pt[0]-U)**2+(iy+pt[1]-V)**2
      if(d<best){next=best;best=d}else if(d<next)next=d
    }
    pixels[j]=byte(.5+dx);pixels[j+1]=byte(.5+dz)
    pixels[j+2]=byte(Math.exp(-14*Math.abs(Math.sqrt(best)-Math.sqrt(next))))
    // Match the coverage mean used by the foam and shallow-bed thresholds.
    pixels[j+3]=byte(.431+H)
  }
 }
 packed=new T.DataTexture(pixels,n,n)
 packed.name='wave slopes / caustic / foam';packed.wrapS=packed.wrapT=T.RepeatWrapping
 packed.generateMipmaps=true;packed.minFilter=T.LinearMipmapLinearFilter;packed.magFilter=T.LinearFilter
 packed.anisotropy=4;packed.needsUpdate=true
 return packed
}
export function tideMaterial({river=false,coastZ=84,piers=[]}={}){
 const bounds=Array.from({length:8},(_,i)=>new T.Vector4(...(piers[i]||[0,0,0,0])))
 const uniforms={
   waves:{value:waves()},chart:{value:null},contour:{value:null},soundings:{value:null},
   basinWidth:{value:74},coastZ:{value:coastZ},
   pierArea:{value:bounds},pierCount:{value:Math.min(8,piers.length)}
 }
 return new NativeSurface({name:river?'water/river':'water/coast',uniforms})
}
export function coastSheet({x=0,z=84,y=-.86,w=3800,d=920,piers=[],outline}={}){
 // A single tidal field spans the sound. Extra tessellation is confined
 // to the beaches. Store the shoreline station in U for the foam pass.
 let g
 if(outline){
    const nx=1424,nd=49
    g=new T.PlaneGeometry(1,1,nx,nd).rotateX(-Math.PI/2)
    const {position:v,uv}=g.attributes
    for(let i=0;i<=nx;i++){
       const wx=-10236+i*16,bank=outline(wx)
       for(let j=0;j<=nd;j++){
          const k=i+j*(nx+1),u=j/nd,r=u*137+u*u*362+u**6*11972
          v.setXYZ(k,wx-x,0,bank+r-z-d*.5-.298);uv.setXY(k,bank,u)
       }
    }
    if(enabled)inletGeometry(g,x,z+d*.5,outline)
    g.computeBoundingSphere()
 }else g=new T.PlaneGeometry(w,d,318,98).rotateX(-Math.PI/2)
 const mesh=new T.Mesh(g,tideMaterial({coastZ:z,piers}))
 mesh.position.set(x,y,z+d*.5-.076);mesh.name='潮汐与浅海'
 return mesh
}
export function riverSheet({x=0,z=-342,y=-3.1,w=2106,d=100,piers=[]}={}){
 const material=tideMaterial({river:true,coastZ:z,piers})
 material.uniforms.basinWidth={value:d}
 const mesh=new T.Mesh(new T.PlaneGeometry(w,d,274,28).rotateX(-Math.PI/2),material)
 mesh.position.set(x,y,z)
 mesh.name='云渡川 · 河口'
 return mesh
}
