/* Shared procedural PBR library. Maps are seamless, in linear space except albedo.
 * One repeat spans two metres by default. Unit UVs work on stand-alone Three meshes,
 * batch assets request metric projections based on each instance's local axes. */
import * as T from 'three'
const defs={
 concrete:['微孔混凝土',0x949ba5,.83,.02,.35],
 tile:['釉面砖',0xd9cdbc,.33,.03,.65],
 metal:['拉丝金属',0x919ba3,.34,.78,.17],
 paint:['烤漆板',0x1b999a,.36,.08,.14],
 wood:['层压木',0xc58858,.56,.01,.26],
 canvas:['篷布',0xc96141,.8,.02,.46],
 rubber:['轮胎胶',0x28313d,.91,.01,.32],
 stone:['人行道石',0x989eac,.71,.02,.76],
 glass:['镀膜玻璃',0x294c62,.19,.45,.022],
 brass:['阳极黄铜',0xcda275,.33,.7,.15],
 asphalt:['沥青',0x353e4a,.8,.015,.59],
 ribs:['金属压条',0x728393,.48,.45,.81],
 ceramic:['白色墙砖',0xb6baa9,.57,.02,.5],
 grate:['冲孔网板',0x4b505a,.58,.54,.62],
 tactile:['盲道砖',0xe0b35c,.67,.02,.75],
 stucco:['砂浆墙面',0xc6b6ae,.91,0,.23]
}
export const surfaceSpecs=Object.freeze(Object.entries(defs).map(([id,[label,tint,roughness,metalness,normal]])=>({id,label,tint,roughness,metalness,normal})))
const textures=new Map(),mats=new Map()
// Only the factory's own unmodified RGBA8 colour maps have a certified
// alpha plane. Texture.clone(), external atlases and replacement uploads
// must opt back into the regular alpha-tested surface path.
const opaqueMaps=new WeakMap()
export function isOpaqueSurfaceMap(texture){
 const proof=opaqueMaps.get(texture)
 if(!proof||texture.version!==proof.version||texture.source!==proof.source||
    texture.source.version!==proof.upload||texture.format!==T.RGBAFormat||
    texture.type!==T.UnsignedByteType||texture.mipmaps?.length)return false
 const image=texture.image
 return image?.data===proof.bytes&&image.width===proof.side&&image.height===proof.side&&
    proof.bytes.byteLength===proof.side*proof.side*4
}
const byte=v=>v<0?0:v>255?255:v|0
const fract=x=>x-Math.floor(x)
const mix=(a,b,t)=>a+(b-a)*t
const ease=t=>t*t*(3-2*t)
const h=(i,j)=>{
 let n=Math.imul(i+39,3499494)^Math.imul(j-12,2377249)
 n=Math.imul(n^n>>>13,0x51a728a3);n=Math.imul(n^n>>>16,0x9e3779b1);return ((n^n>>>16)>>>0)/4294967296
}
function cloud(u,v,d){
 const x=u*d,z=v*d,a=Math.floor(x),b=Math.floor(z),i=a%d,j=b%d,k=(i+1)%d,l=(j+1)%d
 return mix(mix(h(i,j),h(k,j),ease(x-a)),mix(h(i,l),h(k,l),ease(x-a)),ease(z-b))
}
function edge(u,s){return Math.min(fract(u*s),1-fract(u*s))/s}
function mapFor(key){
 if(textures.has(key))return textures.get(key)
 const n=key==='stone'||key==='asphalt'?512:256,size=n*n,H=new Float32Array(size),d=new Uint8Array(size*4),p=new Uint8Array(d.length),N=new Uint8Array(d.length)
 for(let i=0;i<size;i++){
  const a=i%n,b=(i/n)|0,u=a/n,v=b/n
  const fine=h(a,b)-.48,micro=cloud(u,v,45)-.5,macro=cloud(u,v,5)-.5
  let z=.5+fine*.13+micro*.08,c=.93+fine*.07+macro*.08+micro*.11,r=.91+macro*.11+fine*.08
  if(key==='tile'||key==='stone'||key==='ceramic'||key==='tactile'){
   let X=key==='stone'?3:key==='tile'?6:key==='ceramic'?12:6,Y=key==='stone'?4:key==='tactile'?6:12
   const f=u+(key==='tile'||key==='stone'?(Math.floor(v*Y)%2)*.5:0)/X
   const seam=Math.min(edge(f,X),edge(v,Y)),j=key==='stone'?.006:.0055,bevel=ease(Math.min(1,seam/j))
   const variation=h((f*X|0)%X,Math.floor(v*Y))-.5
   c*=.55+.45*bevel+variation*.17
   r*=1.12-.22*bevel+variation*.085
   z+=.38*(bevel-1)
   if(key==='tactile'){
    const bump=Math.hypot(fract(u*24)-.5,fract(v*24)-.5)
    z+=.3*(1-ease(Math.min(1,Math.max(0,(bump-.21)/.153))))
    c*=bump<.28?1.14:1
   }
  }else if(key==='grate'){
   const d=Math.hypot(fract(u*38)-.5,fract(v*38)-.5)
   if(d<.32){z=0;c*=.23}
  }else if(key==='ribs'){
   let bump=Math.cos(u*24*6.283185);z+=.34*bump;c*=.8+bump*.16
  }else if(key==='metal'||key==='brass'){
   c=.91+.06*micro+.09*(h(b,21)-.5);r*=.86+h(b,750)*.15
  }else if(key==='wood'){
   const g=Math.sin(92*Math.PI*u+5*micro+14*macro)+.3*Math.sin(164*Math.PI*u+11*macro)
   c*=.93+.12*g;z+=.06*g
   if(edge(u,9)<.004){z=.12;c*=.57}
  }else if(key==='asphalt'||key==='rubber'||key==='concrete'||key==='stucco'){
   c*=.905+micro*.15+fine*.18+macro*.18;z+=fine*.26
   if(fine>.465){c*=key==='asphalt'?1.7:.73;z=.24}
  }else if(key==='canvas'){
   z+=.06*(a%2===b%2?1:-1);c*=a%2===b%2?.89:1
  }else if(key==='glass'){c=.98+macro*.02;z=.5+macro*.2;r=.8}
  const j=i*4,V=byte(c*255)
  H[i]=z;d[j]=V;d[j+1]=V;d[j+2]=V;d[j+3]=255
  p[j]=255;p[j+1]=byte(255*r);p[j+2]=255;p[j+3]=255
 }
 for(let y=0;y<n;y++)for(let x=0;x<n;x++){
  const i=y*n+x,j=i*4,b=y*n
  const dx=(H[b+(x+n-1)%n]-H[b+(x+1)%n])*1.9,dy=(H[(i-n+size)%size]-H[(i+n)%size])*1.9
  const z=1/Math.hypot(dx,dy,1)
  N[j]=byte(127.5+127*dx*z);N[j+1]=byte(127.5+127*dy*z);N[j+2]=byte(127.5+127*z);N[j+3]=255
 }
 const tex=(a,s=false)=>{
  const t=new T.DataTexture(a,n,n,T.RGBAFormat)
  t.name=key;t.generateMipmaps=true;t.wrapS=t.wrapT=T.RepeatWrapping;t.anisotropy=4
  t.magFilter=T.LinearFilter;t.minFilter=T.LinearMipmapLinearFilter
  if(s)t.colorSpace=T.SRGBColorSpace
  t.needsUpdate=true;return t
 }
 const entry={map:tex(d,true),roughnessMap:tex(p),normalMap:tex(N)}
 const color=entry.map
 opaqueMaps.set(color,{version:color.version,source:color.source,upload:color.source.version,bytes:d,side:n})
 textures.set(key,entry);return entry
}
const pool=new Map()
export function surface(kind='concrete',color,options={}){
 if(!defs[kind])throw new Error('未知材质 '+kind)
 const [label,tint,roughness,metalness,normal]=defs[kind]
 const rgb=new T.Color(color??tint).getHexString(),key=kind+rgb+JSON.stringify(options)
 if(mats.has(key))return mats.get(key)
 const maps={...mapFor(kind)}
 if(options.repeat)for(const n in maps){
  const t=maps[n].clone();t.repeat.fromArray(options.repeat);t.needsUpdate=true;maps[n]=t
 }
 const m=new T.MeshStandardMaterial({color:'#'+rgb,...maps,roughness:options.roughness??roughness,metalness:options.metalness??metalness,
  normalScale:new T.Vector2(normal,normal),envMapIntensity:kind==='glass'?1.21:.78})
 m.name=label;m.userData.assetType='surface';m.userData.surface=kind
 mats.set(key,m);return m
}
export function propMaterial(key='wall'){
 if(pool.has(key))return pool.get(key)
 let m
 if(defs[key])m=surface(key,0xffffff,{metric:true})
 else if(key==='neon'||key==='sign'||key==='lit'){
    m=new T.MeshBasicMaterial({color:new T.Color().setScalar(key==='neon'?2.45:key==='lit'?1.25:.91),toneMapped:true})
 }else m=new T.MeshStandardMaterial({color:0xffffff,roughness:key==='coat'?.36:.69,metalness:key==='coat'?.29:.035})
 m.name=key;pool.set(key,m);return m
}
export function mapStats(){return {surfaces:mats.size,proceduralSets:textures.size}}
export function clearSurfaces(){
 for(const t of textures.values()){
  opaqueMaps.delete(t.map)
  for(const map of Object.values(t))map.dispose()
 }
 for(const m of new Set([...mats.values(),...pool.values()])){if(m.map)m.map.dispose();m.normalMap?.dispose();m.roughnessMap?.dispose();m.dispose()}
 textures.clear();mats.clear();pool.clear()
}
