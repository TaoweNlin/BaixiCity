import * as T from 'three'
const byte=n=>Math.max(0,Math.min(255,n+.5))|0
// Height is measured in texels. Each producer supplies the physical UV scale.
export function reliefSheet(w,h){
 const size=w*h,L=new Float32Array(size),base=new Uint8Array(4*size),orm=new Uint8Array(4*size)
 function pixel(k,r,g,b,height,ao=1,rough=.836,metal=.0){
    const t=k*4
    L[k]=height
    base[t]=byte(r);base[t+1]=byte(g);base[t+2]=byte(b);base[t+3]=255
    orm[t]=byte(ao*255);orm[t+1]=byte(rough*255);orm[t+2]=byte(metal*255);orm[t+3]=byte(128+34*height)
 }
 function pixels(strength=1){
   const normal=new Uint8Array(w*h*4),gain=strength*.5
   for(let j=0;j<h;j++){
      const top=(j?j-1:h-1)*w,below=(j===h-1?0:j+1)*w
      for(let i=0;i<w;i++){
         const k=j*w+i,t=k*4
         const u=gain*(L[i?k-1:k+w-1]-L[i===w-1?k-w+1:k+1]),v=gain*(L[top+i]-L[below+i])
         const a=127.5/Math.sqrt(1+u*u+v*v)
         normal[t]=byte(127.5+u*a);normal[t+1]=byte(127.5+v*a);normal[t+2]=byte(127.5+a);normal[t+3]=255
      }
   }
   return [base,orm,normal]
 }
 const bake=(name,strength)=>reliefMaterial(w,h,name,pixels(strength))
 return {pixel,bake,pixels,base,orm,L}
}
export function reliefMaterial(w,h,name,[base,orm,normal]){
 function make(data,name,srgb=false){
    const m=new T.DataTexture(data,w,h)
    m.name=name
    if(srgb)m.colorSpace=T.SRGBColorSpace
    m.wrapS=m.wrapT=T.RepeatWrapping
    m.anisotropy=8;m.generateMipmaps=true;m.magFilter=T.LinearFilter;m.minFilter=T.LinearMipmapLinearFilter
    m.needsUpdate=true
    return m
 }
 const r=make(orm,name+'/orm')
 const material=new T.MeshStandardMaterial({map:make(base,name+'/dye',true),normalMap:make(normal,name+'/relief'),roughnessMap:r,metalnessMap:r,metalness:1,roughness:1,vertexColors:true})
 material.name=name;material.userData.finish=name;material.userData.repeat=0
 return material
}
export function periodicNoise(rng){
 const grid=new Float32Array(512*512)
 for(let k=0;k<grid.length;k++)grid[k]=rng()-.5
 return (x,y,a=512,b=512)=>{
   const u=Math.floor(x),v=Math.floor(y)
   const q=x-u,r=y-v,s=q*q*(3-2*q),t=r*r*(3-2*r)
   const l=u&(a-1),f=(u+1)&(a-1),m=(v&(b-1))*512,n=((v+1)&(b-1))*512
   const p=grid[m+l]*(1-s)+grid[m+f]*s
   return p*(1-t)+(grid[n+l]*(1-s)+grid[n+f]*s)*t
 }
}
