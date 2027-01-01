// A small, linear RGBA atlas is generated from actual indexed triangles.
// No image capture, billboard camera or persistent model-space bitmap.
import * as T from 'three'
export const edge=64,across=8,high=5
const W=edge*across,H=edge*high
const pad=5,span=edge-2*pad
export function makeAtlas(pixels,name){
 if(pixels.length!==W*H*4)throw Error('Invalid canopy texture')
 const m=new T.DataTexture(pixels,W,H,T.RGBAFormat)
 m.name=name;m.generateMipmaps=true;m.magFilter=T.LinearFilter;m.minFilter=T.LinearMipmapLinearFilter
 m.anisotropy=2;m.flipY=false;m.needsUpdate=true
 return m
}
export function sheet(){
 const pixels=new Uint8Array(W*H*4)
 const depth=new Float32Array(W*H);depth.fill(-Infinity)
 const bark=across*high-1
 const uv=(key,u,v)=>[((key%across)*edge+pad+span*u)/W,((key/across|0)*edge+pad+span*v)/H]
 for(let y=H-edge+3;y<H-3;y++)for(let x=W-edge+3;x<W-3;x++){
   const k=(y*W+x)*4
   const d=x-W+edge,s=y-H+edge
   const grain=Math.sin(3.211*d+.033*s)+.72*Math.sin(1.276*d+s*.098)
   const split=Math.max(0,Math.sin(.811*d+Math.sin(s*.194)))**6
   const L=228+9.6*grain-49*split
   pixels[k]=L;pixels[k+1]=L*.936;pixels[k+2]=L*.912;pixels[k+3]=255
 }
 function imprint(tree,cut,key){
    if(key>=bark)throw Error('Crown atlas overflow')
    const originX=(key%across)*edge+pad
    const originY=(key/across|0)*edge+pad
    const {index,attrs}=tree,C=attrs.color,V=attrs.uv,N=attrs.normal
    const {group,u,v,depth:q}=cut
    const {first,begin,end}=group
    const peak=tree.spec.pink?1.146:1.407
    const r=cut.albedo=cut.ink.clone().multiplyScalar(peak)
    r.clampScalar(.064,1.)
    const cr=208/r.x,cg=203/r.y,cb=217/r.z
    let occupied=0
    for(let j=begin;j<end;j+=3){
        const A=index[j],B=index[j+1],D=index[j+2]
        const a=A-first,b=B-first,d=D-first
        const ax=originX+span*u[a],ay=originY+span*v[a]
        const bx=originX+span*u[b],by=originY+span*v[b]
        const dx=originX+span*u[d],dy=originY+span*v[d]
        const ux=bx-ax,uy=by-ay,vx=dx-ax,vy=dy-ay
        const area=ux*vy-vx*uy
        if(Math.abs(area)<.00001)continue
        const inv=1/area
        const x0=Math.floor(Math.min(ax,bx,dx)),x1=Math.floor(Math.max(ax,bx,dx))
        const y0=Math.floor(Math.min(ay,by,dy)),y1=Math.floor(Math.max(ay,by,dy))
        const level=(N.getY(A)+N.getY(B)+N.getY(D))/3
        const seed=(A/6|0)*1597334677>>>0
        const variance=(seed>>>20)/4096
        const light=.733+.27*level+variance*.298
        const red=Math.min(255,cr*light*(C.getX(A)+C.getX(B)+C.getX(D))/3)
        const green=Math.min(255,cg*light*(C.getY(A)+C.getY(B)+C.getY(D))/3)
        const blue=Math.min(255,cb*(.088+.947*light)*(C.getZ(A)+C.getZ(B)+C.getZ(D))/3)
        const u0=(V.getX(A)*4)%1-.5,du=(V.getX(B)-V.getX(A))*4,eu=(V.getX(D)-V.getX(A))*4
        const v0=(V.getY(A)*4)%1,dv=(V.getY(B)-V.getY(A))*4,ev=(V.getY(D)-V.getY(A))*4
        for(let y=y0;y<=y1;y++){
          const Y=y+.5-ay
          for(let x=x0;x<=x1;x++){
             const X=x+.5-ax
             const t=(X*vy-Y*vx)*inv,s=(Y*ux-X*uy)*inv
             if(t<0||s<0||t+s>1)continue
             const tx=u0+t*du+s*eu,ty=v0+t*dv+s*ev
             // The source's six leaf vertices enclose a tapered blade.
             // Trim its transparent shoulders before projecting the lobe.
             if(!tree.spec.pink&&tx*tx>.201*4.*ty*(1.-ty))continue
             if(tree.spec.pink){
                const y0=ty-.5
                if(tx*tx+y0*y0>.191+.033*Math.cos(5*Math.atan2(tx,y0)))continue
             }
             const height=q[a]+(q[b]-q[a])*t+(q[d]-q[a])*s
             const z=x+y*W
             if(depth[z]>=height)continue
             depth[z]=height
             const p=z*4
             if(!pixels[p+3])occupied++
             pixels[p]=red;pixels[p+1]=green;pixels[p+2]=blue;pixels[p+3]=255
          }
        }
    }
    // Fractional border coverage reduces the high-frequency loss when the
    // projection is reduced to only a handful of pixels by the mip chain.
    for(let y=originY-1;y<=originY+span;y++)for(let x=originX-1;x<=originX+span;x++){
       const k=(x+y*W)*4
       if(pixels[k+3])continue
       let n=0,a=0,b=0,c=0
       for(let i=-1;i<=1;i++)for(let j=-1;j<=1;j++){
          const t=k+4*(i*W+j)
          if(pixels[t+3]===255){
             n++;a+=pixels[t];b+=pixels[t+1];c+=pixels[t+2]
          }
       }
       if(!n)continue
       const amount=n>4?.183:n>2?.094:.035
       const f=Math.sqrt(amount)/n
       pixels[k]=a*f;pixels[k+1]=b*f;pixels[k+2]=c*f;pixels[k+3]=255*amount
    }
    return occupied/(span*span)
 }
 const texture=name=>makeAtlas(pixels,name)
 return {imprint,pixels,uv,texture,bark,width:W,height:H}
}
